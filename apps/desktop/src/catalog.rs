//! Index only part metadata. Never extract a manufacturer path to the filesystem.
use anyhow::{anyhow, ensure, Context, Result};
use roxmltree::Document;
use sevenz_rust2::{Archive, ArchiveEntry, BlockDecoder, Password};
use std::{
    collections::{HashMap, HashSet},
    fs::File,
    io::{self, Read},
    ops::Range,
    path::{Path, PathBuf},
    time::SystemTime,
};

pub const MB: u64 = 1024 * 1024;

#[derive(Clone, Debug)]
pub struct Item {
    pub path: String,
    pub kind: String,
    pub role: String,
    pub size: Option<u64>,
}

#[derive(Default)]
pub struct Row {
    pub number: String,
    pub model: String,
    pub order: String,
    pub brand: String,
    pub description: String,
    pub variants: usize,
    pub items: Vec<Item>,
    pub warning: String,
    pub index: String,
    pub package: usize,
    pub references: HashSet<String>,
}

struct Package {
    span: Range<usize>,
    locator_edits: Vec<(Range<usize>, String)>,
    kind: String,
    key: String,
    items: Vec<Item>,
}

pub struct Catalog {
    pub path: PathBuf,
    pub size: u64,
    pub expanded: u64,
    pub rows: Vec<Row>,
    pub archive: Archive,
    modified: SystemTime,
    manifest: String,
    packages: Vec<Package>,
    manifest_path: String,
}

// Validate archive names and manifest locators separately. Joining an absolute
// locator to "items/<type>/" first would hide its leading slash.
fn relative_file(name: &str) -> Result<String> {
    let path = name.replace('\\', "/");
    ensure!(
        !path.starts_with('/') && !path.contains(':') && !path.chars().any(char::is_control),
        "路径必须是包内相对路径 {name:?}"
    );
    ensure!(
        !path.is_empty() && !path.ends_with('/') && path != "." && !path.ends_with("/."),
        "路径缺少文件名 {name:?}"
    );
    let mut clean = String::new();
    for part in path.split('/') {
        if part.is_empty() || part == "." {
            continue;
        }
        ensure!(part != "..", "路径含上级目录 .. {name:?}");
        ensure!(!part.ends_with([' ', '.']), "路径末尾含空格或点 {name:?}");
        if !clean.is_empty() {
            clean.push('/');
        }
        clean.push_str(part);
    }
    Ok(clean)
}

fn xml(data: &[u8]) -> Result<&str> {
    Ok(std::str::from_utf8(data)
        .context("部件 XML 需要 UTF-8")?
        .trim_start_matches('\u{feff}'))
}

pub fn visit(
    archive: &Archive,
    file: &mut File,
    paths: &HashSet<String>,
    mut each: impl FnMut(&ArchiveEntry, &mut dyn Read) -> Result<()>,
) -> Result<()> {
    let password = Password::empty();
    let mut count = 0;
    for e in &archive.files {
        if !e.is_directory && !e.has_stream && paths.contains(&e.name) {
            ensure!(e.size == 0, "空数据流 {}", e.name);
            each(e, &mut io::empty())?;
            count += 1;
        }
    }
    for i in 0..archive.blocks.len() {
        let block = BlockDecoder::new(1, i, archive, &password, file);
        let mut left = block
            .entries()
            .iter()
            .filter(|e| e.has_stream && paths.contains(&e.name))
            .count();
        if left == 0 {
            continue;
        }
        block.for_each_entries(&mut |entry, reader| {
            if entry.has_stream && paths.contains(&entry.name) {
                each(entry, reader).map_err(io::Error::other)?;
                left -= 1;
                count += 1;
            }
            Ok(left != 0)
        })?;
    }
    ensure!(
        count == paths.len(),
        "条目读取不完整 {count}/{}",
        paths.len()
    );
    Ok(())
}

