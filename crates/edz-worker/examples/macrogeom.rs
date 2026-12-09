//! 只读探查：直接读宏 XML 的原始图元坐标（不经 Frame 变换），
//! 与 decode 后的坐标对比，判定 `UserSymbol.prims` 的 y 方向。
//!
//! 用法：cargo run --release --example macrogeom -- <file.edz> [宏名过滤]

use openecraft_parts::xml::{self, Element};
use std::io::{Cursor, Read};

fn unpack(bytes: &[u8]) -> Result<Vec<(String, Vec<u8>)>, String> {
    if bytes.starts_with(b"PK\x03\x04") {
        return openecraft_core::zip::read_zip(bytes);
    }
    let mut reader = sevenz_rust2::ArchiveReader::new(Cursor::new(bytes), sevenz_rust2::Password::empty())
        .map_err(|e| format!("{e}"))?;
    let mut files = Vec::new();
    reader
        .for_each_entries(|entry, data| {
            let mut buf = Vec::new();
            data.read_to_end(&mut buf)?;
            if !entry.is_directory() {
                files.push((entry.name().replace('\\', "/"), buf));
            }
            Ok(true)
        })
        .map_err(|e| format!("{e}"))?;
    Ok(files)
}

fn xy(s: &str) -> Option<(f64, f64)> {
    let mut it = s.split('/');
    let x = it.next()?.trim().parse::<f64>().ok()?;
    let y = it.next()?.trim().parse::<f64>().ok()?;
    Some((x, y))
}

/// 收集原始 S31x5/O31 线段的 A531/A532（PXF 原生 y 向上），以及 S40x1201 变换。
fn raw_lines(el: &Element, out: &mut Vec<(f64, f64, f64, f64)>, depth: usize) {
    if depth > 64 {
        return;
    }
    if matches!(el.name.as_str(), "S31x5" | "O31") {
        let a = el.attribute("A531").and_then(xy).unwrap_or((0.0, 0.0));
        let b = el.attribute("A532").and_then(xy).unwrap_or((0.0, 0.0));
        out.push((a.0, a.1, b.0, b.1));
    }
    for c in &el.children {
        raw_lines(c, out, depth + 1);
    }
}

fn main() {
    let path = std::env::args().nth(1).expect("usage: macrogeom <file.edz> [filter]");
    let filter = std::env::args().nth(2).unwrap_or_default().to_lowercase();
    let bytes = std::fs::read(&path).expect("read");
    let files = unpack(&bytes).expect("unpack");

    for (p, d) in &files {
        let l = p.to_lowercase();
        if !l.ends_with(".ema") && !l.ends_with(".ems") {
            continue;
        }
        if l.contains("3d") {
            continue;
        }
        if !filter.is_empty() && !l.contains(&filter) {
            continue;
        }
        let text = openecraft_edz::decode_text(d);
        let Ok(root) = xml::parse(text.trim_start_matches('\u{feff}')) else { continue };
        println!("\n==== {p}");
        for v in root.all("MacroVariant") {
            if v.attribute("MacroFuncType") != Some("6") {
                continue;
            }
            let ref_pt = v.attribute("ReferencePoint").unwrap_or("?");
            println!("  ft6 ref={ref_pt}");
            let mut lines = Vec::new();
            raw_lines(v, &mut lines, 0);
            if lines.is_empty() {
                println!("    无原始 S31x5 线段");
                continue;
            }
            let (mut min_x, mut min_y, mut max_x, mut max_y) = (f64::MAX, f64::MAX, f64::MIN, f64::MIN);
            for (ax, ay, bx, by) in &lines {
                for (x, y) in [(*ax, *ay), (*bx, *by)] {
                    min_x = min_x.min(x);
                    min_y = min_y.min(y);
                    max_x = max_x.max(x);
                    max_y = max_y.max(y);
                }
            }
            println!(
                "    原始线段 {} 条  bbox x[{:.3},{:.3}] y[{:.3},{:.3}]  尺寸 {:.3}x{:.3}",
                lines.len(), min_x, max_x, min_y, max_y, max_x - min_x, max_y - min_y
            );
            println!("    前 3 条原始线: {:?}", &lines[..lines.len().min(3)]);
            // O17 的 A190/A191（部件放置框的下左/上右，PXF y 向上）
            let mut o17 = Vec::new();
            v.descendants("O17", &mut o17);
            for el in o17.iter().take(2) {
                println!(
                    "    O17 A190={:?} A191={:?} S40x1201={:?}",
                    el.attribute("A190"),
                    el.attribute("A191"),
                    el.child("S40x1201").and_then(|t| t.attribute("A762"))
                );
            }
        }
        // decode 后的坐标
        if let Ok(vs) = openecraft_core::symlib::ema::decode_source(&text, Some(p), &[]) {
            for v in &vs {
                if v.function_type != 6 {
                    continue;
                }
                let (mut min_x, mut min_y, mut max_x, mut max_y) = (f64::MAX, f64::MAX, f64::MIN, f64::MIN);
                let mut n = 0usize;
                let mut first: Vec<String> = Vec::new();
                for g in &v.symbol.prims {
                    let o = serde_json::to_value(g).unwrap();
                    let Some((kind, body)) = o.as_object().and_then(|m| m.iter().next()) else { continue };
                    let mut pts: Vec<(f64, f64)> = Vec::new();
                    match kind.as_str() {
                        "Line" => {
                            for k in ["a", "b"] {
                                if let Some(q) = body.get(k) {
                                    pts.push((q["x"].as_f64().unwrap_or(0.), q["y"].as_f64().unwrap_or(0.)));
                                }
                            }
                        }
                        "Poly" | "Path" => {
                            for q in body["pts"].as_array().into_iter().flatten() {
                                pts.push((q["x"].as_f64().unwrap_or(0.), q["y"].as_f64().unwrap_or(0.)));
                            }
                        }
                        _ => continue,
                    }
                    for (x, y) in &pts {
                        min_x = min_x.min(*x);
                        min_y = min_y.min(*y);
                        max_x = max_x.max(*x);
                        max_y = max_y.max(*y);
                    }
                    n += 1;
                    if first.len() < 3 && !pts.is_empty() {
                        first.push(format!("{kind} {:?}", pts));
                    }
                }
                println!(
                    "  DECODE ft6 几何图元 {}  bbox x[{:.3},{:.3}] y[{:.3},{:.3}]  尺寸 {:.3}x{:.3}",
                    n, min_x, max_x, min_y, max_y, max_x - min_x, max_y - min_y
                );
                for f in &first {
                    println!("    {f}");
                }
            }
        }
    }
}