//! Restore PXF graphics omitted or flattened by the upstream EMA decoder.
//! Work in the decoded symbol's millimetres (Y down), never read external paths.
use base64::{engine::general_purpose::STANDARD, Engine};
use openecraft_parts::xml::Element;
use serde_json::{json, Value};
use std::collections::BTreeMap;

fn pair(text: &str) -> Option<[f64; 2]> {
    let (x, y) = text.split_once('/')?;
    let p = [x.parse::<f64>().ok()?, y.parse::<f64>().ok()?];
    p.iter()
        .all(|n| n.is_finite() && n.abs() <= 1e6)
        .then_some(p)
}

fn local(el: &Element, field: &str, origin: [f64; 2]) -> Option<[f64; 2]> {
    let [x, y] = pair(el.attribute(field).unwrap_or("0/0"))?;
    Some([x - origin[0], origin[1] - y])
}

// PXF 1.x writes ExternalFile next to O91. Accept only a known raster
// signature. Never interpolate a path or untrusted SVG into an ADS data URL.
fn image(el: &Element, file: &Element, origin: [f64; 2], budget: usize) -> Option<Value> {
    let name = el.attribute("A1671")?;
    if file.attribute("Path")? != name
        || name.is_empty()
        || ["A1653", "A1654", "A1655", "A1656", "A1657"]
            .iter()
            .any(|k| el.attribute(k).unwrap_or("0") != "0")
        || file.text.len() > budget.min(2 * 1024 * 1024) * 2
    {
        return None;
    }
    el.attribute("A1651")?;
    el.attribute("A1652")?;
    let [x, bottom] = local(el, "A1651", origin)?;
    let [right, y] = local(el, "A1652", origin)?;
    if right <= x || bottom <= y {
        return None;
    }
    let raw: Vec<_> = file
        .text
        .bytes()
        .filter(|c| !c.is_ascii_whitespace())
        .collect();
    let bytes = match file.attribute("Coding")? {
        "Hex" if raw.len() % 2 == 0 => raw
            .chunks_exact(2)
            .map(|p| u8::from_str_radix(std::str::from_utf8(p).ok()?, 16).ok())
            .collect::<Option<Vec<_>>>()?,
        "Base64" => STANDARD.decode(raw).ok()?,
        _ => return None,
    };
    if bytes.len() > 2 * 1024 * 1024 {
        return None;
    }
    let mime = match &bytes[..] {
        [b'G', b'I', b'F', b'8', b'7' | b'9', b'a', ..] => "gif",
        [137, 80, 78, 71, 13, 10, 26, 10, ..] => "png",
        [255, 216, 255, ..] => "jpeg",
        [66, 77, ..] => "bmp",
        _ => return None,
    };
    Some(json!({"Image":{"name":name,
        "data":format!("data:image/{mime};base64,{}",STANDARD.encode(bytes)),
        "corners":[{"x":x,"y":y},{"x":right,"y":y},{"x":right,"y":bottom},{"x":x,"y":bottom}]}}))
}

fn key(x: f64, y: f64) -> (i64, i64) {
    ((x * 1000.).round() as i64, (y * 1000.).round() as i64)
}

