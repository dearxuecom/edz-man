use crate::{
    catalog::{Catalog, Row},
    export::{Format, Options, Report},
    gallery::Gallery,
    model::Renderer,
    worker::{Event, Job, Worker},
};
use edz_cli::bridge::desktop::{DesktopBridge, Link};
use eframe::egui::*;
use std::{
    collections::{BTreeSet, VecDeque},
    path::PathBuf,
    sync::Arc,
    time::{Duration, Instant},
};

pub const INK: Color32 = Color32::from_rgb(24, 46, 59);
pub const MUTED: Color32 = Color32::from_rgb(88, 111, 125);
pub const LINE: Color32 = Color32::from_rgb(216, 227, 231);
pub const ACCENT: Color32 = Color32::from_rgb(0, 121, 100);
pub const TINT: Color32 = Color32::from_rgb(230, 247, 241);
const BASE: Color32 = Color32::from_rgb(241, 245, 246);
const WARN: Color32 = Color32::from_rgb(163, 79, 9);
pub(crate) const WHITE: Color32 = Color32::WHITE;

pub fn child(ui: &mut Ui, r: Rect, id: &str) -> Ui {
    let mut u = ui.new_child(
        UiBuilder::new()
            .id_salt(id)
            .max_rect(r)
            .layout(Layout::top_down(Align::Min)),
    );
    u.set_clip_rect(r.intersect(ui.clip_rect()));
    u
}
pub fn label(p: &Painter, at: Pos2, anchor: Align2, s: impl ToString, size: f32, color: Color32) {
    p.text(at, anchor, s, FontId::proportional(size), color);
}
pub fn card(ui: &Ui, r: Rect) {
    ui.painter()
        .rect(r, 9, WHITE, Stroke::new(1_f32, LINE), StrokeKind::Inside);
}
pub fn link(ui: &mut Ui, c: Pos2, text: &str) -> bool {
    let rect = Rect::from_center_size(c, vec2(96., 30.));
    let hit = ui
        .interact(rect, ui.id().with(text), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    label(
        ui.painter(),
        c,
        Align2::CENTER_CENTER,
        text,
        14.,
        if hit.hovered() { ACCENT } else { MUTED },
    );
    hit.clicked()
}
fn button(ui: &mut Ui, r: Rect, text: &str, active: bool, enabled: bool) -> bool {
    let hit = ui.interact(
        r,
        ui.id().with(text),
        if enabled {
            Sense::click()
        } else {
            Sense::hover()
        },
    );
    let hot = hit.hovered() && enabled;
    let fill = match (active, enabled, hot) {
        (true, true, true) => Color32::from_rgb(0, 99, 85),
        (true, true, _) => ACCENT,
        (true, false, _) => Color32::from_rgb(134, 184, 174),
        (_, _, true) => TINT,
        _ => WHITE,
    };
    let ink = if active {
        WHITE
    } else if !enabled {
        Color32::GRAY
    } else if hot {
        ACCENT
    } else {
        INK
    };
    ui.painter().rect(
        r,
        6,
        fill,
        Stroke::new(
            1_f32,
            if active {
                fill
            } else if hot {
                ACCENT
            } else {
                LINE
            },
        ),
        StrokeKind::Inside,
    );
    label(
        ui.painter(),
        r.center(),
        Align2::CENTER_CENTER,
        text,
        14.,
        ink,
    );
    enabled && hit.on_hover_cursor(CursorIcon::PointingHand).clicked()
}
fn checkbox(ui: &mut Ui, center: Pos2, on: bool, mixed: bool, id: Id) -> bool {
    let r = Rect::from_center_size(center, Vec2::splat(16.));
    let hit = ui
        .interact(r.expand(6.), id, Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    let p = ui.painter();
    p.rect(
        r,
        3,
        if on || mixed { ACCENT } else { WHITE },
        Stroke::new(
            1_f32,
            if on || mixed || hit.hovered() {
                ACCENT
            } else {
                Color32::from_rgb(151, 173, 179)
            },
        ),
        StrokeKind::Inside,
    );
    if mixed {
        p.line_segment(
            [center - vec2(4., 0.), center + vec2(4., 0.)],
            Stroke::new(2_f32, WHITE),
        );
    } else if on {
        p.add(Shape::line(
            vec![
                center + vec2(-4., 0.),
                center + vec2(-1., 3.),
                center + vec2(4., -3.),
            ],
            Stroke::new(2_f32, WHITE),
        ));
    }
    hit.clicked()
}

fn copy_number(ctx: &Context, number: &str, status: &mut String) {
    ctx.copy_text(number.to_owned());
    *status = format!("已复制部件号   ·   {number}");
}

fn copy_icon(ui: &mut Ui, id: Id, center: Pos2, number: &str, status: &mut String) {
    let bounds = Rect::from_center_size(center, Vec2::splat(26.));
    let hit = ui
        .interact(bounds, id, Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand)
        .on_hover_text(format!("复制部件号 · {number}"));
    hit.widget_info(|| WidgetInfo::labeled(WidgetType::Button, true, "复制部件号"));
    let p = ui.painter();
    let highlight = hit.hovered() || hit.has_focus();
    if highlight {
        p.rect_filled(bounds, 5, Color32::from_rgb(208, 238, 231));
    }
    // Overlapping pages drawn as strokes also work with the bundled subset font.
    let stroke = Stroke::new(1.5_f32, if highlight { ACCENT } else { MUTED });
    let page = Rect::from_center_size(center + vec2(2., 2.), vec2(11., 13.));
    p.rect_stroke(page, 2, stroke, StrokeKind::Inside);
    p.add(Shape::line(
        vec![
            center + vec2(-6.5, 4.),
            center + vec2(-6.5, -7.5),
            center + vec2(3., -7.5),
        ],
        stroke,
    ));
    if hit.clicked() {
        copy_number(ui.ctx(), number, status);
    }
}

fn bytes(b: u64) -> String {
    if b >= 1048576 {
        format!("{:.1} MB", b as f64 / 1048576.)
    } else if b >= 1024 {
        format!("{:.1} KB", b as f64 / 1024.)
    } else {
        format!("{b} B")
    }
}
fn style(ctx: &Context) {
    // Use the platform's CJK fonts. A full font collection can exceed the
    // executable size, and is unnecessary to ship with the viewer.
    let mut fonts = FontDefinitions::default();
    let windows = std::env::var_os("WINDIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("C:\\Windows"))
        .join("Fonts");
    let mut candidates = vec![
        (windows.join("msyh.ttc"), 0),
        (windows.join("simsun.ttc"), 0),
    ];
    for path in [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/STHeiti Medium.ttc",
        "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
        "/Library/Fonts/Arial Unicode.ttf",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
    ] {
        candidates.push((
            PathBuf::from(path),
            if path.contains("NotoSansCJK") { 2 } else { 0 },
        ));
    }
    for (path, index) in candidates {
        if let Ok(bytes) = std::fs::read(path) {
            let mut data = FontData::from_owned(bytes);
            data.index = index;
            fonts.font_data.insert("cjk".into(), Arc::new(data));
            for family in fonts.families.values_mut() {
                family.push("cjk".into())
            }
            break;
        }
    }
    // Keep controls readable on systems with no installed East Asian font.
    let subset = FontData::from_static(include_bytes!("../fonts/studio-sc.otf"));
    fonts.font_data.insert("studio-sc".into(), Arc::new(subset));
    for family in fonts.families.values_mut() {
        family.push("studio-sc".into());
    }
    ctx.set_fonts(fonts);
    let mut v = Visuals::light();
    v.widgets.noninteractive.fg_stroke.color = INK;
    v.weak_text_color = Some(MUTED);
    v.panel_fill = BASE;
    v.window_fill = WHITE;
    v.selection.bg_fill = ACCENT;
    v.selection.stroke = Stroke::new(1_f32, WHITE);
    v.widgets.active.bg_fill = ACCENT;
    v.widgets.hovered.weak_bg_fill = TINT;
    v.widgets.inactive.weak_bg_fill = BASE;
    v.widgets.noninteractive.bg_stroke = Stroke::new(1_f32, LINE);
    v.extreme_bg_color = WHITE;
    ctx.set_visuals(v);
    ctx.style_mut(|s| {
        s.spacing.item_spacing = vec2(8., 7.);
        s.spacing.button_padding = vec2(13., 7.);
        s.spacing.window_margin = Margin::same(20);
        s.text_styles
            .insert(TextStyle::Body, FontId::proportional(14.));
        s.text_styles
            .insert(TextStyle::Button, FontId::proportional(14.));
    });
}

#[derive(Default)]
pub(super) struct Selection {
    pub checked: BTreeSet<usize>,
    pub shown: Vec<usize>,
    pub query: String,
    pub only: bool,
    pub active: Option<usize>,
    visible_checked: usize,
    reset_scroll: bool,
    scroll_to: Option<usize>,
}
impl Selection {
    pub fn filter(&mut self, rows: &[Row]) {
        let query = self.query.to_lowercase().replace('\\', "/");
        let words: Vec<_> = query.split_whitespace().collect();
        self.shown.clear();
        self.shown.extend(
            rows.iter()
                .enumerate()
                .filter(|(i, r)| {
                    (!self.only || self.checked.contains(i))
                        && words.iter().all(|s| r.index.contains(s))
                })
                .map(|(i, _)| i),
        );
        if !self
            .active
            .is_some_and(|id| self.shown.binary_search(&id).is_ok())
        {
            self.active = self.shown.first().copied();
        }
        self.visible_checked = self
            .shown
            .iter()
            .filter(|i| self.checked.contains(i))
            .count();
        self.reset_scroll = true;
        self.scroll_to = None;
    }
    pub fn bulk(&mut self, invert: bool, rows: &[Row]) {
        let add = self.visible_checked < self.shown.len();
        for &i in &self.shown {
            let select = if invert {
                !self.checked.contains(&i)
            } else {
                add
            };
            if select {
                self.checked.insert(i);
            } else {
                self.checked.remove(&i);
            }
        }
        if self.only {
            self.filter(rows)
        } else {
            self.visible_checked = self
                .shown
                .iter()
                .filter(|i| self.checked.contains(i))
                .count();
        }
    }
    pub fn toggle(&mut self, i: usize, rows: &[Row]) {
        if self.checked.remove(&i) {
            self.visible_checked -= 1
        } else {
            self.checked.insert(i);
            self.visible_checked += 1
        }
        if self.only {
            self.filter(rows)
        }
    }
}

#[derive(PartialEq)]
enum Busy {
    Open,
    Export,
    Import,
    Preview,
    Idle,
}
#[derive(PartialEq)]
enum Dialog {
    None,
    Help,
    Options,
    Import,
    Delivery,
    Summary,
    Log,
}
fn macro_option(ui: &mut Ui, value: &mut bool) {
    ui.checkbox(value, "关联已核对的设备窗口宏")
        .on_hover_text("关联时 Eleace 会从宏重建功能行。取消勾选可保留原始功能行，宏仍单独导出。");
}
struct Settings {
    dir: Option<PathBuf>,
    stem: String,
    format: Format,
    split: bool,
    workers: usize,
    verify: bool,
    link_macros: bool,
}
pub struct Studio {
    worker: Worker,
    bridge: Result<DesktopBridge, String>,
    catalog: Option<Arc<Catalog>>,
    list: Selection,
    gallery: Gallery,
    gpu: Option<Renderer>,
    gpu_failed: bool,
    files: bool,
    dialog: Dialog,
    settings: Settings,
    report: Report,
    status: String,
    progress: f32,
    log: VecDeque<String>,
    busy: Busy,
    paused: bool,
    closing: bool,
    pending: Option<Instant>,
    error: bool,
}

impl Studio {
    pub fn new(ctx: &Context) -> std::io::Result<Self> {
        let wake = ctx.clone();
        let bridge =
            DesktopBridge::start(move || wake.request_repaint()).map_err(|e| e.to_string());
        Self::with_bridge(ctx, bridge)
    }

    fn with_bridge(ctx: &Context, bridge: Result<DesktopBridge, String>) -> std::io::Result<Self> {
        style(ctx);
        Ok(Self {
            bridge,
            worker: Worker::new(ctx)?,
            catalog: None,
            list: Selection::default(),
            gallery: Gallery::default(),
            gpu: None,
            gpu_failed: false,
            files: false,
            dialog: Dialog::None,
            settings: Settings {
                dir: None,
                stem: String::new(),
                format: Format::Ads,
                split: false,
                workers: 2,
                verify: true,
                link_macros: true,
            },
            report: Report::default(),
            status: "就绪   ·   源文件只读".into(),
            progress: 0.,
            log: VecDeque::new(),
            busy: Busy::Idle,
            paused: false,
            closing: false,
            pending: None,
            error: false,
        })
    }
    fn note(&mut self, s: String) {
        if self.log.len() == 300 {
            self.log.pop_front();
        }
        self.log.push_back(s);
    }
    fn connection(&self) -> Link {
        match &self.bridge {
            Ok(bridge) => bridge.link(),
            Err(e) => Link::Unavailable(e.clone()),
        }
    }
    fn locked(&self) -> bool {
        matches!(self.busy, Busy::Open | Busy::Export | Busy::Import)
    }
    pub fn open(&mut self, path: PathBuf) {
        if self.locked() {
            return;
        }
        self.pending = None;
        self.gallery.expanded = false;
        self.gallery.source.open = false;
        self.progress = 0.;
        self.error = false;
        self.busy = Busy::Open;
        self.status = "正在读取部件清单…".into();
        self.worker.start(Job::Open(path));
    }
    fn focus(&mut self, ctx: &Context) {
        if self.busy == Busy::Preview {
            self.worker.cancel();
            self.busy = Busy::Idle;
        }
        self.gallery = Gallery::default();
        self.pending = self
            .list
            .active
            .map(|_| Instant::now() + Duration::from_millis(70));
        if self.pending.is_some() {
            self.gallery.notice = "正在读取图形…".into();
            ctx.request_repaint_after(Duration::from_millis(75));
        }
    }
    fn process(&mut self, ctx: &Context) {
        while let Some(event) = self.worker.next() {
            match event {
                Event::Progress(done, total, s) => {
                    self.progress = done as f32 / total.max(1) as f32;
                    if !s.is_empty() {
                        self.note(s)
                    }
                    self.status = if self.busy == Busy::Open {
                        format!("读取清单   {done} / {total}")
                    } else {
                        format!("正在导出   {done} / {total}")
                    };
                }
                Event::Opened(c) => {
                    self.busy = Busy::Idle;
                    self.status = format!(
                        "已加载 {} 个部件   ·   {} 个条目   ·   展开大小 {}",
                        c.rows.len(),
                        c.archive.files.len(),
                        bytes(c.expanded)
                    );
                    self.note(format!("{}   ·   {}", c.path.display(), self.status));
                    self.progress = 1.;
                    self.list = Selection::default();
                    self.list.filter(&c.rows);
                    self.catalog = Some(c);
                    self.focus(ctx);
                }
                Event::Preview(data) => {
                    if self.busy != Busy::Preview {
                        continue;
                    }
                    self.busy = Busy::Idle;
                    for warning in &data.warnings {
                        self.note(warning.clone())
                    }
                    self.gallery.notice = data
                        .warnings
                        .first()
                        .cloned()
                        .unwrap_or_else(|| "该部件没有可预览的图片或宏".into());
                    self.gallery.data = data;
                }
                Event::Sending => {
                    self.progress = 0.8;
                    self.status = "ADS 已校验，等待浏览器打开 Eleace 导入弹窗…".into();
                }
                Event::Presented(count, warnings) => {
                    self.busy = Busy::Idle;
                    self.progress = 1.;
                    self.status = format!("Eleace 导入弹窗已打开   ·   {count} 条物料待确认");
                    self.note(self.status.clone());
                    self.report.warnings = warnings;
                    self.dialog = Dialog::Delivery;
                    if self.gallery.data.pages.is_empty() {
                        self.focus(ctx);
                    }
                }
                Event::Failed(s) => {
                    if self.busy == Busy::Import {
                        self.dialog = Dialog::Delivery;
                    }
                    let restore = self.locked() && self.gallery.data.pages.is_empty();
                    if self.busy == Busy::Preview {
                        self.gallery.notice = s.clone();
                    } else {
                        self.status = s.clone();
                        self.progress = 0.;
                        self.error = true;
                    }
                    self.busy = Busy::Idle;
                    self.note(s);
                    if restore {
                        self.focus(ctx);
                    }
                }
                Event::Exported(r) => {
                    self.busy = Busy::Idle;
                    self.status = format!(
                        "{}   ·   {} 个文件   ·   {} 个失败   ·   {} 条提示",
                        if r.stopped {
                            "已停止"
                        } else {
                            "导出结束"
                        },
                        r.files.len(),
                        r.errors.len(),
                        r.warnings.len()
                    );
                    self.note(self.status.clone());
                    self.error = !r.errors.is_empty();
                    self.report = r;
                    self.dialog = Dialog::Summary;
                    if self.gallery.data.pages.is_empty() {
                        self.focus(ctx)
                    }
                }
            }
        }
        if !self.locked() {
            if let Some(at) = self.pending {
                if at <= Instant::now() {
                    self.pending = None;
                    if let (Some(id), Some(c)) = (self.list.active, self.catalog.clone()) {
                        self.busy = Busy::Preview;
                        self.worker.start(Job::Preview(c, id));
                    }
                } else {
                    ctx.request_repaint_after(at.saturating_duration_since(Instant::now()))
                }
            }
        }
    }
    fn title_bar(&mut self, ui: &mut Ui, r: Rect) {
        let x = r.left() + 18.;
        let top = r.top();
        let right = r.right() - 158.;
        let p = ui.painter_at(r);
        let bar = Rect::from_min_size(r.min, vec2(r.width(), 60.));
        p.rect_filled(bar, 0, WHITE);
        p.hline(bar.x_range(), bar.bottom(), Stroke::new(1_f32, LINE));
        let c = pos2(x + 17., top + 30.);
        p.rect_filled(Rect::from_center_size(c, Vec2::splat(36.)), 9, ACCENT);
        for dy in [-5., 0., 5.] {
            let at = c + vec2(0., dy);
            let mut path = vec![at + vec2(-10., 0.), at + vec2(0., 5.), at + vec2(10., 0.)];
            if dy < 0. {
                path.push(at - vec2(0., 5.));
                p.add(Shape::convex_polygon(
                    path,
                    Color32::from_rgb(193, 245, 227),
                    Stroke::new(1_f32, WHITE),
                ));
            } else {
                p.add(Shape::line(path, Stroke::new(1.5_f32, WHITE)));
            }
        }
        label(
            &p,
            pos2(x + 47., c.y),
            Align2::LEFT_CENTER,
            "EDZ Studio",
            23.,
            INK,
        );
        p.vline(x + 179., top + 21. ..=top + 39., Stroke::new(1_f32, LINE));
        label(
            &p,
            pos2(x + 196., c.y),
            Align2::LEFT_CENTER,
            "部件浏览与导出",
            14.,
            MUTED,
        );
        let (connection, color) = match self.connection() {
            Link::Starting => ("正在启动转换助手", MUTED),
            Link::Unavailable(_) => ("转换助手不可用", WARN),
            Link::Waiting => ("等待浏览器扩展", MUTED),
            Link::Connected(_) => ("浏览器扩展已连接", ACCENT),
        };
        p.circle_filled(pos2(right - 225., c.y), 4., color);
        label(
            &p,
            pos2(right - 213., c.y),
            Align2::LEFT_CENTER,
            connection,
            14.,
            color,
        );
        if link(ui, pos2(right - 36., c.y), "使用说明") {
            self.dialog = Dialog::Help
        }
        crate::frame::title(ui, bar);
    }
    fn toolbar(&mut self, ui: &mut Ui, r: Rect) {
        let x = r.left() + 18.;
        let top = r.top();
        let right = r.right() - 18.;
        let p = ui.painter_at(r);
        let button_rect = |x, w| Rect::from_min_size(pos2(x, top + 74.), vec2(w, 36.));
        let enabled = !self.locked() && self.dialog == Dialog::None;
        let show = enabled && self.catalog.is_some();
        let key_open = ui.input_mut(|i| i.consume_key(Modifiers::COMMAND, Key::O));
        if button(ui, button_rect(x, 106.), "打开 EDZ", false, enabled) || key_open && enabled {
            self.pick();
        }
        let search_rect = button_rect(x + 116., right - 554. - (x + 116.));
        let search = ui
            .add_enabled_ui(show, |ui| {
                ui.put(
                    search_rect,
                    TextEdit::singleline(&mut self.list.query)
                        .hint_text("搜索部件号、型号、描述或包内路径")
                        .margin(Margin::symmetric(12, 9))
                        .desired_width(f32::INFINITY),
                )
            })
            .inner;
        if show && ui.input_mut(|i| i.consume_key(Modifiers::COMMAND, Key::K)) {
            search.request_focus()
        }
        if let Some(c) = self.catalog.as_ref() {
            if search.changed() {
                self.list.filter(&c.rows)
            }
            if button(
                ui,
                button_rect(right - 544., 66.),
                "反选",
                false,
                show && !self.list.shown.is_empty(),
            ) {
                self.list.bulk(true, &c.rows);
            }
            if button(
                ui,
                button_rect(right - 468., 92.),
                "仅看勾选",
                self.list.only,
                show,
            ) {
                self.list.only = !self.list.only;
                self.list.filter(&c.rows);
            }
        }
        label(
            &p,
            pos2(right - 312., top + 92.),
            Align2::CENTER_CENTER,
            format!("已勾选 {} 个", self.list.checked.len()),
            14.,
            ACCENT,
        );
        if button(
            ui,
            button_rect(right - 245., 111.),
            "导出勾选",
            false,
            show && !self.list.checked.is_empty(),
        ) {
            let c = self.catalog.as_ref().unwrap();
            self.settings.stem = if self.list.checked.len() == 1 {
                c.rows[*self.list.checked.first().unwrap()].number.clone()
            } else {
                format!(
                    "{}_选中部件",
                    c.path.file_stem().unwrap_or_default().to_string_lossy()
                )
            };
            self.dialog = Dialog::Options;
        }
        if button(
            ui,
            button_rect(right - 124., 124.),
            "导入 Eleace",
            true,
            show && !self.list.checked.is_empty(),
        ) {
            self.dialog = Dialog::Import;
        }
        if show && !search.has_focus() && self.dialog == Dialog::None {
            if let Some((id, n)) = self
                .list
                .active
                .and_then(|id| self.list.shown.binary_search(&id).ok().map(|n| (id, n)))
            {
                if ui.input(|i| {
                    i.events.contains(&eframe::egui::Event::Copy)
                        || i.modifiers.command && i.key_pressed(Key::C)
                }) {
                    let number = &self.catalog.as_ref().unwrap().rows[id].number;
                    copy_number(ui.ctx(), number, &mut self.status);
                }
                let target = ui.input(|i| {
                    if i.key_pressed(Key::ArrowUp) {
                        n.saturating_sub(1)
                    } else if i.key_pressed(Key::ArrowDown) {
                        (n + 1).min(self.list.shown.len() - 1)
                    } else {
                        n
                    }
                });
                if n != target {
                    self.list.active = Some(self.list.shown[target]);
                    self.list.scroll_to = Some(target);
                }
                if ui.input(|i| i.key_pressed(Key::Space)) {
                    self.list.toggle(id, &self.catalog.as_ref().unwrap().rows)
                }
            }
        }
    }

    fn pick(&mut self) {
        if let Some(path) = rfd::FileDialog::new()
            .add_filter("EDZ", &["edz"])
            .pick_file()
        {
            self.open(path)
        }
    }
    fn table(&mut self, ui: &mut Ui, r: Rect) {
        card(ui, r);
        let p = ui.painter_at(r);
        let Some(c) = &self.catalog else {
            let at = r.center();
            let ink = Color32::from_rgb(86, 159, 145);
            for y in [-20., -10., 0.] {
                let v = at + vec2(0., y - 64.);
                let pts = vec![
                    v + vec2(-43., 0.),
                    v + vec2(0., 21.),
                    v + vec2(43., 0.),
                    v - vec2(0., 21.),
                ];
                p.add(Shape::convex_polygon(pts, TINT, Stroke::new(1.8_f32, ink)));
            }
            label(
                &p,
                at - vec2(0., 5.),
                Align2::CENTER_CENTER,
                "拖入一个 EDZ 部件包",
                21.,
                INK,
            );
            label(
                &p,
                at + vec2(0., 31.),
                Align2::CENTER_CENTER,
                "本机查看产品图、EMA 图纸和三维模型",
                14.,
                MUTED,
            );
            if button(
                ui,
                Rect::from_center_size(at + vec2(0., 83.), vec2(144., 40.)),
                "选择本地文件",
                true,
                !self.locked(),
            ) {
                self.pick()
            }
            return;
        };
        let enabled = !self.locked() && self.dialog == Dialog::None;
        let x = r.min.x;
        let y = r.min.y;
        let right = r.right();
        let w = r.width();
        let list = &mut self.list;
        let file = c.path.file_name().unwrap_or_default().to_string_lossy();
        let text = pos2(x + 17., y + 22.);
        label(
            &p.with_clip_rect(Rect::from_min_max(r.min, pos2(right - 120., r.bottom()))),
            text,
            Align2::LEFT_CENTER,
            file,
            16.,
            INK,
        );
        label(
            &p,
            pos2(right - 16., text.y),
            Align2::RIGHT_CENTER,
            bytes(c.size),
            13.,
            MUTED,
        );
        let header = Rect::from_min_size(pos2(x + 1., y + 44.), vec2(w - 2., 40.));
        p.rect_filled(header, 0, Color32::from_rgb(246, 249, 250));
        // Keep part numbers readable alongside the icon at the minimum width.
        let extra = (230. - w * 0.37).clamp(0., 50.);
        let columns = [
            x + 46.,
            x + w * 0.37 + extra,
            x + w * 0.60 + extra * 0.65,
            x + w * 0.73 + extra * 0.35,
            right - 9.,
        ];
        let center = pos2(x + 23., header.center().y);
        let n = list.shown.len();
        if checkbox(
            ui,
            center,
            n != 0 && list.visible_checked == n,
            list.visible_checked > 0 && list.visible_checked < n,
            ui.id().with("all"),
        ) && enabled
        {
            list.bulk(false, &c.rows);
        }
        for (i, k) in ["部件号", "名称 / 型号", "制造商", "描述"]
            .iter()
            .enumerate()
        {
            label(
                &p,
                pos2(columns[i], center.y),
                Align2::LEFT_CENTER,
                k,
                13.,
                MUTED,
            );
        }
        let area = Rect::from_min_max(
            pos2(x + 1., header.bottom()),
            pos2(right - 1., r.bottom() - 35.),
        );
        if list.shown.is_empty() {
            label(
                &p,
                area.center() - vec2(0., 28.),
                Align2::CENTER_CENTER,
                "没有匹配的部件",
                16.,
                MUTED,
            );
            if button(
                ui,
                Rect::from_center_size(area.center() + vec2(0., 17.), vec2(112., 36.)),
                "清除筛选",
                false,
                enabled,
            ) {
                list.only = false;
                list.query.clear();
                list.filter(&c.rows);
            }
        } else {
            let mut table = child(ui, area, "parts");
            table.spacing_mut().item_spacing = Vec2::ZERO;
            let mut scroll = ScrollArea::vertical().auto_shrink([false, false]);
            if std::mem::take(&mut list.reset_scroll) {
                scroll = scroll.vertical_scroll_offset(0.)
            }
            if let Some(index) = list.scroll_to.take() {
                scroll = scroll
                    .vertical_scroll_offset((index as f32 * 40. - area.height() * 0.5).max(0.))
            }
            let mut toggle = None;
            scroll.show_rows(&mut table, 40., list.shown.len(), |ui, range| {
                for i in range {
                    let id = list.shown[i];
                    let row = &c.rows[id];
                    let (_, rect) = ui.allocate_space(vec2(ui.available_width(), 40.));
                    let row_rect = Rect::from_min_max(pos2(columns[0] - 6., rect.top()), rect.max);
                    let hit = ui
                        .interact(row_rect, ui.id().with(("row", id)), Sense::click())
                        .on_hover_cursor(CursorIcon::PointingHand);
                    if hit.clicked() && enabled {
                        list.active = Some(id);
                    }
                    let active = list.active == Some(id);
                    let p = ui.painter_at(rect);
                    if active || hit.hovered() {
                        p.rect_filled(rect, 0, if active { TINT } else { BASE });
                    }
                    if active {
                        p.rect_filled(Rect::from_min_size(rect.min, vec2(3., 40.)), 0, ACCENT);
                    }
                    let cy = rect.center().y;
                    copy_icon(
                        ui,
                        ui.id().with(("copy", id)),
                        pos2(columns[1] - 22., cy),
                        &row.number,
                        &mut self.status,
                    );
                    if checkbox(
                        ui,
                        pos2(center.x, cy),
                        list.checked.contains(&id),
                        false,
                        ui.id().with(("check", id)),
                    ) && enabled
                    {
                        toggle = Some(id)
                    }
                    let warning =
                        !row.warning.is_empty() || row.items.iter().any(|i| i.size.is_none());
                    let model = if row.model.is_empty() {
                        &row.order
                    } else {
                        &row.model
                    };
                    for (j, value) in [&row.number, model, &row.brand, &row.description]
                        .iter()
                        .enumerate()
                    {
                        let color = match j {
                            0 if warning => WARN,
                            0 if active => ACCENT,
                            3 => MUTED,
                            _ => INK,
                        };
                        let max = columns[j + 1] - columns[j] - if j == 0 { 38. } else { 9. };
                        let galley = p.layout(
                            value.to_string(),
                            FontId::proportional(13.5),
                            color,
                            f32::INFINITY,
                        );
                        let truncate = galley.size().x > max;
                        let end = if truncate { max - 13. } else { max };
                        let clip =
                            Rect::from_min_size(pos2(columns[j], rect.top() + 4.), vec2(end, 32.));
                        let top = cy - galley.size().y / 2.;
                        p.with_clip_rect(clip)
                            .galley(pos2(columns[j], top), galley, color);
                        if truncate {
                            label(
                                &p,
                                pos2(clip.right(), cy),
                                Align2::LEFT_CENTER,
                                "…",
                                13.,
                                color,
                            )
                        }
                    }
                    p.hline(rect.x_range(), rect.bottom(), Stroke::new(0.6_f32, LINE));
                    hit.context_menu(|ui| {
                        if ui.button("复制部件号").clicked() {
                            copy_number(ui.ctx(), &row.number, &mut self.status);
                            ui.close();
                        }
                    });
                    hit.on_hover_ui(|ui| {
                        ui.set_max_width(420.);
                        ui.strong(&row.number);
                        ui.label(&row.description);
                        if !row.warning.is_empty() {
                            ui.colored_label(WARN, &row.warning);
                        }
                        for item in row.items.iter().filter(|item| item.size.is_none()) {
                            ui.colored_label(WARN, format!("缺失 · {} · {}", item.role, item.path));
                        }
                    });
                }
            });
            if let Some(id) = toggle {
                list.toggle(id, &c.rows)
            }
        }
        p.hline(r.x_range(), area.bottom(), Stroke::new(1_f32, LINE));
        label(
            &p,
            pos2(x + 15., r.bottom() - 18.),
            Align2::LEFT_CENTER,
            format!("显示 {} / {} 个部件", list.shown.len(), c.rows.len()),
            12.,
            MUTED,
        );
        if let Some(row) = list.active.and_then(|id| c.rows.get(id)) {
            if link(ui, pos2(x + 193., r.bottom() - 18.), "复制部件号") {
                copy_number(ui.ctx(), &row.number, &mut self.status);
            }
        }
        let hidden = list.checked.len() - list.visible_checked;
        if hidden > 0 {
            label(
                &p,
                pos2(right - 14., r.bottom() - 18.),
                Align2::RIGHT_CENTER,
                format!("含 {hidden} 个隐藏勾选项"),
                12.,
                ACCENT,
            )
        }
    }
    fn info(&mut self, ui: &mut Ui, r: Rect) {
        card(ui, r);
        let row = self
            .catalog
            .as_ref()
            .and_then(|c| self.list.active.map(|i| &c.rows[i]));
        let n = row.map_or(0, |r| r.items.len());
        let p = ui.painter_at(r);
        for (i, s) in ["部件信息".into(), format!("包内文件  {n}")]
            .into_iter()
            .enumerate()
        {
            let tab = Rect::from_min_size(r.min + vec2(9. + i as f32 * 101., 0.), vec2(100., 42.));
            let hit = ui
                .interact(tab, ui.id().with(("tab", i)), Sense::click())
                .on_hover_cursor(CursorIcon::PointingHand);
            if hit.clicked() {
                self.files = i == 1
            }
            let active = self.files == (i == 1);
            if active {
                p.hline(tab.x_range(), tab.bottom() - 1., Stroke::new(2_f32, ACCENT));
            }
            label(
                &p,
                tab.center(),
                Align2::CENTER_CENTER,
                s,
                14.,
                if active { ACCENT } else { MUTED },
            );
        }
        p.hline(r.x_range(), r.top() + 42., Stroke::new(1_f32, LINE));
        let Some(row) = row else {
            label(
                &p,
                r.center() + vec2(0., 20.),
                Align2::CENTER_CENTER,
                "未选择部件",
                14.,
                MUTED,
            );
            return;
        };
        let mut body = child(
            ui,
            Rect::from_min_max(r.min + vec2(16., 53.), r.max - vec2(12., 9.)),
            "info",
        );
        ScrollArea::vertical()
            .id_salt((self.files, self.list.active))
            .auto_shrink([false, false])
            .show(&mut body, |ui| {
                if !row.warning.is_empty() {
                    ui.colored_label(WARN, &row.warning);
                }
                if self.files {
                    for item in &row.items {
                        let kind = match item.kind.as_str() {
                            "partxml" => "部件数据",
                            "macro" => "宏文件",
                            "picture" => "产品图",
                            "document" => "文档",
                            other => other,
                        };
                        ui.horizontal(|ui| {
                            ui.colored_label(ACCENT, kind).on_hover_text(&item.role);
                            if item.path.ends_with('/') {
                                ui.colored_label(
                                    WARN,
                                    format!("{} 缺少文件名 (locator)", item.role),
                                );
                            } else {
                                ui.label(item.path.rsplit(['\\', '/']).next().unwrap_or_default());
                            }
                            if let Some(size) = item.size {
                                ui.small(bytes(size));
                            } else {
                                ui.colored_label(WARN, "缺失");
                            }
                        });
                        ui.small(&item.path);
                        ui.separator();
                    }
                } else {
                    let w = ui.available_width() - 103.;
                    Grid::new("properties")
                        .min_col_width(82.)
                        .max_col_width(w)
                        .num_columns(2)
                        .spacing([14., 8.])
                        .show(ui, |ui| {
                            ui.allocate_ui_with_layout(
                                vec2(82., 26.),
                                Layout::left_to_right(Align::Center),
                                |ui| {
                                    ui.colored_label(MUTED, "部件号");
                                    let (id, rect) = ui.allocate_space(Vec2::splat(26.));
                                    copy_icon(ui, id, rect.center(), &row.number, &mut self.status);
                                },
                            );
                            ui.add(Label::new(&row.number).wrap().selectable(true));
                            ui.end_row();
                            let mut field = |k: &str, v: &str| {
                                if !v.is_empty() {
                                    ui.colored_label(MUTED, k);
                                    ui.add(Label::new(v).wrap().selectable(true));
                                    ui.end_row();
                                }
                            };
                            field("型号", &row.model);
                            field("制造商", &row.brand);
                            field("描述", &row.description);
                            if row.order != row.model {
                                field("订货号", &row.order);
                            }
                            field("部件变体", &row.variants.to_string());
                            for (k, v) in &self.gallery.data.attributes {
                                field(k, v)
                            }
                        });
                    for w in &self.gallery.data.warnings {
                        ui.colored_label(WARN, w);
                    }
                }
            });
    }

    fn footer(&mut self, ui: &mut Ui, r: Rect) {
        let p = ui.painter_at(r);
        let right = r.right();
        let y = r.center().y;
        p.rect_filled(r, 0, WHITE);
        p.hline(r.x_range(), r.top(), Stroke::new(1_f32, LINE));
        let color = if self.error { WARN } else { ACCENT };
        p.circle_filled(pos2(23., y), 4., color);
        let exporting = self.busy == Busy::Export;
        let end = right - if exporting { 510. } else { 352. };
        let status_rect = Rect::from_min_max(pos2(36., r.top()), pos2(end, r.bottom()));
        let status = if exporting && self.worker.control.stopped() {
            "停止中，已完成文件将保留"
        } else if exporting && self.paused {
            "已请求暂停，等待当前操作结束"
        } else {
            &self.status
        };
        label(
            &p.with_clip_rect(status_rect),
            status_rect.left_center(),
            Align2::LEFT_CENTER,
            status,
            13.,
            if self.error { WARN } else { MUTED },
        );
        ui.interact(status_rect, ui.id().with("status"), Sense::hover())
            .on_hover_text(status);
        let bar = Rect::from_min_size(pos2(end + 10., y - 3.), vec2(216., 6.));
        p.rect_filled(bar, 3, LINE);
        p.rect_filled(
            Rect::from_min_size(bar.min, vec2(bar.width() * self.progress, 6.)),
            3,
            color,
        );
        if exporting {
            let control = &self.worker.control;
            if button(
                ui,
                Rect::from_center_size(pos2(right - 224., y), vec2(67., 30.)),
                if self.paused { "继续" } else { "暂停" },
                false,
                !control.stopped(),
            ) {
                self.paused = !self.paused;
                control.pause(self.paused);
            }
            if button(
                ui,
                Rect::from_center_size(pos2(right - 147., y), vec2(67., 30.)),
                "停止",
                false,
                !control.stopped(),
            ) {
                control.stop()
            }
        }
        if link(ui, pos2(right - 55., y), "运行日志") {
            self.dialog = Dialog::Log
        }
    }
    fn export_dialog(&mut self, ui: &mut Ui) {
        let count = self.list.checked.len();
        ui.heading(format!("导出 {count} 个部件"));
        ui.colored_label(MUTED, "同名文件自动追加序号，已有文件将保留。");
        ui.add_space(7.);
        let s = &mut self.settings;
        let x = ui.next_widget_position();
        let w = (ui.available_width() - 10.) / 2.;
        ui.allocate_space(vec2(2. * w + 10., 37.));
        if button(
            ui,
            Rect::from_min_size(x, vec2(w, 36.)),
            "转换为 ADS",
            s.format == Format::Ads,
            true,
        ) {
            s.format = Format::Ads
        }
        if button(
            ui,
            Rect::from_min_size(x + vec2(w + 10., 0.), vec2(w, 36.)),
            "保留 EDZ",
            s.format == Format::Edz,
            true,
        ) {
            s.format = Format::Edz
        }
        let ads = s.format == Format::Ads;
        ui.label(if ads {
            "生成 Eleace 物料包，包含可用的图片、符号和二维宏。"
        } else {
            "重建部件清单，保留引用文件并去重共享资源。"
        });
        ui.add_space(4.);
        ui.radio_value(&mut s.split, true, "每个部件单独导出，按部件号命名");
        ui.radio_value(&mut s.split, false, "合并勾选部件为一个文件");
        ui.horizontal(|ui| {
            if s.split {
                let limit = count
                    .min(if ads { 2 } else { 8 })
                    .min(std::thread::available_parallelism().map_or(1, usize::from));
                s.workers = s.workers.min(limit);
                ui.label("并行任务数");
                ui.add(DragValue::new(&mut s.workers).range(1..=limit));
            } else {
                ui.label("文件名");
                ui.add(
                    TextEdit::singleline(&mut s.stem)
                        .desired_width(310.)
                        .char_limit(92),
                );
                ui.label(if ads { ".ads" } else { ".edz" });
            }
        });
        if ads {
            macro_option(ui, &mut s.link_macros);
        }
        ui.checkbox(&mut s.verify, "导出后重新打开并校验完整性");
        ui.horizontal(|ui| {
            ui.label("输出目录");
            let path = s
                .dir
                .as_ref()
                .map_or_else(|| "请选择文件夹".into(), |p| p.display().to_string());
            ui.add_sized([308., 34.], Label::new(&path).truncate())
                .on_hover_text(&path);
            if ui.button("浏览…").clicked() {
                if let Some(dir) = rfd::FileDialog::new()
                    .set_title("选择输出目录")
                    .pick_folder()
                {
                    s.dir = Some(dir);
                }
            }
        });
        ui.add_space(12.);
        ui.horizontal(|ui| {
            if ui.button("取消").clicked() {
                self.dialog = Dialog::None
            }
            let stem = s
                .stem
                .trim()
                .trim_end_matches(".ads")
                .trim_end_matches(".edz");
            let can_start = s.dir.is_some() && (s.split || !stem.is_empty()) && count > 0;
            if ui
                .add_enabled(
                    can_start,
                    Button::new(RichText::new("开始导出").color(WHITE)).fill(ACCENT),
                )
                .clicked()
            {
                let options = Options {
                    ids: self.list.checked.iter().copied().collect(),
                    name: stem.into(),
                    format: s.format,
                    split: s.split,
                    workers: s.workers,
                    verify: s.verify,
                    link_macros: s.link_macros,
                };
                let dir = s.dir.clone().unwrap();
                self.worker
                    .start(Job::Export(self.catalog.clone().unwrap(), dir, options));
                self.dialog = Dialog::None;
                self.busy = Busy::Export;
                self.progress = 0.;
                self.error = false;
                self.paused = false;
                self.status = "准备导出…".into();
            }
        });
    }
    fn import_dialog(&mut self, ui: &mut Ui) {
        let Some(c) = &self.catalog else { return };
        let count = self.list.checked.len();
        let hidden = count - self.list.visible_checked;
        ui.heading(format!("将 {count} 个部件发送到 Eleace"));
        ui.label("将勾选部件的全部变体合并为一份 ADS。请在浏览器中核对并确认入库。");
        macro_option(ui, &mut self.settings.link_macros);
        if hidden > 0 {
            ui.colored_label(WARN, format!("包含当前筛选隐藏的 {hidden} 个部件"));
        }
        ScrollArea::vertical().max_height(136.).show(ui, |ui| {
            for &id in &self.list.checked {
                ui.label(&c.rows[id].number);
            }
        });
        ui.separator();
        let link = self.connection();
        match &link {
            Link::Connected(target) => {
                ui.colored_label(
                    ACCENT,
                    format!("浏览器扩展已连接   ·   v{}", target.version),
                )
                .on_hover_text(&target.origin);
                ui.label("请先登录 Eleace，在浏览器中打开目标设计页。");
            }
            Link::Waiting => {
                ui.colored_label(WARN, "等待浏览器扩展");
                ui.label("请在 Chrome 中启用「EDZ 转 ADS 助手」，打开侧栏并刷新连接。");
            }
            Link::Starting => {
                ui.label("正在启动本地转换助手…");
            }
            Link::Unavailable(reason) => {
                ui.colored_label(WARN, reason);
            }
        }
        ui.horizontal(|ui| {
            if ui.button("取消").clicked() {
                self.dialog = Dialog::None;
            }
            if ui.button("改为导出 ADS").clicked() {
                self.settings.format = Format::Ads;
                self.settings.split = false;
                self.settings.stem = format!(
                    "{}_选中部件",
                    c.path.file_stem().unwrap_or_default().to_string_lossy()
                );
                self.dialog = Dialog::Options;
            }
            let action = Button::new(RichText::new("发送到 Eleace").color(WHITE)).fill(ACCENT);
            if ui
                .add_enabled(matches!(link, Link::Connected(_)) && count > 0, action)
                .clicked()
            {
                if let Link::Connected(target) = link {
                    self.worker.start(Job::Import(
                        c.clone(),
                        self.list.checked.iter().copied().collect(),
                        target,
                        self.settings.link_macros,
                    ));
                    self.report = Report::default();
                    self.dialog = Dialog::None;
                    self.busy = Busy::Import;
                    self.status = format!("正在转换并校验 {count} 个部件…");
                    self.progress = 0.15;
                    self.error = false;
                }
            }
        });
    }
    fn dialog(&mut self, ctx: &Context) {
        if self.dialog == Dialog::None {
            return;
        }
        let modal = Modal::new(Id::new("dialog")).show(ctx, |ui| {
            ui.set_width(475.);
            ui.spacing_mut().item_spacing.y = 12.;
            match self.dialog {
                Dialog::Import => {
                    self.import_dialog(ui);
                    return;
                }
                Dialog::Delivery => {
                    if self.error {
                        ui.heading("未能确认导入弹窗");
                        ui.colored_label(WARN, &self.status);
                        ui.label("请先检查浏览器。勾选项已保留，也可用「导出勾选」保存 ADS。");
                    } else {
                        ui.heading("请在 Eleace 中确认");
                        ui.colored_label(ACCENT, &self.status);
                        ui.label("尚未入库。请核对目标库、物料和图形，再决定是否确认。");
                        ScrollArea::vertical().max_height(180.).show(ui, |ui| {
                            for text in &self.report.warnings {
                                ui.colored_label(WARN, text);
                            }
                        });
                    }
                }
                Dialog::Options => {
                    self.export_dialog(ui);
                    return;
                }
                Dialog::Help => {
                    ui.heading(concat!("EDZ Studio  ", env!("CARGO_PKG_VERSION")));
                    for line in [
                        "打开或拖入一个未加密的 7z EDZ。源文件只读，处理在本机完成。",
                        "Ctrl / ⌘ + O 打开文件，Ctrl / ⌘ + K 搜索。方向键浏览，空格勾选。",
                        "全选与反选作用于筛选结果，导出包含隐藏的勾选项。",
                        "双击图形放大，滚轮缩放，拖动平移图纸或旋转模型。左右键切换大图。",
                        "3D 预览是源文件内嵌的静态图片。外部符号可能显示不全。",
                        "打开浏览器扩展和 Eleace 设计页，勾选部件后点击「导入 Eleace」。",
                        "ADS 使用本地转换器，三维模型仅供预览。导入前请在测试库中复核。",
                    ] {
                        ui.label(line);
                    }
                    ui.collapsing("Studio SC · SIL Open Font License", |ui| {
                        ScrollArea::vertical().max_height(140.).show(ui, |ui| {
                            ui.label(include_str!("../fonts/OFL.txt"));
                        });
                    });
                }
                Dialog::Summary => {
                    ui.heading(&self.status);
                    let r = &self.report;
                    ScrollArea::vertical().max_height(280.).show(ui, |ui| {
                        for warning in r.errors.iter().chain(&r.warnings) {
                            ui.colored_label(WARN, warning);
                        }
                        for path in &r.files {
                            ui.label(path.display().to_string());
                        }
                    });
                    if ui.button("打开输出目录").clicked() {
                        let opener = if cfg!(windows) {
                            "explorer.exe"
                        } else if cfg!(target_os = "macos") {
                            "open"
                        } else {
                            "xdg-open"
                        };
                        if let Some(dir) = &self.settings.dir {
                            if let Err(e) = std::process::Command::new(opener).arg(dir).spawn() {
                                self.note(e.to_string());
                            }
                        }
                    }
                }
                Dialog::Log => {
                    ui.heading("运行日志");
                    ScrollArea::vertical()
                        .max_height(310.)
                        .stick_to_bottom(true)
                        .show(ui, |ui| {
                            for text in &self.log {
                                ui.label(text);
                            }
                        });
                    if ui.button("清空").clicked() {
                        self.log.clear()
                    }
                }
                Dialog::None => {}
            }
            if ui.button("关闭").clicked() {
                self.dialog = Dialog::None
            }
        });
        if modal.should_close() {
            self.dialog = Dialog::None;
        }
    }
}

impl eframe::App for Studio {
    fn update(&mut self, ctx: &Context, frame: &mut eframe::Frame) {
        self.process(ctx);
        if ctx.input(|i| i.viewport().close_requested())
            && matches!(self.busy, Busy::Export | Busy::Import)
        {
            ctx.send_viewport_cmd(ViewportCommand::CancelClose);
            self.worker.control.stop();
            self.closing = true;
        }
        if self.closing && !self.locked() {
            ctx.send_viewport_cmd(ViewportCommand::Close);
            return;
        }
        if self.dialog == Dialog::None && !self.locked() {
            if let Some(path) =
                ctx.input(|i| i.raw.dropped_files.first().and_then(|p| p.path.clone()))
            {
                self.open(path)
            }
        }
        if self.gpu.is_none()
            && !self.gpu_failed
            && self
                .gallery
                .data
                .pages
                .iter()
                .any(|p| matches!(p.content, crate::preview::Content::Model(_)))
        {
            if let Some(gl) = frame.gl() {
                match Renderer::new(gl) {
                    Ok(gpu) => self.gpu = Some(gpu),
                    Err(e) => {
                        self.gpu_failed = true;
                        self.note(e)
                    }
                }
            }
        }
        CentralPanel::default()
            .frame(Frame::NONE.fill(BASE))
            .show(ctx, |ui| {
                let r = ui.max_rect();
                let n = self
                    .catalog
                    .as_ref()
                    .and_then(|c| self.list.active.map(|i| c.rows[i].number.clone()))
                    .unwrap_or_default();
                self.title_bar(ui, r);
                if self.dialog == Dialog::None {
                    crate::frame::resize(ui, r);
                }
                if self.gallery.expanded || self.gallery.source.open {
                    let mut full = r.shrink(15.);
                    full.min.y += 60.;
                    self.gallery.show(ui, full, self.gpu.as_ref(), &n);
                    return;
                }
                let before = self.list.active;
                self.toolbar(ui, r);
                let mid = (r.width() * 0.55).round();
                let bottom = r.bottom() - 56.;
                self.table(
                    ui,
                    Rect::from_min_max(pos2(18., 124.), pos2(mid - 7., bottom)),
                );
                if self.list.active != before {
                    self.focus(ctx)
                }
                let split = bottom - ((bottom - 124.) * 0.32).clamp(142., 242.);
                self.gallery.show(
                    ui,
                    Rect::from_min_max(pos2(mid + 7., 124.), pos2(r.right() - 18., split - 13.)),
                    self.gpu.as_ref(),
                    &n,
                );
                self.info(
                    ui,
                    Rect::from_min_max(pos2(mid + 7., split), pos2(r.right() - 18., bottom)),
                );
                self.footer(ui, Rect::from_min_max(pos2(0., bottom + 14.), r.max));
            });
        self.dialog(ctx);
        crate::frame::border(ctx);
    }
    fn on_exit(&mut self, gl: Option<&eframe::glow::Context>) {
        if let (Some(gpu), Some(gl)) = (self.gpu.take(), gl) {
            gpu.destroy(gl)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use eframe::egui::Event as Input;

    #[test]
    fn copying_another_row_leaves_focus_and_checks_alone() -> anyhow::Result<()> {
        let dir = tempfile::tempdir()?;
        let ctx = Context::default();
        let mut studio = Studio::with_bridge(&ctx, Err("offline".into()))?;
        let c = Arc::new(crate::tests::fixture(dir.path(), "")?);
        studio.list.filter(&c.rows);
        studio.list.toggle(0, &c.rows);
        studio.catalog = Some(c);
        let mut frame = |events| {
            ctx.run(
                RawInput {
                    screen_rect: Some(Rect::from_min_size(Pos2::ZERO, vec2(1320., 820.))),
                    events,
                    ..Default::default()
                },
                |ctx| {
                    CentralPanel::default().show(ctx, |ui| {
                        studio.table(ui, Rect::from_min_max(pos2(18., 124.), pos2(719., 764.)));
                    });
                },
            )
            .platform_output
            .commands
        };
        let pos = pos2(255., 268.);
        let click = |pressed| Input::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        };
        frame(vec![]);
        frame(vec![Input::PointerMoved(pos), click(true)]);
        let commands = frame(vec![click(false)]);
        assert!(commands
            .iter()
            .any(|cmd| matches!(cmd, OutputCommand::CopyText(s) if s == "TEST.P2")));
        assert_eq!(studio.list.active, Some(0));
        assert_eq!(studio.list.checked, BTreeSet::from([0]));
        Ok(())
    }

    // Run the same controls as the native window without a display server or
    // simulated browser. Command shortcuts work with Cmd on macOS and Ctrl on Windows.
    #[test]
    fn keyboard_browsing_and_search_keep_the_export_selection() -> anyhow::Result<()> {
        let dir = tempfile::tempdir()?;
        let ctx = Context::default();
        let mut studio = Studio::with_bridge(&ctx, Err("offline".into()))?;
        let c = Arc::new(crate::tests::fixture(dir.path(), "")?);
        studio.list.filter(&c.rows);
        studio.catalog = Some(c);
        let key = |key, modifiers| Input::Key {
            key,
            physical_key: None,
            pressed: true,
            repeat: false,
            modifiers,
        };
        let frame = |studio: &mut Studio, events| {
            let input = RawInput {
                screen_rect: Some(Rect::from_min_size(Pos2::ZERO, vec2(1320., 820.))),
                events,
                ..Default::default()
            };
            ctx.run(input, |ctx| {
                CentralPanel::default().show(ctx, |ui| {
                    studio.toolbar(ui, ui.max_rect());
                    studio.table(ui, Rect::from_min_max(pos2(18., 124.), pos2(710., 750.)));
                });
            })
            .platform_output
            .commands
        };
        frame(&mut studio, vec![]);
        frame(&mut studio, vec![key(Key::Space, Modifiers::NONE)]);
        frame(&mut studio, vec![key(Key::ArrowDown, Modifiers::NONE)]);
        assert_eq!(studio.list.active, Some(1));
        let copy = frame(&mut studio, vec![Input::Copy]);
        assert!(copy
            .iter()
            .any(|cmd| matches!(cmd, OutputCommand::CopyText(s) if s == "TEST.P2")));
        frame(&mut studio, vec![key(Key::K, Modifiers::COMMAND)]);
        frame(&mut studio, vec![Input::Text("P3".into())]);
        assert_eq!(studio.list.shown, [2]);
        assert_eq!(studio.list.active, Some(2));
        assert_eq!(studio.list.checked, BTreeSet::from([0]));
        Ok(())
    }
}
