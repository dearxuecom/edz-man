use crate::{
    drawing::fit,
    model::Renderer,
    preview::{Content, Preview},
    window::{card, child, label, link, ACCENT, INK, LINE, MUTED, TINT},
};
use eframe::egui::*;

pub struct Gallery {
    pub data: Preview,
    pub expanded: bool,
    pub source: crate::source::Viewer,
    pub notice: String,
    current: usize,
    scroll_to_page: bool,
    zoom: f32,
    pan: Vec2,
    rotation: Vec2,
}
impl Default for Gallery {
    fn default() -> Self {
        Self {
            data: Preview::default(),
            expanded: false,
            source: Default::default(),
            notice: "选择部件后显示图形".into(),
            current: 0,
            scroll_to_page: false,
            zoom: 1.,
            pan: Vec2::ZERO,
            rotation: vec2(0.57, 0.39),
        }
    }
}
fn photo(p: &Painter, rect: Rect, t: &TextureHandle) {
    p.image(
        t.id(),
        fit(rect, t.size_vec2()),
        Rect::from_min_max(Pos2::ZERO, pos2(1., 1.)),
        Color32::WHITE,
    );
}
impl Gallery {
    fn reset(&mut self) {
        self.zoom = 1.;
        self.pan = Vec2::ZERO;
        self.rotation = vec2(0.57, 0.39);
    }
    fn select(&mut self, n: usize) {
        self.current = n;
        self.scroll_to_page = true;
        self.reset();
    }
    fn strip(&mut self, ui: &mut Ui, r: Rect) {
        let mut strip = child(ui, r, "thumbnails");
        let mut choice = None;
        ScrollArea::horizontal()
            .auto_shrink([false, false])
            .show(&mut strip, |ui| {
                ui.horizontal(|ui| {
                    for (i, page) in self.data.pages.iter().enumerate() {
                        let (rect, hit) = ui.allocate_exact_size(
                            vec2(if self.expanded { 112. } else { 89. }, r.height() - 6.),
                            Sense::click(),
                        );
                        if i == self.current && self.scroll_to_page {
                            hit.scroll_to_me(Some(Align::Center))
                        }
                        let on = i == self.current;
                        if hit.clicked() {
                            choice = Some(i)
                        }
                        if ui.is_rect_visible(rect) {
                            let p = ui.painter_at(rect);
                            p.rect(
                                rect,
                                6,
                                if on || hit.hovered() {
                                    TINT
                                } else {
                                    Color32::WHITE
                                },
                                Stroke::new(1_f32, if on { ACCENT } else { LINE }),
                                StrokeKind::Inside,
                            );
                            let mut box_rect = rect.shrink(6.);
                            box_rect.max.y -= 19.;
                            match &page.content {
                                Content::Photo(t) => photo(&p, box_rect, t),
                                Content::Drawing(d) => d.paint(&p, box_rect),
                                Content::Model(_) => {
                                    if let Some(tex) = self.data.pages.iter().find_map(|v| match &v
                                        .content
                                    {
                                        Content::Photo(t) if v.name.starts_with("3D") => Some(t),
                                        _ => None,
                                    }) {
                                        photo(&p, box_rect, tex)
                                    } else {
                                        label(
                                            &p,
                                            box_rect.center(),
                                            Align2::CENTER_CENTER,
                                            "3D",
                                            18.,
                                            ACCENT,
                                        )
                                    }
                                }
                            }
                            label(
                                &p,
                                rect.center_bottom() - vec2(0., 6.),
                                Align2::CENTER_BOTTOM,
                                &page.name,
                                12.,
                                if on { ACCENT } else { MUTED },
                            );
                        }
                        hit.on_hover_cursor(CursorIcon::PointingHand)
                            .on_hover_text(&page.detail);
                    }
                });
            });
        self.scroll_to_page = false;
        if let Some(i) = choice {
            self.select(i)
        }
    }

