//! 取归档内原始 EPLAN parts XML，核对**变体级功能模板**归属。
//!
//! 背景：`openecraft_parts::eplan::part_of` 在变体无 `functiontemplate` 时
//! 回落到父 `<part>` 的模板。若父部件挂的是「1NO+1NC」而某变体名为「2NO」，
//! 该变体会继承错误的触点构成。本工具直接读原始 XML 证实/证伪。
//!
//! 用法：cargo run --example partxml -- <file.edz> [部件号过滤]

use openecraft_parts::xml::{self, Element};
use std::io::{Cursor, Read};

fn attr<'a>(el: &'a Element, name: &str) -> Option<&'a str> {
    el.attributes.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str()).filter(|v| !v.trim().is_empty())
}

fn collect<'a>(el: &'a Element, name: &str, out: &mut Vec<&'a Element>) {
    if el.name.eq_ignore_ascii_case(name) {
        out.push(el);
        return;
    }
    for c in &el.children {
        collect(c, name, out);
    }
}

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

fn main() {
    let mut args = std::env::args().skip(1);
    let Some(path) = args.next() else {
        eprintln!("usage: cargo run --example partxml -- <file.edz> [filter]");
        std::process::exit(2);
    };
    let filter = args.next().unwrap_or_default();
    let bytes = std::fs::read(&path).expect("read");
    let files = unpack(&bytes).expect("unpack");
    let xmls: Vec<(String, String)> = files
        .iter()
        .filter(|(p, _)| p.to_lowercase().ends_with(".xml") && !p.eq_ignore_ascii_case("manifest.xml"))
        .map(|(p, d)| (p.clone(), openecraft_edz::decode_text(d)))
        .collect();
    println!("xml files: {}", xmls.len());
    for (p, _) in &xmls {
        println!("  {p}");
    }

    let mut shared_parent = 0usize;
    let mut variant_own = 0usize;
    let mut no_tpl = 0usize;
    for (_, text) in &xmls {
        let Ok(root) = xml::parse(text.trim_start_matches('\u{feff}')) else { continue };
        let mut parts = Vec::new();
        collect(&root, "part", &mut parts);
        for el in parts {
            let parent_tpl: Vec<&Element> = el.all("functiontemplate").collect();
            let variants: Vec<&Element> = el.all("variant").collect();
            if variants.is_empty() {
                continue;
            }
            for v in &variants {
                let number = attr(v, "P_ARTICLE_PARTNR").or_else(|| attr(el, "P_ARTICLE_PARTNR")).unwrap_or("?");
                if !filter.is_empty() && !number.contains(&filter) {
                    continue;
                }
                let own: Vec<&Element> = v.all("functiontemplate").collect();
                let desc = attr(v, "P_ARTICLE_DESCR1").or_else(|| attr(el, "P_ARTICLE_DESCR1")).unwrap_or("");
                let src = if !own.is_empty() {
                    variant_own += 1;
                    "VARIANT"
                } else if !parent_tpl.is_empty() {
                    shared_parent += 1;
                    "PARENT(shared)"
                } else {
                    no_tpl += 1;
                    "NONE"
                };
                let pins_of = |ts: &[&Element]| -> Vec<String> {
                    ts.iter().filter_map(|t| attr(t, "connectionDesignation").map(|s| s.to_string())).collect()
                };
                println!(
                    "{number} | {src} | own={} parent={} | desc={}",
                    pins_of(&own).join(" / "),
                    pins_of(&parent_tpl).join(" / "),
                    openecraft_parts::language_text(desc)
                );
                // 原始 functiontemplate 属性全 dump：核对指南第 96–102 行的
                // 「符号属性 库;符号号;变量号」到底是哪个属性、哪套编号。
                for t in own.iter().chain(parent_tpl.iter()) {
                    let a: Vec<String> = t
                        .attributes
                        .iter()
                        .map(|(k, v)| format!("{k}={v}"))
                        .collect();
                    println!("    TPL {}", a.join(" | "));
                }
            }
        }
    }
    println!("\nvariant_own={variant_own} shared_parent={shared_parent} no_tpl={no_tpl}");
}
