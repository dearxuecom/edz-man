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
    definitions = defaultdict(list)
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
                    for node in root.findall("propertydefinition"):
                        if node.get("identname"):
                            definitions[node.get("identname")].append(node.attrib)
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
    return parts, photos, views, tags, definitions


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


TEXT_FIELDS = ("P_ARTICLE_DESCR1", "P_ARTICLE_DESCR2", "P_ARTICLE_DESCR3", "P_ARTICLE_NOTE")
DATA = "P_ARTICLE_FREE_DATA_"
DISPLAY = "P_DMUSERPROPDEFTABLEENTRY_DISPLAYNAME"
LOCALE = re.compile(r"(?:^|;)\s*/*([A-Za-z?]{2}_[A-Za-z?]{2})\s*@")


def translation(field, raw):
    # Split only before another locale, keeping embedded ';' and '@' intact.
    matches = list(LOCALE.finditer(raw))
    entries = []
    for i, item in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw.rstrip().removesuffix(";"))
        text = raw[item.end():end].strip()
        if text.startswith("{{") and text.endswith("}}"):
            text = text[2:-2]
        entries.append([item.group(1), text])
    texts = [(k.lower(), v) for k, v in entries if v]
    preferred = next((v for lang in ("en_us", "en_gb", "de_de", "??_??") for k, v in texts if k == lang),
                     texts[0][1] if texts else "" if entries else raw.strip())
    return dict(field=field, preferred=preferred, entries=entries)


def translated(fields, keys):
    return [translation(k, v) for k, v in fields.items() if k.upper() in keys and v.strip()]


def property_label(attrs, row, definition):
    def value(key):
        if DATA + key in attrs:
            return translation(key, attrs[DATA + key])["preferred"]
        return None

    ident = value("IDENTNAME")
    title = translation(DISPLAY, definition.get(DISPLAY, ""))["preferred"]
    label = (f"{title} [{ident}]" if ident and title else ident) or value("DESCRIPTION")
    if not label and attrs.get("pos"):
        label = ("Free" if row.tag.lower() == "freeproperty" else "User") + " property " + attrs["pos"]
    text = value("NEWVALUE")
    if text is None:
        text = value("VALUE") if DATA + "VALUE" in attrs else (row.text or "").strip()
    unit = value("UNIT")
    if label and text:
        return label + (f" ({unit})" if unit else "") + ": " + text


def catalog(part, variant, src, material, definitions, detail):
    counts = detail["counts"]
    spec = (material.get("specification") or "").split(" · ")
    names = {}
    for scope, xml in (("part", part), ("variant", variant)):
        if xml is None:
            continue
        original = translated(xml.attrib, TEXT_FIELDS)
        saved = src.get(scope, {})
        fields = saved.get("localized", [])
        counts["extra_text_fields"] += max(len(fields) - len(original), 0)
        for i, field in enumerate(original):
            entries = field["entries"]
            ok = i < len(fields) and fields[i] == field
            counts["text_fields"] += 1
            counts["text_fields_match"] += ok
            counts["language_entries"] += len(entries)
            counts["language_match"] += len(entries) if ok else 0
            counts["neutral"] += sum(k == "??_??" for k, _ in entries)
            counts["multilingual"] += len({k for k, v in entries if k != "??_??" and v}) > 1
            detail["texts"].append(dict(scope=scope, matched=ok, **field))
            if field["preferred"]:
                names[field["field"]] = field["preferred"]
        rows = saved.get("properties", [])
        nested = [node for node in xml if node.tag.lower() in ("userproperty", "freeproperty")]
        counts["extra_properties"] += max(len(rows) - len(nested), 0)
        for i, row in enumerate(nested):
            item = rows[i] if i < len(rows) else {}
            localized = translated(row.attrib, {DATA + k for k in ("DESCRIPTION", "NEWVALUE", "VALUE")})
            ok = (item.get("kind") == row.tag and item.get("attributes") == [list(a) for a in row.items()]
                  and item.get("text", "") == (row.text or "") and item.get("localized", []) == localized)
            counts["nested"] += 1
            counts["nested_match"] += ok
            choices = definitions.get(row.get(DATA + "IDENTNAME"), [])
            definition = choices[0] if len(choices) == 1 else {}
            if definition:
                counts["definitions"] += 1
                counts["definition_match"] += item.get("definition") == dict(
                    attributes=[list(a) for a in definition.items()],
                    localized=translated(definition, {DISPLAY, "P_DMUSERPROPDEFTABLEENTRY_DESCRIPTION"}))
            elif item.get("definition"):
                counts["unexpected_definitions"] += 1
            label = property_label(row.attrib, row, definition)
            labelled = bool(label and label in spec)
            if label:
                counts["property_values"] += 1
                counts["property_labels"] += labelled
            if labelled:
                spec.remove(label)
            detail["nested"].append(dict(scope=scope, index=i, kind=row.tag, attrs=row.attrib,
                                         matched=ok, label=label, labelled=labelled, definition=definition))
    for key in ["P_ARTICLE_DESCR2", "P_ARTICLE_DESCR3"]:
        if key in names:
            counts["secondary_names"] += 1
            counts["name_match"] += names[key] == material.get("name" + key[-1])


