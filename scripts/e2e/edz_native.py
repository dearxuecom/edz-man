"""Reopen independent EDZ windows and compare placements with the original EMA."""
import json
from collections import Counter, defaultdict
from pathlib import Path
from defusedxml import ElementTree as ET


def xy(value):
    return tuple(map(float, value.split("/")[:2]))


def source_object(node):
    pose = node.find("S40x1201")
    props = node.find("P11")
    border = node.find("S142x5" if node.get("A1262") == "14" else "S89x5")
    return dict(record=node.tag, object=node.get("A1"), lib=node.get("A1261"), number=node.get("A1262"),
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
    return node.get("ReferencePoint"), by_id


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
        check(g["type"] == "polygon" and bool(g.get("svg")) and number in ("0", "1", "14"), f"{key} outline")
        a, b = xy(r["a"]), xy(r["b"])
        svg = ET.fromstring(g["svg"])
        pts = [tuple(map(float, p.split(","))) for p in svg.get("points", "").split()]
        corners = [(x+i+shift[0], y-j+shift[1]) for i in (a[0], b[0]) for j in (a[1], b[1])]
        check(svg.tag == "polygon" and len(pts) == 4 and all(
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


def verify_artwork(shapes, graphs):
    """The same geometry can have different origins in the symbol and window."""
    shift = None

    def geometry(item):
        node = ET.fromstring(item["svg"])
        check(item["type"] == node.tag, "artwork type")
        attrs = dict(node.attrib)
        if node.tag in ("polygon", "polyline"):
            pts = [tuple(map(float, p.split(","))) for p in attrs.pop("points").split()]
        elif node.tag == "line":
            pts = [(float(attrs.pop("x" + i)), float(attrs.pop("y" + i))) for i in ("1", "2")]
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
        check(a == b and left, "artwork text or style")
        for (x, y), (px, py) in zip(left, right, strict=True):
            if shift is None:
                shift = px - x, py - y
            check(abs(px - x - shift[0]) <= .001 and abs(py - y - shift[1]) <= .001, "artwork geometry")


def verify(content, drawing, source, symbols, records):
    origin, by_id = source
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
    if artwork:
        variants = [v for v in symbols[artwork["refKey"]]["variants"] if v["type"] == artwork["variant"]]
        check(len(variants) == 1 and not placed, "ambiguous artwork")
        shapes = json.loads(variants[0]["shapes"])["shapes"]
        data = json.loads(variants[0]["content"])
        check(shapes and data["symbol"] and not data["pins"] and all(g["type"] != "pin" for g in shapes),
              "pinless symbol content")
        verify_artwork(shapes, content["graphs"])
    references = []
    for b in bindings:
        if b["object"] in resolved:
            g = graphs[b["graphId"]]
            si = g.get("symbolInfo", {})
            references.append(dict(object=b["object"], master=b["master"], role=b["role"], graph=b["graphId"],
                                   target=si.get("symbolName", "polygon"), letter=si.get("variant", ""),
                                   terminals=" | ".join(b.get("terminals", []))))
    return dict(recovered=len(resolved), references=references, artwork=int(bool(artwork)), outlines=len(bound - placed),
                groups=sum(b["role"] == "group" for b in bindings))
