//! Keep slot identity, potential transfers and possible autoconnect segments
//! separate. None of the geometry here constitutes an exported wire.
mod routes;

use openecraft_core::{
    geom::{p, P},
    model::{Junction, TeeDir as Dir},
    routing::AUTOCONNECT_REACH,
};
use openecraft_parts::xml::Element;
use serde::Serialize;
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};

fn list(v: &Value) -> &[Value] {
    v.as_array().map_or(&[], Vec::as_slice)
}

fn xy(s: &str) -> Option<P> {
    let mut parts = s.split('/');
    let mut next = || {
        parts
            .next()?
            .parse::<f32>()
            .ok()
            .filter(|n| n.is_finite() && n.abs() <= 1e6)
    };
    Some(p(next()?, next()?))
}

// P20010 is the displayed device tag. A parts macro can have a local
// default even when the project has not supplied an identifier. Only
// interpret these two simple templates, with matching local/full records.
pub(super) fn tag_default(el: &Element, at: P) -> Option<Value> {
    let mut fields = el
        .all("S53x5")
        .filter(|s| s.attribute("A771") == Some("20010"));
    let field = fields.next()?;
    if fields.next().is_some()
        || field.attribute("R7")? != el.attribute("A1")?
        || field.attribute("A772").unwrap_or("0") != "0"
        || el.all("P11").any(|p| p.attribute("P20010").is_some())
        || el.all("P144").count() != 1
        || el.all("P150").count() != 1
    {
        return None;
    }
    let local = el.child("P144")?;
    let full = el.child("P150")?;
    for key in ["P20012", "P20013", "P20014", "P20015"] {
        if local.attribute(key) != full.attribute(key) {
            return None;
        }
    }
    let mark = local.attribute("P20013")?;
    let letters = mark.strip_prefix('?').unwrap_or(mark);
    if !(1..=8).contains(&letters.len())
        || !letters.bytes().all(|b| b.is_ascii_uppercase())
        || !local.attribute("P20012").unwrap_or("").is_empty()
        || !local.attribute("P20015").unwrap_or("").is_empty()
    {
        return None;
    }
    let counter = local.attribute("P20014").unwrap_or("");
    match el.attribute("A145")? {
        "[20012]<20013>" if counter.is_empty() => (),
        "[20012]<20013><20014>" | "<[20012]20013<20014>>"
            if (1..=9).contains(&counter.len()) && counter.bytes().all(|b| b.is_ascii_digit()) =>
        {
            ()
        }
        _ => return None,
    }
    let delta = xy(field.attribute("A501")?)?;
    Some(serde_json::json!({
        "mark": mark, "counter": counter,
        "pos": {"x": at.x + delta.x, "y": at.y - delta.y}
    }))
}

// SPECIAL/0 and SPECIAL/1 store their borders separately from decoration.
// Preserve the local, Y-down bounds. The mapper also requires a matching
// decoded rectangle and verified placements before using a native box.
pub(super) fn box_frame(variant: &Element, el: &Element) -> Option<Value> {
    // SPECIAL/14 can supply an explicit single-line border. Object extents
    // without that drawing record are insufficient evidence of a visible box.
    let alternate = el.attribute("A1262") == Some("14");
    let tag = if alternate { "S142x5" } else { "S89x5" };
    let border = el.child(tag)?;
    if border.attribute("R7")? != el.attribute("A1")? || el.all(tag).count() != 1 {
        return None;
    }
    let at =
        xy(el.child("S40x1201")?.attribute("A762")?)? - xy(variant.attribute("ReferencePoint")?)?;
    let a = xy(border.attribute("A1651")?)?;
    let b = xy(border.attribute("A1652")?)?;
    if alternate {
        let mut positions = BTreeMap::new();
        placements(variant, &mut positions)?;
        if variant.attribute("MacroFuncType") != Some("2")
            || !positions.contains_key(el.attribute("A1")?)
            || el.child("S89x5").is_some()
            || a != xy(el.attribute("A190")?)?
            || b != xy(el.attribute("A191")?)?
            || a.x >= b.x
            || a.y >= b.y
        {
            return None;
        }
    }
    let mark = el
        .child("P144")
        .and_then(|p| p.attribute("P20013"))
        .unwrap_or_default();
    Some(serde_json::json!({
        "x": at.x + a.x.min(b.x), "y": -at.y - a.y.max(b.y),
        "width": (a.x-b.x).abs(), "height": (a.y-b.y).abs(),
        "mark": mark,
    }))
}

