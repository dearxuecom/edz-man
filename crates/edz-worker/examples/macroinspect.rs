//! 只读探查：直接解包 EDZ，对 GROUPSYMBOLMACRO 指向的 2D 宏跑 ema::decode，
//! 打印每个 MacroVariant 的原始属性与对象统计（不经 manifest / eplan_macro 匹配）。
//!
//! 用法：cargo run --example macroinspect -- <file.edz> [宏文件名过滤]

use openecraft_parts::xml::{self, Element};
use std::io::{Cursor, Read};

fn unpack(bytes: &[u8]) -> Result<Vec<(String, Vec<u8>)>, String> {
    if bytes.starts_with(b"PK\x03\x04") {
        return openecraft_core::zip::read_zip(bytes);
    }
    let mut reader = sevenz_rust2::ArchiveReader::new(Cursor::new(bytes), sevenz_rust2::Password::empty()).map_err(|e| format!("{e}"))?;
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

fn count_desc(el: &Element, name: &str) -> usize {
    let mut v = Vec::new();
    el.descendants(name, &mut v);
    v.len()
}

fn main() {
    let path = std::env::args().nth(1).expect("usage: macroinspect <file.edz> [filter]");
    let filter = std::env::args().nth(2).unwrap_or_default().to_lowercase();
    let bytes = std::fs::read(&path).expect("read");
    let files = unpack(&bytes).expect("unpack");

    for (p, d) in &files {
        let l = p.to_lowercase();
        if !l.ends_with(".ema") && !l.ends_with(".ems") { continue; }
        if l.contains("3d") { continue; }
        if !filter.is_empty() && !l.contains(&filter) { continue; }
        let text = openecraft_edz::decode_text(d);
        println!("\n==== {p} ({} bytes)", d.len());
        let Ok(root) = xml::parse(text.trim_start_matches('\u{feff}')) else { println!("  parse fail"); continue };
        println!("  root={} Type={:?} Name={:?}", root.name, root.attribute("Type"), root.attribute("Name"));
        for v in root.all("MacroVariant") {
            let ft = v.attribute("MacroFuncType").unwrap_or("?");
            let vid = v.attribute("VariantId").unwrap_or("?");
            println!("  MacroVariant ft={ft} vid={vid} ref={:?} O17={} O5={} O42={} O59={} O70={} O88={} ESymLib={}",
                v.attribute("ReferencePoint"),
                count_desc(v, "O17"), count_desc(v, "O5"), count_desc(v, "O42"),
                count_desc(v, "O59"), count_desc(v, "O70"), count_desc(v, "O88"),
                v.all("ESymLib").count());
            for lib in v.all("ESymLib") {
                println!("    ESymLib ID={:?} Name={:?}", lib.attribute("ID"), lib.attribute("Name"));
            }
            // O17 的符号库/符号号分布
            let mut o17 = Vec::new();
            v.descendants("O17", &mut o17);
            let mut combos: std::collections::BTreeMap<(String, String, String), usize> = Default::default();
            for el in &o17 {
                let lib = el.attribute("A1261").unwrap_or("").to_string();
                let id = el.attribute("A1262").unwrap_or("").to_string();
                let var = el.attribute("A1263").unwrap_or("").to_string();
                *combos.entry((lib, id, var)).or_default() += 1;
            }
            for ((lib, id, var), n) in &combos {
                println!("    O17 lib={lib} sym={id} var={var} x{n}");
            }
            // 前 2 个 O17 的属性全 dump（找 FUNC_SYMB_NAME 等）
            for el in o17.iter().take(2) {
                let attrs: Vec<String> = el.attributes.iter().map(|(k, v)| format!("{k}={v}")).collect();
                println!("    O17 attrs: {}", attrs.join(" | ").chars().take(600).collect::<String>());
                if let Some(p11) = el.child("P11") {
                    let pa: Vec<String> = p11.attributes.iter().map(|(k, v)| format!("{k}={v}")).collect();
                    println!("    O17.P11: {}", pa.join(" | ").chars().take(800).collect::<String>());
                }
            }
        }
        // 直接跑现有 decode 看结果
        match openecraft_core::symlib::ema::decode_source(&text, Some(p), &[]) {
            Ok(vs) => {
                for v in &vs {
                    println!("  DECODE ft={} vid={} prims={} pins={} devices={} unresolved={} warn={:?}",
                        v.function_type, v.variant_id, v.symbol.prims.len(), v.symbol.pins.len(),
                        v.devices.len(), v.unresolved.len(), v.warnings);
                }
            }
            Err(e) => println!("  DECODE ERR: {e}"),
        }
    }
}