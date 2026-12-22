//! Native window operations for the undecorated viewport.
use crate::window::{INK, TINT, WHITE};
use eframe::egui::*;

/// Keep the outline one physical pixel wide, including on Retina/HiDPI screens.
pub fn border(ctx: &Context) {
    let painter = ctx.layer_painter(LayerId::new(Order::Foreground, Id::new("window-border")));
    painter.rect_stroke(
        ctx.viewport_rect(),
        0,
        Stroke::new(
            1. / ctx.pixels_per_point(),
            Color32::from_rgb(139, 160, 169),
        ),
        StrokeKind::Inside,
    );
}

pub fn title(ui: &mut Ui, bar: Rect) {
    let maximized = ui.input(|i| i.viewport().maximized.unwrap_or(false));
    let drag = ui.interact(
        Rect::from_min_max(bar.min + vec2(6., 6.), bar.max - vec2(405., 0.)),
        ui.id().with("drag-title"),
        Sense::click_and_drag(),
    );
    if drag.double_clicked() {
        ui.ctx()
            .send_viewport_cmd(ViewportCommand::Maximized(!maximized))
    } else if drag.drag_started_by(PointerButton::Primary) {
        ui.ctx().send_viewport_cmd(ViewportCommand::StartDrag);
    }
    let buttons = [
        ("最小化", ViewportCommand::Minimized(true)),
        (
            if maximized { "还原" } else { "最大化" },
            ViewportCommand::Maximized(!maximized),
        ),
        ("关闭", ViewportCommand::Close),
    ];
    for (i, (name, cmd)) in buttons.into_iter().enumerate() {
        let at = pos2(bar.right() - 117. + i as f32 * 44., bar.center().y);
        let rect = Rect::from_center_size(at, vec2(42., 36.));
        let hit = ui.interact(rect, ui.id().with(("window", i)), Sense::click());
        let p = ui.painter();
        let close = hit.hovered() && i == 2;
        if hit.hovered() {
            p.rect_filled(
                rect,
                5,
                if close {
                    Color32::from_rgb(199, 54, 63)
                } else {
                    TINT
                },
            );
        }
        let stroke = Stroke::new(1.4_f32, if close { WHITE } else { INK });
        match i {
            0 => {
                p.line_segment([at - vec2(6., 0.), at + vec2(6., 0.)], stroke);
            }
            1 => {
                let r = Rect::from_center_size(at, Vec2::splat(12.));
                if maximized {
                    p.rect_stroke(r.translate(vec2(2., -2.)), 1, stroke, StrokeKind::Inside);
                }
                p.rect(
                    r,
                    1,
                    if hit.hovered() { TINT } else { WHITE },
                    stroke,
                    StrokeKind::Inside,
                );
            }
            _ => {
                for d in [vec2(6., 6.), vec2(-6., 6.)] {
                    p.line_segment([at - d, at + d], stroke);
                }
            }
        }
        if hit.clicked() {
            ui.ctx().send_viewport_cmd(cmd)
        }
        hit.on_hover_text(name);
    }
}

pub fn resize(ui: &mut Ui, rect: Rect) {
    if ui.input(|i| {
        i.viewport().maximized.unwrap_or(false) || i.viewport().fullscreen.unwrap_or(false)
    }) {
        return;
    }
    let Some(at) = ui.input(|i| i.pointer.hover_pos()) else {
        return;
    };
    let edge = |n: f32, len: f32| {
        if n < 6. {
            -1
        } else if n > len - 6. {
            1
        } else {
            0
        }
    };
    use ResizeDirection::*;
    let (dir, cursor) = match (
        edge(at.x - rect.left(), rect.width()),
        edge(at.y - rect.top(), rect.height()),
    ) {
        (-1, -1) => (NorthWest, CursorIcon::ResizeNwSe),
        (1, 1) => (SouthEast, CursorIcon::ResizeNwSe),
        (1, -1) => (NorthEast, CursorIcon::ResizeNeSw),
        (-1, 1) => (SouthWest, CursorIcon::ResizeNeSw),
        (-1, 0) => (West, CursorIcon::ResizeHorizontal),
        (1, 0) => (East, CursorIcon::ResizeHorizontal),
        (0, -1) => (North, CursorIcon::ResizeVertical),
        (0, 1) => (South, CursorIcon::ResizeVertical),
        _ => return,
    };
    ui.ctx().set_cursor_icon(cursor);
    if ui.input(|i| i.pointer.primary_pressed()) {
        ui.ctx()
            .send_viewport_cmd(ViewportCommand::BeginResize(dir))
    }
}

#[test]
fn outline_stays_inside_the_viewport_at_one_device_pixel() {
    let viewport = Rect::from_min_size(Pos2::ZERO, vec2(1320., 820.));
    for scale in [1., 1.25, 1.5, 2.] {
        let ctx = Context::default();
        let mut input = RawInput {
            screen_rect: Some(viewport),
            ..Default::default()
        };
        input
            .viewports
            .get_mut(&ViewportId::ROOT)
            .unwrap()
            .native_pixels_per_point = Some(scale);
        let output = ctx.run(input, border);
        let Shape::Rect(outline) = &output.shapes[0].shape else {
            panic!("expected a window outline");
        };
        assert_eq!(outline.rect, viewport);
        assert_eq!(outline.stroke_kind, StrokeKind::Inside);
        assert_eq!(outline.stroke.width * scale, 1.);
    }
}
