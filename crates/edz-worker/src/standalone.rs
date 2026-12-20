//! Standalone EPLAN WindowMacro input. Reuse the EDZ asset/placement pipeline
//! without inventing a parts XML, article number, or manufacturer catalog.
use crate::{
    extractor,
    intermediate::{DiagnosticSeverity, IntermediatePackage},
    limits::ResourceLimits,
};
use anyhow::{anyhow, ensure, Result};
use openecraft_edz::{Edz, EdzFile};
use openecraft_parts::{portal::AttachmentKind, xml, Part};
use serde_json::json;

pub(super) fn extract(
    bytes: &[u8],
    filename: &str,
    limits: &ResourceLimits,
) -> Result<IntermediatePackage> {
    ensure!(bytes.len() <= limits.max_expanded_size, "EMA 超过解包上限");
    let file = filename.rsplit(['/', '\\']).next().unwrap_or(filename);
    let text = openecraft_edz::decode_text(bytes);
    let text = text.trim_start_matches('\u{feff}');
    ensure!(!text.contains("<!DOCTYPE"), "EMA 不支持 DTD");
    let decoded = openecraft_core::symlib::ema::decode_source(text, Some(file), &[])
        .map_err(|e| anyhow!("EMA 解析失败: {e}"))?;
    ensure!(!decoded.is_empty(), "EMA 没有变体");
    let root = xml::parse(text).map_err(|e| anyhow!("EMA XML: {e}"))?;
    let name = root.attribute("Name").unwrap_or_default().trim();
    ensure!(!name.is_empty(), "EMA 没有名称");
    // Two exports often have the same Name and basename. A content-derived
    // identity also survives renames and never embeds a local project path.
    let number = format!("EMA-{:016X}", extractor::fnv1a64(bytes));
    let mut part = Part {
        number: number.clone(),
        description: name.to_owned(),
        ..Part::default()
    };
    let mut has_3d = false;
    for v in decoded {
        let mut value = serde_json::to_value(v)?;
        has_3d |= value["function_type"] == 10;
        value["macro_source"] = json!({"path":file});
        part.eplan_variants.push(value.into());
    }
    if limits.max_inline_asset_bytes != 1 {
        part.picture = root
            .all("VariantPreview")
            .find_map(|preview| thumbnail(&preview.text, limits.max_asset_bytes))
            .unwrap_or_default();
        if has_3d {
            if let Ok(Some(mesh)) = openecraft_edz::layout::model(text) {
                part.model_3d = Some(mesh.into());
            }
        }
    }
    let edz = Edz {
        parts: vec![part],
        files: vec![EdzFile {
            part: number,
            name: file.into(),
            kind: AttachmentKind::Macro,
            data: bytes.to_vec(),
        }],
    };
    let mut pkg = IntermediatePackage::new(file.into());
    pkg.metadata.container = "ema".into();
    pkg.metadata.source_format = "eplan-ema".into();
    pkg.metadata.engine = format!("openecraft-ema {}", env!("CARGO_PKG_VERSION"));
    extractor::build(&edz, limits, &mut pkg)?;
    // ADS requires a non-empty material group. This is an import folder,
    // not an inferred EPLAN product category.
    let folder = "独立窗口宏";
    let category = crate::intermediate::Category {
        id: format!("cat::{folder}"),
        name: folder.into(),
        parent_id: None,
        path: vec![folder.into()],
    };
    pkg.categories = vec![category];
    let p = &mut pkg.parts[0];
    p.category_id = Some(pkg.categories[0].id.clone());
    p.category_path.clone_from(&pkg.categories[0].path);
    p.attributes.clear();
    p.diagnostics
        .retain(|d| !matches!(d.code.as_str(), "NO_FUNCTIONS" | "NO_SIZE" | "NO_PICTURE"));
    p.source_data = Some(
        json!({"macroName":name,"version":root.attribute("Version"),"pxfVersion":root.attribute("PxfVersion"),"syntheticPartNumber":true}),
    );
    pkg.diagnostic(
        DiagnosticSeverity::Info,
        "STANDALONE_EMA",
        "独立窗口宏使用文件内容生成占位编号，无原厂物料号与功能模板。".to_string(),
    );
    if has_3d {
        pkg.diagnostic(
            DiagnosticSeverity::Warning,
            "EMA_3D",
            "ADS 不生成可编辑 3D 模型。可用的宏预览图仅作参考。".to_string(),
        );
    }
    Ok(pkg)
}

