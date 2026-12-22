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
import sys
from collections import Counter, defaultdict
from io import BytesIO
from pathlib import Path

import libarchive
import edz_native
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


def source_inventory(path, evidence=None, earth=None, tiffs=None, patterns=None, drawings=None):
    parts, photos, views = [], {}, {}
    tags = Counter()
    definitions = defaultdict(list)
    expanded = 0
    with libarchive.file_reader(str(path)) as archive:
        for entry in archive:
            if not entry.isfile:
                continue
            suffix = Path(entry.pathname).suffix.lower()
            if suffix not in {".xml", ".ema", ".jpg", ".jpeg", ".png", ".bmp", ".svg", ".webp", ".tif", ".tiff"}:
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
                    if patterns is not None:
                        for kind in ("terminal", "construction"):
                            for node in root.findall(kind):
                                name = node.get("P_PART_" + kind.upper() + "_NAME")
                                if name:
                                    patterns[kind, name].append(node)
                    if earth is not None:
                        for terminal in root.findall("terminal"):
                            pattern = terminal.get("P_PART_TERMINAL_NAME")
                            if pattern:
                                earth["patterns"][pattern].append(terminal)
                    for node in root.findall("propertydefinition"):
                        if node.get("identname"):
                            definitions[node.get("identname")].append(node.attrib)
                    parts.extend((p, root.attrib) for p in root.findall("part"))
            elif suffix == ".ema":
                variants, objects, libraries, points, overview = [], [], {}, [], []
                placements, by_view, owners = [], {}, []
                try:
                    for _, node in ET.iterparse(BytesIO(data)):
                        if node.tag == "MacroVariant":
                            ft, view = int(node.get("MacroFuncType")), int(node.get("VariantId"))
                            variants.append((ft, view))
                            if drawings is not None and ft in (1, 2, 4):
                                by_view[ft, view] = edz_native.inventory(node, libraries, placements)
                            if ft == 6:
                                by_view[ft, view] = owners
                            placements, owners = [], []
                            if ft == 1:
                                points.extend(dict(o, variant=view) for lib, o in objects if libraries.get(lib) == "SPECIAL")
                            if ft in (1, 4):
                                points.extend(dict(o, variant=view, overview=ft == 4) for lib, o in objects
                                              if libraries.get(lib) == "IEC_symbol" and o["master"] == "1573"
                                              and o["definition"] == "430/1/1")
                            if ft == 4:
                                points.extend(dict(o, variant=view, overview=True) for lib, o in objects
                                              if libraries.get(lib) == "SPECIAL" and o["definition"] == "300/4/5")
                            if ft == 4 and earth is not None:
                                overview.extend(dict(o, variant=view) for lib, o in objects
                                                if libraries.get(lib) == "SPECIAL" and o["master"] == "13")
                            objects, libraries = [], {}
                        elif evidence is not None:
                            if node.tag in ("P11", "P144", "P150", "S40x1201", "S89x5", "S142x5", "S53x5",
                                            "S61x183", "S16x1062"):
                                continue  # Needed when the owning placement closes.
                            if node.tag in ("O17", "O42", "O59", "O130") and drawings is not None:
                                placements.append(edz_native.source_object(node))
                                if node.tag == "O17" and [node.get(f"A{i}") for i in (1381, 1382, 1383)] == ["8", "1", "1"]:
                                    owners.append(node.find("P11").get("P20100_1") if node.find("P11") is not None else None)
                            if node.tag == "ESymLib":
                                libraries[node.get("ID")] = node.get("Name")
                            elif node.tag == "O17" and node.get("A1262") in (
                                    "0", "13", "22", "23", "34", "36", "43", "385", "408", "427", "512", "529", "1573"):
                                props = node.find("P11")
                                attrs = props.attrib if props is not None else {}
                                logic = {}
                                if node.get("A1262") in ("427", "512", "529"):
                                    logic["transfers"] = [(r.get("A161"), r.get("A163"))
                                                          for r in node.findall("S61x183/S16x1062")]
                                objects.append((node.get("A1261"), dict(
                                    **logic, object=node.get("A1"), master=node.get("A1262"),
                                    definition="/".join(node.get("A" + str(i), "") for i in (1381, 1382, 1383)),
                                    plug=attrs.get("P20406") or node.get("A194", ""), owner=attrs.get("P20100_1"),
                                    designation=node.get("A185", ""), description=node.get("A186", ""))))
                        node.clear()
                except ET.ParseError:
                    variants = None
                views[name] = variants
                if drawings is not None and variants:
                    drawings[name] = by_view
                if evidence is not None and variants:
                    evidence[name] = points
                    if earth is not None:
                        earth["overviews"][name] = overview
            else:
                photos[name] = hashlib.sha256(data).hexdigest()
                if tiffs is not None and data.startswith((b"II*\0", b"MM\0*")):
                    tiffs[photos[name]] = data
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
    "PLCISBUSDISTRIBUTOR": "PLC bus distributor flag", "PLCISPOWERSUPPLY": "PLC power supply flag",
    "PINCOUNT": "Pin count", "CONTACTTYPE": "Contact type", "CONNECTIONMETHOD": "Connection method",
    "DESIGN": "Design", "CABLEDESIGNATION": "Cable designation", "CABLETYPE": "Cable type",
    "CABLELENGTH": "Cable length", "CABLEWIRECOUNT": "Core count", "CABLEWIRECROSSSECTION": "Core cross-section",
    "WIRECROSSSECTION_UNIT": "Cross-section unit code", "WIRECROSSSECTION_AND_DIAMETER": "Cross-section and diameter",
    "BENDINGRADIUS": "Bending radius", "OUTERDIAMETER": "Outer diameter", "TRIGGERCURRENT": "Trigger current",
}

PART_LABELS = {
    "PARTTYPE": "EPLAN part type", "CRAFT_ELECTRICAL": "Electrical trade flag",
    "DOES_NOT_NEED_DRILL": "No drilling required flag", "DISASSEMBLE_SELECTIONLEVEL": "Disassembly selection level",
    "PACKAGINGQUANTITY": "Pack quantity", "SUPPLIER": "Supplier", "IDENTTYPE": "Identifier type",
    "IDENTCODE": "Identifier", "CERTIFICATE_CE": "CE flag", "CERTIFICATE_UL": "UL certificate",
    "MOUNTINGSITE": "Mounting site code", "CODELETTER": "Code letter", "REF_TERMINAL_NAME": "Terminal pattern",
    "REF_CONSTRUCTION_NAME": "Construction pattern", "FUNCTIONGROUP": "Function group",
}
# The codes in this catalog, cross-checked against openecraft-parts/productgroups.rs.
# Unknown codes remain in the denominator and receive no credit.
CATEGORIES = {
    "PRODUCTTOPGROUP": (0, {"1": "Electrical engineering"}),
    "PRODUCTGROUP": (1, {"2": "Relays, contactors", "4": "Plugs", "5": "Converters",
                         "20": "Voltage source and generator", "25": "Transmission paths",
                         "26": "PLC", "29": "Cables"}),
    "PRODUCTSUBGROUP": (2, {"1": "General", "2": "Contactors", "16": "Plug accessories",
                            "152": "PLC input card analog", "153": "PLC input card digital",
                            "154": "PLC output card analog", "155": "PLC output card digital",
                            "184": "Prefabricated", "210": "Voltage source", "215": "Male insert",
                            "216": "Female insert"}),
}


def property_result(key, value, material, spec, matched):
    """Assign a single destination. No credit for a raw copy in edzImport."""
    if key in {"PICTUREFILE", "GROUPSYMBOLMACRO", "MACRO"}:
        return "resource"   # scored against the physical resource
    if re.fullmatch(r"EXTERNAL_DOCUMENT_\d+", key):
        number = key.rsplit("_", 1)[1]
        locator = value.splitlines()[0].strip()
        lines = (material.get("description") or "").splitlines()
        return "document" if f"Document {number}: {locator}" in lines else "unmapped"
    if key.startswith(("P_PART_CREATE", "P_PART_LASTCHANGE")) or key in {"UNIQUEID", "EDP_CHECKSUM"}:
        return "provenance"
    if key in IDENTITY or key in MEASURES:
        if matched:
            return "native"
        if key == "PARTNR" and "Source part number: " + value in spec:
            return "label"
    elif key in CATEGORIES:
        level, names = CATEGORIES[key]
        path = material.get("categoryPath", [])
        if value in names and len(path) > level and path[level] == names[value]:
            return "native"
    elif key == "IS_ACCESSORY" and value == "1" and material.get("accessory") is True:
        return "native"
    elif key in ("DESCR2", "DESCR3", "NOTE", "QUANTITYUNIT"):
        text = translation(key, value)["preferred"]
        dest = {"DESCR2": "name2", "DESCR3": "name3", "NOTE": "description", "QUANTITYUNIT": "unit"}[key]
        saved = material.get(dest, "")
        if text and (saved == text or (key == "NOTE" and saved.startswith(text + "\nDocument "))):
            return "native"
        if key == "NOTE" and text:
            lines = [re.split(r"[:：]", line, 1) for line in text.splitlines() if line.strip()]
            if lines and all(len(line) == 2 and (": ".join(s.strip() for s in line) in spec or
                             (line[0].strip() in {"产品系列", "系列", "Series", "Product series"}
                              and material.get("seriesName") == line[1].strip())) for line in lines):
                return "label"
    elif key == "VARIANT" and "Variant: " + value in spec:
        return "label"
    elif matched or (key in PART_LABELS and PART_LABELS[key] + ": " + value in spec):
        return "label"
    return "unmapped"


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
        field = result["fields"][scope + "." + key]
        field["all"] += 1
        # Zero is a real symbol index. Keep the historical counter of nonzero
        # variant values separate from the complete property score.
        if not raw.strip() or (raw.strip() == "0" and key != "SYMBOLNUMBER"):
            counts["blank_or_zero"] += 1
            field["zero" if raw.strip() else "blank"] += 1
            continue
        field["source"] += 1
        field["retained"] += retained
        matched = False
        if key in MEASURES or key in IDENTITY:
            group = "identity" if key in IDENTITY else "measure"
            counts[group] += 1
            matched = matches_property(key, raw, material, attrs, units)
            counts[group + "_match"] += matched
            field["matched"] += matched
        elif scope == "variant" and key != "VARIANT":
            label = VARIANT_LABELS.get(key)
            text = translation(key, raw)["preferred"] if name in TEXT_FIELDS else raw.strip()
            matched = (label is not None and text and f"{label}: {text}" in spec
                       and (not variant or f"Variant: {variant.strip()}" in spec))
            matched = bool(matched)
            if raw.strip() != "0":
                counts["variant_values"] += 1
                counts["variant_retained"] += retained
                counts["variant_in_spec"] += matched
            field["matched"] += matched
            detail["variant_fields"].append(dict(key=key, value=raw, label=label, matched=matched))
        outcome = property_result(key, raw.strip(), material, spec, matched)
        field[outcome] += 1
        counts["property_" + outcome] += 1


