"""Reopen independent EDZ windows and compare placements with the original EMA."""
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
from defusedxml import ElementTree as ET


def xy(value):
    return tuple(map(float, value.split("/")[:2]))


def source_object(node):
    pose = node.find("S40x1201")
    props = node.find("P11")
    border = node.find("S142x5" if node.get("A1262") == "14" else "S89x5")
    extra = {}
    if node.tag == "O17" and node.get("A1262") == "1":
        extra = dict(pattern=node.get("A145"), local=[p.attrib for p in node.findall("P144")],
                     full=[p.attrib for p in node.findall("P150")],
                     tags=[t.attrib for t in node.findall("S53x5") if t.get("A771") == "20010"],
                     stored=any("P20010" in p.attrib for p in node.findall("P11")))
    if node.tag == "O17" and node.get("A1262") == "0" and node.get("A1381") in ("700", "801"):
        extra["mark"] = node.find("P144").get("P20013", "") if node.find("P144") is not None else ""
    return dict(**extra, record=node.tag, object=node.get("A1"), lib=node.get("A1261"), number=node.get("A1262"),
                orientation=node.get("A1263"), pos=pose.get("A762") if pose is not None else None,
                plug=(props.get("P20406") if props is not None else None) or node.get("A194", ""),
                label=node.get("A185", "").strip(), desc=node.get("A186", "").strip(),
                a=border.get("A1651") if border is not None else node.get("A190"),
                b=border.get("A1652") if border is not None else node.get("A191"))


def inventory(node, libraries, records):
    by_id = defaultdict(list)
    for r in records:
        r["master"] = "/".join((libraries.get(r["lib"]) or "?", r["number"] or "?", r["orientation"] or "?"))
        by_id[r["object"]].append(r)
    return node.get("ReferencePoint"), by_id, node.get("SelectionArea")


def catalog():
    text = (Path(__file__).resolve().parents[2] / "packages/ads-mapper/src/symbol-number-data.ts").read_text()
    entries = json.JSONDecoder().raw_decode(text.split("SymbolNumberEntry[] = ")[1].strip())[0]
    return {(r["symbolLibraryName"], r["symbolName"], v) for r in entries for v in r["variants"]}


CATALOG = catalog()
# Measured local offsets in the downwards drawing frame. A range such as
# '1-8' occupies one anchor. Two ends of a native DCP2 use its insertion.
SLOTS = {
    "36/2": [(0, 4)], "408/2": [(0, 4)], "385/2": [(0, 4)],
    "236/0": [(0, -4)], "236/2": [(0, 4)], "236/3": [(4, 0)],
    "13/7": [(2, 0)], "427/0": [(0, 0), (0, 12)], "512/6": [(0, 0), (4, 0)],
    "529/0": [(0, 0), (0, 12), (4, 12), (8, 12)],
    "43/0": [(0, -3), (0, 1)], "43/2": [(0, 4), (0, -1)], "43/3": [(2, 0), (-2, 0)],
}
NAMES = {
    "O42": {"66": "TOUR"}, "O59": {"308": "CDP"}, "O130": {"75": "COST", "78": "TST"},
    "SPECIAL": {"0": "DC", "1": "PLCC", "13": "PLCCP", "17": "DCP", "22": "DCP2", "23": "PLCCP",
                "34": "PLCCP", "35": "NWB1CPPOJIC", "36": "NWB1CPPOJIC", "43": "PLCCP", "236": "NWB1CPPOJIC",
                "385": "PLCCP", "408": "DCP", "427": "DCP", "512": "DCP", "529": "DCP"},
    "IEC_symbol": {"1": "S", "2": "O", "35": "SSD", "50": "F1", "56": "G22", "57": "G32",
                   "99": "VTHY3", "119": "RST2", "195": "S", "312": "A3FILTER", "1012": "W3",
                   "1025": "G33", "1573": "ANT"},
}


def check(ok, message):
    if not ok:
        raise ValueError("Native drawing: " + message)


