//! Sparse terminal measurements from the SPECIAL and IEC_symbol project
//! libraries documented in docs/development.md. No library artwork or ADS
//! numeric identifiers. Use only to fill gaps left by OpenECraft.
use openecraft_core::{
    geom::p,
    model::{Junction, JunctionKind, TeeDir},
    symbols::Prim,
    symlib::{ema, UserPin, UserSymbol},
};
use openecraft_parts::xml::Element;
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet};

// Ascending A861 slot, A862 offset (mm, EPLAN Y up), A863 direction mask.
type Slot = (i8, i8, u8);
const UP: u8 = 1;
const RIGHT: u8 = 2;
const DOWN: u8 = 4;
const LEFT: u8 = 8;

fn layout(master: &str) -> Option<(&'static str, Vec<Slot>)> {
    let row = |n: i8| (0..n).map(|k| (4 * k, -4, DOWN)).collect();
    let vertical = || vec![(0, 4, UP), (0, -4, DOWN)];
    Some(match master {
        "SPECIAL/391/0" => ("DCPM", vec![(0, 4, UP)]),
        "SPECIAL/391/2" => ("DCPM", vec![(0, -4, DOWN)]),
        "SPECIAL/22/0" => ("DCP2", vec![(0, 3, UP), (0, -1, DOWN)]),
        "SPECIAL/22/2" => ("DCP2", vec![(0, -4, DOWN), (0, 1, UP)]),
        // PLCBCPNG is a single hidden bus contact. A range such as "1-8"
        // is its literal designation, never eight coincident terminals.
        "SPECIAL/36/2" => ("PLCBCPNG", vec![(0, -4, DOWN)]),
        "SPECIAL/385/2" => ("PLCCPPO", vec![(0, -4, DOWN)]),
        "SPECIAL/408/2" => ("DCPP3", vec![(0, -4, DOWN)]),
        "SPECIAL/427/0" => ("D2DCPNG", vec![(0, 0, UP), (0, -12, DOWN)]),
        "SPECIAL/512/6" => ("D2DCP1S", vec![(0, 0, DOWN), (4, 0, DOWN)]),
        "SPECIAL/529/0" => (
            "D4DCPNGI",
            vec![(0, 0, UP), (0, -12, DOWN), (4, -12, DOWN), (8, -12, DOWN)],
        ),
        "SPECIAL/43/0" => ("PLCCP2", vec![(0, 3, UP), (0, -1, DOWN)]),
        "SPECIAL/43/2" => ("PLCCP2", vec![(0, -4, DOWN), (0, 1, UP)]),
        "SPECIAL/43/3" => ("PLCCP2", vec![(2, 0, RIGHT), (-2, 0, LEFT)]),
        "SPECIAL/38/2" => ("DCPNG", vec![(0, 0, DOWN)]),
        "SPECIAL/236/0" => ("NWBCP", vec![(0, 4, UP)]),
        "SPECIAL/236/2" => ("NWBCP", vec![(0, -4, DOWN)]),
        "SPECIAL/236/3" => ("NWBCP", vec![(4, 0, RIGHT)]),
        "SPECIAL/260/6" => ("NWB5CPPO", row(5)),
        "SPECIAL/264/6" => ("NWB9CPPO", row(9)),
        "SPECIAL/265/6" => ("NWB10CPPO", row(10)),
        "SPECIAL/13/7" => ("PLCCP", vec![(2, 0, RIGHT)]),
        "SPECIAL/70/0" => ("CO", vec![(0, 0, RIGHT), (0, 0, DOWN)]),
        "SPECIAL/70/1" => ("CO", vec![(0, 0, RIGHT), (0, 0, UP)]),
        "SPECIAL/70/2" => ("CO", vec![(0, 0, LEFT), (0, 0, UP)]),
        "SPECIAL/70/3" => ("CO", vec![(0, 0, LEFT), (0, 0, DOWN)]),
        "SPECIAL/64/0" => ("TLRU", vec![(0, 0, DOWN), (0, 0, LEFT), (2, 0, RIGHT)]),
        "SPECIAL/66/0" => ("TOUR", vec![(0, 0, DOWN), (0, 0, UP), (2, 0, RIGHT)]),
        "IEC_symbol/1/0" => ("S", vertical()),
        "IEC_symbol/1/3" => ("S", vec![(4, 0, RIGHT), (-4, 0, LEFT)]),
        "IEC_symbol/195/0" => ("SH", vertical()),
        "IEC_symbol/195/3" => ("SH", vec![(4, 0, RIGHT), (-4, 0, LEFT)]),
        "IEC_symbol/56/0" => (
            "G22",
            vec![(0, 8, UP), (0, -8, DOWN), (16, 8, UP), (16, -8, DOWN)],
        ),
        "IEC_symbol/312/0" => (
            "A3FILTER",
            vec![
                (0, 4, UP),
                (0, -4, DOWN),
                (8, 4, UP),
                (8, -4, DOWN),
                (16, 4, UP),
                (16, -4, DOWN),
            ],
        ),
        "IEC_symbol/1025/0" => (
            "G33",
            vec![
                (0, 8, UP),
                (0, -8, DOWN),
                (8, 8, UP),
                (8, -8, DOWN),
                (16, 8, UP),
                (16, -8, DOWN),
            ],
        ),
        "IEC_symbol/2/0" => ("O", vertical()),
        "IEC_symbol/35/0" => ("SSD", vertical()),
        "IEC_symbol/50/0" => ("F1", vertical()),
        "IEC_symbol/119/0" => ("RST2", vertical()),
        "IEC_symbol/351/0" => ("PLC_CBOX_CON", vec![(0, 0, UP)]),
        "IEC_symbol/351/2" => ("PLC_CBOX_CON", vec![(0, 0, DOWN)]),
        "IEC_symbol/352/0" => ("PLC_CBOX_LEFT", vec![(0, 0, UP)]),
        "IEC_symbol/352/6" => ("PLC_CBOX_LEFT", vec![(0, 0, DOWN)]),
        "IEC_symbol/99/0" => ("VTHY3", vec![(8, 4, UP), (8, -4, DOWN), (0, -4, DOWN)]),
        "IEC_symbol/1012/0" => ("W3", vec![(0, 4, UP), (4, -4, DOWN), (8, 4, UP)]),
        "IEC_symbol/57/0" => (
            "G32",
            vec![
                (0, 8, UP),
                (0, -8, DOWN),
                (8, 8, UP),
                (16, 8, UP),
                (16, -8, DOWN),
            ],
        ),
        _ => return None,
    })
}