def image_hashes(picture, pngs=None):
    hashes = set()
    for view in picture.get("variants", []):
        svg = json.loads(view["content"]).get("symbol", "")
        for mime, payload in re.findall(r"data:image/([^;]+);base64,([A-Za-z0-9+/=]+)", svg):
            data = base64.b64decode(payload, validate=True)
            # Some .jpg members contain TIFF bytes. A byte match alone can
            # otherwise give full credit to an unusable image/jpeg resource.
            if data.startswith((b"II*\0", b"MM\0*")):
                raise ValueError("Embedded TIFF requires conversion to PNG")
            if (mime in {"jpg", "jpeg"} and not data.startswith(b"\xff\xd8\xff")
                    or mime == "png" and not data.startswith(b"\x89PNG\r\n\x1a\n")):
                raise ValueError("Embedded image does not match its MIME type")
            hashes.add(hashlib.sha256(data).hexdigest())
            if pngs is not None and mime == "png":
                pngs.append(data)
    return sorted(hashes)


def same_picture(tiff, png):
    """Check pixels and embedded profile without counting a transcode as byte-identical."""
    from PIL import Image
    with Image.open(BytesIO(tiff), formats=["TIFF"]) as src, Image.open(BytesIO(png), formats=["PNG"]) as dst:
        return (src.n_frames == dst.n_frames == 1 and src.size == dst.size and src.mode == dst.mode
                and src.mode in ("RGB", "RGBA")
                and src.width * src.height <= 16 * 1024**2 and src.getexif().get(274, 1) == 1
                and src.info.get("icc_profile") == dst.info.get("icc_profile") and src.tobytes() == dst.tobytes())


def picture_set(material, pictures):
    """Follow only the native material link. The first image remains the product photo."""
    picture = pictures.get(material.get("pictureRefKey"), {})
    variants = picture.get("variants", [])
    if not variants:
        return {}, {}
    if str(picture["representationType"]) != "11":
        raise ValueError("Expected a material picture resource")
    names, documents = set(), {}
    for i, v in enumerate(variants):
        key = v.get("type")
        if (not key or key != v.get("name") or key in names or (i == 0 and key != "A")
                or str(v.get("representationType")) != "11"):
            raise ValueError("Invalid or ambiguous picture variant")
        names.add(key)
        if i:
            label = v.get("description", "")
            hashes = image_hashes({"variants": [v]})
            if not label or label in documents or len(hashes) != 1:
                raise ValueError("Ambiguous picture document")
            documents[label] = (key, hashes[0])
    return {"variants": variants[:1]}, documents


def macro_content(v, bound):
    content = json.loads(v["content"])
    items = content.get("graphs", [])
    drawing = (content.get("extra") or {}).get("edzGraphic")
    symbols = sum(g.get("type") == "symbol" for g in items)
    result = dict(graphs=len(items), symbols=symbols)
    if drawing is not None:
        if (bound or not items or symbols != drawing.get("symbols", 0) or content.get("wires") or content.get("linkInfos")
                or not all(g.get("svg") or g.get("type") == "symbol" or
                           ((drawing.get("pinlessGroup") or g.get("type") == "group") and g.get("transform")) for g in items)
                or len({g["id"] for g in items}) != len(items)
                or drawing["functionType"] not in (1, 2, 4)
                or v["representationType"] != VIEW_TYPE[drawing["functionType"]]
                or v["type"] != chr(65 + drawing["variantId"])):
            raise ValueError("Invalid EDZ drawing or unexpected electrical content")
        tags = drawing.get("tagFields", [])
        for t in tags:
            if t.get("kind") != "Tag" or not all(math.isfinite(t["pos"][k]) for k in ("x", "y")):
                raise ValueError("Invalid drawing tag coordinates")
        result.update(kind="window" if symbols else "drawing", unresolved=drawing["unresolved"], omitted_fields=drawing["omittedFields"],
                      tag_fields=len(tags), anchors=drawing.get("anchors", []))
    elif symbols:
        result["kind"] = "bound" if bound else "window"
    else:
        result["kind"] = "unclassified"
    return items, result


def resources(article, material, other, index, photos, views, detail):
    counts = detail["counts"]
    ext = other.get("edzImport", {})
    links = list(ext.get("documentPictures", []))
    primary, documents = picture_set(material, index["pictures"])
    detail["document_pictures"] = []
    for key, value in article.items():
        if not re.fullmatch(r"P_ARTICLE_EXTERNAL_DOCUMENT_\d+", key) or not value.strip():
            continue
        locator = value.splitlines()[0].strip()
        if re.match(r"https?://", locator, re.I):
            counts["web_references"] += 1
        elif locator.lower().endswith(".pdf"):
            counts["pdf_references"] += 1
        elif locator.lower().endswith((".jpg", ".jpeg", ".png")):
            counts["document_images"] += 1
            number = key.rsplit("_", 1)[1]
            label = f"Document {number}: {locator}"
            expected = resolve(photos, locator)
            letter, digest = documents.pop(label, ("", None))
            native = bool(expected and digest == expected)
            counts["document_native_match"] += native
            options = [r for r in links if r["number"] == number]
            standalone = False
            if len(options) == 1:
                links.remove(options[0])
                ref = options[0]["refKey"]
                picture = index["pictures"].get(ref, {})
                standalone = bool(expected and ref != material.get("pictureRefKey")
                                  and picture.get("description") == label and image_hashes(picture) == [expected])
            counts["document_standalone_match"] += standalone
            counts["document_image_match"] += native or standalone
            detail["document_pictures"].append(dict(number=number, locator=locator, picture=material.get("pictureRefKey"),
                                                    letter=letter, sha256=expected, native=native, standalone=standalone))
    counts["extra_document_links"] += len(links) + len(documents)
    photo = article.get("P_ARTICLE_PICTUREFILE")
    if photo:
        counts["images"] += 1
        original = resolve(photos, photo)
        tiff = index.get("tiffs", {}).get(original)
        pngs = [] if tiff is not None else None
        hashes = image_hashes(primary, pngs)
        matched = bool(original and hashes == [original])
        counts["originals"] += matched
        detail["picture"] = dict(locator=photo, original=original, saved=hashes, matched=matched)
        if tiff is not None and not matched:
            lossless = len(hashes) == len(pngs) == 1 and same_picture(tiff, pngs[0])
            counts["lossless_png"] += lossless
            detail["picture"]["lossless_png"] = lossless
    macros = {material.get("macroRefKey"), ext.get("windowMacroRefKey")} - {None}
    layout = index["layouts"].get(material.get("layoutRefKey"), {})
    variants = layout.get("variants", [])
    references = [v for v in variants if v.get("description", "").startswith("EDZ reference · ")]
    if references and (variants[0]["type"] != "A" or variants[-len(references):] != references or
                       len(set(v["type"] for v in variants)) != len(variants)):
        raise ValueError("Missing primary panel or duplicate layout letter")
    graphs = []
    present = defaultdict(list)
    for ref in sorted(macros):
        for v in index["macros"].get(ref, {}).get("variants", []):
            items, result = macro_content(v, ref == material.get("macroRefKey"))
            if "anchors" in result:
                ft = next(k for k, name in VIEW_TYPE.items() if name == v["representationType"])
                saved = [c for c in ext.get("emaConnections", []) if c["functionType"] == ft
                         and c["variantId"] == ord(v["type"]) - 65]
                content = json.loads(v["content"])
                drawing = content["extra"]["edzGraphic"]
                if "bindings" in drawing:
                    locators = {article.get("P_ARTICLE_" + k) for k in ("GROUPSYMBOLMACRO", "MACRO")} - {None, ""}
                    key = ft, drawing["variantId"]
                    choices = [s[key] for locator in locators if (s := resolve(index["drawings"], locator)) and key in s]
                    if len(choices) != 1:
                        raise ValueError("Cannot identify native drawing source")
                    result.update(edz_native.verify(content, drawing, choices[0], index["symbols"], saved))
                    if references and result["pinless_group"]:
                        prefix = f"EDZ reference · {v['representationType']} {v['type']} · "
                        ref, = [r for r in references if r["description"].startswith(prefix)]
                        edz_native.verify_reference(ref, items, result["pinless_group"])
                        references.remove(ref)
                        result.update(reference=ref["type"], title=ref["description"][len(prefix):])
                        counts["reference_layouts"] += 1
                    counts["converted_views"] += bool(result["symbols"])
                    counts["converted_symbols"] += result["symbols"]
                    counts["pinless_views"] += result["artwork"]
                    counts["pinless_groups"] += bool(result["pinless_group"])
                    counts["group_shapes"] += result["group_shapes"]
                    counts["resolved_references"] += result["recovered"]
                supplied = result.pop("anchors")
                expected = []
                for c in saved:
                    slots = {(a["source"]["object"], i + 1): (a["source"], slot)
                             for a in c.get("libraryAnchors", []) if a.get("applied")
                             and a["source"]["record"] == "O17" for i, slot in enumerate(a["slots"])}
                    for pin in c.get("pins", []):
                        key = pin.get("object"), pin.get("slot")
                        if key not in slots:
                            continue
                        source, (dx, dy, _) = slots.pop(key)
                        # These direct placements are in the original EMA frame.
                        x, y = (source["placement"][k] for k in ("x", "y"))
                        if abs(pin["pos"]["x"] - x - dx) > 0.001 or abs(pin["pos"]["y"] - y + dy) > 0.001:
                            counts["unconfirmed_offsets"] += 1
                        expected.append({k: pin[k] for k in ("object", "slot", "label", "pos", "description", "unnamed")
                                         if k in pin})
                    counts["unconfirmed_offsets"] += len(slots)
                counts["drawing_anchors"] += len(expected)
                counts["drawing_anchor_match"] += len(expected) if supplied == expected else 0
                counts["extra_anchors"] += max(0, len(supplied) - len(expected))
                result["anchor_count"] = len(supplied)
            if items:
                present[v["representationType"], v["type"]].append(result)
                graphs.extend(items)
    if references:
        raise ValueError("Orphan reference layout")
    for v in layout.get("variants", []):
        if v.get("description", "").startswith("EDZ reference · "):
            continue  # Never use the diagram to fill a missing ft6.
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


