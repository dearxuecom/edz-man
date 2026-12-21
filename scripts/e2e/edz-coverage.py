"""Compare the original EDZ inventory with the reopened ADS, one JSON record per file.

Semantic and visual equivalence still require review.
See docs/ads-90/phase4.md for dependencies, bounds and scoring rules.
"""
import argparse
import base64
import gzip
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from io import BytesIO
from pathlib import Path

import libarchive
from defusedxml import ElementTree as ET

MEASURES = {
    "WIDTH": "width", "HEIGHT": "height", "DEPTH": "depth", "WEIGHT": "weight",
    "MOUNTINGSPACE": "spaceRequirement", "SPACING_ABOVE": "topClearanceHeight",
    "SPACING_BELOW": "bottomClearanceHeight", "SPACING_FRONT": "frontClearanceDepth",
    "SPACING_REAR": "rearClearanceDepth", "SPACING_LEFT": "leftClearanceWidth",
    "SPACING_RIGHT": "rightClearanceWidth",
}
IDENTITY = {"PARTNR", "MANUFACTURER", "ORDERNR", "TYPENR", "DESCR1"}
VIEW_TYPE = {1: "Multi-line", 2: "Single-line", 4: "Overview", 6: "10"}
LINKS = {"accessoryposition": "accessoryItems", "assemblyposition": "componentGroupItems",
         "componentposition": "componentGroupItems"}


def source_inventory(path):
    parts, photos, views = [], {}, {}
    tags = Counter()
    expanded = 0
    with libarchive.file_reader(str(path)) as archive:
        for entry in archive:
            if not entry.isfile:
                continue
            suffix = Path(entry.pathname).suffix.lower()
            if suffix not in {".xml", ".ema", ".jpg", ".jpeg", ".png", ".bmp", ".svg", ".webp"}:
                continue
            data = bytearray()
            for block in entry.get_blocks():
                expanded += len(block)
                if expanded > 512 * 1024**2:
                    raise ValueError("XML, macro and picture inventory exceeds 512 MiB")
                data.extend(block)
            name = entry.pathname.replace("\\", "/").casefold()
            if name in views or name in photos:
                raise ValueError(f"Ambiguous source path {name}")
            if suffix == ".xml":
                root = ET.fromstring(data)
                if root.tag == "partsmanagement":
                    tags.update(t.tag for t in root.iter())
                    parts.extend((p, root.attrib) for p in root.findall("part"))
            elif suffix == ".ema":
                variants = []
                try:
                    for _, node in ET.iterparse(BytesIO(data)):
                        if node.tag == "MacroVariant":
                            variants.append((int(node.get("MacroFuncType")), int(node.get("VariantId"))))
                        node.clear()
                except ET.ParseError:
                    variants = None
                views[name] = variants
            else:
                photos[name] = hashlib.sha256(data).hexdigest()
    if not parts:
        raise ValueError("No recognizable source parts")
    return parts, photos, views, tags


def resolve(files, locator):
    tail = re.sub(r"^\$\([^)]+\)[/\\]", "", locator).replace("\\", "/").casefold()
    matches = [obj for key, obj in files.items() if key == tail or key.endswith("/" + tail)]
    return matches[0] if len(matches) == 1 else None


def matches_property(key, raw, material, attrs, units):
    value = raw.strip()
    if key in MEASURES:
        unit = "weight-unit" if key == "WEIGHT" else "length-unit"
        expected = "kg" if key == "WEIGHT" else "mm"
        try:
            actual = attrs.get(MEASURES[key])
            return (units.get(unit, expected) == expected and type(actual) in (float, int)
                    and math.isclose(actual, float(value.replace(",", ".")), rel_tol=1e-12))
        except ValueError:
            return False
    if key == "MANUFACTURER":
        return value in (material.get("brandName"), material.get("brandAbbreviation"))
    if key == "PARTNR":
        code = material.get("brandAbbreviation", "")
        return value == material.get("materialNo") or value == code + "." + material.get("materialNo", "")
    if key == "DESCR1":
        text = re.split(r"(?:^|;(?://)?)[\w?]{2}_[\w?]{2}@", value)
        return any(s.strip(";{} ") in (material.get("name"), material.get("description"))
                   for s in text if s.strip(";{} "))
    return value == material.get({"ORDERNR": "orderNo", "TYPENR": "model"}[key])


