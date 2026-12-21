use edz_worker::{convert_bytes, limits::ResourceLimits};
use openecraft_core::zip::ZipWriter;

fn fixture() -> Vec<u8> {
    let mut writer = ZipWriter::new("2026-01-01");
    writer.add("manifest.xml", b"<manifest/>");
    let xml = r#"<partsmanagement>
      <part P_ARTICLE_PARTNR="SIE.A" vendorField="原值 &amp; more">
        <functiontemplate pos="1" connectionDesignation="FE"/>
        <variant P_ARTICLE_VARIANT="1">
          <functiontemplate pos="2" unknown="keep"/>
          <functiontemplate pos="3" connectionDesignation="1" terminalNr="X10"/>
        </variant>
        <variant P_ARTICLE_VARIANT="2"/>
      </part>
      <part P_ARTICLE_PARTNR="SIE.B"><functiontemplate pos="4"/></part>
    </partsmanagement>"#;
    let data: Vec<u8> = std::iter::once(0xfeffu16)
        .chain(xml.encode_utf16())
        .flat_map(u16::to_le_bytes)
        .collect();
    writer.add("items/partxml/test.part.xml", &data);
    writer.finish()
}

#[test]
fn retains_template_scopes_without_adding_fake_features() {
    let package = convert_bytes(&fixture(), "test.edz", &ResourceLimits::default()).unwrap();
    assert_eq!(package.parts.len(), 3);
    let first = &package.parts[0];
    let source = first.eplan_source.as_ref().unwrap();
    assert_eq!(source.part.attributes[1].1, "原值 & more");
    assert_eq!(source.part.function_templates.len(), 1);
    let variant = source.variant.as_ref().unwrap();
    assert_eq!(variant.function_templates.len(), 2);
    assert_eq!(variant.function_templates[0][1].1, "keep");
    assert_eq!(first.features.len(), 1);
    let second = package.parts[1]
        .eplan_source
        .as_ref()
        .unwrap()
        .variant
        .as_ref()
        .unwrap();
    assert_eq!(second.attributes[0].1, "2");
    assert!(second.function_templates.is_empty());
    let third = package.parts[2].eplan_source.as_ref().unwrap();
    assert!(third.variant.is_none());
    assert_eq!(third.part.function_templates[0][0].1, "4");
}

#[test]
fn metadata_probe_omits_source_payload() {
    let package = convert_bytes(&fixture(), "test.edz", &ResourceLimits::metadata_only()).unwrap();
    assert!(package.parts.iter().all(|p| p.eplan_source.is_none()));
}

