"""Strict XML regression check for SVG fragments embedded in local ADS packages.

Run from the repo root with one or more generated .ads files. Only the Python
standard library is required. No SVG is executed and no images are loaded.
"""
import argparse
import gzip
import json
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET


def fragments(resources):
    for kind in ("macros", "symbols", "layouts", "pictures"):
        for item in resources.get(kind, []):
            for view in item.get("variants", []):
                at = f"{kind}/{item['name']}/{view['name']}"
                content = json.loads(view.get("content") or "{}")
                if isinstance(content.get("symbol"), str):
                    yield kind, f"{at}/content.symbol", content["symbol"]
                shapes = json.loads(view.get("shapes") or "{}")
                for key, group in (("graphs", content), ("shapes", shapes)):
                    for index, shape in enumerate(group.get(key, [])):
                        if "svg" in shape:
                            yield kind, f"{at}/{key}[{index}]", shape["svg"]


def verify(path):
    with gzip.open(path, "rb") as stream:
        ads = json.load(stream)
    if ads.get("format") != "ea-part-ads":
        raise ValueError(f"{path}: not ea-part-ads")
    checked, invalid, examples = Counter(), Counter(), []
    for kind, at, svg in fragments(ads["resources"]):
        checked[kind] += 1
        try:
            # Standalone fragments inherit the SVG and xlink namespaces.
            root = ET.fromstring(
                '<svg xmlns="http://www.w3.org/2000/svg" '
                'xmlns:xlink="http://www.w3.org/1999/xlink">' + svg + "</svg>"
            )
            if len(root) != 1 or (root.text or "").strip() or (root[0].tail or "").strip():
                raise ValueError("expected exactly one SVG element")
        except (TypeError, ValueError, ET.ParseError) as exc:
            invalid[kind] += 1
            if len(examples) < 3:
                examples.append(f"{at}: {exc}")
    return {"file": path.name, "checked": checked, "invalid": invalid, "examples": examples}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+")
    reports = [verify(path) for path in parser.parse_args().files]
    for report in reports:
        print(json.dumps(report, ensure_ascii=False))
    raise SystemExit(int(any(report["invalid"] for report in reports)))