def verify_placement(g, binding, r, origin, shift, ft):
    key = binding["object"]
    master = binding["master"]
    lib, number, orientation = master.split("/")
    check(master == r["master"] and r["pos"], f"{key} master or position")
    x, y = xy(r["pos"])
    x, y = x - origin[0], origin[1] - y
    role = binding["role"]
    if role == "outline":
        check(g["type"] == "polygon" and number in ("0", "1", "14"), f"{key} outline")
        a, b = xy(r["a"]), xy(r["b"])
        if "svg" in g:
            svg = ET.fromstring(g["svg"])
            check(svg.tag == "polygon", f"{key} outline type")
            pts = [tuple(map(float, p.split(","))) for p in svg.get("points", "").split()]
        else:
            pts = [(i / 5, j / 5) for i, j in g["points"]]
        corners = [(x+i+shift[0], y-j+shift[1]) for i in (a[0], b[0]) for j in (a[1], b[1])]
        check(len(pts) == 4 and all(
            any(abs(i-px) <= .001 and abs(j-py) <= .001 for px, py in pts) for i, j in corners),
            f"{key} outline corners")
        return
    si = g["symbolInfo"]
    target = si["symbolName"]
    expected = NAMES[r["record"] if r["record"] != "O17" else lib][number]
    if role == "group":
        expected = "NWB1CPPOJIC"
        check(binding["terminals"] == [r["plug"]+"."+n for n in r["label"].split(";")], f"{key} socket order")
    letter = si["variant"]
    check(g["type"] == "symbol" and target == expected and si["variantName"] == letter
          and (si["symbolLibraryName"], target, letter) in CATALOG
          and si["representationType"] == {1: 1, 2: 4, 4: 2}[ft], f"{key} symbol or representation")
    slot = binding.get("slot", 1) - 1
    check(slot >= 0, f"{key} slot")
    direction = "ABCDADCB"[int(orientation)]
    if role == "group" and number == "13":
        direction = "D"
    elif number in ("43", "427") and slot == 1:
        direction = {"A": "C", "C": "A", "D": "B"}[direction]
    elif number == "529" and slot:
        direction = "C"
    check(letter == direction, f"{key} direction")
    dx = dy = 0
    if lib == "SPECIAL" and role in ("contact", "group"):
        layout = None if number == "13" and role != "group" else SLOTS.get(number + "/" + orientation)
        if layout:
            dx, dy = layout[slot]
        elif number in ("13", "17", "34", "35"):
            dx, dy = [(0,-4), (-4,0), (0,4), (4,0), (0,-4), (4,0), (0,4), (-4,0)][int(orientation)]
    if role == "frame":
        a, b = xy(r["a"]), xy(r["b"])
        dx, dy = min(a[0], b[0]), -max(a[1], b[1])
        check(abs(abs(a[0]-b[0])-g["width"]) <= .001 and abs(abs(a[1]-b[1])-g["height"]) <= .001,
              f"{key} frame size")
    px, py = g["position"]
    check(abs(x + dx + shift[0] - px) <= .001 and abs(y + dy + shift[1] - py) <= .001, f"{key} location")
    if r["record"] == "O17" and role != "frame":
        attrs = g.get("attributeRecord", {})
        check(attrs.get("3301", "") == attrs.get("3316", "") == r["plug"].strip(), f"{key} plug")
        for code, field in [("3003", "label"), ("3004", "desc")]:
            values = r[field].split(";")
            if role == "group":
                value = ""
            elif role == "component" or target == "DCP2":
                value = "¶".join(values) if any(values) else ""
            else:
                value = values[slot] if slot < len(values) else ""
            if code == "3003" and value == ".":
                value = ""
            check(attrs.get(code, "") == value, f"{key} {field}")


def product_transform(item):
    t = item["transform"]
    angle = t["rotate"]
    x, y = item["position"] if angle and item["type"] == "text" else (0, 0)
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    expected = dict(scaleX=1, scaleY=1, shear=0, translateX=0, translateY=0, originX=x, originY=y,
                    a=c, b=s, c=-s, d=c, e=x-c*x+s*y, f=y-s*x-c*y)
    check((angle == 0 or item["type"] == "text") and all(abs(t[k]-v) < .00001 for k, v in expected.items()),
          "artwork transform")
    return angle


