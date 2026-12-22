use crate::{
    catalog::Catalog,
    export::{self, Control},
};
use anyhow::Result;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};

fn picture(bytes: &[u8]) -> Option<String> {
    let mime = if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        "png"
    } else if bytes.starts_with(&[255, 216, 255]) {
        "jpeg"
    } else if bytes.starts_with(b"BM") {
        "bmp"
    } else if bytes.starts_with(b"GIF8") {
        "gif"
    } else {
        return None;
    };
    Some(format!(
        "data:image/{mime};base64,{}",
        STANDARD.encode(bytes)
    ))
}

// Same length-prefixed EBitmap record as openecraft-edz/package.rs.
// Keep the source type and letter of every preview, including sparse variants.
pub(super) fn embedded(data: &[u8], file: &str, out: &mut Vec<Value>) {
    let Ok(body) = std::str::from_utf8(data) else {
        return;
    };
    if !body.contains("<VariantPreview") {
        return;
    }
    let Ok(doc) = roxmltree::Document::parse(body) else {
        return;
    };
    for node in doc
        .descendants()
        .filter(|n| n.has_tag_name("VariantPreview"))
    {
        let Some(text) = node.text() else { continue };
        let Some((_, record)) = text.split_once('{') else {
            continue;
        };
        let Some((raw, _)) = record.split_once('}') else {
            continue;
        };
        let mut numbers = raw.split(',').map(str::trim);
        let mut previous = None;
        for _ in 0..16 {
            let Some(value) = numbers.next() else { break };
            if matches!(value, "137" | "255") {
                if let Some(len @ 4..=8_388_608) = previous {
                    let data: Option<Vec<u8>> = std::iter::once(value)
                        .chain(numbers)
                        .take(len)
                        .map(|x| x.parse().ok())
                        .collect();
                    if let Some(uri) = data.filter(|d| d.len() == len).and_then(|d| picture(&d)) {
                        out.push(json!({"file":file,"src":uri,"type":node.attribute("MacroFuncType"),"variant":node.attribute("VariantId")}));
                    }
                }
                break;
            }
            previous = value.parse::<usize>().ok();
        }
    }
}

pub fn get(catalog: &Catalog, id: usize, control: &Control) -> Result<Value> {
    let mut previews = Vec::new();
    let package = export::decode(catalog, &[id], true, control, |path, data| {
        embedded(data, path, &mut previews)
    })?;
    control.check()?;
    let mut photos = Vec::new();
    let mut thumbnail = None;
    let mut mesh = None;
    for a in &package.assets {
        match a.metadata.get("role").and_then(Value::as_str) {
            Some("picture" | "thumbnail") => {
                if let Some(src) = picture(&a.data) {
                    let item = json!({"src":src,"file":a.filename});
                    if a.metadata["role"] == "thumbnail" {
                        thumbnail = Some(item)
                    } else {
                        photos.push(item)
                    }
                }
            }
            Some("model3d") if !a.data.is_empty() => {
                mesh = Some(serde_json::from_slice::<Value>(&a.data)?)
            }
            _ => {}
        }
    }
    if photos.is_empty() {
        photos.extend(thumbnail)
    }
    let mut variants = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for part in &package.parts {
        for v in &part.variants {
            if v["function_type"] == 10 {
                continue;
            }
            let key = (
                &v["macro_source"]["path"],
                &v["function_type"],
                &v["variant_id"],
            );
            if !seen.insert(key) {
                continue;
            }
            variants.push(json!({"function_type":v["function_type"],"variant_id":v["variant_id"],
                "symbol":v["symbol"],"ema_functions":v["ema_functions"],"description":v["description"],
                "file":v["macro_source"]["path"],"unresolved":v["unresolved"].as_array().map_or(0,Vec::len)}));
        }
    }
    let p = &package.parts[0];
    Ok(
        json!({"id":id,"photos":photos,"embedded":previews,"mesh":mesh,
        "variants":variants,"attributes":p.attributes,"templates":p.features.len()}),
    )
}