# Independent expectations for the nine codes reviewed in Phase 9. Test
# the reopened row itself before looking at any mapper quality annotations.
PLC = {"300/99/0": "PLC 连接点，常规，可变", "300/2/4": "PLC 连接点, PLC卡电源(PE)",
       "300/3/4": "PLC 连接点, PLC电源(PE)"}
CONTACT = {"201/1/6": ("常开触点,断开延时", "SOV", "7"), "202/1/6": ("常闭触点,断开延时", "OOV", "5")}
DESCRIBED = {"1302/2/2": "PE 设备连接点,2 个连接点", "1302/2/3": "N 设备连接点,2 个连接点",
             "1302/2/4": "SH 设备连接点,2 个连接点", "700/99/1": "电压源,可变",
             "801/99/1": "设备盒（源定义 801/99/1）"}
DEVICE_ROLES = {"1302/2/2": "PE 设备连接点", "1302/2/3": "N 设备连接点", "1302/2/4": "SH 设备连接点"}

# Reopen native fields independently of the mapper. The three ordinary contact
# names are ambiguous, so checking for any featureDefinition would be unsafe.
PLUG = {"103/1/1": "插头定义，公插针和母插针", "103/1/2": "插头定义，公插针", "103/1/3": "插头定义，母插针"}
PIN = {"101/2/1": ("103/1/1", "XBS"), "101/2/4": ("103/1/2", "XSD"), "101/2/5": ("103/1/3", "XBD")}
PE_PIN = {"101/2/2": ("103/1/1", "PE公插针和母插针"), "101/2/6": ("103/1/2", "PE公插针，2个连接点"),
          "101/2/7": ("103/1/3", "PE母插针，2个连接点")}


def connector_match(code, header, props, index, row):
    label = props.get("terminalnr", "")
    if (row.get("id") != index + 1 or props.get("connectiondesignation")
            or row.get("isMainFunction") is not (index == 0 and props.get("notallowedasmainfunction") != "1")
            or "linkPointIndex" not in row or row["linkPointIndex"] != (label or None)
            or row.get("linkPointDesc", "") != props.get("connectiondescription", "")
            or row.get("featureDesc", "") != props.get("description", "")
            or any(k in row for k in ("featureId", "symbolId", "symbolLibraryId", "plugLocationAuto"))):
        return
    symbol = row.get("symbolLibraryName"), row.get("symbolName")
    if code in PIN:
        parent, name = PIN[code]
        if (index and header == parent and re.fullmatch("[0-9]+", label)
                and symbol == ("IEC_SYS_Symbol", name) and "featureDefinition" not in row):
            return "contact"
    elif symbol == (None, None):
        if code in PLUG and not index and not label and row.get("featureDefinition") == PLUG[code]:
            return "connector"
        if code in PE_PIN and index and label.upper() == "PE" and PE_PIN[code] == (header, row.get("featureDefinition")):
            return "pe_contact"


SWITCH_PORT = "网络电缆连接点/总线电缆连接点, 开关连接点"
POWER_CODES = {"300/2/7", "300/2/1", "300/3/7"}
POWER_NAMES = {
    "card_minus": "PLC 连接点, PLC卡电源(-)",
    "card_neutral": "PLC 连接点, PLC卡电源(N)",
    "card_dual": "PLC 连接点, PLC卡电源(未定义)",
    "card_unspecified": "PLC 连接点, PLC卡电源(未定义)",
    "supply_minus": "PLC 连接点, PLC电源(-)",
}


def power_match(code, plug, pin, desc, row, approx, terminals):
    """Verify the observed signal pairs independently of the mapper and of idx1."""
    if (not pin or re.search(r"[;\s¶]", plug + pin) or re.fullmatch(r"\.+", pin)
            or re.fullmatch(r"\.+", plug) or len(terminals[plug, pin]) != 1):
        return
    kind = None
    if code == "300/2/1" and re.fullmatch(r"n\.c\.|R[0-9]+_(in|out)", desc or ""):
        kind = "card_unspecified"
    elif code in ("300/2/7", "300/3/7") and re.fullmatch(r"0 ?V(_P[0-9]+| GND)?", desc or ""):
        kind = "card_minus" if code == "300/2/7" else "supply_minus"
    elif plug and pin == "2":
        mates = terminals.get((plug, "1"), [])
        if len(mates) == 1:
            kind = {
                ("300/2/7", "N", ("300/2/5", "L")): "card_neutral",
                ("300/2/7", "N/-", ("300/2/5", "L/+")): "card_dual",
                ("300/3/7", "DI-", ("300/1/2", "DI+")): "supply_minus",
            }.get((code, desc, mates[0]))
    dual = kind == "card_dual"
    if (kind and row.get("featureDefinition") == POWER_NAMES[kind] and row.get("isMainFunction") is False
            and row.get("linkPointIndex") == (plug + "." + pin if plug else pin)
            and row.get("plugLocationAuto") == (plug or None) and row.get("linkPointDesc") == desc
            and (row.get("featureDesc") or "").partition(" · ")[0] == ("源信号 N/-，请核对中性线或负极" if dual else "")
            and (row["id"] in approx) == dual
            and not any(k in row for k in ("featureId", "symbolId", "symbolLibraryId", "symbolName",
                                           "symbolLibraryName", "potentialType"))):
        return kind


def cable_match(code, index, props, row, article):
    """Verify native cable fields from the XML. A core is not a plug-qualified pin."""
    if (row.get("id") != index + 1 or "linkPointIndex" not in row or row["linkPointIndex"] is not None
            or row.get("isMainFunction") is not (index == 0 and props.get("notallowedasmainfunction") != "1")
            or row.get("symbolLibraryName") != "SPECIAL"
            or row.get("featureDesc", "") != props.get("description", "")
            or row.get("linkPointDesc", "") != props.get("connectiondescription", "")
            or any(k in row for k in ("plugLocationAuto", "featureId", "symbolId", "symbolLibraryId"))):
        return
    designation = props.get("connectiondesignation", "")
    size = props.get("terminalnr", "")
    if not index:
        if (code == "400/1/1" and not designation and not size
                and row.get("featureDefinition") == "电缆定义" and row.get("symbolName") == "CABDL"
                and not any(k in row for k in ("cableColor", "cabDiameter", "cabUnit"))):
            return "cable_definition"
        return
    if (code != "4/1/4" or row.get("featureDefinition") != "芯线/导线" or row.get("symbolName") != "CDP"
            or not re.fullmatch("[a-zA-Z0-9]+", designation) or row.get("cableColor") != designation
            or size != article.get("P_ARTICLE_CABLEWIRECROSSSECTION", "").strip()):
        return
    unit = article.get("P_ARTICLE_WIRECROSSSECTION_UNIT", "").strip()
    if size:
        spec = re.search(r"\b(\d+)[Gx](\d+(?:[.,]\d+)?)\s*mm²", article.get("P_ARTICLE_CABLEDESIGNATION", ""), re.I)
        if (not spec or spec.groups() != (article["P_ARTICLE_CABLEWIRECOUNT"].strip(), size)
                or float(size.replace(",", ".")) <= 0 or unit != "1"
                or row.get("cabDiameter") != size or row.get("cabUnit") != "mm²"):
            return
    elif unit not in ("", "0") or "cabDiameter" in row or "cabUnit" in row:
        return
    return "cable_core"


def switch_match(row, plug, designation, description):
    # A switch socket is one port even for a range or a list of signal names.
    if (not plug or re.search(r"[;¶\r\n]", plug + designation)
            or re.fullmatch(r"\.+", plug) or re.fullmatch(r"\.+", designation)):
        return False
    pin = plug + "." + designation if designation else None
    return (row.get("featureDefinition") == SWITCH_PORT and row.get("isMainFunction") is False
            and row.get("plugLocationAuto") == plug and "linkPointIndex" in row and row["linkPointIndex"] == pin
            and row.get("linkPointDesc", "") == (description or "")
            and not any(k in row for k in ("featureId", "symbolId", "symbolLibraryId", "symbolName", "symbolLibraryName")))