def relationships(part, variant, material, other, src, detail, targets):
    # Count shared part positions once per effective variant. The two component
    # element names share one ordered sequence within a scope.
    counts = detail["counts"]
    ext = other.get("edzImport", {})
    spec = (material.get("specification") or "").split(" · ")
    for group, kind in (("accessoryItems", "accessory"), ("componentGroupItems", "component")):
        component = kind == "component"
        rows = list(other.get(group, []))
        refs = list(ext.get(kind + "Rows", []))
        ids = [r.get("clientId") for r in rows]
        if refs and (not all(ids) or len(ids) != len(set(ids))):
            raise ValueError(f"Invalid {kind} client IDs")
        for scope, xml in (("part", part), ("variant", variant)):
            if xml is None:
                continue
            positions = src.get(scope, {}).get(kind + "_positions", [])
            nodes = [e for e in xml if LINKS.get(e.tag.lower()) == group]
            for i, link in enumerate(nodes):
                counts["relationships"] += 1
                number = link.get("partnr", "").strip()
                target_variant = link.get("variant", "").strip()
                options = [m for v, m in targets.get(number, []) if not target_variant or v == target_variant]
                local = options[0] if len(options) == 1 else None
                expected = local.get("materialNo") if local else number
                pointers = [r for r in refs if r.get("scope") == scope and r.get("sourceIndex") == i]
                ref = pointers[0] if len(pointers) == 1 else {}
                if ref:
                    refs.remove(ref)
                match = next((r for r in rows if number and r.get("materialNo") == expected
                              and (not ref or r.get("clientId") == ref.get("clientId"))), None)
                if match is None:
                    detail["missing_links"].append(link.attrib)
                else:
                    counts["target_match"] += 1
                    rows.remove(match)
                raw = [list(a) for a in link.items()]
                if component:
                    raw = dict(kind=link.tag, attributes=raw)
                    if link.text:
                        raw["text"] = link.text
                qualified = bool(match and ref and i < len(positions) and positions[i] == raw
                                 and ref.get("resolved") is bool(local)
                                 and ref.get("targetRefKey") == (local or {}).get("refKey")
                                 and "id" not in match)
                if component:
                    amounts = {link.get(k, "").strip() for k in ("quantity", "count")} - {""}
                    quantity = next(iter(amounts)) if len(amounts) == 1 else None
                    qualified &= (material.get("componentGroup") is True and ref.get("partNumber") == number
                                  and ref.get("variant") == (target_variant or None))
                    counts["components"] += 1
                    counts["component_qualified"] += qualified
                    quantities_match = qualified and ref.get("quantity") == quantity
                    if quantity is not None:
                        counts["quantities"] += 1
                        counts["quantity_match"] += quantities_match
                        suffix = f" [variant {target_variant}]" if target_variant else ""
                        label = f"Component {number}{suffix} × {quantity}"
                        if label in spec:
                            counts["quantity_labels"] += 1
                            spec.remove(label)
                    elif ref.get("quantity") is not None:
                        counts["invented_quantities"] += 1
                else:
                    counts["accessories"] += 1
                    counts["accessory_qualified"] += qualified
                detail[kind + "_links"].append(dict(scope=scope, attrs=link.attrib, row=match, ref=ref,
                                                    local=bool(local), qualified=qualified))
        counts["extra_relationships"] += len(rows)
        counts["extra_pointers"] += len(refs)


def compare(path, output):
    parts, photos, views, tags, definitions = source_inventory(path)
    with gzip.open(output, "rb") as stream:
        ads = json.load(stream)
    index = {kind: {obj["refKey"]: obj for obj in ads["resources"][kind]}
             for kind in ("pictures", "macros", "layouts")}
    materials, targets = defaultdict(list), defaultdict(list)
    keys = [m["refKey"] for m in ads["materials"]]
    if len(set(keys)) != len(keys):
        raise ValueError("Duplicate material keys")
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
                          variant_fields=[], accessory_links=[], component_links=[], texts=[], nested=[], matched_views=[], unmatched_views=[],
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
            catalog(part, variant, src, material, definitions, detail)
            relationships(part, variant, material, other, src, detail, targets)
            total.update(counts)
    return result


def check_catalog(counts):
    pairs = [("text_fields", "text_fields_match"), ("language_entries", "language_match"),
             ("secondary_names", "name_match"), ("nested", "nested_match"),
             ("property_values", "property_labels"), ("definitions", "definition_match"),
             ("accessories", "accessory_qualified"), ("components", "component_qualified"),
             ("quantities", "quantity_match"), ("quantities", "quantity_labels")]
    unexpected = ("extra_text_fields", "extra_properties", "unexpected_definitions",
                  "extra_relationships", "extra_pointers", "invented_quantities")
    errors = [f"{b}={counts[b]}/{counts[a]}" for a, b in pairs if counts[a] != counts[b]]
    errors.extend(f"{k}={counts[k]}" for k in unexpected if counts[k])
    if errors:
        raise ValueError("Catalog mismatch: " + ", ".join(errors))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-catalog", action="store_true",
                        help="Fail on lost properties, translations, relationship qualifiers or quantities")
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
            if args.check_catalog:
                check_catalog(c)
        except Exception as exc:
            record["failure"] = str(exc)
            failed = True
        print(json.dumps(record), flush=True)
    raise SystemExit(int(failed))
