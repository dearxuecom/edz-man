//! Restore O17 provenance for decoded EMA variants. OpenECraft
//! renders A186 as text, but does not retain the binding on resolved pins.
use openecraft_edz::EdzFile;
use openecraft_parts::xml::{self, Element};
use serde_json::{json, Value};
use std::collections::BTreeMap;

// The largest RSPE drawings are 4.75 MiB. This is a read limit, not
// permission to inline their raw bytes in the intermediate package.
const DRAWING_XML_BYTES: usize = 5 * 1024 * 1024;

fn functions(variant: &Element) -> Vec<Value> {
    let mut libraries = Vec::new();
    variant.descendants("ESymLib", &mut libraries);
    let names: BTreeMap<_, _> = libraries
        .iter()
        .filter_map(|e| Some((e.attribute("ID")?, e.attribute("Name")?)))
        .collect();
    let mut objects = Vec::new();
    variant.descendants("O17", &mut objects);
    let positions = match variant.attribute("MacroFuncType") {
        Some("1" | "2" | "4") => {
            super::ema_topology::drawing_positions(variant).unwrap_or_default()
        }
        _ => BTreeMap::new(),
    };
    objects
        .into_iter()
        .map(|el| {
            let attr = |k| el.attribute(k).unwrap_or("").trim();
            let plug = el
                .child("P11")
                .and_then(|p| p.attribute("P20406"))
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .unwrap_or_else(|| attr("A194"));
            let mut record = json!({
                "object": attr("A1"),
                "definition": [attr("A1381"), attr("A1382"), attr("A1383")],
                "special": names.get(attr("A1261")) == Some(&"SPECIAL"),
                "master": attr("A1262"),
                "orientation": attr("A1263"),
                "plug": plug,
                "designation": attr("A185"),
                "description": attr("A186"),
            });
            if let Some(at) = positions.get(attr("A1")) {
                if let Some(lib @ ("SPECIAL" | "IEC_symbol")) = names.get(attr("A1261")).copied() {
                    record["placement"] = json!(at);
                    record["library"] = json!(lib);
                }
                if record["special"] == true
                    && attr("A1262") == "14"
                    && attr("A1263") == "0"
                    && record["definition"] == json!(["301", "1", "1"])
                    && attr("A185").is_empty()
                {
                    if let Some(bounds) = super::ema_topology::plc_envelope(variant, el, *at) {
                        record["plc_envelope"] = bounds;
                    }
                }
            }
            // The component named inside the drawing may differ from the
            // catalog number. Preserve both without renaming the part.
            if let Some(number) = el
                .child("P11")
                .and_then(|p| p.attribute("P20100_1"))
                .map(str::trim)
                .filter(|n| !n.is_empty())
            {
                record["part_reference"] = json!(number);
            }
            if attr("A1381") == "300" {
                if let Some(props) = el.child("P11") {
                    // A channel identifier (including "0") is not an absolute address.
                    for (key, field) in [
                        ("P20400", "address"),
                        ("P20405", "dataType"),
                        ("P20407", "channel"),
                    ] {
                        if let Some(value) = props
                            .attribute(key)
                            .map(str::trim)
                            .filter(|v| !v.is_empty())
                        {
                            record["plc"][field] = json!(value);
                        }
                    }
                }
            } else if record["special"] == true {
                let field = match (attr("A1381"), attr("A1262")) {
                    ("301", "1") => Some("plc_frame"),
                    ("301", "14")
                        if attr("A1382") == "1"
                            && attr("A1383") == "1"
                            && attr("A1263") == "0"
                            && attr("A185").is_empty() =>
                    {
                        Some("plc_frame")
                    }
                    ("700" | "801", "0")
                        if attr("A1382") == "99"
                            && attr("A1383") == "1"
                            && attr("A1263") == "0"
                            && attr("A185").chars().all(|c| c == ';') =>
                    {
                        Some("device_frame")
                    }
                    ("1303", "0")
                        if attr("A1382") == "1"
                            && attr("A1383") == "1"
                            && attr("A1263") == "0"
                            && attr("A185").is_empty() =>
                    {
                        Some("device_frame")
                    }
                    _ => None,
                };
                if let Some(key) = field {
                    if let Some(frame) = super::ema_topology::box_frame(variant, el) {
                        record[key] = frame;
                        if (attr("A1262") == "1" && record["definition"] == json!(["301", "1", "1"])
                            || attr("A1262") == "0" && record["definition"] == json!(["1303", "1", "1"]))
                            && attr("A1263") == "0"
                        {
                            if let Some(tag) = positions
                                .get(attr("A1"))
                                .and_then(|at| super::ema_topology::tag_default(el, *at))
                            {
                                record["tag_default"] = tag;
                            }
                        }
                    }
                }
            }
            if let Some(logic) = el.child("S61x183") {
                let rows: Vec<_> = logic.all("S16x1062").map(|row| &row.attributes).collect();
                if !rows.is_empty() {
                    record["logic"] = json!({"attributes":logic.attributes, "rows":rows});
                }
            }
            record
        })
        .collect()
}

