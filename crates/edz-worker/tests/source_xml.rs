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
    // Two references to one file, a blank ABB placeholder, a missing resource, a box and duplicate PE.
    let part = r#"<partsmanagement length-unit="mm" weight-unit="kg">
        <part P_ARTICLE_PARTNR="ABB.A" P_ARTICLE_NOTE="Voltage: 400 V&#10;Power：5.5 kW">
          <functiontemplate pos="1" functiondefcategory="1303" functiondefgroup="1" functiondefid="1"/>
          <functiontemplate pos="5" functiondefcategory="1302" functiondefgroup="1" functiondefid="2" connectionDesignation="PE"/>
          <functiontemplate pos="9" functiondefcategory="1302" functiondefgroup="1" functiondefid="2" connectionDesignation="PE"/>
          <variant P_ARTICLE_VARIANT="1"/>
        </part></partsmanagement>"#;
    let manifest = r#"<manifest><packages><package type="part" key="ABB.A"><items>
      <item type="partxml" name="part" locator="a.part.xml"/>
      <item type="partxml" name="manufacturer" locator=""/>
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
        assert_eq!(src.manifest_items.len(), 4);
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

#[test]
fn accessory_positions_keep_scope_repeated_targets_and_variant_identity() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add(
        "items/partxml/a.part.xml",
        br#"<partsmanagement>
        <part P_ARTICLE_PARTNR="SIE.R">
          <accessoryposition partnr="SIE.X" pos="1" necessary="0" variant="1" parttype="1"/>
          <accessoryposition partnr="SIE.X" pos="2" necessary="1" variant="2"/>
          <variant P_ARTICLE_VARIANT="1">
            <accessoryposition partnr="SIE.T" pos="3" variant="2" quantity="3" vendor="keep"/>
            <accessoryposition partnr="SIE.T" pos="4" variant="3"/>
            <accessoryposition pos="5"/>
          </variant>
          <variant P_ARTICLE_VARIANT="2"/>
        </part>
        <part P_ARTICLE_PARTNR="SIE.T">
          <variant P_ARTICLE_VARIANT="1"/><variant P_ARTICLE_VARIANT="2"/>
        </part>
        </partsmanagement>"#,
    );
    let p = convert_bytes(&zip.finish(), "test.edz", &ResourceLimits::wasm()).unwrap();
    assert_eq!(p.parts.len(), 4);
    let a = &p.parts[0];
    let rows = &a.relationships;
    assert_eq!(rows.len(), 4);
    assert_eq!(rows[0].target_part_id, "part::SIE.X");
    assert_eq!(rows[0].properties["necessary"], "0");
    assert_eq!(rows[1].properties["pos"], "2");
    assert_eq!(rows[1].properties["scope"], "part");
    assert!(!rows[0].resolved && !rows[1].resolved);
    assert!(rows[2].resolved && !rows[3].resolved);
    assert_eq!(rows[2].properties["variant"], "2");
    assert_eq!(rows[2].properties["quantity"], "3");
    assert_eq!(rows[2].properties["sourceIndex"], "0");
    assert_eq!(rows[2].properties["scope"], "variant");
    let src = a.eplan_source.as_ref().unwrap();
    let positions = &src.variant.as_ref().unwrap().accessory_positions;
    assert!(positions[0].contains(&("vendor".into(), "keep".into())));
    assert!(a
        .diagnostics
        .iter()
        .any(|d| d.code == "ACCESSORY_NO_TARGET"));
    assert_eq!(p.parts[1].relationships.len(), 2);
}