pub(super) fn restore(el: &Element, v: &mut Value, remaining: &mut usize) {
    // Some PXF revisions include a zero Z component in this 2D reference.
    let Some(origin) = el
        .attribute("ReferencePoint")
        .and_then(|s| pair(s).or_else(|| pair(s.strip_suffix("/0")?)))
    else {
        return;
    };
    let Some(prims) = v.pointer_mut("/symbol/prims").and_then(Value::as_array_mut) else {
        return;
    };
    let mut paths = BTreeMap::new();
    for (i, p) in prims.iter().enumerate() {
        let pts = &p["Path"]["pts"];
        if let (Some(x), Some(y)) = (pts[0]["x"].as_f64(), pts[0]["y"].as_f64()) {
            paths.entry(key(x, y)).or_insert_with(Vec::new).push(i);
        }
    }
    let mut files = vec![];
    el.descendants("ExternalFile", &mut files);
    let mut images = vec![];
    el.descendants("O91", &mut images);
    let mut by_path = BTreeMap::new();
    for file in files {
        if let Some(path) = file.attribute("Path") {
            by_path
                .entry(path)
                .and_modify(|e| *e = None)
                .or_insert(Some(file));
        }
    }
    let mut restored = 0;
    for record in &images {
        let Some(file) = record
            .attribute("A1671")
            .and_then(|n| by_path.get(n))
            .copied()
            .flatten()
        else {
            continue;
        };
        let Some(prim) = image(record, file, origin, *remaining) else {
            continue;
        };
        let size = serde_json::to_vec(&prim).unwrap().len();
        if size > *remaining {
            continue;
        }
        *remaining -= size;
        prims.push(prim);
        restored += 1;
    }
    // Match the source path before changing it. Multiple coincident starting
    // points are common in relay drawings. Never change generated DCP stems.
    for (tag, field) in [("O31", "A531"), ("O89", "A1651"), ("O34", "A621")] {
        let mut elements = vec![];
        el.descendants(tag, &mut elements);
        for e in elements {
            if e.attribute("A413") != Some("250") {
                continue;
            }
            let mut pts = Vec::new();
            if tag == "O34" {
                for item in e
                    .attribute(field)
                    .unwrap_or("")
                    .trim_end_matches(';')
                    .split(';')
                {
                    let Some([x, y]) = pair(item) else {
                        pts.clear();
                        break;
                    };
                    pts.push([x - origin[0], origin[1] - y]);
                }
            } else {
                let Some(a) = local(e, field, origin) else {
                    continue;
                };
                let Some(b) = local(e, if tag == "O89" { "A1652" } else { "A532" }, origin) else {
                    continue;
                };
                pts = if tag == "O89" {
                    vec![a, [b[0], a[1]], b, [a[0], b[1]]]
                } else {
                    vec![a, b]
                };
            }
            let Some(&[x, y]) = pts.first() else { continue };
            let Some(candidates) = paths.get(&key(x, y)) else {
                continue;
            };
            let Some(i) = candidates.iter().copied().find(|&i| {
                let p = &prims[i]["Path"];
                p["dashed"] == true
                    && p["color"] != json!([255, 0, 255])
                    && p["pts"].as_array().is_some_and(|arr| {
                        arr.len() == pts.len()
                            && arr.iter().zip(&pts).all(|(a, [x, y])| {
                                a["x"].as_f64().is_some_and(|v| (v - x).abs() < 0.001)
                                    && a["y"].as_f64().is_some_and(|v| (v - y).abs() < 0.001)
                            })
                    })
            }) else {
                continue;
            };
            // Legacy 250 is a continuous stroke, not a positive dash length.
            let path = &mut prims[i]["Path"];
            path["dashed"] = json!(false);
            if tag == "O89" {
                // EPLAN rotates a rectangle about its first corner, in radians.
                if let Some(angle) = e
                    .attribute("A1653")
                    .and_then(|a| a.parse::<f64>().ok())
                    .filter(|n| n.is_finite() && *n != 0.)
                {
                    let (s, c) = (-angle).sin_cos();
                    for (p, [u, w]) in path["pts"].as_array_mut().unwrap().iter_mut().zip(pts) {
                        *p = json!({"x":x+(u-x)*c-(w-y)*s,"y":y+(u-x)*s+(w-y)*c});
                    }
                }
            }
        }
    }
    if restored > 0 && restored == images.len() && restored == by_path.len() {
        if let Some(w) = v["warnings"].as_array_mut() {
            w.retain(|a| a != "ExternalFile" && a != "O91");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn artwork_uses_local_coordinates_and_skip_untrusted_payloads() {
        let xml = r#"<MacroVariant ReferencePoint="20/260">
        <O91 A1651="48/228" A1652="76/239" A1671="Logo.gif"/>
        <ExternalFile Coding="Hex" Path="Logo.gif">47494638396101000100800000000000ffffff2c000000000100010000020144003b</ExternalFile>
        <O89 A413="250" A1651="21/258" A1652="23/259" A1653="1.5707963267948966"/>
        </MacroVariant>"#;
        let parse = |s: &str, mut budget| {
            let mut v = json!({"symbol":{"prims":[{"Path":{"dashed":true,"pts":[{"x":1,"y":2},{"x":3,"y":2},{"x":3,"y":1},{"x":1,"y":1}]}}]}});
            restore(
                &openecraft_parts::xml::parse(s).unwrap(),
                &mut v,
                &mut budget,
            );
            v["symbol"]["prims"].take()
        };
        let a = parse(xml, 4096);
        assert_eq!(a[1]["Image"]["corners"][0], json!({"x":28.,"y":21.}));
        assert_eq!(a[0]["Path"]["dashed"], false);
        assert_eq!(a[0]["Path"]["pts"][1]["y"], 0.);
        assert_eq!(parse(&xml.replace("20/260", "20/260/0"), 4096), a);
        assert!(parse(xml, 1)[1].is_null());
        assert!(parse(&xml.replace("47494638", "3c737667"), 4096)[1].is_null());
        assert!(parse(&xml.replace("Path=\"Logo", "Path=\"Other"), 4096)[1].is_null());
    }
}
