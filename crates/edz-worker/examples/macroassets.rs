//! 只读探查：EDZ 内符号宏资产 + GROUPSYMBOLMACRO 属性覆盖（方案 A 可行性）。
//!
//! 输出：
//! 1. 归档内 .ems/.ema 清单（大小 + 文件头判断 XML/PXF or 二进制）
//! 2. part XML 中 P_ARTICLE_GROUPSYMBOLMACRO* 各属性的非空计数与样例
//! 3. 宏引用路径能否在归档内解析命中（$(MD_MACROS) 展开 + .ema/.ems 互换）
//!
//! 用法：cargo run --example macroassets -- <file.edz>

use openecraft_parts::xml::{self, Element};
use std::collections::BTreeMap;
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

const ATTRS: &[&str] = &[
    "P_ARTICLE_GROUPSYMBOLMACRO_IEC",
    "P_ARTICLE_GROUPSYMBOLMACRO",
    "P_ARTICLE_GROUPSYMBOLMACRO_NFPA_MM",
    "P_ARTICLE_GROUPSYMBOLMACRO_NFPA_INCH",
    "P_ARTICLE_GROUPSYMBOLMACRO_GB_CCC",
    "P_ARTICLE_GROUPSYMBOLMACRO_GOST",
];

fn main() {
    let path = std::env::args().nth(1).expect("usage: macroassets <file.edz>");
    let bytes = std::fs::read(&path).expect("read");
    let files = unpack(&bytes).expect("unpack");
    println!("== {path}: {} files", files.len());

    // 1. 宏文件清单
    let mut n_ems = 0;
    let mut n_ema = 0;
    for (p, d) in &files {
        let l = p.to_lowercase();
        if l.ends_with(".ems") || l.ends_with(".ema") {
            let head: String = d.iter().take(60).map(|&b| if b.is_ascii_graphic() || b == b' ' { b as char } else { '.' }).collect();
            let is_xml = openecraft_edz::decode_text(d).trim_start().starts_with('<');
            if l.ends_with(".ems") { n_ems += 1; } else { n_ema += 1; }
            println!("MACRO {} {} bytes xml={} head={}", p, d.len(), is_xml, head);
        }
    }
    println!("ems={n_ems} ema={n_ema}");

    // 2. GROUPSYMBOLMACRO 属性统计
    let mut counts: BTreeMap<String, usize> = BTreeMap::new();
    let mut samples: BTreeMap<String, String> = BTreeMap::new();
    let mut refs: Vec<(String, String, String)> = Vec::new(); // (partnr, attr, path)
    let mut total_parts = 0;
    let mut parts_with_any = 0;
    for (p, d) in &files {
        let l = p.to_lowercase();
        if !l.ends_with(".xml") || l == "manifest.xml" { continue; }
        let text = openecraft_edz::decode_text(d);
        let Ok(root) = xml::parse(text.trim_start_matches('\u{feff}')) else { continue };
        let mut els = Vec::new();
        collect(&root, "part", &mut els);
        collect(&root, "variant", &mut els);
        for el in els {
            let nr = attr(el, "P_ARTICLE_PARTNR").unwrap_or("?").to_string();
            total_parts += 1;
            let mut any = false;
            for a in ATTRS {
                if let Some(v) = attr(el, a) {
                    *counts.entry(a.to_string()).or_default() += 1;
                    samples.entry(a.to_string()).or_insert_with(|| format!("{nr} -> {v}"));
                    refs.push((nr.clone(), a.to_string(), v.to_string()));
                    any = true;
                }
            }
            for i in 1..=10 {
                let a = format!("P_ARTICLE_GROUPSYMBOLMACRO_CUSTOM_MACRO_{i}");
                if let Some(v) = attr(el, &a) {
                    *counts.entry(a.clone()).or_default() += 1;
                    samples.entry(a.clone()).or_insert_with(|| format!("{nr} -> {v}"));
                    refs.push((nr.clone(), a, v.to_string()));
                    any = true;
                }
            }
            // 部件列表上的宏路径兜底
            if let Some(v) = attr(el, "P_ARTICLE_MACRO") {
                *counts.entry("P_ARTICLE_MACRO".into()).or_default() += 1;
                samples.entry("P_ARTICLE_MACRO".into()).or_insert_with(|| format!("{nr} -> {v}"));
            }
            if any { parts_with_any += 1; }
        }
    }
    println!("\npart+variant elements={total_parts} withGroupSymbolMacro={parts_with_any}");
    for (a, c) in &counts {
        println!("  {a}: {c}  e.g. {}", samples.get(a).map(String::as_str).unwrap_or(""));
    }

    // 3. 引用解析命中率（basename 大小写不敏感 + .ema/.ems 互换）
    let names: Vec<String> = files.iter().map(|(p, _)| p.to_lowercase()).collect();
    let mut hit = 0;
    let mut miss = 0;
    let mut miss_samples: Vec<String> = Vec::new();
    for (nr, a, r) in &refs {
        let expanded = r.replace("$(MD_MACROS)", "").replace('\\', "/");
        let base = expanded.rsplit('/').next().unwrap_or("").to_lowercase();
        if base.is_empty() { miss += 1; continue; }
        let alt = if base.ends_with(".ema") { format!("{}.ems", &base[..base.len() - 4]) }
                  else if base.ends_with(".ems") { format!("{}.ema", &base[..base.len() - 4]) }
                  else { base.clone() };
        let found = names.iter().any(|n| {
            let nb = n.rsplit('/').next().unwrap_or("");
            nb == base || nb == alt
        });
        if found { hit += 1; } else {
            miss += 1;
            if miss_samples.len() < 10 { miss_samples.push(format!("{nr} [{a}] {r}")); }
        }
    }
    println!("\nref resolve: hit={hit} miss={miss}");
    for m in &miss_samples { println!("  MISS {m}"); }
}