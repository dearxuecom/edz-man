//! Render the same OpenECraft primitives as the EDZ importer, in source mm.
//! Text and strokes are tessellated at the current scale, including after zoom.
use crate::preview::picture;
use base64::{engine::general_purpose::STANDARD, Engine};
use eframe::egui::{self, emath::Rot2, epaint::TextShape, *};
use openecraft_core::{
    geom::P,
    symbols::{Anchor, FieldKind, Prim},
};
use serde::Deserialize;
use serde_json::Value;
use std::collections::HashSet;

const INK: Color32 = Color32::from_rgb(37, 74, 134);
const CONTACT: Color32 = Color32::from_rgb(0, 124, 105);
fn color(rgb: Option<[u8; 3]>) -> Color32 {
    match rgb {
        None | Some([255, 0, 255]) => INK,
        Some([r, g, b]) => Color32::from_rgb(r, g, b),
    }
}
fn xy(p: P) -> Pos2 {
    pos2(p.x, p.y)
}

enum Mark {
    Line {
        path: Vec<Pos2>,
        ink: Color32,
        width: f32,
        fill: bool,
        dashed: bool,
    },
    Circle(Pos2, f32, Color32, Color32),
    Text(Pos2, String, f32, Align2, f32, Color32),
    Image(TextureHandle, [Pos2; 4]),
}

pub struct Drawing {
    marks: Vec<Mark>,
    bounds: Rect,
    pub objects: usize,
    pub contacts: usize,
}
fn string<'a>(v: &'a Value, k: &str) -> &'a str {
    v[k].as_str().unwrap_or("")
}
fn position(v: &Value) -> Option<Pos2> {
    P::deserialize(v).ok().map(xy)
}

// The SPECIAL/DCP symbol already has its ring four millimetres inside
// the frame. Its wire endpoint is a distinct location, on the border.
fn key(p: Pos2) -> (i32, i32) {
    ((p.x * 1000.).round() as i32, (p.y * 1000.).round() as i32)
}