def group_members(graphs, group_id):
    """A native group is self-contained even if the importer drops extra and symbols."""
    groups = [g for g in graphs if g["type"] == "group"]
    children = [g for g in graphs if g["type"] != "group"]
    check(len(groups) == 1 and groups[0]["id"] == group_id and not groups[0]["wires"]
          and len(children) >= 2 and len({g["id"] for g in graphs}) == len(graphs)
          and groups[0]["children"] == [g["id"] for g in children], "pinless group membership")
    product_transform(groups[0])
    check(all(g["type"] in ("polygon", "polyline", "line", "text", "circle") and "svg" not in g
              and "symbolInfo" not in g and "pinId" not in g for g in children), "non-vector group member")
    return children


def product_geometry(item):
    """Reconstruct the mm geometry from ADS product primitives for comparison to the SVG symbol."""
    kind, attrs = item["type"], item["attrs"]
    angle = product_transform(item)
    if kind == "text":
        x, y = item["position"]
        align = {"left": "start", "right": "end", "center": "middle"}[attrs["textAlign"]]
        check(item["dxfTextAlign"]["h"] == attrs["textAlign"] and attrs["fontSize"].endswith("px"),
              "artwork alignment")
        style = {"font-size": float(attrs["fontSize"][:-2])/7.5, "text-anchor": align, "fill": attrs["color"]}
        pts = [(x/5, y/5)]
        if angle:
            style["angle"] = angle
            pts.append((x/5, y/5))
        return (kind, style, item["text"]), pts
    style = {k: attrs[k] for k in ("stroke", "fill", "stroke-linecap")}
    style["stroke-width"] = attrs["stroke-width"]/5
    dash = attrs["stroke-dasharray"]
    style["stroke-dasharray"] = "none" if dash == "none" else ",".join(f"{float(d)/5:g}" for d in dash.split(","))
    if kind == "line":
        pts = (item["startPoint"], item["endPoint"])
    elif kind == "circle":
        pts = [item["center"]]
        style["r"] = item["radius"]/5
    else:
        pts = item["points"]
    return (kind, style, None), [(x/5, y/5) for x, y in pts]


def verify_artwork(shapes, graphs, shift=None):
    """Check every point against a known insertion point or a legacy relative shift."""

    def geometry(item):
        if "svg" not in item:
            return product_geometry(item)
        node = ET.fromstring(item["svg"])
        check(item["type"] == node.tag, "artwork type")
        attrs = dict(node.attrib)
        for key in ("font-size", "stroke-width", "r"):
            if key in attrs:
                attrs[key] = float(attrs[key])
        if node.tag in ("polygon", "polyline"):
            pts = [tuple(map(float, p.split(","))) for p in attrs.pop("points").split()]
        elif node.tag == "line":
            pts = [(float(attrs.pop("x" + i)), float(attrs.pop("y" + i))) for i in ("1", "2")]
        elif node.tag == "circle":
            pts = [(float(attrs.pop("cx")), float(attrs.pop("cy")))]
        elif node.tag == "text":
            pts = [(float(attrs.pop("x")), float(attrs.pop("y")))]
            if "transform" in attrs:
                rotate = attrs.pop("transform")
                check(rotate.startswith("rotate(") and rotate.endswith(")"), "artwork transform")
                angle, x, y = map(float, rotate[7:-1].split())
                attrs["angle"] = angle
                pts.append((x, y))
        else:
            raise ValueError(f"Unsupported pinless shape {node.tag}")
        return (node.tag, attrs, node.text), pts

    for shape, graph in zip(shapes, graphs, strict=True):
        a, left = geometry(shape)
        b, right = geometry(graph)
        check(a[0] == b[0] and a[2] == b[2] and left and a[1].keys() == b[1].keys() and all(
            abs(value - b[1][key]) <= .00001 if isinstance(value, float) else value == b[1][key]
            for key, value in a[1].items()), "artwork text or style")
        for (x, y), (px, py) in zip(left, right, strict=True):
            if shift is None:
                shift = px - x, py - y
            check(abs(px - x - shift[0]) <= .001 and abs(py - y - shift[1]) <= .001, "artwork geometry")


def verify_reference(variant, graphs, group):
    """Check the separate diagram against the window, including rotation and centering."""
    data = json.loads(variant["content"])
    shapes = json.loads(variant["shapes"])["shapes"]
    dx, dy = data["offset"]
    check(variant["representationType"] == "10" and variant["type"] == variant["name"] and
          re.fullmatch("[B-Z]", variant["type"]) and data["symbol"] and data["pins"] == [] and
          dx < 0 and dy < 0 and all("pinId" not in g and "symbolInfo" not in g for g in shapes),
          "reference layout")
    verify_artwork(shapes, group_members(graphs, group), (-210 - dx, -148.5 - dy))


