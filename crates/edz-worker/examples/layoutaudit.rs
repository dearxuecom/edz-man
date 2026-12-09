//! 只读审计：厂商 ft6 面板宏 → ADS 布局资源的**几何保真度**。
//!
//! 回答三个问题（不是猜测，全部从中间模型算）：
//! 1. ft6 原生包围盒 vs 部件物理宽高 —— 厂商是否已按 mm 1:1 画好？
//!    若原生尺寸≈物理尺寸，`fitSymbol` 的缩放就是**多余**的（还会改变比例）。
//! 2. `fitSymbol` 会丢什么：颜色 / 线宽 / 虚线（Prim2d 无这些字段）、
//!    退化线段（<0.1mm 被 `prim2dToEaShapes` 剔除）、圆（Prim::Circle 未处理）。
//! 3. 有多少部件本该有布局却因缺宽高而没产。
//!
//! 用法：cargo run --release --example layoutaudit -- <intermediate.json>

use serde_json::Value;
use std::collections::BTreeMap;

fn num(v: &Value) -> f64 {
    v.as_f64().unwrap_or(f64::NAN)
}

#[derive(Default, Clone, Copy)]
struct Bounds {
    min_x: f64,
    min_y: f64,
    max_x: f64,
    max_y: f64,
    any: bool,
}

impl Bounds {
    fn inc(&mut self, x: f64, y: f64) {
        if !x.is_finite() || !y.is_finite() {
            return;
        }
        if !self.any {
            *self = Bounds { min_x: x, min_y: y, max_x: x, max_y: y, any: true };
        } else {
            self.min_x = self.min_x.min(x);
            self.min_y = self.min_y.min(y);
            self.max_x = self.max_x.max(x);
            self.max_y = self.max_y.max(y);
        }
    }
    fn w(&self) -> f64 {
        self.max_x - self.min_x
    }
    fn h(&self) -> f64 {
        self.max_y - self.min_y
    }
}

/// serde externally-tagged：`{"Line":{...}}`
fn prim(p: &Value) -> Option<(&str, &Value)> {
    let o = p.as_object()?;
    if o.len() != 1 {
        return None;
    }
    let (k, v) = o.iter().next()?;
    Some((k.as_str(), v))
}

fn point(v: &Value) -> (f64, f64) {
    (num(&v["x"]), num(&v["y"]))
}

#[derive(Default)]
struct Stats {
    parts: usize,
    with_ft6: usize,
    no_dims: usize,
    kinds: BTreeMap<String, usize>,
    styled: usize,
    dashed: usize,
    filled: usize,
    zero_len: usize,
    short_len: usize,
    lines: usize,
    circles: usize,
    texts: usize,
    /// (原生宽/物理宽, 原生高/物理高) 比值分布
    ratios: Vec<(f64, f64)>,
    samples: Vec<String>,
}

