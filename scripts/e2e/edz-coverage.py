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


# Require a whole labelled field, including its unit and decimal spelling.
# A raw "1" appearing in a part number or in the variant ID proves nothing.
VARIANT_LABELS = {
    "CHARACTERISTICS": "Characteristics", "POWERDISSIPATION": "Power dissipation",
    "VOLTAGETYPE": "Voltage type", "VOLTAGE": "Voltage", "ELECTRICALCURRENT": "Current",
    "CONNECTIONCROSSSECTION": "Connection cross-section", "PLCTYPE": "PLC type",
    "PLCISCPU": "PLC CPU flag", "PLCISBUSCOUPLER": "PLC bus coupler flag",
    "PLCOBJECT_DESCRIPTION": "PLC object description", "PLCSTATIONTYPE": "PLC station type",
    "SYMBOLFILE": "Symbol file", "SYMBOLNUMBER": "Symbol number",
}


def properties(scope, xml, source, material, attrs, units, result, detail):
    counts = result["counts"]
    preserved = dict(source.get("attributes", []))
    spec = (material.get("specification") or "").split(" · ")
    variant = xml.get("P_ARTICLE_VARIANT")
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
            label = VARIANT_LABELS.get(key)
            entry = f"{label}: {raw.strip()}"
            matched = (label is not None and entry in spec
                       and (not variant or f"Variant: {variant.strip()}" in spec))
            counts["variant_in_spec"] += matched
            field["matched"] += matched
            detail["variant_fields"].append(dict(key=key, value=raw, label=label, matched=matched))


def image_hashes(picture):
    hashes = set()
    for view in picture.get("variants", []):
        svg = json.loads(view["content"]).get("symbol", "")
        for payload in re.findall(r"data:image/[^;]+;base64,([A-Za-z0-9+/=]+)", svg):
            hashes.add(hashlib.sha256(base64.b64decode(payload, validate=True)).hexdigest())
    return sorted(hashes)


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
        original = resolve(photos, photo)
        hashes = image_hashes(picture)
        matched = bool(original and hashes == [original])
        counts["originals"] += matched
        detail["picture"] = dict(locator=photo, original=original, saved=hashes, matched=matched)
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
    matches = detail["function_matches"] = []
    by_pin, by_id = defaultdict(list), {}
    for row in other.get("features", []):
        by_pin[row.get("linkPointIndex")].append(row)
        if row["id"] in by_id:
            raise ValueError("Duplicate feature row ID")
        by_id[row["id"]] = row
    ext = other.get("edzImport", {})
    approx = set(ext.get("approximateRowIds", []))
    # Use the index only as a locator. Verify the actual native fields below.
    indexed = "templateRows" in ext
    references, used = {}, set()
    for link in ext.get("templateRows", []):
        i, rid = link["templateIndex"], link["rowId"]
        if i in references or rid in used or i not in range(len(templates)) or rid not in by_id:
            raise ValueError("Invalid or reused template/row reference")
        references[i] = by_id[rid]
        used.add(rid)
    for i, template in enumerate(templates):
        props = {k.lower(): v.strip() for k, v in template.attrib.items()}
        definition = "/".join(props.get("functiondef" + k, "?") for k in ("category", "group", "id"))
        counts["templates"] += 1
        raw = props.get("connectiondesignation", "")
        labels = [s.strip() for s in re.split(r"[\n¶]", raw) if s.strip()]
        plug = props.get("terminalnr", "")
        if plug:
            labels = [plug + "." + s for s in labels] or [plug]
        pin = " ".join(labels)
        counts["slots"] += len(labels)
        row = references.get(i, {})
        if not indexed and pin and by_pin[pin]:  # Phase 4/5 files
            row = by_pin[pin].pop(0)
        status, kind, slots = "unmatched", None, 0
        box = {"1303/1/1": "DC", "301/1/1": "PLCC"}.get(definition)
        symbol = row.get("symbolName") if row.get("symbolLibraryName") == "SPECIAL" else None
        dual = definition == "1302/2/1" and symbol == "DCP2"
        leaf = row.get("featureDefinition")
        desc = props.get("connectiondescription")
        desc_ok = not desc or desc == (row.get("linkPointDesc") or "").strip()
        if plug and raw in ("", "."):
            expected = {"300/4/1": "网络电缆连接点/总线电缆连接点, 常规", "1302/1/1": "设备连接点，常规"}
            if (row.get("plugLocationAuto") == plug and row.get("linkPointIndex") is None
                    and (dual or (leaf and expected.get(definition) == leaf))):
                kind = "plug"
                if desc_ok:
                    slots = 1
                    counts["slots_plug"] += 1
                    counts["slots_dot"] += int(raw == ".")
        elif pin:
            if row.get("linkPointIndex") == pin:
                counts["slots_label"] += len(labels)
                if desc_ok:
                    slots = len(labels)
                    counts["slots_desc"] += slots
                if leaf or dual:
                    kind = "numbered"
        elif not row and box in boxes:
            boxes.remove(box)  # repeated views of one main function count once
            status = kind = "box"
        elif row and not row.get("linkPointIndex") and not row.get("plugLocationAuto"):
            if (box and symbol == box) or dual:
                kind = "box_row" if box else "anonymous"
                counts[kind] += 1
        if row and kind:
            status = "approx" if row["id"] in approx else "candidate"
        counts["slots_native"] += slots
        counts[status] += 1
        detail["definitions"][definition][status] += 1
        matches.append(dict(index=i, position=props.get("pos"), definition=definition, status=status,
                            kind=kind, row=row.get("id"), plug=plug, designation=raw, description=desc,
                            target=leaf or symbol, slots=len(labels), matched=slots))