fn parse_row(row: &mut Row, bytes: &[u8]) -> Result<()> {
    let body = xml(bytes)?;
    let tree = Document::parse(body)?;
    let part = tree
        .root_element()
        .children()
        .filter(|n| n.has_tag_name("part"))
        .collect::<Vec<_>>();
    ensure!(
        part.len() == 1 && part[0].attribute("P_ARTICLE_PARTNR") == Some(&row.number),
        "清单和部件 XML 归属不唯一，无法安全拆分"
    );
    for n in part[0].descendants() {
        for attr in n.attributes() {
            if attr.name().starts_with("P_ARTICLE_REF_")
                || matches!(attr.name(), "identname" | "P_ARTICLE_FREE_DATA_IDENTNAME")
            {
                row.references.insert(attr.value().to_lowercase());
            }
        }
    }
    let records = openecraft_parts::from_eplan_xml(body).map_err(|s| anyhow!(s))?;
    let p = records.first().context("缺少部件")?;
    row.variants = records.len();
    row.model = p.type_number.clone();
    row.brand = p.manufacturer.clone();
    row.order = p.order_number.clone();
    row.description = p.description.clone();
    let a = part[0].attribute("P_ARTICLE_DESCR1").unwrap_or_default();
    for (lang, value) in openecraft_parts::language_entries(a) {
        if lang.starts_with("zh_") && !value.trim().is_empty() {
            row.description = value;
            break;
        }
    }
    row.description = row
        .description
        .replace(['\r', '\n'], " ")
        .trim_matches(['{', '}'])
        .to_owned();
    Ok(())
}

pub struct Subset {
    pub manifest: String,
    pub files: HashSet<String>,
}