#[test]
fn picture_mime_uses_bytes_while_binding_uses_the_manifest_name() {
    for (name, data, mime) in [
        ("a.jpg", &b"\x89PNG\r\n\x1a\n12345678"[..], "image/png"),
        ("a.png", &b"\xff\xd8\xff12345678"[..], "image/jpeg"),
    ] {
        let mut zip = ZipWriter::new("2026-01-01");
        let manifest = format!(
            r#"<manifest><package type="part" key="SIE.A">
            <item type="picture" name="picturefile" locator="{name}"/></package></manifest>"#
        );
        zip.add("manifest.xml", manifest.as_bytes());
        zip.add(
            "items/partxml/a.part.xml",
            br#"<partsmanagement><part P_ARTICLE_PARTNR="SIE.A"/></partsmanagement>"#,
        );
        zip.add(&format!("items/picture/{name}"), data);
        let mut limits = ResourceLimits::wasm();
        limits.max_asset_bytes = 8;
        let p = convert_bytes(&zip.finish(), "test.edz", &limits).unwrap();
        let (bound, id) = &p.parts[0].picture_files[0];
        assert_eq!(bound, name);
        let asset = p.assets.iter().find(|a| &a.id == id).unwrap();
        assert_eq!(asset.mime_type.as_deref(), Some(mime));
        assert_eq!(asset.data, data);
    }
}

#[test]
fn picture_budget_and_owner_aliases_are_independent_of_other_attachments() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", br#"<manifest>
        <package type="part" key="SIE.A"><item type="picture" name="picturefile" locator="a.png"/></package>
        <package type="part" key="SIE.B"><item type="picture" name="picturefile" locator="b.png"/></package>
        <package type="part" key="SIE.C"><item type="picture" name="picturefile" locator="c.png"/></package>
        </manifest>"#);
    zip.add("items/partxml/a.part.xml", br#"<partsmanagement>
        <part P_ARTICLE_PARTNR="SIE.A"/><part P_ARTICLE_PARTNR="SIE.B"/><part P_ARTICLE_PARTNR="SIE.C"/>
        </partsmanagement>"#);
    // Minimal file signature is sufficient to test the attachment store.
    let data = b"\x89PNG\r\n\x1a\n12345678";
    zip.add("items/picture/a.png", data);
    zip.add("items/picture/b.png", data);
    zip.add("items/picture/c.png", b"not png data here");
    let bytes = zip.finish();
    let mut limits = ResourceLimits::wasm();
    limits.max_asset_bytes = 8;
    limits.max_picture_bytes = data.len();
    limits.max_inline_asset_bytes = data.len();
    let p = convert_bytes(&bytes, "test.edz", &limits).unwrap();
    let a = &p.parts[0].picture_files[0];
    let b = &p.parts[1].picture_files[0];
    assert_eq!(a.0, "a.png");
    assert_eq!(b.0, "b.png");
    assert_eq!(a.1, b.1);
    assert_eq!(p.assets.iter().filter(|a| !a.data.is_empty()).count(), 1);
    assert!(p.parts[2].picture_files.is_empty());
    assert_eq!(
        p.assets
            .iter()
            .find(|a| a.filename == "c.png")
            .unwrap()
            .metadata["limit"],
        8
    );
    limits.max_inline_asset_bytes -= 1;
    let limited = convert_bytes(&bytes, "test.edz", &limits).unwrap();
    assert!(limited.parts.iter().all(|p| p.picture_files.is_empty()));
    assert!(limited.assets.iter().all(|a| a.data.is_empty()));
    limits.max_inline_asset_bytes += 1;
    limits.max_picture_bytes -= 1;
    let capped = convert_bytes(&bytes, "test.edz", &limits).unwrap();
    assert!(capped.assets.iter().all(|a| a.data.is_empty()));
    assert_eq!(capped.assets[0].metadata["limit"], data.len() - 1);
}