def connection_evidence(code, props, row, objects, terminals, approx):
    """Compare XML, the reopened material row and its independent drawing evidence."""
    plug = props.get("terminalnr", "")
    raw = props.get("connectiondesignation", "")
    desc = props.get("connectiondescription", "")
    slots = re.split(r"\r?\n|¶", raw)
    if (not row or not raw or row.get("isMainFunction") is not False
            or row.get("plugLocationAuto") != (plug or None) or row.get("linkPointDesc", "") != desc
            or row.get("linkPointIndex") != " ".join(plug + "." + s if plug else s for s in slots)
            or any(k in row for k in ("featureId", "symbolId", "symbolLibraryId", "potentialType"))):
        return
    leaf = symbol = note = None
    label, signal = ";".join(slots), re.sub(r"\r?\n|¶", ";", desc)
    if code == "430/1/1":
        if plug or len(slots) != 1 or not re.fullmatch(r"WLAN \d+(\.\d+)?", desc):
            return
        kind, masters = "antenna", {"1573"}
        symbol = ("IEC_SYS_Symbol", "ANT")
        label += ";"
        signal += ";"
    elif code == "1302/99/1":
        if plug or len(slots) not in (2, 4) or len(set(slots)) != len(slots) or not all(slots):
            return
        kind = "variable_device"
        note = f"设备连接点，可变（{len(slots)} 个连接点）"
        if len(slots) == 2 and row.get("symbolName"):
            symbol, masters = ("SPECIAL", "DCP2"), {"427", "512"}
        else:
            leaf, masters = "设备连接点，常规", ({"529"} if len(slots) == 4 else {"427", "512"})
        if not desc:
            signal = ";" * (len(slots) - 1)
    elif code == "1302/1/2" and plug and raw.isdecimal() and desc == "PE":
        leaf, kind, masters = "PE 设备连接点", "numbered_pe", {"408"}
    elif code == "300/2/5":
        masters = {"34"}
        if desc == "L/+" and raw == "1" and plug and terminals.get((plug, "2")) == [("300/2/7", "N/-")]:
            kind, leaf = "card_dual_line", POWER_NAMES["card_dual"]
            note = "源信号 L/+，请核对相线或正极"
        elif re.fullmatch(r"(L[12] )?24 ?V(_P[0-9]+|\*)?|\+", desc):
            kind, leaf = "card_plus", "PLC 连接点, PLC卡电源(+)"
        else:
            return
    else:
        return
    saved_note = row.get("featureDesc")
    if kind == "card_dual_line" and saved_note:
        saved_note = saved_note.partition(" · ")[0]
    if (row.get("featureDefinition") != leaf or saved_note != note
            or (row.get("symbolLibraryName"), row.get("symbolName")) != (symbol or (None, None))
            or (row["id"] in approx) != (kind == "card_dual_line")):
        return
    for overview in ([False, True] if kind == "antenna" else [False]):
        hits = [o for o in objects if bool(o.get("overview")) == overview and o["master"] in masters
                and (kind != "variable_device" or o["variant"] == 0)
                and o["definition"] == code and o["plug"] == plug and o["designation"] == label
                and o["description"] == signal]
        if len(hits) == 1 and hits[0]["object"]:
            return kind, hits[0]


def function_evidence(code, template, row, pin, plug, desc, part, objects):
    raw = next((v for k, v in template.attrib.items() if k.lower() == "connectiondesignation"), "")
    labels = [s.strip() for s in re.split(r"\r?\n|¶", raw)]
    plug_only = code == "300/99/0" and bool(plug) and not raw
    if (not row or "featureId" in row or row.get("linkPointIndex") != (None if plug_only else pin or None)
            or (row.get("plugLocationAuto") or "") != plug or desc and row.get("linkPointDesc") != desc):
        return
    symbol = row.get("symbolLibraryName"), row.get("symbolName")
    leaf = row.get("featureDefinition")
    if code in CONTACT:
        name, target, suffix = CONTACT[code]
        if (leaf == name and symbol == ("IEC_SYS_Symbol", target) and len(labels) == 2
                and re.fullmatch(r"\d+" + suffix, labels[0]) and str(int(labels[0]) + 1) == labels[1]):
            return dict(pair=labels)
        return
    box = code in ("700/99/1", "801/99/1")
    if row.get("isMainFunction") is not box:
        return
    if code in PLC:
        if leaf != PLC[code] or symbol != (None, None):
            return
        masters = {"43"} if len(labels) == 2 else {"13"}
        if plug_only:
            masters = {"385"}
        elif code == "300/99/0" and plug and len(labels) == 1:
            masters.add("23")
        elif code == "300/2/4" and desc == "PE":
            masters.add("34")
    elif box and leaf:
        if (leaf != ("电压源" if code == "700/99/1" else "箱柜系统") or symbol != (None, None)
                or row.get("featureDesc") != DESCRIBED[code]):
            return
        masters = {"0"}
    elif code in DEVICE_ROLES and leaf:
        if leaf != DEVICE_ROLES[code] or symbol != (None, None) or row.get("featureDesc") != DESCRIBED[code]:
            return
        masters = {"22"}
    else:
        if leaf or row.get("featureDesc") != DESCRIBED[code] or symbol != ("SPECIAL", "DC" if box else "DCP2"):
            return
        masters = {"0" if box else "22"}
    candidates = [o for o in objects if not o.get("overview") and o["master"] in masters and o["plug"] == plug
                  and o["designation"].partition(";")[0] == labels[0]
                  and (code != "300/99/0" or o["variant"] == 0)]
    if len(candidates) != 1 or candidates[0]["definition"] != code:
        return
    o = candidates[0]
    if box:
        if pin or o["owner"] != part or o["designation"].strip(";") or o["description"].strip(";"):
            return
    else:
        if o["master"] == "22" and len(labels) == 1:
            labels *= 2
        if o["master"] == "23":
            labels.append("")
            desc = (desc or "") + ";"
        if o["designation"] != ";".join(labels):
            return
        if code in PLC and o["description"] != re.sub(r"\r?\n|¶", ";", desc or ""):
            return
    return o


def expected_detail(template, i, code, row, proof):
    result = dict(templateIndex=i, rowId=row["id"], code=code,
                  multiline=dict(variantId=proof["variant"], object=proof["object"]))
    if code in ("700/99/1", "801/99/1"):
        return dict(result, kind="voltageSource" if code == "700/99/1" else "deviceBox",
                    connectionCount="variable", designations=[])
    if code == "1302/99/1":
        raw = next(v for k, v in template.attrib.items() if k.lower() == "connectiondesignation")
        slots = re.split(r"\r?\n|¶", raw)
        return dict(result, kind="variableDevicePoint", connectionCount=len(slots), designations=slots)
    if code in DESCRIBED:
        roles = {"1302/2/2": "PE", "1302/2/3": "N", "1302/2/4": "SH"}
        # Keep the distinction between one line, an explicit empty end and two equal lines.
        raw = next(v for k, v in template.attrib.items() if k.lower() == "connectiondesignation")
        slots = [s.strip() or None for s in re.split(r"\r?\n|¶", raw)]
        return dict(result, kind="devicePoint", role=roles[code], connectionCount=2, designations=slots)
    return dict(result, kind="plcPower", declaredRole="PE", signal="FE", reviewRequired=True)


def device_geometry(index, ext, proof, leaf):
    """The role must resolve by name, with both ends in native ADS geometry."""
    window = index["macros"][ext["windowMacroRefKey"]]
    variant, = [v for v in window["variants"] if v["representationType"] == "Multi-line"
                and v["type"] == chr(65 + proof["variant"])]
    content = json.loads(variant["content"])
    drawing = content.get("extra", {}).get("edzGraphic")
    labels = proof["designation"].split(";")
    if drawing:
        binding, = [b for b in drawing["bindings"] if b["object"] == proof["object"]]
        graph, = [g for g in content["graphs"] if g["id"] == binding["graphId"]]
        if (binding["role"] != "contact" or graph["symbolInfo"]["symbolName"] != "DCP2"
                or graph["attributeRecord"]["3003"] != "¶".join(labels)):
            raise ValueError("Missing placed two-ended contact")
        return dict(graphId=graph["id"])
    record, = [r for r in ext["emaConnections"] if r["functionType"] == 1 and r["variantId"] == proof["variant"]]
    a, b = [i for i, pin in enumerate(record["pins"]) if pin["object"] == proof["object"]]
    fold, = [p for p in record["foldedPins"] if p["pin"] == b]
    graph, = [g for g in content["graphs"] if g["id"] == fold["graphId"]]
    symbol, = [s for s in index["symbols"].values() if s["folderPath"] == window["folderPath"]
               and s["name"] == window["name"].removesuffix("_窗口宏") + "_符号"]
    variant, = [v for v in symbol["variants"] if v["name"] == "A"]
    pins = json.loads(variant["content"])["pins"]
    if (b != a + 1 or graph["symbolInfo"]["symbolName"] != "DCP" or graph["fields"]["featureDefinition"] != leaf
            or graph["attributeRecord"]["3003"] != labels[0] or not fold["marker"]
            or [pins[i]["id"] for i in (a, b)] != [a+1, b+1]
            or [pins[i]["index"] for i in (a, b)] != [labels[0], labels[1] or labels[0]]
            or pins[a]["offset"] == pins[b]["offset"]):
        raise ValueError("Missing folded two-ended contact")
    return dict(graphId=graph["id"], symbolRefKey=symbol["refKey"], variant="A", pins=[a+1, b+1])


def library_symbol(index, ext):
    window = index["macros"][ext["windowMacroRefKey"]]
    symbol, = [s for s in index["symbols"].values() if s["folderPath"] == window["folderPath"]
               and s["name"] == window["name"].removesuffix("_窗口宏") + "_符号"]
    return symbol


def check_feature_path(index, path):
    matches = [f["featurePath"] for f in index["features"].values() if f["name"] == path[-1]]
    if matches != [path]:
        raise ValueError("Missing or ambiguous native function path")


def transfer_pins(variant, proof):
    """Compare A161/A163 on this one source object to absolute ADS pin IDs."""
    pins = json.loads(variant["content"])["pins"]
    labels = proof["designation"].split(";")
    ids = []
    for label in labels:
        p, = [p for p in pins if p["index"] == label]
        ids.append(p["id"])
    logic = proof["transfers"]
    slots = {str(i + 1) for i in range(len(ids))}
    if len(logic) != len(ids) or set(dict(logic)) != slots or len(set(ids)) != len(ids):
        raise ValueError("Variable contact slots")
    for slot, raw in logic:
        refs = raw.split(",")
        p, = [p for p in pins if p["id"] == ids[int(slot) - 1]]
        if (len(refs) != len(ids) - 1 or set(refs) != slots - {slot}
                or p.get("transfer") != [str(ids[int(t) - 1]) for t in refs]):
            raise ValueError("Variable contact transfer")
    return ids