// Restrict to direct page/group placements with neutral parent frames.
// Reject drawing definitions, transforms and duplicated object IDs instead
// of matching a pin to the wrong instance of a reused definition.
fn placements<'a>(el: &'a Element, at: &mut BTreeMap<&'a str, P>) -> Option<()> {
    if el.child("S40x1201").is_some() {
        return None;
    }
    for child in &el.children {
        match child.name.as_str() {
            "O4" | "O26" => placements(child, at)?,
            "O17" => {
                let id = child.attribute("A1").filter(|s| !s.is_empty())?;
                let Some(frame) = child.child("S40x1201") else {
                    continue;
                };
                if let Some(m) = frame.child("S39x761") {
                    for (key, n) in ["A751", "A752", "A753", "A754"]
                        .into_iter()
                        .zip([1., 0., 0., 1.])
                    {
                        if m.attribute(key)?.parse::<f64>().ok()? != n {
                            return None;
                        }
                    }
                }
                if at.insert(id, xy(frame.attribute("A762")?)?).is_some() {
                    return None;
                }
            }
            _ => {}
        }
    }
    Some(())
}

// Use the same direct-placement guard as the topology pass. A mixed view
// can have an unresolved object and still contain valid placed contacts.
pub(super) fn drawing_positions(variant: &Element) -> Option<BTreeMap<&str, P>> {
    let origin = xy(variant.attribute("ReferencePoint")?)?;
    let mut points = BTreeMap::new();
    placements(variant, &mut points)?;
    for at in points.values_mut() {
        let delta = *at - origin;
        *at = p(delta.x, -delta.y);
    }
    Some(points)
}

// PLCC2 may have no visible border record. In those cases its selection
// envelope is useful as an editable outline, never as a source of pins.
pub(super) fn plc_envelope(variant: &Element, el: &Element, at: P) -> Option<Value> {
    if !matches!(variant.attribute("MacroFuncType")?, "1" | "4")
        || el.child("S142x5").is_some()
        || el.child("S89x5").is_some()
    {
        return None;
    }
    let a = xy(el.attribute("A190")?)?;
    let b = xy(el.attribute("A191")?)?;
    if a.x != 0. || b.y != 0. || b.x < 1. || -a.y < 1. {
        return None;
    }
    let area = variant.attribute("SelectionArea")?;
    let (_, end) = area.split_once('/')?.1.split_once('/')?;
    let origin = xy(variant.attribute("ReferencePoint")?)?;
    let lo = xy(area)? - origin;
    let hi = xy(end)? - origin;
    if at.x < lo.x || at.y < -lo.y || at.x + b.x > hi.x || at.y - a.y > -hi.y {
        return None;
    }
    Some(serde_json::json!({"x":at.x, "y":at.y, "width":b.x, "height":-a.y}))
}

#[derive(Serialize)]
struct Port<'a> {
    object: &'a str,
    slot: usize,
    direction: Dir,
}