def properties(scope, xml, source, material, attrs, units, result):
    counts = result["counts"]
    preserved = dict(source.get("attributes", []))
    for name, raw in xml.attrib.items():
        key = name.removeprefix("P_ARTICLE_")
        counts["attributes"] += 1
        retained = preserved.get(name) == raw
        counts["retained"] += retained
        if not raw.strip() or raw.strip() == "0":
            counts["blank_or_zero"] += 1
            continue
        field = result["fields"][scope + "." + key]
        field["source"] += 1
        field["retained"] += retained
        if key in MEASURES or key in IDENTITY:
            group = "identity" if key in IDENTITY else "measure"
            counts[group] += 1
            matched = matches_property(key, raw, material, attrs, units)
            counts[group + "_match"] += matched
            field["matched"] += matched
        elif scope == "variant" and key != "VARIANT":
            counts["variant_values"] += 1
            counts["variant_retained"] += retained
            # Presence in remarks, or a substring of a free-text name, is not a typed field.
            counts["variant_in_spec"] += raw.strip() in (material.get("specification") or "")


def image_match(picture, original):
    if not original:
        return False
    for view in picture.get("variants", []):
        svg = json.loads(view["content"]).get("symbol", "")
        for payload in re.findall(r"data:image/[^;]+;base64,([A-Za-z0-9+/=]+)", svg):
            if hashlib.sha256(base64.b64decode(payload, validate=True)).hexdigest() == original:
                return True
    return False


def macro_content(v, bound):
    content = json.loads(v["content"])
    items = content.get("graphs", [])
    drawing = (content.get("extra") or {}).get("edzGraphic")
    symbols = sum(g.get("type") == "symbol" for g in items)
    result = dict(graphs=len(items), symbols=symbols)
    if drawing is not None:
        if (bound or not items or symbols or content.get("wires") or content.get("linkInfos")
                or not all(g.get("svg") for g in items)
                or len({g["id"] for g in items}) != len(items)
                or drawing["functionType"] not in (1, 2, 4)
                or v["representationType"] != VIEW_TYPE[drawing["functionType"]]
                or v["type"] != chr(65 + drawing["variantId"])):
            raise ValueError("Invalid EDZ drawing or unexpected electrical content")
        result.update(kind="drawing", unresolved=drawing["unresolved"], omitted_fields=drawing["omittedFields"])
    elif symbols:
        result["kind"] = "bound" if bound else "window"
    else:
        result["kind"] = "unclassified"
    return items, result


def resources(article, material, other, index, photos, views, detail):
    counts = detail["counts"]
    ext = other.get("edzImport", {})
    photo = article.get("P_ARTICLE_PICTUREFILE")
    if photo:
        counts["images"] += 1
        picture = index["pictures"].get(material.get("pictureRefKey"), {})
        counts["originals"] += image_match(picture, resolve(photos, photo))
    macros = {material.get("macroRefKey"), ext.get("windowMacroRefKey")} - {None}
    graphs = []
    present = defaultdict(list)
    for ref in sorted(macros):
        for v in index["macros"].get(ref, {}).get("variants", []):
            items, result = macro_content(v, ref == material.get("macroRefKey"))
            if items:
                present[v["representationType"], v["type"]].append(result)
                graphs.extend(items)
    layout = index["layouts"].get(material.get("layoutRefKey"), {})
    for v in layout.get("variants", []):
        if json.loads(v["content"]).get("symbol") or json.loads(v.get("shapes", "{}")).get("shapes"):
            present[str(v["representationType"]), v["type"]].append(dict(kind="layout"))
    locators = {article.get("P_ARTICLE_" + k) for k in ("GROUPSYMBOLMACRO", "MACRO")} - {None, ""}
    for locator in sorted(locators):
        variants = resolve(views, locator)
        if not variants:
            counts["unresolved_macros"] += 1
            continue
        for ft, variant in variants:
            if ft == 10:
                counts["views_3d"] += 1
                continue
            key = VIEW_TYPE.get(ft), chr(65 + variant)
            group = "panel" if ft == 6 else "schematic"
            counts[group] += 1
            if present[key]:
                matched = present[key].pop()
                counts["view_" + matched["kind"]] += 1
                detail["matched_views"].append(dict(source=f"{ft}/{variant}", **matched))
                counts[group + "_match"] += 1
            else:
                detail["unmatched_views"].append(f"{ft}/{variant}")
    return {g["symbolInfo"]["symbolName"] for g in graphs
            if g.get("symbolInfo", {}).get("symbolLibraryName") == "SPECIAL"
            and g.get("fields", {}).get("mainFunction")}