def variable_geometry(index, ext, proof, views, objects):
    check_feature_path(index, ["电气工程", "电气工程的特殊功能", "设备连接点", "设备连接点", "设备连接点，常规"])
    symbol = library_symbol(index, ext)
    results = []
    for obj in objects:
        if obj["definition"] != "1302/99/1" or obj["designation"] != proof["designation"] or obj["plug"]:
            continue
        view, = [v for v in views if v["source"] == "1/" + str(obj["variant"])]
        group = view["point_groups"][obj["object"]]
        variant, = [v for v in symbol["variants"] if v["type"] == chr(65 + obj["variant"])]
        ids = transfer_pins(variant, obj)
        if len(group["children"]) != len(ids) or obj["description"] != proof["description"]:
            raise ValueError("Variable contact members")
        results.append(dict(graphId=group["group"], symbolRefKey=symbol["refKey"], variant=variant["type"], pins=ids))
    primary, = [g for g in results if g["variant"] == "A"]
    return primary, len(results)


def frame_geometry(index, ext, proof):
    if proof["definition"] == "700/99/1":
        check_feature_path(index, ["电气工程", "电压源和发电机", "电压源"])
    window = index["macros"][ext["windowMacroRefKey"]]
    variant, = [v for v in window["variants"] if v["representationType"] == "Multi-line"
                and v["type"] == chr(65 + proof["variant"])]
    content = json.loads(variant["content"])
    binding, = [b for b in content["extra"]["edzGraphic"]["bindings"] if b["object"] == proof["object"]]
    graphs = content["graphs"]
    frame, = [g for g in graphs if g["id"] == binding["graphId"]]
    members = [g for g in graphs if g.get("boxGraph") == frame["id"]]
    if (binding["role"] != "frame" or frame["symbolInfo"]["symbolName"] != "DC" or
            not frame["fields"]["mainFunction"] or not any(g["symbolInfo"]["symbolName"] == "DCP" for g in members)
            or frame["fields"]["markLetter"] != ("G" if proof["definition"] == "700/99/1" else "A")):
        raise ValueError("Variable frame or member")
    return dict(graphId=frame["id"])


def verify_housing(index, article, detail, rows, ext, proof):
    check_feature_path(index, ["机械", "箱柜系统"])
    model = article["P_ARTICLE_TYPENR"].lower()
    names = article["P_ARTICLE_DESCR1"].lower().split(";")
    views = {m["source"] for m in detail["matched_views"] if m["kind"] == "layout"}
    paths = {article.get("P_ARTICLE_" + k) for k in ("GROUPSYMBOLMACRO", "MACRO")} - {None, ""}
    source, = [s for locator in paths if (s := resolve(index["drawings"], locator)) and (6, 0) in s]
    if (not model or "en_us@housing " + model not in names or "de_de@gehäuse " + model not in names or
            "en_us@" + model + " chassis for " not in article["P_ARTICLE_NOTE"].lower() or
            not {"6/0", "6/1"} <= views or any(source[6, i] != [detail["part"]] for i in (0, 1))):
        raise ValueError("Missing chassis or panel ownership evidence")
    geometry = frame_geometry(index, ext, proof)
    window = index["macros"][ext["windowMacroRefKey"]]
    variant, = [v for v in window["variants"] if v["representationType"] == "Multi-line"
                and v["type"] == chr(65 + proof["variant"])]
    members = [g for g in json.loads(variant["content"])["graphs"] if g.get("boxGraph") == geometry["graphId"]
               and g.get("symbolInfo", {}).get("symbolName") == "DCP"]
    groups = [d for d in ext["functionDetails"] if d["kind"] == "variableDevicePoint" and
              d["multiline"]["variantId"] == proof["variant"] and len(d["geometry"]["pins"]) == 4]
    if (len(members) != 12 or sorted(rows[g["rowId"]]["linkPointDesc"] for g in groups)
            != ["\n".join([s]*4) for s in ("L", "N", "PE")]):
        raise ValueError("Missing electrical members of the chassis")
    return geometry


def power_graph(index, ext, row, proof):
    macro = index["macros"][ext["windowMacroRefKey"]]
    variant, = [v for v in macro["variants"] if v["representationType"] == "Multi-line"
                and v["type"] == chr(65 + proof["variant"])]
    content = json.loads(variant["content"])
    plug = row.get("plugLocationAuto")
    matches = []
    for g in content["graphs"]:
        a = g.get("attributeRecord", {})
        if (g.get("symbolInfo", {}).get("symbolName") == "PLCCP" and a.get("3004") == row["linkPointDesc"]
                and a.get("3316") == a.get("3301") == plug and g["param"]["plugLocationAuto"] == plug
                and (plug + "." if plug else "") + a["3003"] == row["linkPointIndex"]):
            matches.append(g)
    if not matches or "3007" not in matches[0]["attributeRecord"]:
        return  # Legacy packages have no review text on the placement.
    g, = matches
    bindings = content.get("extra", {}).get("edzGraphic", {}).get("bindings")
    if (g["attributeRecord"]["3007"] != row["featureDesc"] or g["fields"]["featureDefinition"] != row["featureDefinition"]
            or g["symbolInfo"]["symbolLibraryName"] != "SPECIAL" or bindings is not None and
            [b["graphId"] for b in bindings if b["object"] == proof["object"] and b["role"] == "contact"] != [g["id"]]):
        raise ValueError("Power placement disagrees with feature or source")
    return variant["type"] + "/" + g["id"]


def signal_pin(index, ext, row):
    # Standalone symbols can have sparse letters. Require a single qualified
    # label and signal across the material's variants, including both editors.
    hits = []
    for variant in library_symbol(index, ext)["variants"]:
        data = json.loads(variant["content"])
        for p in data["pins"]:
            if p["index"] != row["linkPointIndex"] or p["desc"] != row["linkPointDesc"]:
                continue
            shape, = [s for s in json.loads(variant["shapes"])["shapes"]
                      if s["type"] == "pin" and s["pinId"] == p["id"]]
            text, = [t for t in data["pinTexts"] if t["type"] == "desc" and t["pinId"] == p["id"]]
            if shape["index"] != p["index"] or shape["desc"] != p["desc"] or text["value"] != p["desc"]:
                raise ValueError("Inconsistent library signal")
            hits.append(f'{variant["type"]}/{p["id"]}')
    if len(hits) > 1:
        raise ValueError("Ambiguous library signal")
    # Legacy packages may only carry the signal in the material. The
    # pinless-review audit requires every one of the 26 library matches.
    return hits[0] if hits else None


def check_supply_pairs(ext, matches, rows, objects):
    pairs = []
    for line in matches:
        if line["kind"] != "card_dual_line":
            continue
        plug = line["plug"]
        neutral, = [m for m in matches if m["kind"] == "card_dual" and m["plug"] == plug]
        points, variants = [], set()
        for m, ac, dc in [(line, "L", "+"), (neutral, "N", "-")]:
            obj, = [o for o in objects if not o.get("overview") and o["plug"] == plug and o["master"] == "34"
                    and o["designation"] == m["designation"] and o["description"] == ac + "/" + dc
                    and o["definition"] == m["definition"]]
            variants.add(obj["variant"])
            points.append(dict(rowId=m["row"], templateIndex=m["index"], object=obj["object"], ac=ac, dc=dc))
            if rows[m["row"]]["featureDesc"].partition(" · ")[2] != f"{plug}.1 / {plug}.2（AC L/N，DC +/-）":
                raise ValueError("Missing AC/DC pair on material")
        if len(variants) != 1 or points[0]["object"] == points[1]["object"]:
            raise ValueError("Inconsistent supply objects")
        pairs.append(dict(plug=plug, variantId=variants.pop(), points=points))
    if pairs != ext.get("supplyPairs", []):
        raise ValueError("Supply pair mismatch")
    return len(pairs)