// Bind built-in contacts by their OpenECraft stem length and orientation.
// Replayed library slots already carry their original object and slot.
fn ports<'a>(el: &Element, v: &'a Value) -> Option<Vec<Port<'a>>> {
    let origin = xy(el.attribute("ReferencePoint")?)?;
    let mut positions = BTreeMap::new();
    placements(el, &mut positions)?;
    let anchors: BTreeMap<_, _> = list(&v["library_anchors"])
        .iter()
        .filter(|a| a["applied"] == true && a["source"]["record"] == "O17")
        .map(|a| {
            (
                a["source"]["object"].as_str().unwrap_or_default(),
                list(&a["slots"]),
            )
        })
        .collect();
    let pins = list(&v["symbol"]["pins"]);
    let mut result = Vec::new();
    let mut seen = BTreeSet::new();
    for f in list(&v["ema_functions"]) {
        let object = f["object"].as_str()?;
        if object.is_empty() || !seen.insert(object) {
            return None;
        }
        let special = f["special"] == true;
        let master = f["master"].as_str()?;
        let designation = f["designation"].as_str()?;
        if special
            && designation.is_empty()
            && (matches!(master, "0" | "1" | "12")
                || (master == "14" && f["plc_frame"].is_object()))
        {
            continue;
        }
        let q = *positions.get(object)? - origin;
        let insert = p(q.x, -q.y);
        let mut bind = |offset: P, direction: Dir, slot: usize, label: Option<&str>| {
            let pin = pins.get(result.len())?;
            let pos: P = serde_json::from_value(pin["pos"].clone()).ok()?;
            if pin["internal"] == true || (pos - insert - offset).len() > 0.001 {
                return None;
            }
            if let Some(expected) = label {
                if pin["label"] != expected || pin.get("source_object").is_some() {
                    return None;
                }
            } else if pin["source_object"] != object || pin["source_slot"] != slot {
                return None;
            }
            result.push(Port {
                object,
                slot,
                direction,
            });
            Some(())
        };
        if let Some(slots) = anchors.get(object) {
            for (i, s) in slots.iter().enumerate() {
                let offset = p(s[0].as_f64()? as f32, -(s[1].as_f64()? as f32));
                let dir = match s[2].as_u64()? {
                    1 => Dir::Up,
                    2 => Dir::Right,
                    4 => Dir::Down,
                    8 => Dir::Left,
                    _ => return None,
                };
                bind(offset, dir, i + 1, None)?;
            }
        } else {
            if !special
                || !matches!(
                    master,
                    "13" | "17" | "20" | "22" | "34" | "35" | "37" | "40"
                )
            {
                return None;
            }
            let dir = match f["orientation"].as_str()? {
                "0" | "4" => Dir::Up,
                "1" | "7" => Dir::Left,
                "2" | "6" => Dir::Down,
                "3" | "5" => Dir::Right,
                _ => return None,
            };
            let mut labels = designation
                .split(';')
                .map(str::trim)
                .filter(|s| !s.is_empty());
            let first = labels.next().unwrap_or_default();
            if labels.any(|l| l != first) {
                return None;
            }
            let plug = f["plug"].as_str()?;
            let label = match (plug, first) {
                ("", _) => first.to_owned(),
                (_, "") if master == "40" => plug.to_owned(),
                (_, "") => String::new(),
                _ => format!("{plug}.{first}"),
            };
            bind(
                dir.vector() * if master == "40" { 8. } else { 4. },
                dir,
                1,
                Some(&label),
            )?;
            if master == "22" {
                bind(
                    dir.opposite().vector() * 2.,
                    dir.opposite(),
                    2,
                    Some(&label),
                )?
            }
        }
    }
    (pins.len() == result.len()).then_some(result)
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "lowercase")]
enum End {
    Pin(usize),
    Junction(usize),
}

// Keep the sweep direction internally. The serialized pair stays compatible
// with existing readers and is referenced by index from traced paths.
#[derive(Serialize)]
struct Segment(End, End, #[serde(skip)] Dir);

#[derive(Default, Serialize)]
struct Topology<'a> {
    ports: Vec<Port<'a>>,
    // The index into this array is the junction index, even for corners.
    junction_links: Vec<Vec<(Dir, Dir)>>,
    // (transfer index, source pin, target pin), including unverified rules.
    transfer_pins: Vec<(usize, usize, usize)>,
    candidates: Vec<Segment>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    routes: Vec<routes::Route>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    untraced: Vec<routes::Untraced>,
    blocked: Vec<(End, End, Vec<usize>)>,
}

#[derive(Default)]
struct Cell {
    ends: Vec<End>,
    breaks: Vec<usize>,
}