// OpenECraft leaves SPECIAL/14 unresolved. Restore only a directly measured
// border that agrees with the decoded insertion point. Never infer contacts.
fn recover_single_line_border(v: &mut Value) -> Option<()> {
    let [reference] = v["unresolved"].as_array()?.as_slice() else {
        return None;
    };
    if reference["record"] != "O17" || reference["master"] != "SPECIAL/14/0" {
        return None;
    }
    let record = v["ema_functions"].as_array()?.iter().find(|r| {
        r["object"] == reference["object"] && r["master"] == "14" && r["special"] == true
    })?;
    let f = &record["plc_frame"];
    let x = f["x"].as_f64()?;
    let y = f["y"].as_f64()?;
    let right = x + f["width"].as_f64()?;
    let bottom = y + f["height"].as_f64()?;
    if reference["placement"]["x"].as_f64()? != x || reference["placement"]["y"].as_f64()? != y {
        return None;
    }
    let prims = v["symbol"]["prims"].as_array_mut()?;
    if !prims
        .iter()
        .all(|p| p.get("Text").is_some() || p.get("Field").is_some())
    {
        return None;
    }
    prims.push(json!({"Poly":{"closed":true,"fill":false,"pts":[
        {"x":x,"y":y},{"x":right,"y":y},{"x":right,"y":bottom},{"x":x,"y":bottom}
    ]}}));
    v.as_object_mut()?.remove("unresolved");
    if let Some(warnings) = v["warnings"].as_array_mut() {
        warnings.retain(|w| w != "library SPECIAL/14/0");
    }
    Some(())
}

fn attach_xml(
    data: &[u8],
    variants: &mut [&mut Value],
    remaining: &mut usize,
) -> Result<(), String> {
    let text = openecraft_edz::decode_text(data);
    let root = xml::parse(text.trim_start_matches('\u{feff}'))?;
    let mut sources = BTreeMap::new();
    for el in root.all("MacroVariant") {
        let number = |key| el.attribute(key)?.parse::<u64>().ok();
        if let (Some(ft @ (1 | 2 | 4 | 6)), Some(id)) =
            (number("MacroFuncType"), number("VariantId"))
        {
            // Ambiguous keys cannot establish provenance.
            sources
                .entry((ft, id))
                .and_modify(|e| *e = None)
                .or_insert(Some(el));
        }
    }
    let source = |v: &Value| {
        let key = (v["function_type"].as_u64()?, v["variant_id"].as_u64()?);
        sources.get(&key).copied().flatten()
    };
    for v in variants.iter_mut() {
        let Some(el) = source(v) else { continue };
        if v["function_type"] == 6 {
            continue;
        }
        let records = functions(el);
        if records.is_empty() {
            continue;
        }
        let size = serde_json::to_vec(&records)
            .map_err(|e| e.to_string())?
            .len();
        *remaining = remaining
            .checked_sub(size)
            .ok_or("EMA 连接点元数据超出预算")?;
        v["ema_functions"] = Value::Array(records);
    }
    super::ema_anchors::resolve(
        text.trim_start_matches('\u{feff}'),
        &sources,
        variants,
        remaining,
    )?;
    for v in variants {
        if let Some(el) = source(v) {
            super::ema_artwork::restore(el, v, remaining);
            if v["function_type"] != 6 {
                if v["function_type"] == 2 {
                    recover_single_line_border(v);
                }
                super::ema_topology::attach(el, v, remaining)?;
            }
            // Source coordinates are strings in the original EPLAN frame.
            // Panel placement objects must never enter the schematic pin graph.
            let mut view = json!({});
            for (key, field) in [
                ("ReferencePoint", "reference_point"),
                ("SelectionArea", "selection_area"),
            ] {
                if let Some(value) = el.attribute(key) {
                    view[field] = json!(value);
                }
            }
            if v["function_type"] == 6 {
                let objects = functions(el);
                if !objects.is_empty() {
                    view["layout_objects"] = Value::Array(objects);
                }
            }
            if view.as_object().is_some_and(|m| !m.is_empty()) {
                let size = serde_json::to_vec(&view).map_err(|e| e.to_string())?.len();
                *remaining = remaining
                    .checked_sub(size)
                    .ok_or("EMA 视图元数据超出预算")?;
                v["ema_view"] = view;
            }
        }
    }
    Ok(())
}