def functions(templates, other, boxes, detail, objects, article=None, index=None):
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
    quality_rows = {"describedRowIds": [], "signalConflictRowIds": []}
    details = Counter(json.dumps(d, sort_keys=True) for d in ext.get("functionDetails", []))
    geometry_rows = {d["rowId"] for d in ext.get("functionDetails", []) if d.get("geometry")}
    # Use the index only as a locator. Verify the actual native fields below.
    indexed = "templateRows" in ext
    references, used = {}, set()
    for link in ext.get("templateRows", []):
        i, rid = link["templateIndex"], link["rowId"]
        if i in references or rid in used or i not in range(len(templates)) or rid not in by_id:
            raise ValueError("Invalid or reused template/row reference")
        references[i] = by_id[rid]
        used.add(rid)
    header = None
    switch_ids = []
    power_ids = []
    terminals = defaultdict(list)
    records = []
    for t in templates:
        attrs = {k.lower(): v.strip() for k, v in t.attrib.items()}
        code = "/".join(attrs.get("functiondef" + k, "?") for k in ("category", "group", "id"))
        records.append((t, attrs, code))
        terminals[attrs.get("terminalnr", ""), attrs.get("connectiondesignation", "")].append(
            (code, attrs.get("connectiondescription")))
    positions = Counter(t.get("pos", "").strip() for t in templates)
    wire_count = (article or {}).get("P_ARTICLE_CABLEWIRECOUNT", "").strip()
    for i, (template, props, definition) in enumerate(records):
        if i == 0:
            header = definition
        counts["templates"] += 1
        raw = props.get("connectiondesignation", "")
        labels = [s.strip() for s in re.split(r"[\n¶]", raw) if s.strip()]
        cable = definition in ("400/1/1", "4/1/4")
        plug = "" if cable else props.get("terminalnr", "")
        if plug:
            labels = [plug + "." + s for s in labels] or [plug]
        pin = " ".join(labels)
        counts["slots"] += len(labels)
        row = references.get(i, {})
        for k, label in (("plcbussystem", "EPLAN bus system"), ("plcbusinterface", "Bus interface")):
            if props.get(k) and props[k] != "0":
                counts[k] += 1
                counts[k + "_match"] += label + ": " + props[k] in (row.get("featureDesc") or "").split(" · ")
        if not indexed and pin and by_pin[pin]:  # Phase 4/5 files
            row = by_pin[pin].pop(0)
        status, kind, slots = "unmatched", None, 0
        box = {"1303/1/1": "DC", "301/1/1": "PLCC"}.get(definition)
        symbol = row.get("symbolName") if row.get("symbolLibraryName") == "SPECIAL" else None
        dual = definition == "1302/2/1" and symbol == "DCP2"
        leaf = row.get("featureDefinition")
        desc = props.get("connectiondescription")
        desc_ok = not desc or desc == (row.get("linkPointDesc") or "").strip()
        proof = None
        if cable:
            counts["cable_templates"] += 1
            if (header == "400/1/1" and len(templates) > 1 and wire_count == str(len(templates) - 1)
                    and props.get("pos") and positions[props["pos"]] == 1 and i in references
                    and i < len(by_id) and other["features"][i] is row and row["id"] not in approx):
                kind = cable_match(definition, i, props, row, article)
            if kind:
                counts[kind] += 1
                counts["cable_match"] += 1
                if kind == "cable_core":
                    slots = 1
                    counts["slots_cable"] += 1
                    counts["cable_sized" if "cabDiameter" in row else "cable_unsized"] += 1
                    proof = dict(color=row["cableColor"], size=row.get("cabDiameter"), unit=row.get("cabUnit"))
        elif (definition in ("430/1/1", "1302/99/1")
              or (definition == "1302/1/2" and plug and raw.isdecimal() and desc == "PE")
              or (definition == "300/2/5" and desc and re.match(r"^(?:24 ?V|L[12] 24V|L/\+|\+$)", desc))):
            counts["connection_templates"] += 1
            verified = connection_evidence(definition, props, row, objects, terminals, approx)
            if (verified and i in references and props.get("pos") and positions[props["pos"]] == 1
                    and len(props) == len(template.attrib) and len(terminals[plug, raw]) == 1
                    and len(by_pin[pin]) == 1):
                kind, proof = verified
                power_ids.append(row["id"])
                counts["connection_match"] += 1
                counts[kind] += 1
                counts["antenna_overview"] += int(kind == "antenna" and proof.get("overview", False))
                slots = len(labels)
                counts["slots_label"] += slots
                counts["slots_desc"] += slots
                if kind == "antenna":
                    symbol = row["symbolName"]
        elif definition in POWER_CODES:
            counts["power_templates"] += 1
            hits = [o for o in objects if not o.get("overview") and o["master"] == "34"
                    and o["definition"] == definition and o["plug"] == plug and o["designation"] == raw
                    and o["description"] == desc]
            proof = dict(multiline=hits[0]["object"] if len(hits) == 1 else None, idx1=props.get("idx1"))
            if len(hits) == 1:
                proof.update(variant=hits[0]["variant"], object=hits[0]["object"])
            counts["power_multiline"] += int(bool(proof["multiline"]))
            if (i in references and props.get("pos") and positions[props["pos"]] == 1
                    and len(props) == len(template.attrib) and len(by_pin[pin]) == 1):
                kind = power_match(definition, plug, raw, desc, row, approx, terminals)
            if kind:
                power_ids.append(row["id"])
                counts["power_match"] += 1
                counts[kind] += 1
                counts["slots_label"] += 1
                counts["slots_desc"] += 1
                slots = 1
        elif definition == "300/4/5":
            counts["switch_templates"] += 1
            # Drawings may omit or contradict the part designation. Report
            # agreement separately, never promote a drawing to a source pin.
            proof = {"plcbussystem": props.get("plcbussystem")}
            for view in ("multiline", "overview"):
                hits = [o for o in objects if bool(o.get("overview")) == (view == "overview")
                        and o["definition"] == definition and o["plug"] == plug and o["designation"] == raw
                        and o["description"] == (desc or "")]
                proof[view] = hits[0]["object"] if len(hits) == 1 else None
                counts["switch_" + view] += int(bool(proof[view]))
            if (indexed and props.get("pos") and positions[props["pos"]] == 1
                    and switch_match(row, plug, raw, desc) and row["id"] not in approx):
                switch_ids.append(row["id"])
                kind, slots = "switch_port", 1
                counts["switch_match"] += 1
                counts["switch_numbered" if raw else "switch_plug_only"] += 1
                counts["slots_label" if raw else "slots_plug"] += 1
                counts["slots_desc"] += 1
        elif definition in PLUG or definition in PIN or definition in PE_PIN:
            counts["connector_templates"] += 1
            if indexed and i < len(by_id) and other["features"][i] is row:
                kind = connector_match(definition, header, props, i, row)
            if kind:
                slots = len(labels)
                counts["connector_match"] += 1
                counts[kind] += 1
                counts["contact_descriptions"] += int(bool(props.get("description")))
                counts["slots_label"] += slots
                counts["slots_desc"] += slots
                symbol = row.get("symbolName")
        elif plug and raw in ("", "."):
            expected = {"300/4/1": "网络电缆连接点/总线电缆连接点, 常规", "1302/1/1": "设备连接点，常规",
                        "300/99/0": PLC["300/99/0"]}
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
        geometry = None
        copies = 0
        if kind == "variable_device" and leaf and row["id"] not in ext.get("describedRowIds", []):
            geometry, copies = variable_geometry(index, ext, proof, detail["matched_views"], objects)
            counts["variable_groups"] += copies
            counts["transfer_targets"] += copies * slots * (slots - 1)
        elif kind == "variable_device":
            status = "described"
            quality_rows["describedRowIds"].append(row["id"])
        elif definition in PLC or definition in CONTACT or definition in DESCRIBED:
            proof = function_evidence(definition, template, row, pin, plug, desc, detail["part"], objects)
            if proof:
                if definition in DEVICE_ROLES and leaf:
                    geometry = device_geometry(index, ext, proof, leaf)
                    counts["typed_points"] += 1
                elif definition == "700/99/1" and leaf:
                    geometry = frame_geometry(index, ext, proof)
                    kind, status = "voltage_source", "candidate"
                    counts["voltage_sources"] += 1
                elif definition == "801/99/1" and leaf:
                    geometry = verify_housing(index, article, detail, by_id, ext, proof)
                    kind, status = "device_box", "candidate"
                    counts["housing_roles"] += 1
                elif definition in DESCRIBED:
                    if definition == "801/99/1" and row["id"] in geometry_rows:
                        geometry = frame_geometry(index, ext, proof)
                    status = "described"
                    kind = {"700/99/1": "voltage_source", "801/99/1": "device_box"}.get(definition, "numbered")
                    quality_rows["describedRowIds"].append(row["id"])
                elif definition in ("300/2/4", "300/3/4") and desc == "FE":
                    status = "signal_conflict"
                    quality_rows["signalConflictRowIds"].append(row["id"])
                else:
                    counts["verified_leaf"] += 1
                if row["id"] in approx:
                    counts["quality_mismatch"] += 1
            elif status != "approx":
                status = "unmatched"
        if status in ("described", "signal_conflict") or geometry:
            expected = expected_detail(template, i, definition, row, proof)
            if geometry:
                expected["geometry"] = geometry
            counts["detail_expected"] += 1
            # JSON comparison also distinguishes true from 1 and false from 0.
            key = json.dumps(expected, sort_keys=True)
            if details[key]:
                details[key] -= 1
                counts["detail_match"] += 1
            if status == "signal_conflict" and row.get("featureDesc") not in (
                    "源定义 PE，信号 FE，请核对接地用途", f"源定义 PE，信号 FE，请核对接地用途 · {pin}（{definition}）"):
                counts["missing_review_warning"] += 1
        signal = placement = None
        if index and ext.get("windowMacroRefKey") and (status == "signal_conflict" or kind in ("card_dual", "card_dual_line")):
            signal = signal_pin(index, ext, row)
            if proof and "variant" in proof:
                placement = power_graph(index, ext, row, proof)
                counts["power_placements"] += bool(placement)
            counts["review_signals"] += bool(signal)
        counts["slots_native"] += slots
        counts[status] += 1
        detail["definitions"][definition][status] += 1
        matches.append(dict(index=i, position=props.get("pos"), definition=definition, status=status,
                            kind=kind, row=row.get("id"), plug=plug, designation=raw, description=desc,
                            target=leaf or symbol, symbol=row.get("symbolName"), role=row.get("featureDesc"),
                            evidence=proof, geometry=geometry, copies=copies, signal_pin=signal, placement=placement,
                            slots=len(labels), matched=slots))
    if "supplyPairs" in ext or any("（AC " in (r.get("featureDesc") or "") for r in by_id.values()):
        counts["supply_pairs"] += check_supply_pairs(ext, matches, by_id, objects)
    saved_ports = [r["id"] for r in other.get("features", []) if r.get("featureDefinition") == SWITCH_PORT]
    if saved_ports != switch_ids or switch_ids != sorted(switch_ids):
        counts["switch_mismatch"] += 1
    if power_ids:
        # Include other families in the position check. Even the sole
        # power point on a part must retain its place in the saved list.
        order = list(by_id)
        if power_ids != sorted(power_ids) or any(
                rid not in range(1, len(order) + 1) or order[rid - 1] != rid for rid in power_ids):
            counts["power_mismatch"] += 1
    counts["unexpected_details"] += sum(details.values())
    for key, ids in quality_rows.items():
        if sorted(ext.get(key, [])) != sorted(ids):
            counts["quality_mismatch"] += 1
    # Older inputs may have usable approximate rows but no template index
    # (e.g. F02). Still require a real, non-repeated material row ID.
    if approx - (used if indexed else by_id.keys()) or len(approx) != len(ext.get("approximateRowIds", [])):
        counts["quality_mismatch"] += 1


