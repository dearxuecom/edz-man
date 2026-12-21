"""Build a labelled assembly control from two public single-product EDZs.

Usage: python3 scripts/e2e/edz-phase8-fixture.py F69.edz F70.edz D02.edz
Uses the same Python dependencies as edz-coverage.py. No network access.
"""
import argparse
import runpy
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

inventory = runpy.run_path(str(Path(__file__).with_name("edz-coverage.py")))["source_inventory"]


def control(files):
    root = ET.Element("partsmanagement", {"length-unit": "mm", "weight-unit": "kg"})
    part = ET.SubElement(root, "part", P_ARTICLE_PARTNR="TEST.DRIVE", P_ARTICLE_ORDERNR="CONTROL",
                         P_ARTICLE_DESCR1="en_US@Derived test component;zh_CN@测试子件;")
    for i, path in enumerate(files, 1):
        [(original, _)] = inventory(path)[0]
        [variant] = original.findall("variant")
        # Keep the original electrical data and templates. Assign synthetic sibling
        # IDs and move catalog text and free properties to the matching variant.
        variant.set("P_ARTICLE_VARIANT", str(i))
        for name in ["P_ARTICLE_DESCR1", "P_ARTICLE_NOTE"]:
            variant.set(name, original.attrib[name])
        variant.extend(original.findall("freeproperty"))
        part.append(variant)

    assembly = ET.SubElement(root, "part", P_ARTICLE_PARTNR="TEST.KIT", P_ARTICLE_ORDERNR="KIT",
                             P_ARTICLE_DESCR1="en_US@Assembly control;zh_CN@测试组件;",
                             P_ARTICLE_DESCR2="en_US@Base;de_DE@Basis;")
    ET.SubElement(assembly, "assemblyposition", pos="1", partnr="TEST.DRIVE", variant="1", quantity="2")
    ET.SubElement(assembly, "componentposition", pos="2", partnr="TEST.DRIVE", variant="2", count="1,50")
    ET.SubElement(assembly, "assemblyposition", pos="3", partnr="EXTERNAL.X", quantity="0")
    for i in ["1", "2"]:
        variant = ET.SubElement(assembly, "variant", P_ARTICLE_VARIANT=i,
                                P_ARTICLE_DESCR2=f"zh_CN@套件{i};en_US@Kit {i};",
                                P_ARTICLE_DESCR3="de_DE@Satz;zh_CN@套;")
        ET.SubElement(variant, "assemblyposition", pos="4", partnr="TEST.DRIVE", variant=i, quantity=i)
        ET.SubElement(variant, "userproperty", pos="1", P_ARTICLE_FREE_DATA_IDENTNAME="TEST.Flag",
                      P_ARTICLE_FREE_DATA_NEWVALUE=f"??_??@{int(i)-1};")
    ET.SubElement(variant, "assemblyposition", pos="5", partnr="TEST.DRIVE")
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", nargs=2, type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = control(args.inputs)
    with ZipFile(args.output, "x") as archive:
        archive.writestr(ZipInfo("manifest.xml"), b"<manifest/>", compress_type=ZIP_DEFLATED)
        archive.writestr(ZipInfo("items/partxml/control.part.xml"), data, compress_type=ZIP_DEFLATED)