impl Topology<'_> {
    fn faces(&self, end: End, d: Dir) -> bool {
        match end {
            End::Pin(i) => self.ports[i].direction == d,
            End::Junction(i) => self.junction_links[i]
                .iter()
                .any(|&(a, b)| a == d || b == d),
        }
    }

    // Consecutive occupied coordinates on a scan line. A tie, a pin facing
    // away, or an intervening point must never allow a longer jump.
    fn sweep(&mut self, points: &[(P, End)], breaks: &[P], direction: Dir) {
        // Coordinates in 0.0001 mm units. Require a common axis and keep
        // OpenECraft's minimum separation of 0.01 mm and maximum reach.
        const UNITS: f64 = 10_000.;
        let mut lines = BTreeMap::<(i64, i64), Cell>::new();
        let key = |q: P| {
            let x = (q.x as f64 * UNITS).round() as i64;
            let y = (q.y as f64 * UNITS).round() as i64;
            if direction == Dir::Down {
                (x, y)
            } else {
                (y, x)
            }
        };
        for &(q, end) in points {
            lines.entry(key(q)).or_default().ends.push(end)
        }
        for (i, &q) in breaks.iter().enumerate() {
            lines.entry(key(q)).or_default().breaks.push(i)
        }
        let mut prev: Option<(i64, i64, End)> = None;
        let mut stops = Vec::new();
        for ((line, pos), cell) in lines {
            if prev.is_some_and(|(k, _, _)| k != line) {
                prev = None;
                stops.clear()
            }
            if cell.ends.is_empty() {
                if prev.is_some() {
                    stops.extend(cell.breaks)
                }
                continue;
            }
            let [end] = cell.ends[..] else {
                prev = None;
                stops.clear();
                continue;
            };
            if let Some((_, start, from)) = prev {
                let same = matches!((from, end), (End::Pin(i), End::Pin(j))
                    if self.ports[i].object == self.ports[j].object);
                if !same
                    && pos - start > 100
                    && pos - start <= (AUTOCONNECT_REACH as f64 * UNITS) as i64
                    && self.faces(end, direction.opposite())
                {
                    stops.extend(&cell.breaks);
                    if stops.is_empty() {
                        self.candidates.push(Segment(from, end, direction))
                    } else {
                        self.blocked.push((from, end, std::mem::take(&mut stops)))
                    }
                }
            }
            stops = cell.breaks;
            prev = self.faces(end, direction).then_some((line, pos, end));
        }
    }
}

fn derive<'a>(el: &Element, v: &'a Value) -> Option<Topology<'a>> {
    let pins = list(&v["symbol"]["pins"]);
    if pins.is_empty()
        || !list(&v["unresolved"]).is_empty()
        || !list(&v["devices"]).is_empty()
        || !list(&v["connections"]["interruptions"]).is_empty()
    {
        return None;
    }
    let ports = ports(el, v)?;
    let mut graph = Topology {
        ports,
        ..Default::default()
    };
    let mut points = Vec::new();
    let mut keys = BTreeMap::new();
    for (i, port) in graph.ports.iter().enumerate() {
        points.push((
            serde_json::from_value(pins[i]["pos"].clone()).ok()?,
            End::Pin(i),
        ));
        keys.insert((port.object, port.slot), i);
    }
    for (i, t) in list(&v["transfers"]).iter().enumerate() {
        let object = t["object"].as_str()?;
        // Only unquoted numeric references address local slots.
        let Ok(slot) = t["target"].as_str()?.parse::<usize>() else {
            continue;
        };
        if let (Some(&a), Some(&b)) = (
            keys.get(&(object, t["slot"].as_u64()? as usize)),
            keys.get(&(object, slot)),
        ) {
            if a != b {
                graph.transfer_pins.push((i, a, b))
            }
        }
    }
    for (i, j) in list(&v["connections"]["junctions"]).iter().enumerate() {
        let junction: Junction = serde_json::from_value(j.clone()).ok()?;
        points.push((junction.pos, End::Junction(i)));
        graph.junction_links.push(junction.links());
    }
    let mut stops = Vec::new();
    for m in list(&v["connection_markers"]) {
        if m["kind"] != "autoconnect break point" {
            return None;
        }
        stops.push(serde_json::from_value(m["position"].clone()).ok()?);
    }
    for dir in [Dir::Down, Dir::Right] {
        graph.sweep(&points, &stops, dir)
    }
    routes::trace(&mut graph);
    Some(graph)
}

pub(super) fn attach(el: &Element, v: &mut Value, remaining: &mut usize) -> Result<(), String> {
    let Some(graph) = derive(el, v) else {
        return Ok(());
    };
    let value = serde_json::to_value(graph).map_err(|e| e.to_string())?;
    let data = serde_json::to_vec(&value).map_err(|e| e.to_string())?;
    *remaining = remaining
        .checked_sub(data.len())
        .ok_or("EMA 拓扑元数据超出预算")?;
    v["topology"] = value;
    Ok(())
}