fn definition(master: &str, slots: &[Slot]) -> UserSymbol {
    let mut symbol = UserSymbol {
        key: format!("user:eplan-lib:{}", master.replace('/', ":")),
        ..Default::default()
    };
    for &(x, y, dir) in slots {
        symbol.pin_directions.insert(symbol.pins.len(), dir);
        symbol.pins.push(UserPin {
            pos: p(x as f32, -y as f32),
            label: String::new(),
            internal: false,
        });
    }
    // Generic two-ended graphic at the measured endpoints, independent of
    // the original library artwork. The first pass drew provisional stems.
    if master.starts_with("SPECIAL/22/") && slots.len() == 2 {
        symbol.prims.push(Prim::Line {
            a: symbol.pins[0].pos,
            b: symbol.pins[1].pos,
            dashed: false,
        });
    }
    symbol
}

fn entries(value: &Value) -> &[Value] {
    value.as_array().map_or(&[], Vec::as_slice)
}

// Anonymous IEC slots and unnumbered bus ports have physical anchors but
// must never acquire a terminal number from the order of the symbol pins.
fn anonymous(r: &Value) -> bool {
    entries(&r["designations"])
        .iter()
        .all(|s| s.as_str() == Some(""))
}

// A single "." on a hidden plug is a placeholder, never a terminal
// designation. Only the measured origin slot of SPECIAL/38/C is known.
fn hidden_plug(r: &Value) -> bool {
    r["record"] == "O17"
        && r["master"] == "SPECIAL/38/2"
        && r["plug"].as_str().is_some_and(|s| !s.trim().is_empty())
        && entries(&r["designations"]).len() == 1
        && r["designations"][0] == "."
        && entries(&r["descriptions"]).len() <= 1
}