#[test]
fn inventory_is_physical_and_source_roles_are_distinct() {
    // Two references to one file, a missing resource, a box and duplicate PE.
    let part = r#"<partsmanagement length-unit="mm" weight-unit="kg">
        <part P_ARTICLE_PARTNR="ABB.A" P_ARTICLE_NOTE="Voltage: 400 V&#10;Power：5.5 kW">
          <functiontemplate pos="1" functiondefcategory="1303" functiondefgroup="1" functiondefid="1"/>
          <functiontemplate pos="5" functiondefcategory="1302" functiondefgroup="1" functiondefid="2" connectionDesignation="PE"/>
          <functiontemplate pos="9" functiondefcategory="1302" functiondefgroup="1" functiondefid="2" connectionDesignation="PE"/>
          <variant P_ARTICLE_VARIANT="1"/>
        </part></partsmanagement>"#;
    let manifest = r#"<manifest><packages><package type="part" key="ABB.A"><items>
      <item type="partxml" name="part" locator="a.part.xml"/>
      <item type="partxml" name="manufacturer" locator="ABB\a.xml"/>
      <item type="partxml" name="supplier" locator="ABB\a.xml"/>
      <item type="picture" name="picturefile" locator="gone.jpg"/>
    </items></package></packages></manifest>"#;
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("items/partxml/a.part.xml", part.as_bytes());
    zip.add("manifest.xml", manifest.as_bytes());
    zip.add("items/partxml/ABB/a.xml", b"<partsmanagement/>");
    zip.add("items/other/readme.txt", b"abc");
    let input = zip.finish();
    for limits in [ResourceLimits::default(), ResourceLimits::metadata_only()] {
        let pkg = convert_bytes(&input, "parts.edz", &limits).unwrap();
        assert_eq!(pkg.metadata.file_count, 4);
        assert_eq!(
            pkg.metadata.expanded_bytes,
            part.len() + manifest.len() + b"<partsmanagement/>abc".len()
        );
        let inv = pkg.metadata.archive.unwrap();
        assert_eq!((inv.xml_files, inv.other_files), (3, 1));
        let part = &pkg.parts[0];
        if limits.max_inline_asset_bytes == 1 {
            assert!(part.eplan_source.is_none() && inv.manifest.is_none());
            continue;
        }
        let manifest = inv.manifest.unwrap();
        assert_eq!(
            (manifest.packages, manifest.items, manifest.unresolved),
            (1, 4, 1)
        );
        assert!(pkg
            .metadata
            .diagnostics
            .iter()
            .any(|d| d.code == "MANIFEST_UNRESOLVED"));
        let src = part.eplan_source.as_ref().unwrap();
        assert_eq!(src.length_unit.as_deref(), Some("mm"));
        assert_eq!(src.weight_unit.as_deref(), Some("kg"));
        assert_eq!(src.manifest_items.iter().filter(|i| i.resolved).count(), 3);
        assert_eq!(
            src.note_fields,
            [
                ("Voltage".into(), "400 V".into()),
                ("Power".into(), "5.5 kW".into())
            ]
        );
        assert_eq!(src.device_boxes.len(), 1);
        assert_eq!(src.device_boxes[0].template_index, 0);
        assert_eq!(part.features.len(), 2);
        assert!(!part.features[0].is_main);
        assert_eq!(part.features[0].properties["sourcePosition"], "5");
        assert_eq!(part.features[1].properties["sourcePosition"], "9");
        assert_eq!(part.features[1].properties["sourceDefinition"], "1302/1/2");
    }
}

#[test]
fn malformed_optional_manifest_does_not_drop_the_source() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest><broken>");
    zip.add("items/partxml/a.part.xml", br#"<partsmanagement><part P_ARTICLE_PARTNR="ABB.A" P_ARTICLE_NOTE="A single line"/></partsmanagement>"#);
    let p = convert_bytes(&zip.finish(), "a.edz", &ResourceLimits::default()).unwrap();
    assert!(p
        .metadata
        .diagnostics
        .iter()
        .any(|d| d.code == "MANIFEST_SKIPPED"));
    let src = p.parts[0].eplan_source.as_ref().unwrap();
    assert!(src.manifest_items.is_empty() && src.note_fields.is_empty());
}

#[test]
fn variant_replaces_parent_templates_and_only_exact_pinless_boxes_are_recognised() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add("items/partxml/a.part.xml", br#"<partsmanagement><part P_ARTICLE_PARTNR="ABB.A">
      <functiontemplate functiondefcategory="1303" functiondefgroup="1" functiondefid="1"/>
      <variant P_ARTICLE_VARIANT="1">
        <functiontemplate functiondefcategory="1303" functiondefgroup="1" functiondefid="2"/>
        <functiontemplate functiondefcategory="1303" functiondefgroup="1" functiondefid="1" connectionDesignation="A"/>
        <functiontemplate functiondefcategory="1303"/>
      </variant>
    </part></partsmanagement>"#);
    let p = convert_bytes(&zip.finish(), "a.edz", &ResourceLimits::default()).unwrap();
    let src = p.parts[0].eplan_source.as_ref().unwrap();
    assert!(src.device_boxes.is_empty());
    assert_eq!(src.variant.as_ref().unwrap().function_templates.len(), 3);
    assert_eq!(
        p.parts[0].features[0].properties["sourceTemplateIndex"],
        "1"
    );
}
