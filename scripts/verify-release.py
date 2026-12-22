"""Verify the exact set of EDZ release downloads before publishing a tag."""
import json
import plistlib
import re
import struct
import sys
from pathlib import Path
from zipfile import ZipFile


def check(condition, message):
    if not condition:
        raise ValueError(message)


def check_binary(binary, mac):
    if mac:
        magic, count = struct.unpack_from(">II", binary)
        check(magic in (0xCAFEBABE, 0xCAFEBABF) and count == 2, "Expected universal Mach-O")
        stride = 20 if magic == 0xCAFEBABE else 32
        types = {struct.unpack_from(">I", binary, 8 + i * stride)[0] for i in range(count)}
        check(types == {0x1000007, 0x100000C}, "Missing Intel or Apple Silicon slice")
    else:
        offset = struct.unpack_from("<I", binary, 60)[0]
        check(binary[:2] == b"MZ" and binary[offset:offset + 6] == b"PE\0\0d\x86", "Expected PE x64")
        check(b"webview2loader.dll" not in binary.lower(), "Unexpected WebView2 dependency")


def verify(folder, tag):
    check(re.fullmatch(r"v\d+\.\d+\.\d+", tag), "Expected vMAJOR.MINOR.PATCH")
    version = tag[1:]
    extension = f"edz-ads-extension-{tag}-chrome.zip"
    platforms = ("windows-x64", "macos-universal")
    expected = {extension}
    for platform in platforms:
        expected.add(f"edz-studio-{platform}-{tag}.zip")
        expected.add(f"edz-{version}-{platform}.zip")
    actual = {path.name for path in folder.glob("*.zip")}
    check(expected == actual, f"Missing or unexpected release files: {expected ^ actual}")
    for name in sorted(expected):
        with ZipFile(folder / name) as archive:
            check(archive.testzip() is None, f"CRC failure in {name}")
            for path in archive.namelist():
                check(not path.startswith("/") and "\\" not in path and ".." not in path.split("/"), path)
        print("Checked", name)

    with ZipFile(folder / extension) as ext:
        manifest = json.loads(ext.read("manifest.json"))
        check(manifest["manifest_version"] == 3 and manifest["version"] == version, "Wrong extension")
        check(ext.read(manifest["background"]["service_worker"]), "Missing background script")
        check(ext.read("wasm/edz_worker_bg.wasm").startswith(b"\0asm"), "Missing WASM")
        for platform in platforms:
            mac = platform == "macos-universal"
            with ZipFile(folder / f"edz-studio-{platform}-{tag}.zip") as studio:
                for item in ext.infolist():
                    if not item.is_dir():
                        check(studio.read("extension/" + item.filename) == ext.read(item), item.filename)
                check(studio.read("README.md"), "Missing desktop instructions")
                exe = "edz-desktop.exe"
                if mac:
                    contents = "EDZ Studio.app/Contents/"
                    info = plistlib.loads(studio.read(contents + "Info.plist"))
                    check(info["CFBundleShortVersionString"] == version, "Wrong app version")
                    exe = contents + "MacOS/" + info["CFBundleExecutable"]
                    check((studio.getinfo(exe).external_attr >> 16) & 0o111, "App is not executable")
                check_binary(studio.read(exe), mac)
            with ZipFile(folder / f"edz-{version}-{platform}.zip") as cli:
                check(cli.read(extension) == (folder / extension).read_bytes(), "Wrong bundled ZIP")
                check_binary(cli.read("edz" if mac else "edz.exe"), mac)


if __name__ == "__main__":
    verify(Path(sys.argv[1]), sys.argv[2])
