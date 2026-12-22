"""Offline regression checks for the EDZ coverage verifier. No manufacturer data needed."""
import runpy
import unittest
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree.ElementTree import fromstring
import edz_native

audit = runpy.run_path(str(Path(__file__).with_name("edz-coverage.py")))
scoring = runpy.run_path(str(Path(__file__).with_name("edz-score.py")))


class NativeDrawingTest(unittest.TestCase):
    def test_placed_power_text_needs_the_right_contact_and_signal(self):
        row = dict(plugLocationAuto="X2", linkPointIndex="X2.1", linkPointDesc="L/+",
                   featureDefinition="supply", featureDesc="AC / DC")
        graph = dict(id="p", symbolInfo=dict(symbolLibraryName="SPECIAL", symbolName="PLCCP"),
                     fields=dict(featureDefinition="supply"), param=dict(plugLocationAuto="X2"),
                     attributeRecord={3003: "1", 3004: "L/+", 3007: "AC / DC", 3301: "X2", 3316: "X2"})
        binding = dict(graphId="p", object="17/1", role="contact")

        def verify():
            content = dict(graphs=[graph], extra=dict(edzGraphic=dict(bindings=[binding])))
            view = dict(representationType="Multi-line", type="B", content=json.dumps(content))
            return audit["power_graph"](dict(macros=dict(m=dict(variants=[view]))), dict(windowMacroRefKey="m"),
                                        row, dict(variant=1, object="17/1"))

        self.assertEqual(verify(), "B/p")
        binding["object"] = "17/2"
        with self.assertRaisesRegex(ValueError, "Power placement"):
            verify()
        binding["object"] = "17/1"
        graph["attributeRecord"][3007] = "AC"
        with self.assertRaisesRegex(ValueError, "Power placement"):
            verify()

    def test_pinless_absolute_shift_detects_uniform_displacement(self):
        shape = dict(type="line", svg='<line x1="124" y1="80" x2="144" y2="82"/>')
        graph = dict(type="line", svg='<line x1="0" y1="1.7" x2="20" y2="3.7"/>')
        edz_native.verify_artwork([shape], [graph], (-124, -78.3))
        with self.assertRaisesRegex(ValueError, "artwork geometry"):
            edz_native.verify_artwork([shape], [graph], (-124, -80))

    def test_transfer_targets_are_absolute_pin_ids_on_the_same_source_object(self):
        proof = dict(designation="1;1.1", transfers=[("2", "1"), ("1", "2")])
        pins = [dict(id=1, index="other"), dict(id=2, index="1.1", transfer=["3"]),
                dict(id=3, index="1", transfer=["2"])]

        def verify():
            return audit["transfer_pins"](dict(content=json.dumps(dict(pins=pins))), proof)

        self.assertEqual(verify(), [3, 2])
        for bad in (["1"], ["2"], ["3", "3"], []):
            pins[1]["transfer"] = bad
            with self.assertRaisesRegex(ValueError, "contact transfer"):
                verify()
        pins[1]["transfer"] = ["3"]
        proof["transfers"][1] = ("2", "1")
        with self.assertRaisesRegex(ValueError, "contact slots"):
            verify()

    def test_signal_label_must_survive_in_all_three_native_pin_fields(self):
        pin = dict(id=2, index="X2.1", desc="L/+")
        text = dict(type="desc", pinId=2, value="L/+")
        shape = dict(type="pin", pinId=2, index="X2.1", desc="L/+")
        variant = dict(type="C", shapes=json.dumps(dict(shapes=[shape])))
        index = dict(macros=dict(m=dict(folderPath=[], name="p_窗口宏")),
                     symbols=dict(s=dict(folderPath=[], name="p_符号", variants=[variant])))

        def verify():
            variant["content"] = json.dumps(dict(pins=[pin], pinTexts=[text]))
            return audit["signal_pin"](index, dict(windowMacroRefKey="m"),
                                       dict(linkPointIndex="X2.1", linkPointDesc="L/+"))

        self.assertEqual(verify(), "C/2")
        text["value"] = "L"
        with self.assertRaisesRegex(ValueError, "library signal"):
            verify()

    def test_tag_needs_its_own_xml_default_and_actual_text_at_the_offset(self):
        node = fromstring('<O17 A1="17/8" A1262="1" A145="[20012]&lt;20013&gt;&lt;20014&gt;">'
                          '<S40x1201 A762="10/12"/><P144 P20013="K" P20014="01"/>'
                          '<P150 P20013="K" P20014="01"/><S53x5 A771="20010" R7="17/8" A501="-1/0.5"/></O17>')
        owner = dict(edz_native.source_object(node), master="SPECIAL/1/0")
        label = dict(graphId="t", index=0, object="17/8", mark="K", counter="01")
        drawing = dict(tagFields=[dict(pos=dict(x=1, y=1.5), size=2, anchor="Left")], originShift=[2, 3],
                       tagLabels=[label], bindings=[dict(object="17/8", role="outline")])

        def verify(text="K01", x=3):
            svg = f'<text x="{x}" y="4.5" font-size="2" text-anchor="start">{text}</text>'
            return edz_native.verify_tags(drawing, dict(t=dict(id="t", type="text", svg=svg)), {"17/8": [owner]}, (8, 14))

        self.assertEqual(verify()[0]["text"], "K01")
        for change in [dict(text="K1"), dict(x=4)]:
            with self.assertRaises(ValueError):
                verify(**change)
        owner["full"][0]["P20013"] = "Q"
        with self.assertRaisesRegex(ValueError, "unconfirmed tag"):
            verify()
        drawing["tagLabels"].append(label)
        with self.assertRaisesRegex(ValueError, "tag inventory"):
            verify()

    def test_point_group_rejects_reversed_or_duplicate_contacts(self):
        identity = dict(scaleX=1, scaleY=1, shear=0, translateX=0, translateY=0, originX=0, originY=0,
                        a=1, b=0, c=0, d=1, e=0, f=0, rotate=0)
        group = dict(id="g", type="group", children=["a", "b"], wires=[], transform=identity)
        graphs = {k: dict(type="symbol", symbolInfo=dict(symbolName="DCP")) for k in ("a", "b")}
        graphs["g"] = group
        bindings = [dict(graphId=k, object="17/4", master="SPECIAL/427/0", slot=i)
                    for i, k in enumerate(["a", "b"], 1)]
        self.assertEqual(edz_native.point_groups(graphs, bindings)["17/4"]["children"], ["a", "b"])
        for bad in [["b", "a"], ["a", "a"], ["a"]]:
            group["children"] = bad
            with self.assertRaisesRegex(ValueError, "membership"):
                edz_native.point_groups(graphs, bindings)

    def test_typed_material_requires_both_ends_in_the_saved_placement(self):
        content = dict(extra=dict(edzGraphic=dict(bindings=[dict(role="contact", graphId="s", object="17/2")])),
                       graphs=[dict(id="s", symbolInfo=dict(symbolName="DCP2"), attributeRecord={"3003": "PE¶"})])
        view = dict(type="A", representationType="Multi-line")
        index = dict(macros=dict(win=dict(variants=[view])))

        def verify():
            view["content"] = json.dumps(content)
            return audit["device_geometry"](index, dict(windowMacroRefKey="win"),
                                            dict(object="17/2", variant=0, designation="PE;"), "PE 设备连接点")

        self.assertEqual(verify(), dict(graphId="s"))
        content["graphs"][0]["attributeRecord"]["3003"] = "PE"
        with self.assertRaisesRegex(ValueError, "two-ended"):
            verify()

    def test_group_must_own_all_vectors_once_and_use_product_units(self):
        identity = dict(scaleX=1, scaleY=1, shear=0, translateX=0, translateY=0, originX=0, originY=0,
                        a=1, b=0, c=0, d=1, e=0, f=0, rotate=0)
        line = dict(id="a", type="line", startPoint=[0, 0], endPoint=[60, 5], transform=identity,
                    attrs={"stroke": "blue", "fill": "none", "stroke-width": 1.25,
                           "stroke-dasharray": "5,5", "stroke-linecap": "round"})
        group = dict(id="g", type="group", children=["a", "b"], wires=[], transform=identity)
        graphs = [line, dict(line, id="b"), group]
        self.assertEqual(edz_native.group_members(graphs, "g"), graphs[:2])
        shifted = [dict(g, startPoint=[1020, 740], endPoint=[1080, 745]) for g in graphs[:2]]
        ref = dict(name="B", type="B", representationType="10", shapes=json.dumps(dict(shapes=shifted)),
                   content=json.dumps(dict(symbol="<g/>", pins=[], offset=[-6, -.5])))
        edz_native.verify_reference(ref, graphs, "g")
        ref["content"] = json.dumps(dict(symbol="<g/>", pins=[], offset=[-6, -1]))
        with self.assertRaisesRegex(ValueError, "artwork geometry"):
            edz_native.verify_reference(ref, graphs, "g")
        ref["content"] = json.dumps(dict(symbol="<g/>", pins=[{"id": 1}], offset=[-6, -.5]))
        with self.assertRaisesRegex(ValueError, "reference layout"):
            edz_native.verify_reference(ref, graphs, "g")
        svg = dict(type="line", svg='<line x1="0" y1="0" x2="12" y2="1" stroke="blue" fill="none" '
                   'stroke-linecap="round" stroke-width="0.25" stroke-dasharray="1,1"/>')
        edz_native.verify_artwork([svg], [line])
        with self.assertRaisesRegex(ValueError, "artwork geometry"):
            edz_native.verify_artwork([svg], [dict(line, endPoint=[12, 1])])
        for children in (["a", "a"], ["a", "g"], ["b"], ["a", "missing"]):
            group["children"] = children
            with self.assertRaisesRegex(ValueError, "membership"):
                edz_native.group_members(graphs, "g")

    def test_pinless_text_rotation_follows_the_drawing_origin(self):
        def text(x, pivot):
            svg = f'<text x="{x}" y="2" transform="rotate(-90 {pivot} 2)">ID</text>'
            return [dict(type="text", svg=svg)]

        edz_native.verify_artwork(text(6, 6), text(9, 9))
        with self.assertRaisesRegex(ValueError, "artwork geometry"):
            edz_native.verify_artwork(text(6, 6), text(9, 6))

    def test_measured_contact_and_label_survive_translation_and_y_flip(self):
        source = dict(master="IEC_symbol/1573/0", record="O17", pos="11/25", plug="", label="8;", desc="A;")
        binding = dict(role="contact", master=source["master"], object="17/9", slot=1)
        graph = dict(type="symbol", symbolInfo=dict(symbolLibraryName="IEC_SYS_Symbol", symbolName="ANT",
                     variant="A", variantName="A", representationType=2), position=[6, 9],
                     attributeRecord={"3003": "8", "3004": "A"})

        def verify(item):
            edz_native.verify_placement(item, binding, source, (10, 32), (5, 2), 4)

        verify(graph)
        with self.assertRaisesRegex(ValueError, "location"):
            verify(dict(graph, position=[6, 8.99]))
        with self.assertRaisesRegex(ValueError, "label"):
            verify(dict(graph, attributeRecord={"3003": "9", "3004": "A"}))
        with self.assertRaisesRegex(ValueError, "representation"):
            verify(dict(graph, symbolInfo=dict(graph["symbolInfo"], representationType=4)))

    def test_outline_must_reproduce_all_four_source_corners(self):
        source = dict(master="SPECIAL/14/0", record="O17", pos="36/248", a="0/-140", b="72/0")
        binding = dict(role="outline", master=source["master"], object="17/1")

        def verify(points):
            graph = dict(type="polygon", svg=f'<polygon points="{points}"/>')
            edz_native.verify_placement(graph, binding, source, (32, 252), (1, 2), 4)

        verify("5,6 77,6 77,146 5,146")
        with self.assertRaisesRegex(ValueError, "outline corners"):
            verify("5,6 77,6 77,146 5,145")

    def test_audit_rejects_dropped_views_and_cleared_unresolved_lists(self):
        baseline = dict(input_sha256="hash", view_drawing="1", unresolved="1")
        row = dict(file="a", input_sha256="hash", view_drawing=1, unresolved=0)
        audit_data = dict(counts={}, details=[])
        with self.assertRaisesRegex(ValueError, "drawing inventory"):
            scoring["native_views"](row, audit_data, baseline)
        view = dict(source="4/0", symbols=0, artwork=1, kind="drawing", recovered=0, outlines=0, groups=0,
                    unresolved=0, omitted_fields=0, references=[])
        audit_data["details"].append(dict(part="a", variant="1", matched_views=[view]))
        audit_data["counts"]["pinless_views"] = 1
        with self.assertRaisesRegex(ValueError, "references incomplete"):
            scoring["native_views"](row, audit_data, baseline)