fn usable(r: &Value, name: &str, count: usize) -> bool {
    if !r["object"].as_str().is_some_and(|s| !s.is_empty()) {
        return false;
    }
    if r["record"] == "O42" {
        return matches!(name, "CO" | "TLRU");
    }
    if name == "DCPNG" {
        return count == 1 && hidden_plug(r);
    }
    let labels = entries(&r["designations"]);
    let desc = entries(&r["descriptions"]);
    if r["record"] != "O17"
        || matches!(name, "CO" | "TLRU" | "TOUR")
        || (!desc.is_empty() && desc.len() != count)
        || (!labels.is_empty() && labels.len() != count)
    {
        return false;
    }
    if anonymous(r) {
        return name == "NWBCP"
            || (matches!(name, "PLCBCPNG" | "PLCCPPO")
                && r["plug"].as_str().is_some_and(|s| !s.trim().is_empty()))
            || r["master"]
                .as_str()
                .is_some_and(|m| m.starts_with("IEC_symbol/"));
    }
    labels.iter().all(|l| {
        l.as_str()
            .is_some_and(|s| !s.trim().trim_matches('.').is_empty())
    })
}

fn refs(v: &Value) -> &[Value] {
    entries(&v["unresolved"])
}

/// A definition is global within one decode. Reject ambiguous keys and never
/// allow the second pass to change a previously decoded contact or its bridge.
fn accept(old: &Value, new: &mut Value, wanted: &[&Value]) -> bool {
    if !entries(&new["devices"]).is_empty() || !entries(&old["devices"]).is_empty() {
        return false;
    }
    let mut expected = entries(&old["symbol"]["pins"]).len();
    let mut junctions = entries(&old["connections"]["junctions"]).len();
    for r in wanted {
        if r["record"] == "O42" {
            junctions += 1;
        } else {
            expected += entries(&r["designations"]).len().max(1);
        }
    }
    if entries(&new["symbol"]["pins"]).len() != expected
        || entries(&new["connections"]["junctions"]).len() != junctions
        || refs(old).len() != refs(new).len() + wanted.len()
    {
        return false;
    }
    let key = |r: &Value| (r["object"].to_string(), r["master"].to_string());
    let remaining: BTreeSet<_> = refs(new).iter().map(key).collect();
    let resolved: BTreeSet<_> = wanted.iter().map(|r| key(r)).collect();
    if resolved.len() != wanted.len()
        || refs(old)
            .iter()
            .any(|r| remaining.contains(&key(r)) == resolved.contains(&key(r)))
    {
        return false;
    }
    let original = entries(&old["symbol"]["pins"]);
    let mut old_indices = Vec::new();
    let mut additions = wanted
        .iter()
        .filter(|r| r["record"] == "O17")
        .flat_map(|r| (0..entries(&r["designations"]).len().max(1)).map(|slot| (*r, slot)));
    if let Some(pins) = new["symbol"]["pins"].as_array_mut() {
        for (i, pin) in pins.iter_mut().enumerate() {
            if original.get(old_indices.len()) == Some(&*pin) {
                old_indices.push(i);
                continue;
            }
            let Some((r, slot)) = additions.next() else {
                return false;
            };
            let plug = r["plug"].as_str().unwrap_or("");
            let label = entries(&r["designations"])
                .get(slot)
                .and_then(Value::as_str)
                .unwrap_or("");
            let expected = if plug.is_empty() {
                label.to_string()
            } else {
                format!("{plug}.{label}")
            };
            if pin["label"] != expected {
                return false;
            }
            pin["source_object"] = r["object"].clone();
            pin["source_slot"] = json!(slot + 1);
            if label.is_empty() || hidden_plug(r) {
                pin["unnamed"] = json!(true);
                pin["label"] = json!("");
            }
            if let Some(desc) = entries(&r["descriptions"]).get(slot) {
                pin["description"] = desc.clone();
            }
        }
    }
    if additions.next().is_some() || old_indices.len() != original.len() {
        return false;
    }
    let pair = |edge: &Value| Some((edge[0].as_u64()? as usize, edge[1].as_u64()? as usize));
    let bridges: BTreeSet<_> = entries(&new["symbol"]["bridges"])
        .iter()
        .filter_map(pair)
        .collect();
    for edge in entries(&old["symbol"]["bridges"]) {
        let Some((a, b)) = pair(edge) else {
            return false;
        };
        let (Some(&a), Some(&b)) = (old_indices.get(a), old_indices.get(b)) else {
            return false;
        };
        if !bridges.contains(&(a, b)) {
            return false;
        }
    }
    true
}