pub fn attach(
    files: &[&EdzFile],
    variants: &mut [Value],
    inline_limit: usize,
    remaining: &mut usize,
) -> Result<(), String> {
    let mut by_name = BTreeMap::<String, Vec<&mut Value>>::new();
    for v in variants.iter_mut().filter(|v| {
        matches!(v["function_type"].as_u64(), Some(1 | 2 | 4 | 6)) || v.get("unresolved").is_some()
    }) {
        let Some(path) = v["macro_source"]["path"].as_str() else {
            continue;
        };
        let name = path
            .rsplit(['/', '\\'])
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        if name.ends_with(".ema") {
            by_name.entry(name).or_default().push(v);
        }
    }
    for (name, mut group) in by_name {
        let mut matches = files.iter().filter(|f| f.name.eq_ignore_ascii_case(&name));
        let Some(file) = matches.next() else { continue };
        // A decoded EDZ drawing may be larger than an inline attachment.
        // Inspect its XML in place without copying it into the asset store.
        // Keep the metadata budget, metadata-only mode and 3D limits intact.
        let drawing = group.iter().any(|v| {
            matches!(v["function_type"].as_u64(), Some(1 | 2 | 4 | 6))
                && v["macro_source"]["attr"].is_string()
        });
        let limit = if drawing && inline_limit > 1 {
            inline_limit.max(DRAWING_XML_BYTES)
        } else {
            inline_limit
        };
        if matches.next().is_some() || (limit != 0 && file.data.len() > limit) {
            continue;
        }
        attach_xml(&file.data, &mut group, remaining)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn direct_placement_and_pinless_envelope_are_relative_to_the_view() {
        let xml = r#"<Root><MacroVariant MacroFuncType="4" VariantId="0"
          ReferencePoint="32/252/0" SelectionArea="28/256/112/108"><ESymLib ID="0" Name="SPECIAL"/>
          <O4><O26><O17 A1="17/1" A1261="0" A1262="14" A1263="0" A1381="301" A1382="1" A1383="1"
            A190="0/-140" A191="72/0"><S40x1201 A762="36/248">
            <S39x761 A751="1" A752="0" A753="0" A754="1"/></S40x1201></O17></O26></O4>
          </MacroVariant></Root>"#;
        let decode = |s: &str| {
            let mut v = json!({"function_type":4,"variant_id":0,"symbol":{"pins":[],"prims":[]}});
            attach_xml(s.as_bytes(), &mut [&mut v], &mut 8192).unwrap();
            v["ema_functions"][0].clone()
        };
        let r = decode(xml);
        assert_eq!(r["library"], "SPECIAL");
        assert_eq!(r["placement"], json!({"x":4.0,"y":4.0}));
        assert_eq!(
            r["plc_envelope"],
            json!({"x":4.0,"y":4.0,"width":72.0,"height":140.0})
        );
        assert!(r.get("plc_frame").is_none());
        assert!(decode(&xml.replace("72/0", "82/0"))
            .get("plc_envelope")
            .is_none());
        assert!(decode(&xml.replace("A751=\"1\"", "A751=\"-1\""))
            .get("placement")
            .is_none());
        assert!(decode(&xml.replace("SPECIAL", "OTHER"))
            .get("plc_envelope")
            .is_none());
    }

    #[test]
    fn single_line_border_needs_matching_record_extents_and_placement() {
        let xml = r#"<Root><MacroVariant MacroFuncType="2" VariantId="0" ReferencePoint="24/260/0">
          <ESymLib ID="0" Name="SPECIAL"/><O4><O26>
            <O17 A1="17/1" A1261="0" A1262="14" A1263="0" A1381="301" A1382="1" A1383="1" A190="0/-40" A191="80/0">
              <S40x1201 A762="24/260"/><S142x5 R7="17/1" A1651="0/-40" A1652="80/0"/>
            </O17></O26></O4></MacroVariant></Root>"#;
        let decode = |s: &str, x: i32| {
            let mut v = json!({"function_type":2,"variant_id":0,"unresolved":[
                {"master":"SPECIAL/14/0","record":"O17","object":"17/1","placement":{"x":x,"y":0}}
            ], "symbol":{"pins":[],"prims":[]}});
            attach_xml(s.as_bytes(), &mut [&mut v], &mut 8192).unwrap();
            v
        };
        let v = decode(xml, 0);
        assert_eq!(
            v["symbol"]["prims"][0]["Poly"]["pts"][2],
            json!({"x":80.0,"y":40.0})
        );
        assert!(v.get("unresolved").is_none());
        for v in [
            decode(xml, 4),
            decode(&xml.replace("R7=\"17/1\"", "R7=\"17/2\""), 0),
            decode(&xml.replace("A191=\"80/0\"", "A191=\"81/0\""), 0),
        ] {
            assert!(v["unresolved"].is_array());
            assert_eq!(v["symbol"]["prims"], json!([]));
        }
    }

    #[test]
    fn edz_drawing_metadata_does_not_require_an_inline_asset() {
        use openecraft_parts::portal::AttachmentKind;
        let mut file = EdzFile {
            part: "M.1".into(),
            name: "panel.ema".into(),
            kind: AttachmentKind::Macro,
            data: br#"<Root><MacroVariant MacroFuncType="6" VariantId="1" ReferencePoint="1/2"/></Root>"#.to_vec(),
        };
        let view = json!({"function_type":6,"variant_id":1,
            "macro_source":{"path":"panel.ema","attr":"P_ARTICLE_GROUPSYMBOLMACRO"}});
        let mut values = [view.clone()];
        attach(&[&file], &mut values, 64, &mut 1024).unwrap();
        assert_eq!(values[0]["ema_view"]["reference_point"], "1/2");
        assert!(attach(&[&file], &mut [view.clone()], 64, &mut 0).is_err());
        let mut ambiguous = [view.clone()];
        attach(&[&file, &file], &mut ambiguous, 64, &mut 1024).unwrap();
        assert_eq!(ambiguous[0], view);
        file.data.resize(DRAWING_XML_BYTES, b' ');
        let mut large = [view.clone()];
        attach(&[&file], &mut large, 64, &mut 1024).unwrap();
        assert_eq!(large[0]["ema_view"]["reference_point"], "1/2");
        let mut metadata = [view.clone()];
        attach(&[&file], &mut metadata, 1, &mut 1024).unwrap();
        assert_eq!(metadata[0], view);
        file.data.push(b' ');
        let mut oversized = [view.clone()];
        attach(&[&file], &mut oversized, 64, &mut 1024).unwrap();
        assert_eq!(oversized[0], view);
    }

    #[test]
    fn source_tag_requires_one_owner_and_matching_default_records() {
        let body = r#"<MacroVariant MacroFuncType="1" ReferencePoint="4/20">
          <ESymLib ID="0" Name="SPECIAL"/>
          <O17 A1="17/3" A1381="301" A1382="1" A1383="1" A1261="0" A1262="1" A1263="0"
               A145="[20012]&lt;20013&gt;&lt;20014&gt;">
            <S40x1201 A762="8/18"/><S89x5 R7="17/3" A1651="0/-64" A1652="328/0"/>
            <P144 P20013="K" P20014="01"/><P150 P20013="K" P20014="01"/>
            <S53x5 A501="-1/-0.5" R7="17/3" A771="20010"/>
          </O17></MacroVariant>"#;
        let tag = |s: &str| functions(&xml::parse(s).unwrap())[0]["tag_default"].clone();
        assert_eq!(
            tag(body),
            json!({"mark":"K","counter":"01","pos":{"x":3.0,"y":2.5}})
        );
        for bad in [
            body.replace("P150 P20013=\"K\"", "P150 P20013=\"Q\""),
            body.replace("R7=\"17/3\" A771", "R7=\"17/4\" A771"),
            body.replace("<P144", "<P11 P20010=\"stored\"/><P144"),
            body.replace("<P144", "<S53x5 A771=\"20010\"/><P144"),
            body.replace("20012", "20015"),
        ] {
            assert_eq!(tag(&bad), Value::Null);
        }
    }

    #[test]
    fn plc_frame_address_and_zero_channel_are_independent() {
        let root = xml::parse(r#"<MacroVariant ReferencePoint="48/252/0"><ESymLib ID="0" Name="SPECIAL"/>
        <O17 A1="17/3" A1381="301" A1261="0" A1262="1">
          <S40x1201 A762="20/252"/><S89x5 R7="17/3" A1651="0/-64" A1652="328/0"/><P144 P20013="K"/></O17>
        <O17 A1381="300"><P11 P20400=" %I0.1 " P20407="0" P20405="BOOL"/></O17>
        <O17 A1381="300"><P11 P20407="2"/></O17>
        <O17 A1381="301" A1261="0" A1262="1" A1="17/4">
          <S40x1201 A762="0/0"/><S89x5 R7="17/3" A1651="0/-64" A1652="328/0"/></O17>
        </MacroVariant>"#).unwrap();
        let r = functions(&root);
        assert_eq!(
            r[0]["plc_frame"],
            json!({"x":-28.0,"y":0.0,"width":328.0,"height":64.0,"mark":"K"})
        );
        assert_eq!(
            r[1]["plc"],
            json!({"address":"%I0.1","channel":"0","dataType":"BOOL"})
        );
        assert_eq!(r[2]["plc"], json!({"channel":"2"}));
        assert!(r[3].get("plc_frame").is_none());
    }

    #[test]
    fn device_frame_needs_its_own_unrotated_border() {
        let xml = r#"<MacroVariant ReferencePoint="10/60"><ESymLib ID="S" Name="SPECIAL"/>
            <O17 A1="17/1" A1381="1303" A1382="1" A1383="1" A1261="S" A1262="0" A1263="0">
              <S40x1201 A762="14/58"/><P144 P20013="U"/>
              <S89x5 R7="17/1" A1651="0/-60" A1652="84/0"/>
            </O17></MacroVariant>"#;
        let frame = |s: &str| functions(&xml::parse(s).unwrap())[0]["device_frame"].clone();
        assert_eq!(
            frame(xml),
            json!({"x":4.0,"y":2.0,"width":84.0,"height":60.0,"mark":"U"})
        );
        assert!(frame(&xml.replace("R7=\"17/1\"", "R7=\"17/9\"")).is_null());
        assert!(frame(&xml.replace("A1263=\"0\"", "A1263=\"2\"")).is_null());
    }

    #[test]
    fn panel_metadata_is_separate_from_electrical_functions() {
        let xml = br#"<Root>
          <MacroVariant MacroFuncType="6" VariantId="0" ReferencePoint="5/10" SelectionArea="0/10/5/0">
            <O17 A1="17/1" A1381="8" A1382="1" A1383="1"/>
          </MacroVariant>
          <MacroVariant MacroFuncType="1" VariantId="0">
            <O17 A1="17/2"><P11 P20100_1="MFG.OTHER"/></O17>
          </MacroVariant></Root>"#;
        let mut panel = json!({"function_type":6,"variant_id":0});
        let mut schematic = json!({"function_type":1,"variant_id":0});
        attach_xml(xml, &mut [&mut panel, &mut schematic], &mut 4096).unwrap();
        assert_eq!(panel["ema_view"]["reference_point"], "5/10");
        assert_eq!(panel["ema_view"]["selection_area"], "0/10/5/0");
        assert_eq!(panel["ema_view"]["layout_objects"][0]["object"], "17/1");
        assert!(panel.get("ema_functions").is_none() && panel.get("topology").is_none());
        assert_eq!(schematic["ema_functions"][0]["part_reference"], "MFG.OTHER");
    }

    #[test]
    fn maps_exact_variant_preserving_duplicate_designations() {
        let xml = br#"<Root><MacroVariant MacroFuncType="6" VariantId="2"><O17 A185="other"/></MacroVariant>
        <MacroVariant MacroFuncType="1" VariantId="2"><ESymLib Name="SPECIAL" ID="1"/>
        <O17 A1="17/1" A1261="1" A185="PE" A186="a&amp;b"><P11 P20406="X1"/></O17>
        <O17 A1="17/2" A185="PE" A194="X2"/></MacroVariant></Root>"#;
        let mut v = json!({"function_type":1,"variant_id":2});
        attach_xml(xml, &mut [&mut v], &mut 4096).unwrap();
        let rows = v["ema_functions"].as_array().unwrap();
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0]["special"], true);
        assert_eq!(rows[0]["description"], "a&b");
        assert_eq!(rows[0]["plug"], "X1");
        assert_eq!(rows[1]["plug"], "X2");
    }

    #[test]
    fn skips_ambiguous_or_over_budget_records() {
        let item =
            r#"<MacroVariant MacroFuncType="1" VariantId="0"><O17 A185="1"/></MacroVariant>"#;
        let mut v = json!({"function_type":1,"variant_id":0});
        attach_xml(
            format!("<R>{item}{item}</R>").as_bytes(),
            &mut [&mut v],
            &mut 4096,
        )
        .unwrap();
        assert!(attach_xml(format!("<R>{item}</R>").as_bytes(), &mut [&mut v], &mut 1).is_err());
        assert!(v.get("ema_functions").is_none());
    }
}