class CatalogScoreTest(unittest.TestCase):
    def test_native_picture_requires_the_correct_material_label_and_bytes(self):
        def photo(letter, data):
            return dict(name=letter, type=letter, representationType="11",
                        content=json.dumps(dict(symbol=f'data:image/jpeg;base64,{data}')))
        main, second = photo("A", "/9j/AQ=="), photo("B", "/9j/AA==")
        second["description"] = "Document 4: $(MD_DOCUMENTS)/pins.jpg"
        photos = {"main.jpg": hashlib.sha256(bytes.fromhex("ffd8ff01")).hexdigest(),
                  "pins.jpg": hashlib.sha256(bytes.fromhex("ffd8ff00")).hexdigest()}
        article = dict(P_ARTICLE_PICTUREFILE="main.jpg", P_ARTICLE_EXTERNAL_DOCUMENT_4="$(MD_DOCUMENTS)/pins.jpg")
        index = dict(pictures={"ref": dict(representationType="11", variants=[main, second])}, layouts={})

        def run(ref="ref"):
            detail = dict(counts=Counter())
            audit["resources"](article, dict(pictureRefKey=ref), {}, index, photos, {}, detail)
            return detail["counts"]

        self.assertEqual(run()["document_native_match"], 1)
        self.assertEqual(run()["originals"], 1)
        self.assertEqual(run("missing")["document_native_match"], 0)
        second["description"] = "Document 5: $(MD_DOCUMENTS)/pins.jpg"
        self.assertEqual(run()["document_native_match"], 0)
        second["description"] = "Document 4: $(MD_DOCUMENTS)/pins.jpg"
        second["content"] = main["content"]
        self.assertEqual(run()["document_native_match"], 0)
        second["name"] = second["type"] = "A"
        with self.assertRaisesRegex(ValueError, "picture variant"):
            run()

    def test_strict_credit_only_for_native_links_and_never_for_graphic_groups(self):
        checks = scoring["stricter_checks"]
        scores = dict(views=(1, 1), images=(2, 2))
        self.assertEqual(checks(scores, 0, 1)["stricter_below_90"], "images")
        self.assertEqual(checks(scores, 1, 1, 1)["stricter_below_90"], "views")
        result = checks(scores, 0, 1, 1)
        self.assertEqual((result["primary_images_ok"], result["native_images_ok"]), (1, 2))
        self.assertEqual(result["stricter_result"], "pass")
        with self.assertRaisesRegex(ValueError, "native document"):
            checks(scores, 0, 1, 2)

    def test_misnamed_tiff_cannot_pass_as_a_byte_identical_jpeg(self):
        for payload in ("SUkqAFRlc3Q=", "TU0AKlRlc3Q="):
            view = dict(content='{"symbol":"data:image/jpeg;base64,' + payload + '"}')
            with self.assertRaisesRegex(ValueError, "TIFF"):
                audit["image_hashes"](dict(variants=[view]))
        with self.assertRaisesRegex(ValueError, "MIME"):
            audit["image_hashes"](dict(variants=[dict(content='{"symbol":"data:image/png;base64,/9j/"}')]))

    def test_per_file_threshold_uses_integers_and_known_empty_groups(self):
        outcome = scoring["outcome"]
        self.assertEqual(outcome(0, 0), "N/A")
        self.assertEqual(outcome(9, 10), "pass")
        self.assertEqual(outcome(8999, 10000), "review")
        with self.assertRaises(ValueError):
            outcome(2, 1)

    def test_raw_and_inexact_values_do_not_match_material_fields(self):
        result = audit["property_result"]
        m = dict(description="Document 2: https://example.com/manual.pdf", materialNo="123")
        self.assertEqual(result("PARTNR", "S.A", m, ["Source part number: S.AB"], False), "unmapped")
        self.assertEqual(result("PARTNR", "S.A", m, ["Source part number: S.A"], False), "label")
        self.assertEqual(result("EXTERNAL_DOCUMENT_1", "https://example.com/manual.pdf", m, [], False), "unmapped")
        self.assertEqual(result("EXTERNAL_DOCUMENT_2", "https://example.com/manual.pdf", m, [], False), "document")
        self.assertEqual(result("IS_ACCESSORY", "1", m, [], False), "unmapped")
        self.assertEqual(result("IS_ACCESSORY", "1", dict(m, accessory=True), [], False), "native")
        self.assertEqual(result("PRODUCTGROUP", "999", dict(m, categoryPath=["a", "b"]), [], False), "unmapped")

    def test_ambiguous_pattern_cannot_claim_physical_coordinates(self):
        position = fromstring('<terminal><terminalPosition name="1" xpos="2.0"/></terminal>')
        source = {"terminal_positions": [dict(kind="terminalPosition", attributes=[["name", "1"], ["xpos", "2.0"]])]}
        article = {"P_ARTICLE_REF_TERMINAL_NAME": "T"}
        for copies in (1, 2):
            c = Counter()
            audit["physical_positions"](fromstring("<part/>"), None, article, {("terminal", "T"): [position] * copies},
                                        source, c)
            self.assertEqual(c["terminal_positions_match"], int(copies == 1))
            self.assertEqual(c["position_errors"], int(copies == 2))

    def test_template_fallbacks_and_unresolved_views_are_separate(self):
        c = Counter(templates=7, candidate=2, box=1, described=2, signal_conflict=1, approx=1,
                    schematic=3, panel=2, images=2, originals=1, lossless_png=1,
                    document_images=1, attributes=20, property_native=2, property_label=6,
                    property_document=1, blank_or_zero=8, property_provenance=2, distinct_labels=1, distinct_values=2)
        scores = scoring["score_counts"](c, 3)
        self.assertEqual(scores["functions"], (3, 7))
        self.assertEqual(scores["views"], (3, 5))
        self.assertEqual(scores["images"], (2, 3))
        self.assertEqual(scores["properties"], (10, 12))

    def test_stricter_check_deducts_only_previously_credited_items(self):
        checks = scoring["stricter_checks"]
        scores = dict(functions=(9, 10), views=(9, 10), images=(10, 10))
        self.assertEqual(checks(scores, 0, 1)["stricter_result"], "pass")
        result = checks(scores, 1, 2)
        self.assertEqual(result["views_with_symbols_or_layout"], 8)
        self.assertEqual(result["stricter_below_90"], "views + images")
        self.assertEqual(scores["views"], (9, 10))
        self.assertEqual(checks(dict(scores, functions=(8, 10)), 0, 0)["stricter_below_90"], "functions")

    def test_duplicate_failed_mismatched_and_truncated_records_fail(self):
        with self.assertRaises(ValueError):
            scoring["keyed"]([dict(file="A"), dict(file="A")])
        with self.assertRaises(ValueError):
            scoring["keyed"]([dict(file="A", failure="invalid XML")])
        row = dict(file="A", input_sha256="input", materials="1", attributes="1")
        output = dict(sha256="input", ads_sha256="output", validation=dict(valid=True, errors=[]))
        record = dict(sha256="input", ads_sha256="other", counts=dict(materials=1, paired=1, expected=1), details=[{}])
        with self.assertRaisesRegex(ValueError, "ADS differ"):
            scoring["check_pair"](row, output, record)
        record["ads_sha256"] = "output"
        with self.assertRaisesRegex(ValueError, "inventory changed"):
            scoring["check_pair"](row, output, record)


