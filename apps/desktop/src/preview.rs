//! Decode just the highlighted part on the worker. Textures are released when
//! the gallery changes. Meshes and drawings never cross a web/JSON IPC layer.
use crate::{
    catalog::Catalog,
    drawing::Drawing,
    export::{self, Control},
};
use anyhow::Result;
use eframe::egui::{ColorImage, Context, TextureHandle, TextureOptions};
use image::{ImageReader, Limits};
use openecraft_parts::Mesh3d;
use std::{io::Cursor, sync::Arc};

pub enum Content {
    Photo(TextureHandle),
    Drawing(Drawing),
    Model(Arc<Mesh3d>),
}
pub struct Page {
    pub name: String,
    pub detail: String,
    pub content: Content,
}
#[derive(Default)]
pub struct Preview {
    pub pages: Vec<Page>,
    pub sources: Vec<crate::source::Source>,
    pub attributes: Vec<(String, String)>,
    pub warnings: Vec<String>,
}

pub fn picture(ctx: &Context, bytes: &[u8]) -> Option<TextureHandle> {
    let mut reader = ImageReader::new(Cursor::new(bytes))
        .with_guessed_format()
        .ok()?;
    let mut limits = Limits::default();
    limits.max_alloc = Some(128 * 1024 * 1024);
    limits.max_image_width = Some(16384);
    limits.max_image_height = Some(16384);
    reader.limits(limits);
    let mut image = reader.decode().ok()?;
    let max = ctx.input(|i| i.max_texture_side).min(4096) as u32;
    if image.width().max(image.height()) > max {
        image = image.thumbnail(max, max);
    }
    let pixels = image.into_rgba8();
    let size = [pixels.width() as usize, pixels.height() as usize];
    Some(ctx.load_texture(
        "EDZ",
        ColorImage::from_rgba_unmultiplied(size, &pixels),
        TextureOptions::LINEAR,
    ))
}

pub(super) struct Bitmap {
    pub kind: u64,
    pub variant: u64,
    pub file: String,
    pub bytes: Vec<u8>,
}

// EPLAN stores the length-prefixed EBitmap record described in
// openecraft-edz/package.rs. Keep sparse variant numbers from the source.
pub(super) fn embedded(data: &[u8], file: &str, out: &mut Vec<Bitmap>) {
    let Ok(body) = std::str::from_utf8(data) else {
        return;
    };
    if !body.contains("<VariantPreview") {
        return;
    }
    let Ok(doc) = roxmltree::Document::parse(body) else {
        return;
    };
    for node in doc
        .descendants()
        .filter(|n| n.has_tag_name("VariantPreview"))
    {
        let Some(raw) = node
            .text()
            .and_then(|t| t.split_once('{'))
            .and_then(|(_, r)| r.split_once('}'))
        else {
            continue;
        };
        let mut numbers = raw.0.split(',').map(str::trim);
        let mut previous = None;
        for _ in 0..16 {
            let Some(value) = numbers.next() else { break };
            if matches!(value, "137" | "255") {
                if let Some(len @ 4..=8_388_608) = previous {
                    let mut data = Vec::new();
                    for s in std::iter::once(value).chain(numbers).take(len) {
                        let Ok(b) = s.parse::<u8>() else { break };
                        data.push(b);
                    }
                    if data.len() == len && image::guess_format(&data).is_ok() {
                        let num = |attr: &str| {
                            node.attribute(attr)
                                .and_then(|v| v.parse().ok())
                                .unwrap_or_default()
                        };
                        out.push(Bitmap {
                            file: file.into(),
                            kind: num("MacroFuncType"),
                            variant: num("VariantId"),
                            bytes: data,
                        });
                    }
                }
                break;
            }
            previous = value.parse::<usize>().ok();
        }
    }
}

fn name(kind: u64, variant: u64) -> String {
    let title = match kind {
        1 => "多线原理图",
        2 => "单线图",
        3 => "关联参考",
        4 => "总览图",
        5 => "图形页",
        6 => "布局图",
        7 => "管仪图",
        8 => "流体图",
        9 => "拓扑图",
        10 => "3D 预览",
        _ => "图形",
    };
    let suffix = if variant < 26 {
        ((b'A' + variant as u8) as char).to_string()
    } else {
        variant.to_string()
    };
    format!("{title} {suffix}")
}