#[test]
fn component_slots_preserve_quantity_and_resolve_only_unique_variants() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add(
        "items/partxml/a.part.xml",
        br#"<partsmanagement>
      <part P_ARTICLE_PARTNR="DEMO.A">
        <accessoryposition partnr="DEMO.T" variant="2"/>
        <assemblyposition partnr="DEMO.T" variant="1" quantity="0" extra="x"/>
        <componentposition partnr="DEMO.T" count="1,50"/>
        <assemblyposition partnr="DEMO.T" variant="2" quantity="3" count="4"/>
        <variant P_ARTICLE_VARIANT="1">
          <assemblyposition partnr="EXT" quantity=""/>
          <assemblyposition partnr="DEMO.T" variant="2" count="2"/>
          <assemblyposition pos="4"/>
        </variant>
        <variant P_ARTICLE_VARIANT="2"/>
      </part>
      <part P_ARTICLE_PARTNR="DEMO.T">
        <variant P_ARTICLE_VARIANT="1"/><variant P_ARTICLE_VARIANT="2"/>
      </part></partsmanagement>"#,
    );
    let p = convert_bytes(&zip.finish(), "test.edz", &ResourceLimits::wasm()).unwrap();
    let a = &p.parts[0];
    let rows = &a.relationships;
    assert_eq!(rows.len(), 6);
    assert_eq!(p.parts[1].relationships.len(), 4);
    assert!(rows[0].resolved && rows[1].resolved && !rows[2].resolved);
    assert_eq!(rows[1].properties["quantity"], "0");
    assert_eq!(rows[2].properties["quantity"], "1,50");
    assert_eq!(rows[2].properties["sourceIndex"], "1");
    assert!(!rows[3].properties.contains_key("quantity"));
    assert!(!rows[4].resolved && !rows[4].properties.contains_key("quantity"));
    assert_eq!(rows[5].properties["quantity"], "2");
    assert_eq!(rows[5].properties["scope"], "variant");
    let source = a.eplan_source.as_ref().unwrap();
    assert_eq!(source.part.component_positions[0].attributes[3].1, "x");
    assert_eq!(
        source.variant.as_ref().unwrap().component_positions.len(),
        3
    );
    for code in ["COMPONENT_QUANTITY_CONFLICT", "COMPONENT_NO_TARGET"] {
        assert!(a.diagnostics.iter().any(|d| d.code == code));
    }
}

#[test]
fn pattern_positions_bind_only_by_unique_name_and_keep_original_units() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add("items/partxml/items.xml", br#"<partsmanagement>
      <part P_ARTICLE_PARTNR="DEMO.A" P_ARTICLE_REF_TERMINAL_NAME="A" P_ARTICLE_REF_CONSTRUCTION_NAME="D">
        <attributeposition pos="1" P_ARTICLE_ATTRIBUTE_VALUE="0"/>
        <constructionPosition pos="1" offsety="5.40"/>
        <variant P_ARTICLE_VARIANT="1"/>
        <variant P_ARTICLE_VARIANT="2" P_ARTICLE_REF_TERMINAL_NAME="B"/>
      </part></partsmanagement>"#);
    zip.add("items/partxml/patterns.xml", br#"<partsmanagement>
      <terminal P_PART_TERMINAL_NAME="A"><terminalPosition name="1" xpos="4.0"/></terminal>
      <terminal P_PART_TERMINAL_NAME="B"><terminalPosition name="2"/></terminal>
      <terminal P_PART_TERMINAL_NAME="B"><terminalPosition name="3"/></terminal>
      <construction P_PART_CONSTRUCTION_NAME="D"><drillingPosition pos="1" dimension1="3.50"/></construction>
    </partsmanagement>"#);
    let p = convert_bytes(&zip.finish(), "test.edz", &ResourceLimits::wasm()).unwrap();
    let s = p.parts[0].eplan_source.as_ref().unwrap();
    assert_eq!(s.part.properties[0].localized[0].preferred, "0");
    assert_eq!(s.part.construction_positions[0].attributes[1].1, "5.40");
    assert_eq!(s.terminal_positions[0].attributes[1].1, "4.0");
    assert_eq!(s.drilling_positions[0].attributes[1].1, "3.50");
    assert!(p.parts[1]
        .eplan_source
        .as_ref()
        .unwrap()
        .terminal_positions
        .is_empty());
}

#[test]
fn accessory_underscore_alias_respects_variant_scope() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add(
        "items/partxml/a.part.xml",
        br#"<partsmanagement>
      <part P_ARTICLE_PARTNR="DEMO.A" P_ARTICLE_IS_ACCESSORY="1">
        <variant P_ARTICLE_VARIANT="1"/>
        <variant P_ARTICLE_VARIANT="2" P_ARTICLE_ISACCESSORY="0"/>
      </part>
      <part P_ARTICLE_PARTNR="DEMO.B" P_ARTICLE_ISACCESSORY="1"/>
    </partsmanagement>"#,
    );
    let p = convert_bytes(&zip.finish(), "test.edz", &ResourceLimits::wasm()).unwrap();
    assert_eq!(
        p.parts.iter().map(|p| p.accessory).collect::<Vec<_>>(),
        [true, false, true]
    );
}