def verify_tags(drawing, graphs, by_id, origin):
    """Require a one-to-one join from XML owner and field to actual editable ink."""
    tags = drawing.get("tagFields", [])
    labels = drawing.get("tagLabels", [])
    check(len(tags) == len(labels) + drawing.get("omittedFields", 0), "incomplete tag inventory")
    for key in ("index", "graphId", "object"):
        check(len({r[key] for r in labels}) == len(labels), "reused tag " + key)
    result = []
    for label in labels:
        obj, i = label["object"], label["index"]
        check(type(i) is int and 0 <= i < len(tags) and len(by_id.get(obj, [])) == 1, "tag owner or index")
        source, tag = by_id[obj][0], tags[i]
        check(source["master"] == "SPECIAL/1/0" and not source["stored"] and
              len(source["tags"]) == len(source["local"]) == len(source["full"]) == 1 and
              any(b["object"] == obj and b["role"] in ("outline", "frame") for b in drawing["bindings"]),
              "missing tag frame")
        field = source["tags"][0]
        local, full = source["local"][0], source["full"][0]
        mark, counter = local["P20013"], local.get("P20014", "")
        check(field["R7"] == obj and field.get("A772", "0") == "0" and
              all(local.get(k) == full.get(k) for k in ("P20012", "P20013", "P20014", "P20015")) and
              not local.get("P20012") and not local.get("P20015") and
              source["pattern"] == "[20012]<20013>" + ("<20014>" if counter else "") and
              re.fullmatch(r"\??[A-Z]{1,8}", mark) and re.fullmatch(r"[0-9]{0,9}", counter) and
              (mark, counter) == (label["mark"], label["counter"]), "unconfirmed tag default")
        dx, dy = xy(field["A501"])
        ax, ay = xy(source["pos"])
        x, y = ax - origin[0] + dx, origin[1] - ay - dy
        g = graphs[label["graphId"]]
        check(g["type"] == "text" and tag["anchor"] == "Left" and not tag.get("angle"), "tag text type")
        if "svg" in g:
            node = ET.fromstring(g["svg"])
            check(node.tag == "text" and "transform" not in node.attrib, "tag SVG")
            gx, gy = float(node.get("x")), float(node.get("y"))
            text, style = node.text, node.attrib
        else:
            (_, style, text), [(gx, gy)] = product_geometry(g)
        sx, sy = drawing["originShift"]
        check(text == mark + counter and style["text-anchor"] == "start" and
              abs(float(style["font-size"]) - tag["size"]) <= .001 and
              max(abs(tag["pos"]["x"]-x), abs(tag["pos"]["y"]-y), abs(gx-sx-x), abs(gy-sy-y)) <= .001,
              "tag text, size or position")
        result.append(dict(object=obj, graph=g["id"], index=i, mark=mark, counter=counter, text=text, x=x, y=y))
    return result


def point_groups(graphs, bindings):
    """Check ordered membership against actual, individually verified contacts."""
    groups = {}
    for group in graphs.values():
        if group["type"] != "group":
            continue
        ids = group["children"]
        members = [b for b in bindings if b["graphId"] in ids]
        check(ids and members and not group["wires"] and product_transform(group) == 0, "device point group")
        obj, master = members[0]["object"], members[0]["master"]
        check(master.split("/")[1] in ("427", "512", "529") and obj not in groups
              and len(ids) == (4 if "/529/" in master else 2)
              and ids == [b["graphId"] for b in bindings if b["object"] == obj]
              and all(b["object"] == obj and b["master"] == master and b["slot"] == i + 1
                      and graphs[b["graphId"]]["symbolInfo"]["symbolName"] == "DCP"
                      for i, b in enumerate(members)), "device point membership")
        groups[obj] = dict(group=group["id"], children=ids)
    return groups


