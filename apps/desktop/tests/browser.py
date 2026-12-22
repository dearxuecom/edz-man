"""Exercise the embedded UI against the real stdin engine on a local multirecord EDZ."""
import argparse
import gzip
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


def run(page, engine, source, output, model):
    ui = Path(__file__).resolve().parents[1] / "ui"
    html = (ui / "index.html").read_text(encoding="utf8")
    for key, file in [("style", "styles.css"), ("preview", "preview.js"), ("app", "app.js")]:
        html = html.replace("/*" + key + "*/", (ui / file).read_text(encoding="utf8"))

    errors, requests = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: requests.append(req.url) if req.url.startswith("http") else None)
    page.set_content(html)
    page.evaluate("window.queue=[];window.ipc={postMessage:s=>window.queue.push(JSON.parse(s))}")

    # Only substitute the native file/folder pickers. Commands originate from
    # the actual UI. All reading, previewing and exporting goes through Rust.
    def process(command):
        page.wait_for_function("cmd=>queue.some(m=>m.cmd===cmd)", arg=command)
        while True:
            msg = page.evaluate("queue.shift()")
            if msg["cmd"] == "open":
                msg["path"] = str(source)
            if msg["cmd"] == "folder":
                msg["path"] = str(output)
            print(json.dumps(msg), file=engine.stdin, flush=True)
            while True:
                event = json.loads(engine.stdout.readline())
                assert event["event"] != "error", event
                page.evaluate("m=>window.receive(m)", event)
                if event["event"] not in ("loading", "progress"):
                    break
            if msg["cmd"] == command:
                return event

    page.click("#open")
    rows = process("open")["rows"]
    assert len(rows) >= 2
    assert page.locator(".record").count() <= 40
    preview = process("preview")["data"]
    assert preview["photos"] and preview["variants"]
    assert page.locator("#strip svg[viewBox]").count()
    page.dblclick("#stage")
    page.wait_for_selector("#full[open]")
    page.locator("#strip button").filter(has_text="多线原理图").first.click()
    assert page.locator("#art svg").count() == 1
    page.click("#more")
    assert page.inner_text("#fit") == "125%"
    if model:
        assert preview["mesh"]["triangles"] and preview["embedded"]
        page.locator("#strip button").filter(has_text="3D 模型").click()
        canvas = page.locator("#art canvas")
        frame = canvas.screenshot()
        page.hover("#stage")
        page.mouse.down()
        page.mouse.move(620, 400, steps=4)
        page.mouse.up()
        assert canvas.screenshot() != frame
        page.locator("#strip button").filter(has_text="3D 预览").first.click()
        page.wait_for_function("document.querySelector('#art img')?.naturalWidth > 0")
    page.keyboard.press("Escape")
    page.wait_for_selector("aside #gallery")
    # The checked set survives search and remains independent of the preview.
    page.locator(".record input").first.check()
    page.fill("#search", rows[-1]["number"])
    assert page.inner_text("#amount") == "1"
    page.click("#invert")
    assert page.inner_text("#count") == "2"
    assert page.inner_text("#selection")
    page.fill("#search", "")
    page.click("#only")
    assert page.inner_text("#amount") == "2"

    for fmt in ["ads", "edz"]:
        page.click("#export")
        page.click("#" + fmt)
        if fmt == "ads":
            page.click("#folder")
            process("folder")
        else:
            page.check("input[name=split][value=yes]")
        page.click("#start")
        report = process("export")["report"]
        assert not report["errors"] and not report["stopped"], report
        assert len(report["files"]) == (1 if fmt == "ads" else 2)
        assert all(Path(name).is_file() for name in report["files"])
        if fmt == "ads":
            with gzip.open(report["files"][0]) as compressed:
                ads = json.load(compressed)
            # Existing ADS mapping uses the order number when supplied.
            expected = [r["order"] or r["number"] for r in (rows[0], rows[-1])]
            assert sorted(m["materialNo"] for m in ads["materials"]) == sorted(expected)
        assert all(w in page.inner_text("#logResult") for w in report["warnings"])
        page.click("#closeResult")
    assert not errors and not requests, (errors, requests)
    print(source.name, len(rows), "parts, previews and both export modes passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("--model", action="store_true", help="Require a mesh and a 3D thumbnail")
    args = parser.parse_args()
    scratch = Path(".scratch").resolve()
    scratch.mkdir(exist_ok=True)
    os.environ["TMPDIR"] = str(scratch)
    with tempfile.TemporaryDirectory(dir=scratch) as tmp, sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1400, "height": 890})
        with subprocess.Popen(["target/debug/edz-desktop", "--stdio"], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, text=True, encoding="utf8") as proc:
            run(page, proc, args.source.resolve(), Path(tmp), args.model)
        assert proc.returncode == 0
        browser.close()
