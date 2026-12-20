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