#[cfg(test)]
mod anchor_tests {
    use super::*;

    fn decoded(objects: &str) -> Value {
        let text = format!(
            r#"<EplanPxfRoot Name="fixture" Type="WindowMacro">
          <MacroVariant MacroFuncType="1" VariantId="0" ReferencePoint="8/100">
          <ESymLib Name="SPECIAL" ID="0"/><ESymLib Name="IEC_symbol" ID="1"/>
          <O4><O26>{objects}</O26></O4></MacroVariant></EplanPxfRoot>"#
        );
        let original =
            openecraft_core::symlib::ema::decode_source(&text, Some("fixture.ema"), &[]).unwrap();
        let mut v = serde_json::to_value(&original[0]).unwrap();
        v["macro_source"] = json!({"path":"fixture.ema"});
        attach_xml(text.as_bytes(), &mut [&mut v], &mut 16384).unwrap();
        assert_eq!(v["symbol"]["key"], "user:ema:fixture.ema:1:0");
        v
    }

    #[test]
    fn hidden_bus_slot_preserves_range_or_anonymous_plug_only() {
        let port = r#"<O17 A1="17/1" A1261="0" A1262="36" A1263="2" A185="1-8" A186="Ethernet 1">
            <P11 P20406="X101"/><S40x1201 A762="24/72"/></O17>"#;
        let view = decoded(port);
        let pins = view["symbol"]["pins"].as_array().unwrap();
        assert_eq!(pins.len(), 1);
        assert_eq!(pins[0]["label"], "X101.1-8");
        assert_eq!(pins[0]["pos"], json!({"x":16.0,"y":32.0}));
        assert_eq!(pins[0]["source_object"], "17/1");
        assert_eq!(pins[0]["description"], "Ethernet 1");
        let blank = port.replace(r#"A185="1-8""#, "");
        let view = decoded(&blank);
        assert_eq!(view["symbol"]["pins"][0]["unnamed"], true);
        assert_eq!(view["symbol"]["pins"][0]["label"], "");
        for bad in [
            blank.replace("X101", ""),
            port.replace("1-8", "1;8"),
            port.replace("1-8", "."),
            port.replace("Ethernet 1", "A;B"),
        ] {
            assert_eq!(decoded(&bad)["unresolved"][0]["object"], "17/1");
        }
    }

    #[test]
    fn four_slot_device_requires_ordered_complete_labels() {
        let group = r#"<O17 A1="17/2" A1261="0" A1262="529" A1263="0" A185="3;3.1;3.2;3.3" A186="PE;PE;PE;PE">
            <S40x1201 A762="24/72"/></O17>"#;
        let view = decoded(group);
        let pins = view["symbol"]["pins"].as_array().unwrap();
        assert_eq!(pins.len(), 4);
        assert_eq!(pins[3]["pos"], json!({"x":24.0,"y":40.0}));
        assert_eq!(pins[3]["source_slot"], 4);
        assert_eq!(pins[3]["label"], "3.3");
        assert_eq!(
            decoded(&group.replace("3.2;", ";"))["unresolved"][0]["object"],
            "17/2"
        );
    }

    #[test]
    fn hidden_plug_gets_only_an_anonymous_slot_at_the_measured_origin() {
        let object = r#"<O17 A1="17/8" A1261="0" A1262="38" A1263="2" A185="." A186="MMC">
            <P11 P20406="X1"/><S40x1201 A762="24/72"/></O17>"#;
        let v = decoded(object);
        let pin = &v["symbol"]["pins"][0];
        assert_eq!(pin["label"], "");
        assert_eq!(pin["unnamed"], true);
        assert_eq!(pin["pos"], json!({"x":16.0,"y":28.0}));
        assert_eq!(v["topology"]["ports"][0]["direction"], "Down");
        assert_eq!(v["ema_functions"][0]["designation"], ".");
        for other in [
            object.replace("X1", ""),
            object.replace("A185=\".\"", "A185=\"1\""),
            object.replace("A1263=\"2\"", "A1263=\"0\""),
        ] {
            let skipped = decoded(&other);
            assert_eq!(skipped["unresolved"][0]["object"], "17/8");
            assert!(skipped.get("topology").is_none());
        }
    }

    #[test]
    fn device_points_follow_placement_and_orientation() {
        let v = decoded(
            r#"
        <O17 A1="17/1" A1261="0" A1262="391" A1263="0" A185="1" A186="A1"><P11 P20406="X1"/><S40x1201 A762="24/96"/></O17>
        <O17 A1="17/2" A1261="0" A1262="391" A1263="2" A185="X1.2"><S40x1201 A762="24/60"/></O17>
        <O17 A1="17/3" A1261="0" A1262="391" A1263="0" A185="X1.3"><S40x1201 A762="24/60"><S39x761 A751="0" A752="1" A753="-1" A754="0"/></S40x1201></O17>"#,
        );
        let pins = &v["symbol"]["pins"];
        assert_eq!(pins[0]["label"], "X1.1");
        assert_eq!(pins[0]["description"], "A1");
        assert_eq!(pins[0]["pos"]["y"], 0.0);
        assert_eq!(pins[1]["pos"]["y"], 44.0);
        assert_eq!(pins[2]["pos"]["x"], 12.0);
        assert!(v.get("topology").is_none()); // One rotated placement.
        assert!(v.get("unresolved").is_none());
    }

    #[test]
    fn no_numbers_for_anonymous_contacts_or_grouped_ports() {
        let v = decoded(
            r#"
        <O17 A1="17/1" A1261="1" A1262="1" A1263="0" A185=";"><S40x1201 A762="24/96"/></O17>
        <O17 A1="17/2" A1261="0" A1262="236" A1263="2" A185="1;2"/>
        <O17 A1="17/3" A1261="0" A1262="391" A1263="0" A185="."/>
        <O17 A1="17/4" A1261="1" A1262="391" A1263="0" A185="1"/>"#,
        );
        let pins = v["symbol"]["pins"].as_array().unwrap();
        assert_eq!(pins.len(), 2);
        assert!(pins
            .iter()
            .all(|p| p["unnamed"] == true && p["label"] == ""));
        assert_eq!(v["unresolved"].as_array().unwrap().len(), 3);
        assert_eq!(v["library_anchors"].as_array().unwrap().len(), 3);
    }

    #[test]
    fn restores_only_confirmed_tee_and_corner_directions() {
        let v = decoded(
            r#"
        <O42 A1="42/1" A1261="0" A1262="70" A1263="0"><S40x1201 A762="16/80"/></O42>
        <O42 A1="42/2" A1261="0" A1262="66" A1263="0"><S40x1201 A762="24/80"/></O42>
        <O42 A1="42/3" A1261="0" A1262="66" A1263="0"><S40x1201 A762="32/80"><S39x761 A751="-1" A752="0" A753="0" A754="1"/></S40x1201></O42>"#,
        );
        let junctions = v["connections"]["junctions"].as_array().unwrap();
        assert_eq!(junctions.len(), 2);
        assert_eq!(junctions[1]["dir"], "Right");
        assert_eq!(junctions[1]["variant"], 2);
        assert_eq!(v["unresolved"][0]["object"], "42/3");
    }

    #[test]
    fn distinct_slot_designations_and_reciprocal_transfer() {
        let v = decoded(
            r#"<O17 A1="17/1" A1261="0" A1262="22" A1263="0" A185="L1;L1i">
            <S40x1201 A762="16/96"/><S61x183 A1061="1">
            <S16x1062 A161="1" A163="2"/><S16x1062 A161="2" A163="1"/>
            </S61x183></O17>"#,
        );
        let pins = &v["symbol"]["pins"];
        assert_eq!(pins[0]["label"], "L1");
        assert_eq!(pins[1]["label"], "L1i");
        assert_eq!(pins[0]["pos"]["y"], 1.0);
        assert_eq!(pins[1]["pos"]["y"], 5.0);
        assert_eq!(v["symbol"]["bridges"], json!([[0, 1]]));
        assert_eq!(
            v["topology"]["transfer_pins"],
            json!([[0, 0, 1], [1, 1, 0]])
        );
    }

    #[test]
    fn links_only_unobstructed_facing_contacts_and_keeps_break_ids() {
        let contacts = r#"
            <O17 A1="17/1" A1261="0" A1262="22" A1263="0" A185="L;"><S40x1201 A762="20/96"/></O17>
            <O17 A1="17/2" A1261="0" A1262="22" A1263="2" A185="L;"><S40x1201 A762="20/60"/></O17>"#;
        let v = decoded(contacts);
        let t = &v["topology"];
        assert_eq!(
            t["ports"][1],
            json!({"object":"17/1","direction":"Down","slot":2})
        );
        assert_eq!(t["candidates"], json!([[{"pin":1},{"pin":3}]]));
        assert_eq!(t["blocked"], json!([]));
        assert_eq!(t["routes"], json!([{"from":1, "to":3, "segments":[0]}]));
        // A point at an end blocks that end too. Markers are in document
        // order in the source array, and path order in the blocked segment.
        let markers = r#"
            <O42 A1="42/1" A1261="0" A1262="255" A1263="0"><S40x1201 A762="20/72"/></O42>
            <O42 A1="42/2" A1261="0" A1262="255" A1263="0"><S40x1201 A762="20/94"/></O42>"#;
        let v = decoded(&format!("{markers}{contacts}"));
        assert!(v["topology"].get("routes").is_none());
        assert_eq!(v["topology"]["candidates"], json!([]));
        assert_eq!(
            v["topology"]["blocked"],
            json!([[{"pin":1},{"pin":3},[1,0]]])
        );
        let v = decoded(&contacts.replace("17/2", "17/1"));
        assert!(v.get("topology").is_none());
    }

    #[test]
    fn transfer_addresses_keep_switch_behavior_separate_from_bridges() {
        let v = decoded(
            r#"
          <O17 A1="17/1" A1261="1" A1262="1" A1263="0" A185=";">
            <S40x1201 A762="20/80"/>
            <S61x183 A1061="1"><S16x1062 A161="1" A163="2" A175="a&amp;b"/>
              <S16x1062 A161="2" A163="1"/></S61x183>
          </O17>"#,
        );
        assert_eq!(
            v["topology"]["transfer_pins"],
            json!([[0, 0, 1], [1, 1, 0]])
        );
        assert_eq!(
            v["ema_functions"][0]["logic"]["rows"][0][2],
            json!(["A175", "a&b"])
        );
        assert_eq!(
            v["transfers"][0]["status"],
            "device transfer behavior not verified"
        );
        assert_eq!(v["symbol"]["bridges"], json!([]));
        assert!(v["topology"].get("routes").is_none());
        assert_eq!(v["topology"]["candidates"], json!([]));
    }

    #[test]
    fn corner_arms_and_aligned_pins_do_not_jump_over_obstacles() {
        let objects = r#"
          <O17 A1="17/1" A1261="0" A1262="391" A1263="0" A185="A"><S40x1201 A762="20/68"/></O17>
          <O42 A1="42/1" A1261="0" A1262="70" A1263="0"><S40x1201 A762="20/96"/></O42>
          <O42 A1="42/2" A1261="0" A1262="70" A1263="3"><S40x1201 A762="40/96"/></O42>"#;
        let v = decoded(objects);
        assert_eq!(
            v["topology"]["junction_links"],
            json!([[["Down", "Right"]], [["Down", "Left"]]])
        );
        assert_eq!(
            v["topology"]["candidates"],
            json!([[{"junction":0},{"pin":0}],[{"junction":0},{"junction":1}]])
        );
        assert_eq!(
            v["topology"]["untraced"],
            json!([{"reason":"open","segments":[0,1]}])
        );
        let other = r#"<O17 A1="17/2" A1261="0" A1262="391" A1263="0" A185="B"><S40x1201 A762="40/68"/></O17>"#;
        let complete = decoded(&format!("{objects}{other}"));
        assert_eq!(
            complete["topology"]["routes"],
            json!([{"from":0,"to":1,"segments":[0,2,1]}])
        );
        // A coincident second pin is ambiguous. The horizontal run survives.
        let tie = r#"<O17 A1="17/2" A1261="0" A1262="391" A1263="0" A185="B"><S40x1201 A762="20/68"/></O17>"#;
        let v = decoded(&format!("{objects}{tie}"));
        assert_eq!(
            v["topology"]["candidates"],
            json!([[{"junction":0},{"junction":1}]])
        );
        let v = decoded(&objects.replace("20/68", "20/-500"));
        assert_eq!(
            v["topology"]["candidates"],
            json!([[{"junction":0},{"junction":1}]])
        );
    }

    #[test]
    fn directed_tee_uses_only_its_two_links_and_respects_cuts() {
        let objects = r#"
          <O17 A1="17/1" A1261="0" A1262="391" A1263="0" A185="A"><S40x1201 A762="20/68"/></O17>
          <O17 A1="17/2" A1261="0" A1262="391" A1263="2" A185="B"><S40x1201 A762="20/100"/></O17>
          <O17 A1="17/3" A1261="0" A1262="17" A1263="1" A185="C"><S40x1201 A762="48/84"/><S61x183 A1061="1"/></O17>
          <O42 A1="42/1" A1261="0" A1262="66" A1263="0"><S40x1201 A762="20/84"/></O42>"#;
        let v = decoded(objects);
        assert_eq!(
            v["topology"]["routes"],
            json!([
                {"from":0,"to":1,"segments":[1,0]}, {"from":0,"to":2,"segments":[1,2]}
            ])
        );
        let stop =
            r#"<O42 A1="42/2" A1261="0" A1262="255" A1263="0"><S40x1201 A762="36/84"/></O42>"#;
        let v = decoded(&format!("{objects}{stop}"));
        assert!(v["topology"].get("routes").is_none());
        assert_eq!(
            v["topology"]["blocked"],
            json!([[{"junction":0},{"pin":2},[0]]])
        );
        assert_eq!(
            v["topology"]["untraced"],
            json!([{"segments":[0,1],"reason":"open"}])
        );
    }
}