    pub fn show(&mut self, ui: &mut Ui, rect: Rect, gpu: Option<&Renderer>, number: &str) {
        card(ui, rect);
        if self.source.open {
            self.source.show(
                &mut child(ui, rect.shrink(16.), "source"),
                &self.data.sources,
            );
            return;
        }
        let count = self.data.pages.len();
        let title = if self.expanded {
            number
        } else {
            "图片与 EMA 图形"
        };
        let h = rect.top() + 22.;
        let p = ui.painter_at(rect);
        let has_source = !self.data.sources.is_empty();
        let reserved = if has_source { 208. } else { 110. };
        let counter = !has_source || rect.width() >= 424.;
        let mut heading = rect;
        heading.max.x -= reserved + if counter { 65. } else { 0. };
        label(
            &ui.painter_at(heading),
            pos2(rect.left() + 16., h),
            Align2::LEFT_CENTER,
            title,
            16.,
            INK,
        );
        p.hline(rect.x_range(), h + 21., Stroke::new(1_f32, LINE));
        if has_source && link(ui, pos2(rect.right() - 151., h), "EMA 源码") {
            let detail = self
                .data
                .pages
                .get(self.current)
                .map_or("", |p| p.detail.as_str());
            self.source.start(&self.data.sources, detail);
        }
        if count == 0 {
            label(
                &p,
                rect.center(),
                Align2::CENTER_CENTER,
                &self.notice,
                14.,
                MUTED,
            );
            return;
        }
        let toggle = link(
            ui,
            pos2(rect.right() - 53., h),
            if self.expanded {
                "关闭  Esc"
            } else {
                "放大查看"
            },
        );
        if counter {
            label(
                &p,
                pos2(rect.right() - reserved, h),
                Align2::RIGHT_CENTER,
                format!("{} / {count}", self.current + 1),
                13.,
                MUTED,
            );
        }
        let strip_h = if self.expanded { 96. } else { 72. };
        let strip_y = if self.expanded {
            rect.top() + 55.
        } else {
            rect.bottom() - strip_h - 30.
        };
        let strip = Rect::from_min_size(
            pos2(rect.left() + 12., strip_y),
            vec2(rect.width() - 24., strip_h),
        );
        let stage = Rect::from_min_max(
            pos2(
                rect.left() + 1.,
                if self.expanded {
                    strip.bottom() + 6.
                } else {
                    h + 22.
                },
            ),
            pos2(
                rect.right() - 1.,
                if self.expanded {
                    rect.bottom() - 32.
                } else {
                    strip.top() - 9.
                },
            ),
        );
        if self.expanded && ui.input(|i| i.key_pressed(Key::ArrowLeft)) {
            self.select((self.current + count - 1) % count)
        }
        if self.expanded && ui.input(|i| i.key_pressed(Key::ArrowRight)) {
            self.select((self.current + 1) % count)
        }
        self.strip(ui, strip);
        let options = Rect::from_min_size(
            pos2(stage.right() - 142., stage.bottom() - 39.),
            vec2(132., 30.),
        );
        let paint = ui.painter_at(stage);
        paint.rect_filled(stage, 0, Color32::from_rgb(249, 251, 252));
        let hit = ui.interact(stage, ui.id().with("stage"), Sense::click_and_drag());
        let model = matches!(self.data.pages[self.current].content, Content::Model(_));
        if hit.hovered() {
            let (scroll, pinch) = ui.input(|i| (i.smooth_scroll_delta.y, i.zoom_delta()));
            self.zoom *= pinch * (scroll * 0.003).exp();
        }
        if hit.dragged() {
            let delta = hit.drag_delta();
            if model {
                self.rotation.x += delta.x * 0.012;
                self.rotation.y = (self.rotation.y + delta.y * 0.012).clamp(-1.56, 1.56);
            } else {
                self.pan += delta
            }
        }
        let double = hit.double_clicked();
        hit.on_hover_cursor(CursorIcon::Grab);
        let reset = ui.interact(options, ui.id().with("scale"), Sense::click());
        if let Some(pos) = reset.interact_pointer_pos().filter(|_| reset.clicked()) {
            let x = pos.x - options.left();
            if x < 34. {
                self.zoom /= 1.25
            } else if x > 98. {
                self.zoom *= 1.25
            } else {
                self.reset()
            }
        }
        reset
            .on_hover_cursor(CursorIcon::PointingHand)
            .on_hover_text("缩小  /  复位  /  放大");
        self.zoom = self.zoom.clamp(0.1, 24.);
        let page = &self.data.pages[self.current];
        let viewport = Rect::from_min_max(stage.min + vec2(14., 10.), stage.max - vec2(14., 36.));
        let area =
            Rect::from_center_size(viewport.center() + self.pan, viewport.size() * self.zoom);
        match &page.content {
            Content::Photo(t) => photo(&paint, area, t),
            Content::Drawing(d) => d.paint(&paint, area),
            Content::Model(mesh) => {
                if let Some(gpu) = gpu {
                    gpu.show(&paint, viewport, mesh.clone(), self.rotation, self.zoom);
                } else {
                    label(
                        &paint,
                        viewport.center(),
                        Align2::CENTER_CENTER,
                        "无法绘制三维模型，请选择内嵌预览图",
                        14.,
                        MUTED,
                    );
                }
            }
        }
        paint.rect(
            options,
            6,
            Color32::WHITE,
            Stroke::new(1_f32, LINE),
            StrokeKind::Inside,
        );
        for (x, text) in [
            (17., "−".into()),
            (66., format!("{:.0}%", self.zoom * 100.)),
            (115., "+".into()),
        ] {
            label(
                &paint,
                pos2(options.left() + x, options.center().y),
                Align2::CENTER_CENTER,
                text,
                14.,
                INK,
            );
        }
        let detail = format!("{}   ·   {}", page.name, page.detail);
        label(
            &p,
            rect.left_bottom() + vec2(15., -16.),
            Align2::LEFT_CENTER,
            &detail,
            12.,
            MUTED,
        );
        ui.interact(
            Rect::from_min_size(rect.left_bottom() - vec2(0., 28.), vec2(rect.width(), 28.)),
            ui.id().with("detail"),
            Sense::hover(),
        )
        .on_hover_text(detail);
        if toggle || double || self.expanded && ui.input(|i| i.key_pressed(Key::Escape)) {
            self.expanded = !self.expanded;
            self.scroll_to_page = true;
            self.reset();
        }
    }
}