def functions(templates, other, boxes, detail):
    counts = detail["counts"]
    rows = defaultdict(list)
    for row in other.get("features", []):
        rows[row.get("linkPointIndex")].append(row)
    approx = other.get("edzImport", {}).get("approximateRowIds", [])
    for template in templates:
        props = {k.lower(): v.strip() for k, v in template.attrib.items()}
        definition = "/".join(props.get("functiondef" + k, "?") for k in ("category", "group", "id"))
        counts["templates"] += 1
        labels = [s.strip() for s in re.split(r"[\n¶]", props.get("connectiondesignation", "")) if s.strip()]
        plug = props.get("terminalnr", "")
        if plug:
            labels = [plug + "." + s for s in labels] or [plug]
        pin = " ".join(labels)
        status = "unmatched"
        if pin:
            counts["slots"] += len(labels)
            if rows[pin]:
                row = rows[pin].pop(0)
                counts["slots_label"] += len(labels)
                desc = props.get("connectiondescription")
                if not desc or desc == (row.get("linkPointDesc") or "").strip():
                    counts["slots_desc"] += len(labels)
                if row.get("featureDefinition"):
                    status = "approx" if row["id"] in approx else "candidate"
        else:
            # One pinless source function can appear in several drawings.
            symbol = {"1303/1/1": "DC", "301/1/1": "PLCC"}.get(definition)
            if symbol in boxes:
                boxes.remove(symbol)
                status = "box"
        counts[status] += 1
        detail["definitions"][definition][status] += 1


def compare(path, output):
    parts, photos, views, tags = source_inventory(path)
    with gzip.open(output, "rb") as stream:
        ads = json.load(stream)
    index = {kind: {obj["refKey"]: obj for obj in ads["resources"][kind]}
             for kind in ("pictures", "macros", "layouts")}
    materials = defaultdict(list)
    for material in ads["materials"]:
        other = json.loads(material.get("otherAttributes") or "{}")
        src = other.get("edzImport", {}).get("eplanSource", {})
        number = dict(src.get("part", {}).get("attributes", [])).get("P_ARTICLE_PARTNR")
        variant = dict(src.get("variant", {}).get("attributes", [])).get("P_ARTICLE_VARIANT")
        materials[number, variant].append((material, other, src))

    total = Counter(parts=len(parts), materials=len(ads["materials"]), symbols=len(ads["resources"]["symbols"]))
    result = dict(counts=total, tags=tags, fields=defaultdict(Counter), details=[])
    for part, units in parts:
        number = part.attrib["P_ARTICLE_PARTNR"]
        variants = part.findall("variant")
        for i, variant in enumerate(variants or [None]):
            key = variant.get("P_ARTICLE_VARIANT") if variant is not None else None
            options = materials[number, key]
            material, other, src = options.pop() if len(options) == 1 else ({}, {}, {})
            counts = Counter(expected=1, paired=int(bool(material)))
            detail = dict(part=number, variant=key, material=material.get("materialNo"), counts=counts,
                          matched_views=[], unmatched_views=[], definitions=defaultdict(Counter), missing_links=[])
            result["details"].append(detail)
            if i == 0:
                properties("part", part, src.get("part", {}), material, other.get("attributes", {}), units, result)
            if variant is not None:
                properties("variant", variant, src.get("variant", {}), material,
                           other.get("attributes", {}), units, result)
            article = {**part.attrib, **(variant.attrib if variant is not None else {})}
            boxes = resources(article, material, other, index, photos, views, detail)
            templates = variant.findall("functiontemplate") if variant is not None else []
            functions(templates or part.findall("functiontemplate"), other, boxes, detail)
            for scope in ([part] if i == 0 else []) + ([variant] if variant is not None else []):
                for link in scope:
                    if link.tag not in LINKS:
                        continue
                    target = link.get("partnr")
                    counts["relationships"] += 1
                    if target and any(r.get("materialNo") == target for r in other.get(LINKS[link.tag], [])):
                        counts["target_match"] += 1
                    else:
                        detail["missing_links"].append(link.attrib)
            total.update(counts)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ads_dir", type=Path)
    parser.add_argument("files", type=Path, nargs="+")
    args = parser.parse_args()
    failed = False
    for path in args.files:
        record = {"file": path.name}
        try:
            record["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
            record.update(compare(path, args.ads_dir / (path.stem + ".ads")))
            c = record["counts"]
            if c["paired"] != c["expected"] or c["paired"] != c["materials"]:
                raise ValueError("Missing, extra or ambiguous material/variant")
        except Exception as exc:
            record["failure"] = str(exc)
            failed = True
        print(json.dumps(record), flush=True)
    raise SystemExit(int(failed))