impl Catalog {
    pub fn open(path: &Path, mut progress: impl FnMut(usize, usize)) -> Result<Self> {
        let mut file = File::open(path)?;
        let meta = file.metadata()?;
        ensure!(meta.is_file(), "请选择 EDZ 文件");
        let mut archive =
            Archive::read(&mut file, &Password::empty()).context("请选择未加密的 7z 格式 EDZ")?;
        ensure!(archive.files.len() <= 200_000, "条目过多");
        let mut index = HashMap::new();
        let mut expanded = 0u64;
        for (id, e) in archive.files.iter_mut().enumerate() {
            ensure!(
                !e.is_anti_item && e.size <= 2 * 1024 * MB,
                "不支持的条目 {}",
                e.name
            );
            // Some 7z writers encode directories as zero-byte files. Keep the
            // archive's block indices intact but never index these as resources.
            if e.is_directory || (e.size == 0 && e.name.ends_with(['/', '\\'])) {
                let folder = e.name.trim_end_matches(['/', '\\']);
                if folder != "." {
                    relative_file(folder)?;
                }
                e.is_directory = true;
                continue;
            }
            expanded += e.size;
            ensure!(expanded <= 64 * 1024 * MB, "包内数据总量超过 64 GiB");
            let path = relative_file(&e.name)?;
            ensure!(
                index.insert(path.to_lowercase(), id).is_none(),
                "存在同名条目 {}",
                e.name
            );
            e.name = path;
        }
        let lookup = |key: &str| index.get(key).map(|&id| &archive.files[id]);
        let m = lookup("manifest.xml").context("缺少 manifest.xml")?;
        ensure!(m.size <= 32 * MB, "清单超过 32 MiB");
        let manifest_path = m.name.clone();
        let mut data = Vec::new();
        visit(
            &archive,
            &mut file,
            &HashSet::from([manifest_path.clone()]),
            |_, r| {
                r.read_to_end(&mut data)?;
                Ok(())
            },
        )?;
        let manifest = xml(&data)?.to_owned();
        let tree = Document::parse(&manifest)?;
        let container = tree
            .root_element()
            .children()
            .find(|n| n.has_tag_name("packages"))
            .context("无 packages 清单")?;
        let mut packages = Vec::new();
        let mut rows = Vec::new();
        let mut owners = HashMap::new();
        let mut numbers = HashSet::new();
        for n in container.children().filter(|n| n.has_tag_name("package")) {
            let kind = n.attribute("type").unwrap_or("").to_lowercase();
            let key = n.attribute("key").context("清单缺少 key")?.to_string();
            let mut items = Vec::new();
            let mut locator_edits = Vec::new();
            for node in n.descendants().filter(|n| n.has_tag_name("item")) {
                let ty = node.attribute("type").context("缺少条目类型")?;
                ensure!(!ty.contains(['/', '\\']), "清单 {key} 条目类型无效 {ty:?}");
                relative_file(ty)?;
                let role = node.attribute("name").unwrap_or("");
                // Keep the placeholder in the raw package XML for EDZ round trips.
                // It names no file, so it must not participate in lookup or CRC checks.
                if edz_worker::is_manufacturer_placeholder(ty, role, node.attribute("locator")) {
                    continue;
                }
                let mut path = format!("items/{ty}/");
                if let Some(attr) = node
                    .attribute_node("locator")
                    .filter(|a| !a.value().trim().is_empty())
                {
                    let locator = attr.value();
                    let clean = relative_file(locator)
                        .map_err(|err| anyhow!("清单 {key} · {ty}/{role} · locator {err}"))?;
                    if clean != locator.replace('\\', "/") {
                        // Match the exported entry name without rewriting the
                        // other attributes or losing XML escaping.
                        let escaped = clean
                            .replace('&', "&amp;")
                            .replace('<', "&lt;")
                            .replace('"', "&quot;");
                        locator_edits.push((attr.range(), format!(r#"locator="{escaped}""#)));
                    }
                    path.push_str(&clean);
                }
                let real = lookup(&path.to_lowercase());
                items.push(Item {
                    kind: ty.to_lowercase(),
                    role: role.into(),
                    size: real.map(|e| e.size),
                    path: real.map(|e| e.name.clone()).unwrap_or(path),
                });
            }
            if kind == "part" {
                ensure!(numbers.insert(key.to_lowercase()), "重复的部件号 {key}");
                let mut row = Row {
                    number: key.clone(),
                    package: packages.len(),
                    items: items.clone(),
                    ..Default::default()
                };
                let primary = items
                    .iter()
                    .filter(|i| {
                        i.kind == "partxml"
                            && i.role.eq_ignore_ascii_case("part")
                            && i.size.is_some()
                    })
                    .collect::<Vec<_>>();
                if primary.len() == 1 && primary[0].size.unwrap() <= 16 * MB {
                    ensure!(
                        owners.insert(primary[0].path.clone(), rows.len()).is_none(),
                        "部件共享主 XML，无法独立拆分"
                    );
                } else {
                    row.warning = if items.iter().any(|i| {
                        i.kind == "partxml"
                            && i.role.eq_ignore_ascii_case("part")
                            && i.path.ends_with('/')
                    }) {
                        "主 XML 缺少文件名 (locator)".into()
                    } else {
                        "主 XML 缺失、过大或重复".into()
                    };
                }
                rows.push(row);
            }
            packages.push(Package {
                span: n.range(),
                locator_edits,
                kind,
                key,
                items,
            });
        }
        ensure!(!rows.is_empty(), "清单中没有部件");
        let mut loaded = 0;
        progress(0, rows.len());
        visit(
            &archive,
            &mut file,
            &owners.keys().cloned().collect(),
            |e, r| {
                let row = &mut rows[owners[&e.name]];
                let mut bytes = vec![];
                r.read_to_end(&mut bytes)?;
                if let Err(error) = parse_row(row, &bytes) {
                    row.warning = error.to_string();
                }
                loaded += 1;
                if loaded % 50 == 0 {
                    progress(loaded, owners.len())
                }
                Ok(())
            },
        )?;
        for row in &mut rows {
            let mut files = HashSet::new();
            row.items.retain(|i| files.insert(i.path.clone()));
            row.index = [
                &row.number,
                &row.model,
                &row.brand,
                &row.order,
                &row.description,
            ]
            .into_iter()
            .chain(row.items.iter().map(|i| &i.path))
            .map(String::as_str)
            .collect::<Vec<_>>()
            .join(" ")
            .replace('\\', "/")
            .to_lowercase();
        }
        progress(rows.len(), rows.len());
        Ok(Self {
            path: path.into(),
            size: meta.len(),
            modified: meta.modified()?,
            expanded,
            archive,
            manifest,
            packages,
            rows,
            manifest_path,
        })
    }

    pub fn source(&self) -> Result<File> {
        let file = File::open(&self.path)?;
        let meta = file.metadata()?;
        ensure!(
            meta.len() == self.size && meta.modified()? == self.modified,
            "源包已变更，请重新打开"
        );
        Ok(file)
    }

    pub fn select(&self, ids: &[usize], preview: bool) -> Result<Subset> {
        ensure!(!ids.is_empty(), "未勾选部件");
        let mut include = HashSet::new();
        let mut refs = HashSet::new();
        for &id in ids {
            let row = self.rows.get(id).context("无效部件")?;
            ensure!(row.warning.is_empty(), "{} · {}", row.number, row.warning);
            ensure!(include.insert(row.package), "重复勾选");
            refs.extend(row.references.iter().map(String::as_str));
        }
        let mut files = HashSet::new();
        let mut manifest = self.manifest[..self.packages[0].span.start].to_owned();
        for (i, p) in self.packages.iter().enumerate() {
            let keep = match p.kind.as_str() {
                "part" => include.contains(&i),
                "construction" | "terminal" | "propertydefinition" => {
                    refs.contains(p.key.to_lowercase().as_str())
                }
                _ => true, // Preserve unknown shared definition types.
            };
            if !keep {
                continue;
            }
            let mut start = p.span.start;
            for (range, replacement) in &p.locator_edits {
                manifest.push_str(&self.manifest[start..range.start]);
                manifest.push_str(replacement);
                start = range.end;
            }
            manifest.push_str(&self.manifest[start..p.span.end]);
            manifest.push_str("\r\n");
            for item in &p.items {
                if preview && (item.kind == "document" || item.size.is_none()) {
                    continue;
                }
                ensure!(
                    !item.path.ends_with('/'),
                    "{} · {} · {} 缺少文件名 (locator)",
                    p.key,
                    item.role,
                    item.path
                );
                ensure!(
                    item.size.is_some(),
                    "{} · 缺少引用文件 {}",
                    p.key,
                    item.path
                );
                files.insert(item.path.clone());
            }
        }
        manifest.push_str(&self.manifest[self.packages.last().unwrap().span.end..]);
        Ok(Subset { manifest, files })
    }

    pub fn verify(&self, expected: &HashMap<String, u32>, keys: &HashSet<&str>) -> Result<()> {
        let actual: HashSet<_> = self.rows.iter().map(|r| r.number.as_str()).collect();
        ensure!(
            actual == *keys && self.rows.iter().all(|r| r.warning.is_empty()),
            "自检失败，部件列表不匹配"
        );
        let mut paths = HashSet::from([self.manifest_path.clone()]);
        for p in &self.packages {
            for item in &p.items {
                ensure!(item.size.is_some(), "自检失败，引用丢失 {}", item.path);
                paths.insert(item.path.clone());
            }
        }
        ensure!(
            paths.len() == expected.len()
                && self
                    .archive
                    .files
                    .iter()
                    .filter(|e| !e.is_directory)
                    .count()
                    == paths.len(),
            "清单外文件或引用数量不符"
        );
        visit(&self.archive, &mut self.source()?, &paths, |e, r| {
            let mut hash = crc32fast::Hasher::new();
            let mut buf = [0u8; 65536];
            let mut size = 0;
            loop {
                let n = r.read(&mut buf)?;
                if n == 0 {
                    break;
                }
                hash.update(&buf[..n]);
                size += n as u64;
            }
            ensure!(
                size == e.size && expected.get(&e.name) == Some(&hash.finalize()),
                "CRC32 校验失败 {}",
                e.name
            );
            Ok(())
        })
    }
}