impl Drawing {
    #[cfg(test)]
    pub(super) fn check_device_artwork(&self, points: usize) {
        assert_eq!(
            self.marks
                .iter()
                .filter(|m| matches!(m, Mark::Image(..)))
                .count(),
            1
        );
        assert_eq!(
            self.marks
                .iter()
                .filter(|m| matches!(m, Mark::Circle(..)))
                .count(),
            points
        );
        assert!(!self
            .marks
            .iter()
            .any(|m| matches!(m, Mark::Line { dashed: true, .. })));
        assert!(self
            .marks
            .iter()
            .any(|m| matches!(m, Mark::Text(_, t, ..) if t == "-U1" || t == "-U2")));
    }
    pub fn parse(
        ctx: &Context,
        v: &Value,
        photo: Option<&TextureHandle>,
    ) -> anyhow::Result<Option<Self>> {
        let symbol = &v["symbol"];
        let mut d = Self {
            marks: vec![],
            bounds: Rect::NOTHING,
            objects: 0,
            contacts: 0,
        };
        let funcs = v["ema_functions"]
            .as_array()
            .map(Vec::as_slice)
            .unwrap_or_default();
        let mut printed = HashSet::new();
        let mut rings = HashSet::new();
        let mut stems = HashSet::new();
        for raw in symbol["prims"].as_array().into_iter().flatten() {
            let prim = Prim::deserialize(raw)?;
            match &prim {
                Prim::Circle {
                    c,
                    r,
                    color: Some([255, 0, 255]),
                    ..
                } if (*r - 1.).abs() < 0.001 => {
                    rings.insert(key(xy(*c)));
                }
                Prim::Path {
                    pts,
                    color: Some([255, 0, 255]),
                    ..
                } if pts.len() == 2 => {
                    stems.insert((key(xy(pts[0])), key(xy(pts[1]))));
                }
                _ => {}
            }
            d.objects += 1;
            match prim {
                Prim::Line { a, b, dashed } => d.path(vec![xy(a), xy(b)], INK, 0.26, false, dashed),
                Prim::Poly { pts, closed, fill } => d.poly(pts, closed, fill, None, 0.26, false),
                Prim::Path {
                    pts,
                    closed,
                    fill,
                    color,
                    width,
                    dashed,
                } => d.poly(pts, closed, fill, color, width, dashed),
                Prim::Circle {
                    c,
                    r,
                    fill,
                    color: rgb,
                } => {
                    let ink = color(rgb);
                    d.marks.push(Mark::Circle(
                        xy(c),
                        r,
                        ink,
                        if fill { ink } else { Color32::TRANSPARENT },
                    ));
                    d.bounds |= Rect::from_center_size(xy(c), Vec2::splat(2. * r));
                }
                Prim::Text {
                    pos,
                    text,
                    size,
                    anchor,
                    angle,
                    color: rgb,
                } => {
                    printed.insert(text.clone());
                    d.text(
                        xy(pos),
                        text,
                        size,
                        anchor,
                        angle.unwrap_or_default(),
                        color(rgb),
                    );
                }
                Prim::Field {
                    kind: FieldKind::Tag,
                    pos,
                    size,
                    anchor,
                    angle,
                } => {
                    let mut hits = funcs.iter().filter(|f| {
                        position(&f["tag_default"]["pos"])
                            .is_some_and(|p| p.distance(xy(pos)) < 0.001)
                    });
                    if let Some(f) = hits.next().filter(|_| hits.next().is_none()) {
                        let t = &f["tag_default"];
                        let frame = if f["plc_frame"].is_object() {
                            &f["plc_frame"]
                        } else {
                            &f["device_frame"]
                        };
                        let a = if frame["x"].as_f64().is_some_and(|x| pos.x < x as f32) {
                            Anchor::Right
                        } else {
                            anchor
                        };
                        d.text(
                            xy(pos),
                            format!("{}{}", string(t, "mark"), string(t, "counter")),
                            size,
                            a,
                            angle.unwrap_or_default(),
                            INK,
                        );
                    }
                }
                Prim::Image { data, corners, .. } | Prim::PartPicture { data, corners, .. } => {
                    let mut corners = corners.map(xy);
                    let tex = if let Some(image) =
                        photo.filter(|_| raw.get("PartPicture").is_some())
                    {
                        let rect = fit(Rect::from_points(&corners), image.size_vec2());
                        corners = [
                            rect.left_top(),
                            rect.right_top(),
                            rect.right_bottom(),
                            rect.left_bottom(),
                        ];
                        Some(image.clone())
                    } else {
                        let encoded = data.split_once("base64,").map_or(data.as_str(), |(_, s)| s);
                        STANDARD
                            .decode(encoded)
                            .ok()
                            .and_then(|bytes| picture(ctx, &bytes))
                    };
                    if let Some(tex) = tex {
                        d.bounds |= Rect::from_points(&corners);
                        d.marks.push(Mark::Image(tex, corners));
                    }
                }
                Prim::Field { .. } | Prim::PropertyBlock(_) => {}
            }
        }
        let mut contacts = std::collections::HashMap::new();
        let mut descriptions = std::collections::HashMap::<_, Vec<_>>::new();
        for f in funcs {
            if f["device_frame"].is_object() {
                let t = &f["tag_default"];
                if let Some(at) = position(&t["pos"]) {
                    let tag = format!("-{}{}", string(t, "mark"), string(t, "counter"));
                    if !printed.contains(&tag) {
                        d.text(at + vec2(0., 0.8), tag, 2.4, Anchor::Right, 0., INK);
                    }
                }
            }
            if f["special"] != true || f["master"] != "17" {
                continue;
            }
            let Some(center) = position(&f["placement"]) else {
                continue;
            };
            let dir = match string(f, "orientation") {
                "0" => 1.,
                "2" => -1.,
                _ => continue,
            };
            let end = center - vec2(0., dir * 4.);
            if rings.contains(&key(center))
                && stems.contains(&(key(center - vec2(0., dir)), key(end)))
            {
                contacts.insert(key(end), dir);
                let desc = string(f, "description");
                if !desc.is_empty() {
                    descriptions.entry(desc).or_default().push((end, dir));
                }
            }
        }
        // A description offset less than its height from the endpoint
        // touches the device border. Move only matched horizontal labels
        // inside the ring. Keep source graphics and terminal coordinates intact.
        for mark in &mut d.marks {
            if let Mark::Text(pos, label, size, Align2::LEFT_CENTER, 0., _) = mark {
                if let Some(candidates) = descriptions.get(label.as_str()) {
                    let mut hits = candidates.iter().filter(|(end, dir)| {
                        (1.0..3.0).contains(&(pos.x - end.x))
                            && (0.0..*size).contains(&((pos.y - end.y) * dir))
                    });
                    if let Some((end, dir)) = hits.next().filter(|_| hits.next().is_none()) {
                        pos.y = end.y + dir * (5.5 + *size * 0.5);
                    }
                }
            }
        }
        let pins: Vec<_> = symbol["pins"]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|p| p["internal"] != true)
            .filter_map(|p| Some((p, position(&p["pos"])?)))
            .collect();
        for (_, p) in &pins {
            d.bounds.extend_with(*p)
        }
        let b = d.bounds;
        if !b.is_finite() {
            return Ok(None);
        }
        d.contacts = pins.len();
        for (pin, p) in pins {
            if let Some(&dir) = contacts.get(&key(p)) {
                let cap = p - vec2(0., dir * 0.45);
                d.path(vec![p, cap], INK, 0.35, false, false);
                d.path(
                    vec![cap - vec2(1., 0.), cap + vec2(1., 0.)],
                    INK,
                    0.42,
                    false,
                    false,
                );
                let label = string(pin, "label");
                if !label.is_empty() {
                    d.text(
                        p + vec2(1.55, dir * 3.8),
                        label.to_owned(),
                        1.55,
                        Anchor::Left,
                        0.,
                        INK,
                    );
                }
                continue;
            }
            d.marks.push(Mark::Circle(p, 0.58, CONTACT, Color32::WHITE));
            let plug = funcs
                .iter()
                .find(|f| f["object"] == pin["source_object"] && !f["object"].is_null())
                .map_or("", |f| string(f, "plug"));
            let label = [plug, string(pin, "label")]
                .into_iter()
                .filter(|s| !s.is_empty())
                .collect::<Vec<_>>()
                .join(".");
            let mark = [label.as_str(), string(pin, "description")]
                .into_iter()
                .filter(|s| !s.is_empty() && !printed.contains(*s))
                .collect::<Vec<_>>()
                .join("  ");
            if mark.is_empty() {
                continue;
            }
            let side = [
                p.x - b.left(),
                p.y - b.top(),
                b.right() - p.x,
                b.bottom() - p.y,
            ]
            .into_iter()
            .enumerate()
            .min_by(|a, b| a.1.total_cmp(&b.1))
            .unwrap()
            .0;
            let (offset, anchor, angle) = match side {
                0 => (vec2(-1.2, 0.), Anchor::Right, 0.),
                1 => (vec2(0., -1.2), Anchor::Left, 90.),
                2 => (vec2(1.2, 0.), Anchor::Left, 0.),
                _ => (vec2(0., 1.2), Anchor::Right, 90.),
            };
            d.text(p + offset, mark, 1.65, anchor, angle, CONTACT);
        }
        if d.marks.is_empty() {
            return Ok(None);
        }
        d.bounds = d
            .bounds
            .expand((d.bounds.size().max_elem() * 0.035).max(1.));
        Ok(Some(d))
    }

    fn path(&mut self, path: Vec<Pos2>, ink: Color32, width: f32, fill: bool, dashed: bool) {
        if path.len() < 2 {
            return;
        }
        self.bounds |= Rect::from_points(&path);
        self.marks.push(Mark::Line {
            path,
            ink,
            width,
            fill,
            dashed,
        });
    }
    fn poly(
        &mut self,
        pts: Vec<P>,
        closed: bool,
        fill: bool,
        rgb: Option<[u8; 3]>,
        width: f32,
        dashed: bool,
    ) {
        let mut p: Vec<_> = pts.into_iter().map(xy).collect();
        if closed && !fill && p.len() > 2 && p.first() != p.last() {
            p.push(p[0])
        }
        self.path(
            p,
            color(rgb),
            if width > 0. { width } else { 0.26 },
            fill,
            dashed,
        );
    }
    fn text(
        &mut self,
        pos: Pos2,
        label: String,
        size: f32,
        anchor: Anchor,
        deg: f32,
        ink: Color32,
    ) {
        if label.is_empty() {
            return;
        }
        let align = match anchor {
            Anchor::Left => Align2::LEFT_CENTER,
            Anchor::Right => Align2::RIGHT_CENTER,
            Anchor::Center => Align2::CENTER_CENTER,
        };
        let angle = -deg.to_radians();
        let size = size.max(0.1);
        let w = label
            .lines()
            .map(|s| {
                s.chars()
                    .map(|c| if c.is_ascii() { 0.62 } else { 1. })
                    .sum::<f32>()
            })
            .fold(0., f32::max);
        let r = align.anchor_size(
            pos,
            vec2(w * size, label.lines().count() as f32 * size * 1.2),
        );
        for p in [
            r.left_top(),
            r.right_top(),
            r.right_bottom(),
            r.left_bottom(),
        ] {
            self.bounds
                .extend_with(pos + Rot2::from_angle(angle) * (p - pos))
        }
        self.marks
            .push(Mark::Text(pos, label, size, align, angle, ink));
    }
    pub fn paint(&self, painter: &Painter, area: Rect) {
        let scale = (area.size() / self.bounds.size()).min_elem();
        let project = |pos: Pos2| area.center() + (pos - self.bounds.center()) * scale;
        for item in &self.marks {
            match item {
                Mark::Line {
                    path,
                    ink,
                    width,
                    fill,
                    dashed,
                } => {
                    let pts: Vec<_> = path.iter().copied().map(project).collect();
                    let stroke = Stroke::new((width * scale).max(0.68), *ink);
                    if *fill && pts.len() >= 3 {
                        painter.add(Shape::convex_polygon(pts, *ink, stroke));
                    } else if *dashed && scale > 0.7 {
                        painter.extend(Shape::dashed_line(&pts, stroke, 1.8 * scale, 1.2 * scale));
                    } else {
                        painter.add(Shape::line(pts, stroke));
                    }
                }
                Mark::Circle(p, r, ink, fill) => {
                    painter.circle(
                        project(*p),
                        r * scale,
                        *fill,
                        Stroke::new((0.25 * scale).max(0.8), *ink),
                    );
                }
                Mark::Text(p, label, size, anchor, angle, ink) => {
                    let height = size * scale;
                    if height < 2. {
                        continue;
                    }
                    let galley = painter.layout_no_wrap(
                        label.clone(),
                        FontId::proportional(height.min(180.)),
                        *ink,
                    );
                    let top = anchor.anchor_size(project(*p), galley.size()).min;
                    painter.add(
                        TextShape::new(top, galley, *ink).with_angle_and_anchor(*angle, *anchor),
                    );
                }
                Mark::Image(tex, corners) => {
                    let mut mesh = egui::Mesh::with_texture(tex.id());
                    let uv = [pos2(0., 0.), pos2(1., 0.), pos2(1., 1.), pos2(0., 1.)];
                    for (&c, uv) in corners.iter().zip(uv) {
                        mesh.vertices.push(epaint::Vertex {
                            pos: project(c),
                            uv,
                            color: Color32::WHITE,
                        });
                    }
                    mesh.indices.extend_from_slice(&[0, 1, 2, 0, 2, 3]);
                    painter.add(mesh);
                }
            }
        }
    }
}

pub fn fit(r: Rect, size: Vec2) -> Rect {
    Rect::from_center_size(r.center(), size * (r.size() / size).min_elem())
}