TEXT_FIELDS = {"P_ARTICLE_" + name for name in (
    "DESCR1", "DESCR2", "DESCR3", "NOTE", "QUANTITYUNIT", "CONNECTIONCROSSSECTION",
    "CONNECTIONMETHOD", "CONTACTTYPE", "DESIGN", "CABLEDESIGNATION")}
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
    if row.tag.lower() == "attributeposition":
        value = translation("P_ARTICLE_ATTRIBUTE_VALUE", attrs.get("P_ARTICLE_ATTRIBUTE_VALUE", ""))["preferred"]
        if attrs.get("pos") and value:
            return "Attribute " + attrs["pos"] + ": " + value
        return None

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


def catalog(part, variant, src, material, definitions, detail, first=True):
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
        nested = [node for node in xml if node.tag.lower() in ("userproperty", "freeproperty", "attributeposition")]
        counts["extra_properties"] += max(len(rows) - len(nested), 0)
        for i, row in enumerate(nested):
            item = rows[i] if i < len(rows) else {}
            localized = translated(row.attrib, {DATA + "DESCRIPTION", DATA + "NEWVALUE", DATA + "VALUE",
                                                  "P_ARTICLE_ATTRIBUTE_VALUE"})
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
                # A shared part property must appear on every sibling, but
                # contributes only once in the source property inventory.
                if first or scope == "variant":
                    counts["distinct_values"] += 1
                    counts["distinct_labels"] += labelled
                    if row.tag.lower() == "attributeposition":
                        counts["attribute_values"] += 1
                        counts["attribute_labels"] += labelled
            if labelled:
                spec.remove(label)
            detail["nested"].append(dict(scope=scope, index=i, kind=row.tag, attrs=row.attrib,
                                         matched=ok, label=label, labelled=labelled, definition=definition))
    for key in ["P_ARTICLE_DESCR2", "P_ARTICLE_DESCR3"]:
        if key in names:
            counts["secondary_names"] += 1
            counts["name_match"] += names[key] == material.get("name" + key[-1])


def physical_positions(part, variant, article, patterns, src, counts):
    def check(name, elements, saved):
        source = [{"kind": r.tag, "attributes": [list(a) for a in r.items()],
                   **({"text": r.text} if r.text else {})} for r in elements]
        counts[name] += len(source)
        if source == saved:
            counts[name + "_match"] += len(source)
        else:
            counts["position_errors"] += 1

    for kind, tag, field in (("terminal", "terminalPosition", "terminal_positions"),
                             ("construction", "drillingPosition", "drilling_positions")):
        name = article.get("P_ARTICLE_REF_" + kind.upper() + "_NAME")
        matches = patterns.get((kind, name), [])
        if name and len(matches) != 1:
            counts["missing_patterns"] += 1
        check(field, matches[0].findall(tag) if len(matches) == 1 else [], src.get(field, []))
    for scope, xml in (("part", part), ("variant", variant)):
        if xml is not None:
            check("construction_positions", xml.findall("constructionPosition"),
                  src.get(scope, {}).get("construction_positions", []))


def relationships(part, variant, material, other, src, detail, targets):
    # Count shared part positions once per effective variant. The two component
    # element names share one ordered sequence within a scope.
    counts = detail["counts"]
    ext = other.get("edzImport", {})
    spec = (material.get("specification") or "").split(" · ")
    for group, kind in (("accessoryItems", "accessory"), ("componentGroupItems", "component")):
        component = kind == "component"
        rows = list(other.get(group, []))
        qualifiers = [e.get("variant", "").strip() for xml in (part, variant) if xml is not None
                      for e in xml if LINKS.get(e.tag.lower()) == group and e.get("partnr", "").strip()]
        ordinal = 0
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
                number = link.get("partnr", "").strip()
                raw = [list(a) for a in link.items()]
                if component:
                    raw = dict(kind=link.tag, attributes=raw)
                    if link.text:
                        raw["text"] = link.text
                # A blank accessory slot (e.g. HIR.934888101) has no target.
                # Its original record must survive at the same index. Consume
                # no ADS row or pointer, so an invented link still fails.
                if not number and not component:
                    retained = i < len(positions) and positions[i] == raw
                    counts["empty_accessories"] += 1
                    counts["empty_accessories_retained"] += retained
                    detail["empty_accessories"].append(dict(scope=scope, index=i, attrs=link.attrib,
                                                            retained=retained))
                    continue
                counts["relationships"] += 1
                ordinal += 1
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
                    counts["quantity_conflicts"] += int(len(amounts) > 1)
                    counts["quantity_absent"] += int(not amounts)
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
                    shared = len(set(qualifiers)) == 1 and "Accessory variant (all): " + target_variant in spec
                    explicit = f"Accessory {ordinal} variant: {target_variant}" in spec
                    required = f"Required accessory {ordinal}: {number}" in spec
                    visible = (not target_variant or shared or explicit) and required == (link.get("necessary") == "1")
                    counts["accessory_visible"] += bool(qualified and visible and ordinal <= len(other[group])
                                                        and other[group][ordinal - 1] == match)
                detail[kind + "_links"].append(dict(scope=scope, attrs=link.attrib, row=match, ref=ref,
                                                    local=bool(local), qualified=qualified))
        counts["extra_relationships"] += len(rows)
        counts["extra_pointers"] += len(refs)


def sibling_checks(part, variant, material, src):
    """A distinct key alone would still allow two variants to exchange templates."""
    key = variant.attrib["P_ARTICLE_VARIANT"].strip()
    number = material.get("materialNo", "")
    order = variant.get("P_ARTICLE_ORDERNR", part.get("P_ARTICLE_ORDERNR", "")).strip()
    labels = (material.get("specification") or "").split(" · ")
    # The worker prefers the order number for materialNo. The full EPLAN
    # identifier remains the source lookup key, including the manufacturer.
    checks = dict(number=bool(number) and number == (order or part.attrib["P_ARTICLE_PARTNR"].strip()),
                  order=not order or order == material.get("orderNo"),
                  key=material.get("refKey") == f"mat::{number}::variant::{key}",
                  label=[s for s in labels if s.startswith("Variant: ")] == [f"Variant: {key}"])
    for name, xml in (("part", part), ("variant", variant)):
        saved = src.get(name, {})
        checks[name + "_fields"] = dict(saved.get("attributes", [])) == xml.attrib
        templates = [[list(pair) for pair in node.items()] for node in xml.findall("functiontemplate")]
        checks[name + "_templates"] = saved.get("function_templates") == templates
    return checks


def earth_checks(article, paths, earth, detail):
    """Independent locations within an EDZ. Geometry cannot classify an earth pin."""
    for match in detail["function_matches"]:
        if match["definition"] not in ("300/2/4", "300/3/4") or match["description"] != "FE":
            continue
        pattern = article.get("P_ARTICLE_REF_TERMINAL_NAME")
        terminals = earth["patterns"].get(pattern, [])
        plug, pin = match["plug"], match["designation"]
        positions = [p for t in terminals for p in t.findall("terminalPosition")
                     if p.get("devicetag") == plug and p.get("name") == pin]
        views = [o for path in paths for o in resolve(earth["overviews"], path) or []
                 if o["plug"] == plug and o["designation"] == pin]
        location = positions[0] if len(terminals) == len(positions) == 1 else None
        overview = views[0] if len(views) == 1 else {}
        verified = bool(plug and pin and location is not None and match["status"] == "signal_conflict"
                        and match["matched"] == 1 and overview.get("definition") == match["definition"]
                        and overview.get("description") == match["description"])
        match["earth"] = dict(pattern=pattern, overview=overview, verified=verified,
                              position={k: location.get(k) for k in ("pos", "xpos", "ypos", "zpos")}
                              if location is not None else None)
        detail["counts"]["earth_pins"] += 1
        detail["counts"]["earth_verified"] += verified