pub fn get(ctx: &Context, catalog: &Catalog, id: usize, control: &Control) -> Result<Preview> {
    let mut bitmaps = vec![];
    let mut preview = Preview::default();
    let mut remaining = 32 * 1024 * 1024;
    let package = export::decode(catalog, &[id], true, control, |path, data| {
        embedded(data, path, &mut bitmaps);
        if data.len() <= remaining {
            let source = crate::source::Source::new(path, data);
            if let Some(left) = remaining.checked_sub(source.text.len()) {
                remaining = left;
                preview.sources.push(source);
                return;
            }
        }
        preview
            .warnings
            .push(format!("EMA 源码超过 32 MiB 预览上限 · {path}"));
    })?;
    let mut photo = None;
    let mut mesh = None;
    for role in ["picture", "thumbnail", "model3d"] {
        if role == "thumbnail" && photo.is_some() {
            continue;
        }
        for asset in package
            .assets
            .iter()
            .filter(|a| a.metadata["role"] == role && !a.data.is_empty())
        {
            control.check()?;
            if role == "model3d" {
                match serde_json::from_slice::<Mesh3d>(&asset.data) {
                    Ok(model)
                        if !model.triangles.is_empty()
                            && model.vertices.iter().flatten().all(|f| f.is_finite())
                            && model
                                .triangles
                                .iter()
                                .flatten()
                                .all(|&i| (i as usize) < model.vertices.len()) =>
                    {
                        mesh = Some(Arc::new(model));
                    }
                    _ => preview
                        .warnings
                        .push(format!("无法读取模型 {}", asset.filename)),
                }
            } else if let Some(tex) = picture(ctx, &asset.data) {
                let [w, h] = tex.size();
                photo.get_or_insert_with(|| tex.clone());
                preview.pages.push(Page {
                    name: "产品图".into(),
                    detail: format!("{w} × {h}   ·   {}", asset.filename),
                    content: Content::Photo(tex),
                });
            }
        }
    }
    if let Some(model) = mesh {
        preview.pages.push(Page {
            name: "3D 模型".into(),
            detail: format!("{} 个三角面   ·   拖动旋转", model.triangles.len()),
            content: Content::Model(model),
        });
    }
    let mut seen = std::collections::HashSet::new();
    for part in &package.parts {
        for v in &part.variants {
            control.check()?;
            let kind = v["function_type"].as_u64().unwrap_or_default();
            let variant = v["variant_id"].as_u64().unwrap_or_default();
            let file = v["macro_source"]["path"].as_str().unwrap_or_default();
            if kind == 10 || !seen.insert((file, kind, variant)) {
                continue;
            }
            let title = name(kind, variant);
            match Drawing::parse(ctx, v, photo.as_ref()) {
                Ok(Some(drawing)) => {
                    let mut detail = format!(
                        "{} 个图元   ·   {} 个连接点",
                        drawing.objects, drawing.contacts
                    );
                    if let Some(missing) = v["unresolved"].as_array().filter(|a| !a.is_empty()) {
                        detail += &format!("   ·   {} 个未解析引用", missing.len());
                    }
                    if !file.is_empty() {
                        detail += &format!("   ·   {file}")
                    }
                    preview.pages.push(Page {
                        name: title,
                        detail,
                        content: Content::Drawing(drawing),
                    });
                }
                Ok(None) => {}
                Err(e) => preview.warnings.push(format!("{title} · {e}")),
            }
        }
    }
    for b in bitmaps {
        if let Some(tex) = picture(ctx, &b.bytes) {
            preview.pages.push(Page {
                name: name(b.kind, b.variant),
                detail: format!("内嵌位图   ·   {}", b.file),
                content: Content::Photo(tex),
            });
        }
    }
    let part = &package.parts[0];
    for (key, label) in [("width", "宽度"), ("height", "高度"), ("depth", "深度")] {
        if let Some(a) = part
            .attributes
            .iter()
            .find(|a| a.key == key && !a.value.is_empty())
        {
            preview
                .attributes
                .push((label.into(), format!("{} mm", a.value)));
        }
    }
    preview
        .attributes
        .push(("功能模板".into(), part.features.len().to_string()));
    Ok(preview)
}