// SPECIAL/66 is absent from the upstream junction dispatch. Only accept a
// direct, unturned O42 with unique object id. A rotated parent needs the
// complete frame walk, so leave those references untouched.
fn tour_junctions(el: &Element, v: &mut Value) {
    const MASTER: &str = "SPECIAL/66/0";
    if !refs(v).iter().any(|r| r["master"] == MASTER) {
        return;
    }
    let unturned = |e: &Element| {
        e.child("S40x1201")
            .and_then(|t| t.child("S39x761"))
            .is_none_or(|m| {
                ["A751", "A752", "A753", "A754"]
                    .iter()
                    .zip([1., 0., 0., 1.])
                    .all(|(key, n)| m.attribute(key).and_then(|s| s.parse::<f64>().ok()) == Some(n))
            })
    };
    if !unturned(el) {
        return;
    }
    let mut direct = BTreeSet::new();
    for page in el.all("O4").filter(|e| unturned(e)) {
        for group in page.all("O26").filter(|e| unturned(e)) {
            for node in group.all("O42").filter(|e| {
                unturned(e)
                    && e.attribute("A1262") == Some("66")
                    && e.attribute("A1263") == Some("0")
            }) {
                if let Some(id) = node.attribute("A1").filter(|s| !s.is_empty()) {
                    if !direct.insert(id) {
                        return;
                    }
                }
            }
        }
    }
    let mut junctions = Vec::new();
    let mut ids = BTreeSet::new();
    for r in refs(v)
        .iter()
        .filter(|r| r["master"] == MASTER && r["record"] == "O42")
    {
        let Some(id) = r["object"].as_str().filter(|id| direct.contains(id)) else {
            continue;
        };
        if !ids.insert(id.to_string()) {
            return;
        }
        let Ok(pos) = serde_json::from_value(r["placement"].clone()) else {
            return;
        };
        // A863 order is down, up, right. Select the OpenECraft variant by
        // its directed links rather than translating a library number.
        let Some(j) = (1..=4)
            .map(|variant| Junction {
                id: 0,
                pos,
                kind: JunctionKind::Tee,
                dir: TeeDir::Right,
                variant,
                dot: false,
            })
            .find(|j| j.links() == [(TeeDir::Down, TeeDir::Up), (TeeDir::Down, TeeDir::Right)])
        else {
            return;
        };
        junctions.push(json!(j));
    }
    if junctions.is_empty() {
        return;
    }
    let matched = |r: &Value| {
        r["master"] == MASTER
            && r["record"] == "O42"
            && r["object"].as_str().is_some_and(|id| ids.contains(id))
    };
    if let Some(list) = v["library_anchors"].as_array_mut() {
        for item in list.iter_mut().filter(|a| matched(&a["source"])) {
            item["applied"] = json!(true);
        }
    }
    if let Some(list) = v["unresolved"].as_array_mut() {
        list.retain(|r| !matched(r));
        if list.is_empty() {
            v.as_object_mut().unwrap().remove("unresolved");
        }
    }
    if !refs(v).iter().any(|r| r["master"] == MASTER) {
        if let Some(w) = v["warnings"].as_array_mut() {
            w.retain(|s| s != "library SPECIAL/66/0");
        }
    }
    let target = &mut v["connections"]["junctions"];
    if let Some(list) = target.as_array_mut() {
        list.extend(junctions);
    } else {
        *target = Value::Array(junctions);
    }
}