def compare(path, output, check_earth=False, check_pictures=False):
    evidence = {}
    earth = dict(patterns=defaultdict(list), overviews={}) if check_earth else None
    tiffs = {}
    patterns, drawings = defaultdict(list), {}
    parts, photos, views, tags, definitions = source_inventory(
        path, evidence, earth, tiffs if check_pictures else None, patterns, drawings)
    with gzip.open(output, "rb") as stream:
        ads = json.load(stream)
    index = {kind: {obj["refKey"]: obj for obj in ads["resources"][kind]}
             for kind in ("pictures", "macros", "layouts", "symbols", "features")}
    if len(index["pictures"]) != len(ads["resources"]["pictures"]):
        raise ValueError("Duplicate picture resource key")
    index["tiffs"] = tiffs
    index["drawings"] = drawings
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
        ids = [v.get("P_ARTICLE_VARIANT", "").strip() for v in variants]
        siblings = len(ids) > 1 and all(ids) and len(set(ids)) == len(ids)
        plug_family = any(t.get("functiondefcategory") == "103" for t in part.iter("functiontemplate"))
        if siblings:
            total["multi_variant_parts"] += 1
            total["sibling_variants"] += len(ids)
        for i, variant in enumerate(variants or [None]):
            key = variant.get("P_ARTICLE_VARIANT") if variant is not None else None
            options = materials[number, key]
            material, other, src = options.pop() if len(options) == 1 else ({}, {}, {})
            counts = Counter(expected=1, paired=int(bool(material)))
            detail = dict(part=number, variant=key, material=material.get("materialNo"), counts=counts,
                          variant_fields=[], accessory_links=[], empty_accessories=[], component_links=[],
                          texts=[], nested=[], matched_views=[], unmatched_views=[],
                          definitions=defaultdict(Counter), missing_links=[])
            result["details"].append(detail)
            if siblings:
                detail["sibling_checks"] = sibling_checks(part, variant, material, src)
                counts["sibling_match"] += all(detail["sibling_checks"].values())
            if i == 0:
                properties("part", part, src.get("part", {}), material, other.get("attributes", {}), units, result, detail)
            elif siblings:
                # Shared fields count once. An unchanged value must still be
                # exposed on every sibling that inherits it from the part.
                shared = dict(counts=Counter(), fields=defaultdict(Counter))
                properties("part", part, src.get("part", {}), material, other.get("attributes", {}), units, shared, detail)
                for name, data in shared["fields"].items():
                    key = "P_ARTICLE_" + name.removeprefix("part.")
                    if key not in variant.attrib and (data["unmapped"] or data["source"] != data["retained"]):
                        counts["shared_property_gaps"] += 1
            if variant is not None:
                properties("variant", variant, src.get("variant", {}), material,
                           other.get("attributes", {}), units, result, detail)
            article = {**part.attrib, **(variant.attrib if variant is not None else {})}
            boxes = resources(article, material, other, index, photos, views, detail)
            templates = variant.findall("functiontemplate") if variant is not None else []
            paths = {article.get("P_ARTICLE_" + k) for k in ("GROUPSYMBOLMACRO", "MACRO")} - {None, ""}
            objects = [o for locator in paths for o in resolve(evidence, locator) or []]
            effective = templates or part.findall("functiontemplate")
            functions(effective, other, boxes, detail, objects, article, index)
            if (counts["switch_templates"] or counts["cable_templates"] or counts["power_templates"]
                    or counts["connection_templates"]):
                saved = src.get("variant" if templates else "part", {}).get("function_templates")
                expected = [[list(pair) for pair in node.items()] for node in effective]
                mismatch = material.get("macroRefKey") or saved != expected
                if counts["switch_templates"] and mismatch:
                    counts["switch_mismatch"] += 1
                if (counts["power_templates"] or counts["connection_templates"]) and mismatch:
                    counts["power_mismatch"] += 1
                if counts["cable_templates"] and (mismatch or counts["cable_templates"] != len(effective)
                                                  or len(other.get("features", [])) != len(effective)):
                    counts["cable_mismatch"] += 1
            if counts["connector_templates"] or (siblings and plug_family and not effective):
                if material.get("macroRefKey") or len(other.get("features", [])) != len(effective):
                    counts["quality_mismatch"] += 1
            if earth is not None:
                earth_checks(article, paths, earth, detail)
            catalog(part, variant, src, material, definitions, detail, i == 0)
            physical_positions(part, variant, article, patterns, src, counts)
            relationships(part, variant, material, other, src, detail, targets)
            total.update(counts)
    return result


def check_catalog(counts):
    pairs = [("text_fields", "text_fields_match"), ("language_entries", "language_match"),
             ("secondary_names", "name_match"), ("nested", "nested_match"),
             ("property_values", "property_labels"), ("definitions", "definition_match"),
             ("accessories", "accessory_qualified"), ("components", "component_qualified"),
             ("empty_accessories", "empty_accessories_retained"),
             ("quantities", "quantity_match"), ("quantities", "quantity_labels"),
             ("sibling_variants", "sibling_match")]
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
    parser.add_argument("--check-functions", action="store_true",
                        help="Require complete template and terminal matches, including Phase 9 evidence and flags")
    parser.add_argument("--check-details", action="store_true",
                        help="Check Phase 10 function roles, raw designations, source objects and risk notices")
    parser.add_argument("--check-earth", action="store_true",
                        help="Require PE/FE cases with matching physical pins, multiline and overview, and check details")
    parser.add_argument("--require-variants", action="store_true",
                        help="Require sibling part variants in the input set and check the catalog")
    parser.add_argument("--require-connectors", action="store_true",
                        help="Require plug definitions and contacts, and check all native function rows")
    parser.add_argument("--require-switch-ports", action="store_true",
                        help="Require 300/4/5 templates and verify each native switch port independently of other families")
    parser.add_argument("--require-cables", action="store_true",
                        help="Require and verify native 400/1/1 cable definitions and 4/1/4 cores")
    parser.add_argument("--require-power-points", action="store_true",
                        help="Verify 300/2/7, 300/2/1 and 300/3/7 power rows including N/- review flags")
    parser.add_argument("--check-hirschmann", action="store_true",
                        help="Check all templates and slots, allowing only verified dual AC/DC pairs as approximate")
    parser.add_argument("--check-pictures", action="store_true",
                        help="Require original bytes or a pixel- and profile-identical TIFF to PNG conversion (Pillow)")
    parser.add_argument("--require-quantities", action="store_true",
                        help="Require explicit component quantities in the input set and check the catalog")
    parser.add_argument("ads_dir", type=Path)
    parser.add_argument("files", type=Path, nargs="+")
    args = parser.parse_args()
    if args.check_hirschmann:
        args.check_catalog = args.check_details = True
        args.require_power_points = args.require_switch_ports = args.require_cables = True
    failed = False
    verified = Counter()
    for path in args.files:
        record = {"file": path.name}
        try:
            record["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
            output = args.ads_dir / (path.stem + ".ads")
            record["ads_sha256"] = hashlib.sha256(output.read_bytes()).hexdigest()
            record.update(compare(path, output, args.check_earth, args.check_pictures))
            c = record["counts"]
            if args.check_pictures and c["images"] != c["originals"] + c["lossless_png"]:
                raise ValueError(f"Pictures: {c['originals']} originals, {c['lossless_png']} lossless of {c['images']}")
            if args.check_pictures and (c["document_image_match"] != c["document_images"] or c["extra_document_links"]):
                raise ValueError("Missing, substituted or ambiguous document image")
            if c["paired"] != c["expected"] or c["paired"] != c["materials"]:
                raise ValueError("Missing, extra or ambiguous material/variant")
            if args.check_catalog or args.require_variants or args.require_quantities:
                check_catalog(c)
            if args.check_earth and c["earth_verified"] != c["earth_pins"]:
                raise ValueError(f"Earth evidence: {c['earth_verified']}/{c['earth_pins']} verified")
            if args.check_hirschmann and (
                    c["unmatched"] or c["slots"] != c["slots_native"]
                    or c["power_multiline"] != c["power_templates"]
                    or c["card_dual"] != c["card_dual_line"] or c["approx"] != c["card_dual"] + c["card_dual_line"]
                    or c["connection_templates"] != c["connection_match"]):
                raise ValueError(f"Hirschmann: {c['unmatched']} missing, {c['approx']} approximations, "
                                 f"{c['connection_match']}/{c['connection_templates']} verified connections, "
                                 f"{c['slots_native']}/{c['slots']} slots")
            if args.require_switch_ports and (c["switch_match"] != c["switch_templates"] or c["switch_mismatch"]):
                raise ValueError(f"Switch ports: {c['switch_match']}/{c['switch_templates']} verified, "
                                 f"{c['switch_mismatch']} order, source or binding errors")
            if (args.require_power_points or args.check_functions) and (
                    c["power_match"] != c["power_templates"] or c["power_mismatch"]):
                raise ValueError(f"Power points: {c['power_match']}/{c['power_templates']} verified, "
                                 f"{c['power_mismatch']} order, source or binding errors")
            if (args.require_cables or args.check_functions) and (
                    c["cable_match"] != c["cable_templates"] or c["cable_mismatch"]):
                raise ValueError(f"Cables: {c['cable_match']}/{c['cable_templates']} verified, "
                                 f"{c['cable_mismatch']} source, count or binding errors")
            if (args.check_details or args.check_earth) and (
                    c["detail_match"] != c["detail_expected"] or c["unexpected_details"]
                    or c["missing_review_warning"] or c["quality_mismatch"]):
                raise ValueError(f"Function details: {c['detail_match']}/{c['detail_expected']} matched, "
                                 f"{c['unexpected_details']} extra, {c['missing_review_warning']} warnings missing, "
                                 f"{c['quality_mismatch']} flags incorrect")
            if (args.check_functions or args.require_connectors) and (
                    c["unmatched"] or c["approx"] or c["quality_mismatch"] or c["switch_mismatch"]
                    or c["slots"] != c["slots_native"]):
                raise ValueError(f"Function mismatch: {c['unmatched']} missing, {c['approx']} approximate, "
                                 f"{c['quality_mismatch']} flags, {c['switch_mismatch']} switch port errors, "
                                 f"{c['slots_native']}/{c['slots']} slots")
            verified.update(c)
        except Exception as exc:
            record["failure"] = str(exc)
            failed = True
        print(json.dumps(record), flush=True)
    if args.require_variants and not verified["multi_variant_parts"]:
        print("No verified part with distinct sibling variants in this set", file=sys.stderr)
        failed = True
    if args.require_connectors and not (verified["connector"] and (verified["contact"] or verified["pe_contact"])):
        print("No verified plug definition and contacts in this set", file=sys.stderr)
        failed = True
    if args.require_switch_ports and not verified["switch_match"]:
        print("No verified 300/4/5 switch ports in this set", file=sys.stderr)
        failed = True
    if args.require_power_points and not verified["power_match"]:
        print("No verified 300/2/7, 300/2/1 or 300/3/7 power points in this set", file=sys.stderr)
        failed = True
    if args.check_hirschmann and not (verified["antenna"] and verified["variable_device"]):
        print("Missing verified antenna or variable device points", file=sys.stderr)
        failed = True
    if args.require_cables and not (verified["cable_definition"] and verified["cable_core"]):
        print("No verified 400/1/1 cable definition and 4/1/4 cores in this set", file=sys.stderr)
        failed = True
    if args.require_quantities and not verified["quantity_match"]:
        print("No verified component quantity in this set", file=sys.stderr)
        failed = True
    if args.check_earth and not verified["earth_verified"]:
        print("No verified PE/FE location in this set", file=sys.stderr)
        failed = True
    raise SystemExit(int(failed))
