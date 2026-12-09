//! 真实样本探针：确认 openecraft-edz 在两个 .edz 变体上解析出的内容。
//!
//! 用法（native）：
//!   cargo run --example probe -- <file.edz> [...]
//!
//! 只读上游 OpenECraft，不修改其代码。输出用于确定中间模型的字段映射。

use openecraft_edz::{is_edz, read, report};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("usage: cargo run --example probe -- <file.edz> [...]");
        std::process::exit(2);
    }
    for path in args {
        println!("\n================ {path} ================");
        let bytes = match std::fs::read(&path) {
            Ok(b) => b,
            Err(e) => {
                println!("read error: {e}");
                continue;
            }
        };
        let kind = report::Kind::of(&bytes);
        println!("bytes={} is_edz={} kind={:?}", bytes.len(), is_edz(&bytes), kind);
        let edz = match read(&bytes) {
            Ok(e) => e,
            Err(e) => {
                println!("parse error: {e}");
                continue;
            }
        };
        println!("parts={} files={}", edz.parts.len(), edz.files.len());
        let mut kinds: std::collections::BTreeMap<String, usize> = Default::default();
        for f in &edz.files {
            *kinds.entry(format!("{:?}", f.kind)).or_default() += 1;
        }
        println!("file kinds: {kinds:?}");
        for (i, p) in edz.parts.iter().take(3).enumerate() {
            println!("\n--- part[{i}] ---");
            println!("number={} type={} order={}", p.number, p.type_number, p.order_number);
            println!("manufacturer={} supplier={}", p.manufacturer, p.supplier);
            println!("desc={}", p.description);
            println!("note={}", p.note.replace('\n', " | "));
            println!("top_group={:?} group={} subgroup={}", p.top_group, p.group, p.subgroup);
            println!("size={}x{}x{} weight={}", p.width, p.height, p.depth, p.weight);
            println!("voltage={} current={} power={}", p.voltage, p.current, p.power);
            println!("tech_data={}", p.tech_data.replace('\n', " | "));
            println!("mounting={} rail={:?}", p.mounting, p.mounting_data.rail);
            println!("functions={} {:?}", p.functions.len(), p.functions.iter().map(|f| (format!("{:?}", f.kind), f.pins.clone())).collect::<Vec<_>>());
            println!("connection_points={}", p.connection_points.len());
            println!("eplan_macro={} variants={}", p.eplan_macro, p.eplan_variants.len());
            println!("picture_len={} model_2d={} model_3d={}", p.picture.len(), p.model_2d.is_some(), p.model_3d.is_some());
            println!("accessories={:?} components={:?} fits={:?}", p.accessories, p.components, p.fits);
            println!("symbol={} plan_symbol={} identifier={}", p.symbol, p.plan_symbol, p.identifier);
            println!("price={} {} per {} pack={} {}", p.price, p.currency, p.price_unit, p.pack_quantity, p.quantity_unit);
            println!("datasheet={} links={}", p.datasheet, p.links.len());
            for (vi, v) in p.eplan_variants.iter().enumerate() {
                let s = serde_json::to_string(v).unwrap_or_default();
                println!("variant[{vi}] len={} keys={:?}", s.len(), v.as_object().map(|o| o.keys().cloned().collect::<Vec<_>>()));
                println!("variant[{vi}] head={}", &s[..s.len().min(1500)]);
            }
        }
        // 全量部件号，用于确认 ABB 大包规模
        println!("\nall numbers (first 20): {:?}", edz.parts.iter().take(20).map(|p| p.number.clone()).collect::<Vec<_>>());
        let with_pic = edz.parts.iter().filter(|p| !p.picture.is_empty()).count();
        let with_var = edz.parts.iter().filter(|p| !p.eplan_variants.is_empty()).count();
        let with_3d = edz.parts.iter().filter(|p| p.model_3d.is_some()).count();
        let with_fn = edz.parts.iter().filter(|p| !p.functions.is_empty()).count();
        println!("coverage: picture={with_pic} variants={with_var} model3d={with_3d} functions={with_fn}");
        println!("files sample: {:?}", edz.files.iter().take(8).map(|f| (f.part.clone(), f.name.clone(), format!("{:?}", f.kind), f.data.len())).collect::<Vec<_>>());
    }
}