/// Reuse OpenECraft for frame transforms, slot binding, connection directions
/// and potential-transfer logic. Leave unknown references on the original path.
pub(super) fn resolve(
    text: &str,
    sources: &BTreeMap<(u64, u64), Option<&Element>>,
    variants: &mut [&mut Value],
    remaining: &mut usize,
) -> Result<(), String> {
    let mut mappings = BTreeMap::new();
    let mut blocked = BTreeSet::new();
    for r in variants.iter().flat_map(|v| refs(v)) {
        let Some(master) = r["master"].as_str() else {
            continue;
        };
        let Some((name, slots)) = layout(master) else {
            continue;
        };
        if usable(r, name, slots.len()) {
            mappings
                .entry(master.to_owned())
                .or_insert_with(|| definition(master, &slots));
        } else {
            blocked.insert(master.to_owned());
        }
    }
    mappings.retain(|key, _| !blocked.contains(key));
    let keys: BTreeSet<_> = mappings.keys().cloned().collect();
    let mut decoded = BTreeMap::new();
    if !mappings.is_empty() {
        let definitions = mappings.into_values().collect::<Vec<_>>();
        let identity = variants.iter().find_map(|v| {
            let key = v["symbol"]["key"].as_str()?.strip_prefix("user:ema:")?;
            key.rsplitn(3, ':').nth(2)
        });
        for v in ema::decode_source(text, identity, &definitions)? {
            decoded.insert((v.function_type as u64, v.variant_id as u64), v);
        }
    }
    for v in variants {
        if refs(v).is_empty() {
            continue;
        }
        let mut metadata = Vec::new();
        let mut wanted = Vec::new();
        for r in refs(v) {
            let Some(master) = r["master"].as_str() else {
                continue;
            };
            let Some((name, slots)) = layout(master) else {
                continue;
            };
            if keys.contains(master) {
                wanted.push(r);
            }
            // These offsets stay in library coordinates. The placed positions
            // are produced by decode_source, including any parent transforms.
            metadata.push(json!({"name":name,"source":r,"slots":slots}));
        }
        if metadata.is_empty() {
            continue;
        }
        let size = serde_json::to_vec(&metadata)
            .map_err(|e| e.to_string())?
            .len();
        *remaining = remaining
            .checked_sub(size)
            .ok_or("EMA 符号引用元数据超出预算")?;
        if !wanted.is_empty() {
            let key = (
                v["function_type"].as_u64().unwrap_or_default(),
                v["variant_id"].as_u64().unwrap_or_default(),
            );
            if let Some(variant) = decoded.remove(&key) {
                let mut new = serde_json::to_value(variant).map_err(|e| e.to_string())?;
                if accept(v, &mut new, &wanted) {
                    // Keep the original display properties. A library decode
                    // can suppress A185 text once a pin has been recognized.
                    if !wanted.iter().any(|r| {
                        r["master"]
                            .as_str()
                            .is_some_and(|m| m.starts_with("SPECIAL/22/"))
                    }) {
                        new["symbol"]["prims"] = v["symbol"]["prims"].clone();
                    }
                    if let Some(symbol) = new["symbol"].as_object_mut() {
                        symbol.remove("ema_revision");
                    }
                    for item in &mut metadata {
                        if item["source"]["master"]
                            .as_str()
                            .is_some_and(|m| keys.contains(m))
                        {
                            item["applied"] = json!(true);
                        }
                    }
                    new["symbol"]["key"] = v["symbol"]["key"].clone();
                    new["macro_source"] = v["macro_source"].clone();
                    if let Some(records) = v.get("ema_functions") {
                        new["ema_functions"] = records.clone();
                    }
                    **v = new;
                }
            }
        }
        v["library_anchors"] = Value::Array(metadata);
        if v["function_type"] == 1 {
            if let Some(el) = v["variant_id"]
                .as_u64()
                .and_then(|id| sources.get(&(1, id)))
                .copied()
                .flatten()
            {
                tour_junctions(el, v);
            }
        }
    }
    Ok(())
}