// The supported EBitmap stream is a byte count followed by decimal PNG
// bytes. Never allocate from the declared count or trust bitmap dimensions.
fn thumbnail(stream: &str, limit: usize) -> Option<String> {
    let (len, csv) = stream
        .trim()
        .strip_prefix("#,1,1{1,2,16,1,1,")?
        .strip_suffix('}')?
        .split_once(',')?;
    let n = len.parse::<usize>().ok()?;
    if n < 24 || n > limit || n > csv.len() {
        return None;
    }
    let png = csv
        .split(',')
        .take(n + 1)
        .map(|s| s.trim().parse::<u8>())
        .collect::<Result<Vec<_>, _>>()
        .ok()?;
    if png.len() != n || !png.starts_with(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR") {
        return None;
    }
    for dimension in png[16..24].chunks_exact(4) {
        if !(1..=4096).contains(&u32::from_be_bytes(dimension.try_into().ok()?)) {
            return None;
        }
    }
    openecraft_edz::picture::thumbnail(&png)
}

#[cfg(test)]
mod tests {
    use crate::{extractor::extract_bytes, limits::ResourceLimits};
    const XML: &str = r#"<EplanPxfRoot Name="电机" Type="WindowMacro" SourceProject="/private/home">
    <MacroVariant MacroFuncType="1" VariantId="0" ReferencePoint="8/100">
    <ESymLib Name="SPECIAL" ID="0"/><O4><O26>
      <O17 A1="17/1" A1261="0" A1262="391" A1263="0" A185="1"><P11 P20406="X1"/><S40x1201 A762="24/96"/></O17>
    </O26></O4></MacroVariant></EplanPxfRoot>"#;

    #[test]
    fn stable_identity_and_real_anchors() {
        let l = ResourceLimits::wasm();
        for input in [
            XML.as_bytes().to_vec(),
            format!("\u{feff}{XML}")
                .encode_utf16()
                .flat_map(u16::to_le_bytes)
                .collect(),
            format!("\u{feff}{XML}")
                .encode_utf16()
                .flat_map(u16::to_be_bytes)
                .collect(),
        ] {
            let pkg = extract_bytes(&input, r"c:\private\X.EMA", &l).unwrap();
            let p = &pkg.parts[0];
            assert_eq!(pkg.metadata.source_file, "X.EMA");
            assert_eq!(pkg.metadata.source_format, "eplan-ema");
            assert_eq!(pkg.assets[0].data, input);
            assert_eq!(p.source_data.as_ref().unwrap()["macroName"], "电机");
            assert!(!serde_json::to_string(p).unwrap().contains("private"));
            assert!(p.features.is_empty() && p.attributes.is_empty());
            assert_eq!(p.variants[0]["ema_functions"][0]["plug"], "X1");
            assert_eq!(p.variants[0]["symbol"]["pins"][0]["label"], "X1.1");
            let probe =
                extract_bytes(&input, "other.ema", &ResourceLimits::metadata_only()).unwrap();
            assert_eq!(p.part_number, probe.parts[0].part_number);
            assert!(probe.assets.iter().all(|a| a.data.is_empty()));
            assert!(probe.parts[0].variants[0].get("ema_functions").is_none());
        }
    }

    #[test]
    fn rejects_invalid_source_and_over_budget() {
        let mut l = ResourceLimits::wasm();
        for bad in ["<xml".to_owned(),XML.replace("WindowMacro","PageMacro"),
            XML.replace("电机"," "), r#"<EplanPxfRoot Name="x" Type="WindowMacro"/>"#.into(),
            XML.replace("</EplanPxfRoot>",r#"<MacroVariant MacroFuncType="1" VariantId="0" ReferencePoint="8/100"/></EplanPxfRoot>"#)] {
            assert!(extract_bytes(bad.as_bytes(),"x.ema",&l).is_err());
        }
        assert!(extract_bytes(XML.as_bytes(), "x.edz", &l).is_err());
        l.max_expanded_size = XML.len() - 1;
        assert!(extract_bytes(XML.as_bytes(), "x.ema", &l).is_err());
        l.max_expanded_size = XML.len();
        l.max_compressed_size = XML.len() - 1;
        assert!(extract_bytes(XML.as_bytes(), "x.ema", &l).is_err());
        assert!(super::thumbnail("#,1,1{1,2,16,1,1,99999999,137}", 1024).is_none());
    }
}