#[test]
fn localized_fields_and_nested_properties_keep_order_duplicates_and_scope() {
    let mut zip = ZipWriter::new("2026-01-01");
    zip.add("manifest.xml", b"<manifest/>");
    zip.add("items/partxml/a.part.xml", r#"<partsmanagement>
      <part P_ARTICLE_PARTNR="DEMO.A" P_ARTICLE_DESCR1="zh_CN@电机;de_DE@Motor;en_US@{{M; 2@3}};//zh_CN@马达;">
        <userproperty pos="1" P_ARTICLE_FREE_DATA_IDENTNAME="x" P_ARTICLE_FREE_DATA_NEWVALUE="??_??@0;"/>
        <freeproperty pos="1" P_ARTICLE_FREE_DATA_VALUE="de_DE@A;en_US@B;"/>
        <variant P_ARTICLE_VARIANT="1" P_ARTICLE_DESCR2="plain"
                 P_ARTICLE_CONNECTIONMETHOD="de_DE@Schraube;en_US@Screw;"
                 P_ARTICLE_CABLEDESIGNATION="??_??@{{3G0,75mm²}};">
          <userproperty pos="1" P_ARTICLE_FREE_DATA_IDENTNAME="y" extra="opaque">raw</userproperty>
        </variant>
      </part></partsmanagement>"#.as_bytes());
    zip.add("items/partxml/defs.xml", br#"<partsmanagement>
      <propertydefinition identname="x" P_DMUSERPROPDEFTABLEENTRY_DISPLAYNAME="de_DE@Strom;en_US@Current;"/>
      <propertydefinition identname="y"/><propertydefinition identname="y"/>
    </partsmanagement>"#);
    let p = convert_bytes(&zip.finish(), "test.edz", &ResourceLimits::wasm()).unwrap();
    let s = p.parts[0].eplan_source.as_ref().unwrap();
    let desc = &s.part.localized[0];
    assert_eq!(desc.preferred, "M; 2@3");
    assert_eq!(desc.entries.len(), 4);
    assert_eq!(desc.entries[3], ("zh_CN".into(), "马达".into()));
    let properties = &s.part.properties;
    assert_eq!(properties.len(), 2);
    assert_eq!(properties[0].localized[0].preferred, "0");
    assert_eq!(
        properties[0].definition.as_ref().unwrap().localized[0].preferred,
        "Current"
    );
    assert_eq!(properties[1].localized[0].preferred, "B");
    let v = s.variant.as_ref().unwrap();
    assert!(v.localized[0].entries.is_empty());
    assert_eq!(v.localized[0].preferred, "plain");
    assert_eq!(v.localized[1].preferred, "Screw");
    assert_eq!(v.localized[1].entries.len(), 2);
    assert_eq!(v.localized[2].preferred, "3G0,75mm²");
    assert_eq!(v.properties[0].text, "raw");
    assert!(v.properties[0].definition.is_none());
}