def verify(content, drawing, source, symbols, records):
    origin, by_id, selection = source
    graphs = {g["id"]: g for g in content["graphs"]}
    bindings = drawing["bindings"]
    bound = set()
    for binding in bindings:
        obj, gid = binding["object"], binding["graphId"]
        check(gid not in bound and gid in graphs and len(by_id.get(obj, [])) == 1, f"{obj} ambiguous or missing")
        bound.add(gid)
        verify_placement(graphs[gid], binding, by_id[obj][0], xy(origin), drawing["originShift"], drawing["functionType"])
    placed = {g for g in graphs if graphs[g]["type"] == "symbol"}
    check(placed <= bound and len(placed) == drawing["symbols"], "unbound symbol")
    resolved = [u["object"] for r in records for u in r.get("resolvedReferences", [])]
    pending = [u["object"] for r in records for u in r.get("unresolved", [])]
    check(Counter(resolved) == Counter(drawing["resolved"]) and len(pending) == drawing["unresolved"]
          and not set(resolved).intersection(pending) and set(resolved) <= {b["object"] for b in bindings},
          "reference inventory")
    artwork = drawing.get("artwork")
    group = drawing.get("pinlessGroup")
    design = content.get("extra", {}).get("designPointPosition")
    if design is not None:
        check(group and len(design) == 2 and all(math.isfinite(v) for v in xy(origin)) and
              all(abs(px/5-mm) <= .001 for px, mm in zip(design, drawing["originShift"], strict=True)),
              "pinless design point")
    children = group_members(content["graphs"], group) if group else content["graphs"]
    if group:
        check(not placed and not pending and not drawing.get("anchors") and
              all(b["role"] == "outline" for b in bindings), "electrical data in pinless group")
    offset = None
    if artwork:
        variants = [v for v in symbols[artwork["refKey"]]["variants"] if v["type"] == artwork["variant"]]
        check(len(variants) == 1 and not placed, "ambiguous artwork")
        shapes = json.loads(variants[0]["shapes"])["shapes"]
        data = json.loads(variants[0]["content"])
        check(shapes and data["symbol"] and not data["pins"] and all(g["type"] != "pin" for g in shapes),
              "pinless symbol content")
        if design is not None:
            check(data.get("featureCategoryName", "") == ("PLC盒子" if bindings else ""),
                  "pinless frame category")
        shift = None
        if "referencePoint" in drawing:
            check(group and drawing["referencePoint"] == origin and drawing.get("selectionArea") == selection,
                  "pinless selection area or reference")
            check(set(by_id) == {b["object"] for b in bindings} and
                  all(r["record"] == "O17" and r["number"] in ("1", "14") and not r["label"]
                      for records_for_id in by_id.values() for r in records_for_id), "pinless source inventory")
            fields = graphs[group].get("fields", {})
            role = "PLC盒子" if bindings else None
            check(fields.get("featureCategoryName") == fields.get("featureDefinition") == role
                  and fields.get("markLetter") == data.get("markLetter"), "pinless group classification")
            if design is not None:
                offset = data["offset"]
                check(all(abs(mm + px / 5) <= .001 for mm, px in zip(offset, design, strict=True)),
                      "pinless symbol origin")
                shift = (design[0]/5 - 112, design[1]/5 - 80)
        verify_artwork(shapes, children, shift)
    references = []
    for b in bindings:
        if b["object"] in resolved:
            g = graphs[b["graphId"]]
            si = g.get("symbolInfo", {})
            references.append(dict(object=b["object"], master=b["master"], role=b["role"], graph=b["graphId"],
                                   target=si.get("symbolName", "polygon"), letter=si.get("variant", ""),
                                   terminals=" | ".join(b.get("terminals", []))))
    labels = verify_tags(drawing, graphs, by_id, xy(origin)) if drawing.get("tagFields") or drawing.get("tagLabels") else []
    marks = {}
    for b in bindings:
        if b["role"] == "frame" and "mark" in by_id[b["object"]][0]:
            letter = graphs[b["graphId"]]["fields"].get("markLetter")
            if letter:
                check(letter == by_id[b["object"]][0]["mark"].removesuffix("?"), "device frame mark")
                marks[b["object"]] = letter
    return dict(recovered=len(resolved), references=references, artwork=int(bool(artwork)), outlines=len(bound - placed),
                frame_marks=marks, design_point=design, symbol_offset=offset, selection=drawing.get("selectionArea"),
                tag_labels=labels, point_groups={} if group else point_groups(graphs, bindings),
                pinless_group=group or "", group_shapes=len(children) if group else 0,
                groups=sum(b["role"] == "group" for b in bindings))