def relationships(part, variant, other, src, detail, targets):
    # A repeated target needs a distinct ADS row for each source position.
    counts = detail["counts"]
    remaining = {key: list(other.get(key, [])) for key in set(LINKS.values())}
    refs = other.get("edzImport", {}).get("accessoryRows", [])
    ids = [r.get("clientId") for r in remaining["accessoryItems"]]
    if refs and (not all(ids) or len(ids) != len(set(ids))):
        raise ValueError("Invalid accessory client IDs")
    for scope, xml in (("part", part), ("variant", variant)):
        if xml is None:
            continue
        positions = src.get(scope, {}).get("accessory_positions", [])
        for tag, group in LINKS.items():
            for i, link in enumerate(xml.findall(tag)):
                counts["relationships"] += 1
                number = link.get("partnr", "").strip()
                target_variant = link.get("variant", "").strip()
                options = [m for v, m in targets.get(number, []) if not target_variant or v == target_variant]
                local = options[0] if len(options) == 1 else None
                expected = local.get("materialNo") if local else number
                pointers = [r for r in refs if r.get("scope") == scope and r.get("sourceIndex") == i]
                ref = pointers[0] if len(pointers) == 1 and tag == "accessoryposition" else {}
                rows = remaining[group]
                match = next((r for r in rows if number and r.get("materialNo") == expected
                              and (not ref or r.get("clientId") == ref.get("clientId"))), None)
                if match is None:
                    detail["missing_links"].append(link.attrib)
                else:
                    counts["target_match"] += 1
                    rows.remove(match)
                if tag != "accessoryposition":
                    continue
                counts["accessories"] += 1
                qualified = bool(match and ref and i < len(positions) and dict(positions[i]) == link.attrib
                                 and ref.get("resolved") is bool(local)
                                 and ref.get("targetRefKey") == (local or {}).get("refKey")
                                 and "id" not in match)
                counts["accessory_qualified"] += qualified
                detail["accessory_links"].append(dict(scope=scope, attrs=link.attrib, row=match,
                                                      local=bool(local), qualified=qualified))


def compare(path, output):
    parts, photos, views, tags = source_inventory(path)
    with gzip.open(output, "rb") as stream:
        ads = json.load(stream)
    index = {kind: {obj["refKey"]: obj for obj in ads["resources"][kind]}
             for kind in ("pictures", "macros", "layouts")}
    materials, targets = defaultdict(list), defaultdict(list)
    for material in ads["materials"]:
        other = json.loads(material.get("otherAttributes") or "{}")
        src = other.get("edzImport", {}).get("eplanSource", {})
        number = dict(src.get("part", {}).get("attributes", [])).get("P_ARTICLE_PARTNR")
        variant = dict(src.get("variant", {}).get("attributes", [])).get("P_ARTICLE_VARIANT")
        materials[number, variant].append((material, other, src))
        targets[number].append((variant, material))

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
                          variant_fields=[], accessory_links=[], matched_views=[], unmatched_views=[],
                          definitions=defaultdict(Counter), missing_links=[])
            result["details"].append(detail)
            if i == 0:
                properties("part", part, src.get("part", {}), material, other.get("attributes", {}), units, result, detail)
            if variant is not None:
                properties("variant", variant, src.get("variant", {}), material,
                           other.get("attributes", {}), units, result, detail)
            article = {**part.attrib, **(variant.attrib if variant is not None else {})}
            boxes = resources(article, material, other, index, photos, views, detail)
            templates = variant.findall("functiontemplate") if variant is not None else []
            functions(templates or part.findall("functiontemplate"), other, boxes, detail)
            relationships(part, variant, other, src, detail, targets)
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
