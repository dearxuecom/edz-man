//! Keep the original decoded XML for the active part only. Index lines on the
//! worker and lay out only visible rows, even for a multi-megabyte 3D macro.
use crate::window::{ACCENT, MUTED, TINT};
use eframe::egui::*;

pub struct Source {
    pub path: String,
    pub text: String,
    lines: Vec<usize>,
}
impl Source {
    pub fn new(path: &str, data: &[u8]) -> Self {
        let text = openecraft_edz::decode_text(data);
        let mut lines = vec![0];
        lines.extend(text.match_indices('\n').map(|(i, _)| i + 1));
        Self {
            path: path.to_owned(),
            text,
            lines,
        }
    }
    fn line(&self, i: usize) -> &str {
        let end = self.lines.get(i + 1).copied().unwrap_or(self.text.len());
        self.text[self.lines[i]..end].trim_end_matches(['\r', '\n'])
    }
}

#[derive(Default)]
pub struct Viewer {
    pub open: bool,
    index: usize,
    query: String,
    hits: Vec<usize>,
    cursor: usize,
    jump: Option<usize>,
}

impl Viewer {
    pub fn start(&mut self, sources: &[Source], detail: &str) {
        let file = detail.rsplit("   ·   ").next().unwrap_or_default();
        self.index = sources
            .iter()
            .position(|s| {
                s.path
                    .rsplit(['/', '\\'])
                    .next()
                    .is_some_and(|n| n.eq_ignore_ascii_case(file))
            })
            .unwrap_or(0);
        self.open = true;
        self.find(&sources[self.index]);
    }
    fn find(&mut self, source: &Source) {
        self.hits.clear();
        self.cursor = 0;
        if !self.query.is_empty() {
            self.hits
                .extend((0..source.lines.len()).filter(|&i| source.line(i).contains(&self.query)));
        }
        self.jump = Some(self.hits.first().copied().unwrap_or(0));
    }
    pub fn show(&mut self, ui: &mut Ui, sources: &[Source]) {
        let before = self.index;
        ui.horizontal(|ui| {
            ui.strong("EMA 源码");
            ComboBox::from_id_salt("source")
                .width((ui.available_width() - 245.).max(180.))
                .truncate()
                .selected_text(&sources[self.index].path)
                .show_ui(ui, |ui| {
                    for (i, s) in sources.iter().enumerate() {
                        ui.selectable_value(&mut self.index, i, &s.path);
                    }
                });
            if ui.button("复制全部").clicked() {
                ui.ctx().copy_text(sources[self.index].text.clone());
            }
            if ui.button("返回预览  Esc").clicked() || ui.input(|i| i.key_pressed(Key::Escape))
            {
                self.open = false;
            }
        });
        let source = &sources[self.index];
        ui.horizontal(|ui| {
            let search = ui.add(
                TextEdit::singleline(&mut self.query)
                    .desired_width(260.)
                    .hint_text("查找 XML 文本"),
            );
            if ui.input_mut(|i| i.consume_key(Modifiers::COMMAND, Key::F)) {
                search.request_focus()
            }
            if before != self.index || search.changed() {
                self.find(source)
            }
            let n = self.hits.len();
            if n > 0 {
                ui.label(format!("{} / {} 行", self.cursor + 1, n));
                if ui.button("上一处").clicked() {
                    self.cursor = (self.cursor + n - 1) % n;
                    self.jump = Some(self.hits[self.cursor]);
                }
                if ui.button("下一处").clicked()
                    || search.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter))
                {
                    self.cursor = (self.cursor + 1) % n;
                    self.jump = Some(self.hits[self.cursor]);
                    search.request_focus()
                }
            } else if !self.query.is_empty() {
                ui.label("没有匹配项");
            }
            ui.colored_label(MUTED, format!("只读   ·   {} 行", source.lines.len()));
        });
        ui.separator();
        let mut scroll = ScrollArea::both()
            .id_salt(("source-file", self.index))
            .auto_shrink([false, false]);
        let height = ui.text_style_height(&TextStyle::Monospace).max(18.);
        let step = height + ui.spacing().item_spacing.y;
        if let Some(row) = self.jump.take() {
            scroll = scroll
                .vertical_scroll_offset(row.saturating_sub(2) as f32 * step)
                .horizontal_scroll_offset(0.);
        }
        let width = ui.available_width();
        scroll.show_rows(ui, height, source.lines.len(), |ui, range| {
            for i in range {
                let selected = Some(&i) == self.hits.get(self.cursor);
                if selected {
                    let rect = Rect::from_min_size(ui.next_widget_position(), vec2(width, height));
                    ui.painter().rect_filled(rect, 2, TINT);
                }
                let line = source.line(i);
                // Avoid tessellating a base64/hex payload as a single giant
                // galley. The clipboard and search use the unmodified source.
                let snippet = if line.len() > 4096 {
                    let pos = line.find(&self.query).unwrap_or(0);
                    let from = line.floor_char_boundary(pos.saturating_sub(120));
                    let to = line.floor_char_boundary((from + 4096).min(line.len()));
                    format!("{}{}…", if from == 0 { "" } else { "…" }, &line[from..to])
                } else {
                    line.to_owned()
                };
                ui.horizontal(|ui| {
                    ui.add_sized(
                        [68., height],
                        Label::new(
                            RichText::new(format!("{:>6}", i + 1))
                                .monospace()
                                .color(if selected { ACCENT } else { MUTED }),
                        )
                        .selectable(false),
                    );
                    let hit = ui.add(
                        Label::new(RichText::new(snippet).monospace())
                            .extend()
                            .selectable(true),
                    );
                    hit.context_menu(|ui| {
                        if ui.button("复制原始行").clicked() {
                            ui.ctx().copy_text(line.to_owned());
                            ui.close();
                        }
                    });
                });
            }
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn source_preserves_xml_and_finds_utf16_crlf() {
        let xml = "<EplanPxfRoot>\r\n  <!-- 测试 &amp; -->\r\n</EplanPxfRoot>";
        let data: Vec<_> = std::iter::once(0xfeff)
            .chain(xml.encode_utf16())
            .flat_map(u16::to_le_bytes)
            .collect();
        let sources = [
            Source::new("other.ema", b"x"),
            Source::new("ABB/A.ema", &data),
        ];
        let mut viewer = Viewer {
            query: "测试".into(),
            ..Default::default()
        };
        viewer.start(&sources, "42 个连接点   ·   A.ema");
        assert_eq!(viewer.index, 1);
        assert_eq!(sources[1].text, xml);
        assert_eq!(viewer.hits, [1]);
        assert_eq!(sources[1].line(1), "  <!-- 测试 &amp; -->");
    }
}