class CoverageTest(unittest.TestCase):
    def test_antenna_keeps_the_part_number_when_only_overview_agrees(self):
        check = audit["connection_evidence"]
        props = dict(connectiondesignation="1", connectiondescription="WLAN 1")
        row = dict(id=1, symbolLibraryName="IEC_SYS_Symbol", symbolName="ANT",
                   linkPointIndex="1", linkPointDesc="WLAN 1", isMainFunction=False)
        view = dict(object="17/1", master="1573", definition="430/1/1", plug="", designation="1;",
                    description="WLAN 1;", variant=0, overview=True)
        other = dict(view, overview=False, designation="1a;", description="WLAN 1.1;")
        self.assertEqual(check("430/1/1", props, row, [other, view], {}, set()), ("antenna", view))
        self.assertIsNone(check("430/1/1", props, row, [other], {}, set()))
        for field, value in (("featureDefinition", "天线"), ("symbolName", "DCP"), ("linkPointIndex", "1a"),
                             ("isMainFunction", True), ("symbolId", 1019)):
            self.assertIsNone(check("430/1/1", props, {**row, field: value}, [view], {}, set()))

    def test_variable_device_requires_all_four_slots_and_one_primary_object(self):
        check = audit["connection_evidence"]
        props = dict(connectiondesignation="1\n1.1\n1.2\n1.3", connectiondescription="L\nL\nL\nL")
        row = dict(id=1, featureDefinition="设备连接点，常规", featureDesc="设备连接点，可变（4 个连接点）",
                   linkPointIndex="1 1.1 1.2 1.3", linkPointDesc="L\nL\nL\nL", isMainFunction=False)
        obj = dict(object="17/1", master="529", definition="1302/99/1", plug="", designation="1;1.1;1.2;1.3",
                   description="L;L;L;L", variant=0)
        self.assertEqual(check("1302/99/1", props, row, [obj, dict(obj, variant=1)], {}, set()),
                         ("variable_device", obj))
        self.assertIsNone(check("1302/99/1", props, row, [obj, obj], {}, set()))
        for key, value in (("linkPointIndex", "1 1.1 1.3 1.2"), ("linkPointDesc", "L"), ("symbolName", "DCP2"),
                           ("featureDesc", ""), ("featureDefinition", "PE 设备连接点")):
            self.assertIsNone(check("1302/99/1", props, {**row, key: value}, [obj], {}, set()))

    def test_power_rows_require_literal_signals_and_review_flags(self):
        check = audit["power_match"]
        card = dict(id=2, featureDefinition="PLC 连接点, PLC卡电源(-)", linkPointDesc="0V_P2",
                    linkPointIndex="X11.2", plugLocationAuto="X11", isMainFunction=False)
        terminals = {("X11", "2"): [("300/2/7", "0V_P2")]}
        self.assertEqual(check("300/2/7", "X11", "2", "0V_P2", card, set(), terminals), "card_minus")
        for field, value in (("plugLocationAuto", "X1"), ("linkPointIndex", "2"), ("linkPointDesc", "0V"),
                             ("featureDefinition", "PLC 连接点, PLC电源(-)"), ("isMainFunction", True),
                             ("symbolName", "PLCC"), ("featureId", 3939), ("potentialType", "PE")):
            with self.subTest(field=field):
                self.assertIsNone(check("300/2/7", "X11", "2", "0V_P2", {**card, field: value}, set(), terminals))
        dual = dict(card, featureDefinition="PLC 连接点, PLC卡电源(未定义)", linkPointDesc="N/-",
                    featureDesc="源信号 N/-，请核对中性线或负极")
        terminals["X11", "2"] = [("300/2/7", "N/-")]
        self.assertIsNone(check("300/2/7", "X11", "2", "N/-", dual, {2}, terminals))
        terminals["X11", "1"] = [("300/2/5", "L/+")]
        self.assertEqual(check("300/2/7", "X11", "2", "N/-", dual, {2}, terminals), "card_dual")
        self.assertIsNone(check("300/2/7", "X11", "2", "N/-", dual, set(), terminals))
        del dual["featureDesc"]
        self.assertIsNone(check("300/2/7", "X11", "2", "N/-", dual, {2}, terminals))

    def test_power_rows_need_unique_links_and_source_order(self):
        templates = fromstring('<part><functiontemplate functiondefcategory="300" functiondefgroup="2" '
                               'functiondefid="1" pos="1" connectionDesignation="3" connectiondescription="R1_in" '
                               'idx1="n.c."/><functiontemplate functiondefcategory="300" functiondefgroup="3" '
                               'functiondefid="7" pos="2" connectionDesignation="4" connectiondescription="0V GND"/></part>')
        relay = dict(id=1, featureDefinition="PLC 连接点, PLC卡电源(未定义)", isMainFunction=False,
                     linkPointIndex="3", linkPointDesc="R1_in")
        supply = dict(id=2, featureDefinition="PLC 连接点, PLC电源(-)", isMainFunction=False,
                      linkPointIndex="4", linkPointDesc="0V GND")
        links = [dict(templateIndex=i, rowId=i + 1) for i in range(2)]
        for rows, refs, matched, errors in (([relay, supply], links, 2, 0), ([supply, relay], links, 2, 1),
                                            ([relay, supply], [], 0, 0), ([relay, supply, dict(relay, id=3)], links, 1, 0)):
            other = dict(features=rows, edzImport=dict(templateRows=refs))
            detail = dict(counts=Counter(), definitions=defaultdict(Counter))
            audit["functions"](templates, other, [], detail, [])
            self.assertEqual(detail["counts"]["power_match"], matched)
            self.assertEqual(detail["counts"]["power_mismatch"], errors)
        other = dict(features=[dict(id=2, linkPointIndex="5"), relay], edzImport=dict(templateRows=links[:1]))
        detail = dict(counts=Counter(), definitions=defaultdict(Counter))
        audit["functions"](templates[:1], other, [], detail, [])
        self.assertEqual(detail["counts"]["power_match"], 1)
        self.assertEqual(detail["counts"]["power_mismatch"], 1)

    def test_cable_definition_and_core_fields_are_not_pin_labels(self):
        check = audit["cable_match"]
        article = dict(P_ARTICLE_CABLEWIRECOUNT="3", P_ARTICLE_CABLEWIRECROSSSECTION="0,75",
                       P_ARTICLE_WIRECROSSSECTION_UNIT="1", P_ARTICLE_CABLEDESIGNATION="PVC 3G0,75mm²")
        main = dict(id=1, featureDefinition="电缆定义", symbolLibraryName="SPECIAL", symbolName="CABDL",
                    isMainFunction=True, linkPointIndex=None)
        self.assertEqual(check("400/1/1", 0, {}, main, article), "cable_definition")
        for k, v in (("symbolName", "SH"), ("isMainFunction", False), ("cableColor", "BN"), ("featureId", 3764)):
            self.assertIsNone(check("400/1/1", 0, {}, {**main, k: v}, article))
        core = dict(id=2, featureDefinition="芯线/导线", symbolLibraryName="SPECIAL", symbolName="CDP",
                    isMainFunction=False, linkPointIndex=None, cableColor="BN", cabDiameter="0,75", cabUnit="mm²")
        props = dict(connectiondesignation="BN", terminalnr="0,75")
        self.assertEqual(check("4/1/4", 1, props, core, article), "cable_core")
        for k, v in (("cabDiameter", "0,5"), ("cabUnit", "mm"), ("cableColor", "BU"), ("symbolName", "CABDL"),
                     ("plugLocationAuto", "0,75"), ("linkPointIndex", "0,75.BN"), ("symbolId", 176)):
            with self.subTest(field=k):
                self.assertIsNone(check("4/1/4", 1, props, {**core, k: v}, article))
        self.assertIsNone(check("4/1/4", 1, props, core, dict(article, P_ARTICLE_CABLEDESIGNATION="3G0,5mm²")))
        unsized = dict(connectiondesignation="BN")
        self.assertIsNone(check("4/1/4", 1, unsized, core, {}))
        del core["cabUnit"], core["cabDiameter"]
        self.assertEqual(check("4/1/4", 1, unsized, core, {}), "cable_core")

    def test_switch_ports_preserve_designation_and_plug_only_rows(self):
        check = audit["switch_match"]
        port = dict(id=1, featureDefinition="网络电缆连接点/总线电缆连接点, 开关连接点", isMainFunction=False,
                    plugLocationAuto="X101", linkPointIndex="X101.1-8", linkPointDesc="Ethernet 1")
        self.assertTrue(check(port, "X101", "1-8", "Ethernet 1"))
        for field, value in (("plugLocationAuto", "X102"), ("linkPointDesc", ""), ("linkPointIndex", "X101.1"),
                             ("featureDefinition", "网络电缆连接点/总线电缆连接点, 常规"), ("isMainFunction", True),
                             ("symbolName", "NWB1CPPOJIC"), ("featureId", 3956)):
            with self.subTest(field=field):
                self.assertFalse(check({**port, field: value}, "X101", "1-8", "Ethernet 1"))
        usb = dict(port, id=2, plugLocationAuto="X4", linkPointIndex=None, linkPointDesc="USB")
        self.assertTrue(check(usb, "X4", "", "USB"))
        self.assertFalse(check(dict(usb, linkPointIndex="X4.1"), "X4", "", "USB"))
        self.assertFalse(check(dict(usb, linkPointIndex="X4."), "X4", ".", "USB"))

        templates = fromstring('<part><functiontemplate functiondefcategory="300" functiondefgroup="4" '
                               'functiondefid="5" pos="1" terminalNr="X101" connectionDesignation="1-8" '
                               'connectiondescription="Ethernet 1"/><functiontemplate functiondefcategory="300" '
                               'functiondefgroup="4" functiondefid="5" pos="2" terminalNr="X4" '
                               'connectiondescription="USB"/></part>')
        links = [dict(templateIndex=i, rowId=i + 1) for i in range(2)]
        for rows, errors in (([port, usb], 0), ([usb, port], 1), ([port, usb, dict(usb, id=3)], 1)):
            other = dict(features=rows, edzImport=dict(templateRows=links))
            detail = dict(counts=Counter(), definitions=defaultdict(Counter))
            audit["functions"](templates, other, [], detail, [])
            self.assertEqual(detail["counts"]["switch_match"], 2)
            self.assertEqual(detail["counts"]["switch_mismatch"], errors)

    def test_connector_needs_exact_native_fields_and_parent_definition(self):
        check = audit["connector_match"]
        main = dict(id=1, isMainFunction=True, linkPointIndex=None, featureDefinition="插头定义，母插针")
        self.assertEqual(check("103/1/3", "103/1/3", {}, 0, main), "connector")
        self.assertIsNone(check("103/1/3", "103/1/3", {}, 0, dict(main, linkPointIndex="1")))
        source = dict(terminalnr="01", description="BN")
        pin = dict(id=2, isMainFunction=False, linkPointIndex="01", featureDesc="BN",
                   symbolName="XBD", symbolLibraryName="IEC_SYS_Symbol")
        self.assertEqual(check("101/2/5", "103/1/3", source, 1, pin), "contact")
        self.assertIsNone(check("101/2/5", "103/1/2", source, 1, pin))
        for field, value in (("linkPointIndex", "1"), ("plugLocationAuto", "01"), ("featureDesc", ""),
                             ("symbolName", "XSD"), ("symbolLibraryName", "SPECIAL"), ("symbolId", 294),
                             ("featureDefinition", "母插针，2个连接点"), ("isMainFunction", True)):
            with self.subTest(field=field):
                self.assertIsNone(check("101/2/5", "103/1/3", source, 1, {**pin, field: value}))
        pe = dict(id=3, isMainFunction=False, linkPointIndex="PE", featureDefinition="PE母插针，2个连接点")
        self.assertEqual(check("101/2/7", "103/1/3", {"terminalnr": "PE"}, 2, pe), "pe_contact")
        self.assertIsNone(check("101/2/6", "103/1/3", {"terminalnr": "PE"}, 2, pe))

    def test_sibling_identity_and_template_scope(self):
        part = fromstring('<part P_ARTICLE_PARTNR="M.A" P_ARTICLE_ORDERNR="123">'
                          '<variant P_ARTICLE_VARIANT="CS"><functiontemplate pos="1"/>'
                          '<functiontemplate pos="2"/></variant><variant P_ARTICLE_VARIANT="NFD"/></part>')
        material = dict(materialNo="123", orderNo="123", refKey="mat::123::variant::CS",
                        specification="Variant: CS")
        saved = dict(part=dict(attributes=list(part.items()), function_templates=[]),
                     variant=dict(attributes=list(part[0].items()),
                                  function_templates=[[["pos", "1"]], [["pos", "2"]]]))
        check = audit["sibling_checks"]
        self.assertTrue(all(check(part, part[0], material, saved).values()))
        for key, value in (("refKey", "mat::123::variant::1"), ("orderNo", "124"),
                           ("specification", "Variant: CS · Variant: 1")):
            self.assertFalse(all(check(part, part[0], {**material, key: value}, saved).values()))
        saved["variant"]["function_templates"].reverse()
        self.assertFalse(check(part, part[0], material, saved)["variant_templates"])
        saved["variant"]["attributes"] = list(part[1].items())
        material.update(refKey="mat::123::variant::NFD", specification="Variant: NFD")
        self.assertFalse(check(part, part[1], material, saved)["variant_templates"])
        saved["variant"]["function_templates"].clear()
        self.assertTrue(all(check(part, part[1], material, saved).values()))

    def test_empty_accessory_requires_raw_evidence_and_no_target(self):
        part = fromstring('<part><accessoryposition pos="1"/></part>')
        for raw, rows in ((True, []), (False, []), (True, [dict(materialNo="invented")])):
            detail = dict(counts=Counter(), empty_accessories=[])
            src = dict(part=dict(accessory_positions=[[["pos", "1"]]] if raw else []))
            audit["relationships"](part, None, {}, dict(accessoryItems=rows), src, detail, {})
            self.assertEqual(detail["counts"]["empty_accessories"], 1)
            self.assertEqual(detail["counts"]["accessories"], 0)
            if raw and not rows:
                audit["check_catalog"](detail["counts"])
            else:
                with self.assertRaises(ValueError):
                    audit["check_catalog"](detail["counts"])

    def test_earth_requires_one_physical_pin_and_agreeing_overview(self):
        terminal = fromstring('<terminal><terminalPosition devicetag="X" name="2"/></terminal>')
        overview = dict(plug="X", designation="2", definition="300/3/4", description="FE", object="17/12")
        match = dict(plug="X", designation="2", definition="300/3/4", description="FE",
                     status="signal_conflict", matched=1)
        for positions, views, expected in (
                ([terminal], [overview], 1), ([], [overview], 0), ([terminal, terminal], [overview], 0),
                ([terminal], [overview, overview], 0), ([terminal], [dict(overview, description="PE")], 0)):
            evidence = dict(patterns={"P": positions}, overviews={"a.ema": views})
            detail = dict(counts=Counter(), function_matches=[match.copy()])
            audit["earth_checks"]({"P_ARTICLE_REF_TERMINAL_NAME": "P"}, {"a.ema"}, evidence, detail)
            self.assertEqual(detail["counts"]["earth_pins"], 1)
            self.assertEqual(detail["counts"]["earth_verified"], expected)


if __name__ == "__main__":
    unittest.main()