fn main() {
    let path = std::env::args().nth(1).expect("usage: layoutaudit <intermediate.json>");
    let text = std::fs::read_to_string(&path).expect("read");
    let pkg: Value = serde_json::from_str(&text).expect("json");
    let mut s = Stats::default();

    for part in pkg["parts"].as_array().expect("parts") {
        s.parts += 1;
        let get_attr = |k: &str| -> f64 {
            part["attributes"]
                .as_array()
                .and_then(|a| a.iter().find(|x| x["key"].as_str() == Some(k)))
                .and_then(|x| x["value"].as_str())
                .and_then(|v| v.parse::<f64>().ok())
                .unwrap_or(0.0)
        };
        let (pw, ph) = (get_attr("width"), get_attr("height"));
        let ft6 = part["variants"].as_array().and_then(|a| {
            a.iter().find(|v| {
                v["function_type"].as_u64() == Some(6)
                    && v["symbol"]["prims"].as_array().is_some_and(|p| !p.is_empty())
            })
        });
        let Some(v) = ft6 else { continue };
        s.with_ft6 += 1;
        if !(pw > 0.0 && ph > 0.0) {
            s.no_dims += 1;
            continue;
        }
        let prims = v["symbol"]["prims"].as_array().expect("prims");
        let mut b = Bounds::default();
        let mut local_kinds: BTreeMap<String, usize> = BTreeMap::new();
        let mut local_styled = 0usize;
        for p in prims {
            let Some((kind, o)) = prim(p) else { continue };
            *s.kinds.entry(kind.to_string()).or_default() += 1;
            *local_kinds.entry(kind.to_string()).or_default() += 1;
            let has_style = o.get("color").is_some_and(|c| !c.is_null())
                || o.get("width").is_some_and(|w| num(w) > 0.0)
                || o.get("dashed").and_then(|d| d.as_bool()).unwrap_or(false);
            if has_style {
                s.styled += 1;
                local_styled += 1;
            }
            if o.get("dashed").and_then(|d| d.as_bool()).unwrap_or(false) {
                s.dashed += 1;
            }
            if o.get("fill").and_then(|d| d.as_bool()).unwrap_or(false) {
                s.filled += 1;
            }
            match kind {
                "Line" => {
                    s.lines += 1;
                    let (ax, ay) = point(&o["a"]);
                    let (bx, by) = point(&o["b"]);
                    b.inc(ax, ay);
                    b.inc(bx, by);
                    let len = ((bx - ax).powi(2) + (by - ay).powi(2)).sqrt();
                    if len <= 1e-9 {
                        s.zero_len += 1;
                    } else if len < 0.1 {
                        s.short_len += 1;
                    }
                }
                "Poly" | "Path" => {
                    for q in o["pts"].as_array().into_iter().flatten() {
                        let (x, y) = point(q);
                        b.inc(x, y);
                    }
                }
                "Circle" => {
                    s.circles += 1;
                    let (cx, cy) = point(&o["c"]);
                    let r = num(&o["r"]);
                    b.inc(cx - r, cy - r);
                    b.inc(cx + r, cy + r);
                }
                "Text" => {
                    s.texts += 1;
                }
                "Image" | "PartPicture" => {
                    for q in o["corners"].as_array().into_iter().flatten() {
                        let (x, y) = point(q);
                        b.inc(x, y);
                    }
                }
                _ => {}
            }
        }
        if b.any && b.w() > 0.0 && b.h() > 0.0 {
            s.ratios.push((b.w() / pw, b.h() / ph));
            if s.samples.len() < 8 {
                let scale = (pw / b.w()).min(ph / b.h());
                s.samples.push(format!(
                    "{} 物理 {:.2}x{:.2}mm 原生 {:.3}x{:.3}mm scale={:.4} 图元 {:?} 带样式 {}",
                    part["part_number"].as_str().unwrap_or("?"),
                    pw, ph, b.w(), b.h(), scale, local_kinds, local_styled
                ));
            }
        }
    }

    println!("=== {} ===", path.rsplit(['/', '\\']).next().unwrap_or(&path));
    println!("部件 {}  有 ft6 {}  缺宽高 {}", s.parts, s.with_ft6, s.no_dims);
    println!("图元类型 {:?}", s.kinds);
    println!("带样式(色/宽/虚线) {}  虚线 {}  填充 {}", s.styled, s.dashed, s.filled);
    println!("线段 {}  零长 {}  <0.1mm {}", s.lines, s.zero_len, s.short_len);
    println!("圆 {}  文本 {}", s.circles, s.texts);
    if !s.ratios.is_empty() {
        let mut rw: Vec<f64> = s.ratios.iter().map(|r| r.0).collect();
        let mut rh: Vec<f64> = s.ratios.iter().map(|r| r.1).collect();
        rw.sort_by(|a, b| a.partial_cmp(b).unwrap());
        rh.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let q = |v: &[f64], p: f64| v[((v.len() as f64 - 1.0) * p) as usize];
        println!(
            "原生宽/物理宽 min={:.4} p50={:.4} max={:.4}",
            rw[0], q(&rw, 0.5), rw[rw.len() - 1]
        );
        println!(
            "原生高/物理高 min={:.4} p50={:.4} max={:.4}",
            rh[0], q(&rh, 0.5), rh[rh.len() - 1]
        );
        let near1 = s.ratios.iter().filter(|(a, b)| (a - 1.0).abs() < 0.02 && (b - 1.0).abs() < 0.02).count();
        println!("原生尺寸≈物理尺寸(±2%) 的部件 {}/{}", near1, s.ratios.len());
    }
    for x in &s.samples {
        println!("  {x}");
    }
}