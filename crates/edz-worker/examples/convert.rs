//! 真实 EDZ → 中间模型 JSON（native CLI，用于端到端验证与 mapper 输入）。
//!
//! 用法：
//!   cargo run --example convert -- <file.edz> [-o out.json] [--summary] [--pretty]
//!
//! `--summary` 只输出轻量摘要（不含资产字节与图元），便于快速查看。

use edz_worker::limits::ResourceLimits;
use std::io::Write;

fn main() {
    let mut args = std::env::args().skip(1).peekable();
    let mut input: Option<String> = None;
    let mut out: Option<String> = None;
    let mut summary = false;
    let mut pretty = false;
    let mut profile = "native".to_string();
    while let Some(a) = args.next() {
        match a.as_str() {
            "-o" | "--out" => out = args.next(),
            "--summary" => summary = true,
            "--pretty" => pretty = true,
            "--profile" => profile = args.next().unwrap_or_else(|| "native".into()),
            _ if input.is_none() => input = Some(a),
            _ => {}
        }
    }
    let limits = match profile.as_str() {
        "wasm" => ResourceLimits::wasm(),
        "meta" | "metadata" => ResourceLimits::metadata_only(),
        _ => ResourceLimits::default(),
    };
    let Some(input) = input else {
        eprintln!("usage: cargo run --example convert -- <file.edz> [-o out.json] [--summary] [--pretty]");
        std::process::exit(2);
    };

    let bytes = match std::fs::read(&input) {
        Ok(b) => b,
        Err(e) => {
            eprintln!("read error: {e}");
            std::process::exit(1);
        }
    };
    let filename = std::path::Path::new(&input).file_name().and_then(|s| s.to_str()).unwrap_or("input.edz");
    let t0 = std::time::Instant::now();
    let pkg = match edz_worker::convert_bytes(&bytes, filename, &limits) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("convert error: {e}");
            std::process::exit(1);
        }
    };
    let elapsed = t0.elapsed();

    let value = if summary {
        serde_json::json!({
            "sourceFile": pkg.metadata.source_file,
            "container": pkg.metadata.container,
            "engine": pkg.metadata.engine,
            "elapsedMs": elapsed.as_millis(),
            "parts": pkg.parts.len(),
            "brands": pkg.brands,
            "series": pkg.series,
            "categories": pkg.categories,
            "featureDefinitions": pkg.feature_definitions,
            "assets": pkg.assets.iter().map(|a| serde_json::json!({
                "id": a.id, "type": a.asset_type, "filename": a.filename,
                "mime": a.mime_type, "bytes": a.data.len(), "metadata": a.metadata,
            })).collect::<Vec<_>>(),
            "fileCount": pkg.metadata.file_count,
            "expandedBytes": pkg.metadata.expanded_bytes,
            "diagnostics": pkg.metadata.diagnostics,
            "partsPreview": pkg.parts.iter().map(|p| serde_json::json!({
                "id": p.id,
                "sourceNumber": p.source_number,
                "partNumber": p.part_number,
                "orderNumber": p.order_number,
                "typeNumber": p.type_number,
                "name": p.name,
                "brandId": p.brand_id,
                "categoryPath": p.category_path,
                "attributes": p.attributes,
                "featureCount": p.features.len(),
                "features": p.features.iter().take(6).collect::<Vec<_>>(),
                "connectionPoints": p.connection_points.len(),
                "variants": p.variants.iter().map(|v| serde_json::json!({
                    "functionType": v.get("function_type"),
                    "prims": v.get("symbol").and_then(|s| s.get("prims")).and_then(|x| x.as_array()).map(|a| a.len()).unwrap_or(0),
                    "keys": v.as_object().map(|o| o.keys().cloned().collect::<Vec<_>>()),
                })).collect::<Vec<_>>(),
                "relationships": p.relationships,
                "imageAssets": p.image_asset_ids,
                "macroAssets": p.macro_asset_ids,
                "thumbnail": p.thumbnail_asset_id,
                "model3d": p.model_3d_asset_id,
                "links": p.links,
                "diagnostics": p.diagnostics,
            })).collect::<Vec<_>>(),
        })
    } else {
        serde_json::to_value(&pkg).unwrap()
    };

    let text = if pretty { serde_json::to_string_pretty(&value).unwrap() } else { serde_json::to_string(&value).unwrap() };
    match out {
        Some(path) => {
            let mut f = std::fs::File::create(&path).expect("create output");
            f.write_all(text.as_bytes()).expect("write output");
            eprintln!("wrote {} ({} bytes) in {:?}", path, text.len(), elapsed);
        }
        None => println!("{text}"),
    }
    eprintln!(
        "parts={} brands={} categories={} featureDefs={} assets={} files={} expanded={} elapsed={:?}",
        pkg.parts.len(), pkg.brands.len(), pkg.categories.len(), pkg.feature_definitions.len(),
        pkg.assets.len(), pkg.metadata.file_count, pkg.metadata.expanded_bytes, elapsed
    );
}
