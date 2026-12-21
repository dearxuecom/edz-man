"""Offline regression checks for the EDZ coverage verifier. No manufacturer data needed."""
import runpy
import unittest
from collections import Counter
from pathlib import Path
from xml.etree.ElementTree import fromstring

audit = runpy.run_path(str(Path(__file__).with_name("edz-coverage.py")))


class CoverageTest(unittest.TestCase):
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
