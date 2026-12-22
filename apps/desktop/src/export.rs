//! A job never writes a source path, including on retry or cancellation.
use super::catalog::{visit, Catalog, Subset, MB};
use anyhow::{ensure, Context, Result};
use edz_cli::embed;
use serde_json::Value;
use sevenz_rust2::{
    encoder_options::Lzma2Options, ArchiveEntry, ArchiveWriter, EncoderConfiguration, EncoderMethod,
};
use std::{
    collections::{HashMap, HashSet},
    io::{self, Cursor, Read, Seek, Write},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU8, AtomicUsize, Ordering},
        Mutex,
    },
    thread,
    time::Duration,
};
use tempfile::NamedTempFile;

#[derive(Default)]
pub struct Control(AtomicU8);
impl Control {
    pub fn pause(&self, pause: bool) {
        let _ = self.0.compare_exchange(
            (!pause) as u8,
            pause as u8,
            Ordering::SeqCst,
            Ordering::SeqCst,
        );
    }
    pub fn stop(&self) {
        self.0.store(2, Ordering::SeqCst)
    }
    pub fn stopped(&self) -> bool {
        self.0.load(Ordering::SeqCst) == 2
    }
    pub fn check(&self) -> io::Result<()> {
        loop {
            match self.0.load(Ordering::SeqCst) {
                0 => return Ok(()),
                1 => thread::sleep(Duration::from_millis(60)),
                _ => return Err(io::Error::other("已停止")),
            }
        }
    }
}

struct Controlled<'a>(&'a Control, &'a mut dyn Read);
impl Read for Controlled<'_> {
    fn read(&mut self, b: &mut [u8]) -> io::Result<usize> {
        self.0.check()?;
        self.1.read(b)
    }
}

pub fn write_edz<W: Write + Seek>(
    catalog: &Catalog,
    subset: &Subset,
    output: W,
    control: &Control,
    compress: bool,
    mut inspect: impl FnMut(&str, &[u8]),
) -> Result<(W, HashMap<String, u32>)> {
    let mut writer = ArchiveWriter::new(output)?;
    let method = if compress {
        Lzma2Options::from_level(1).into()
    } else {
        EncoderConfiguration::new(EncoderMethod::COPY)
    };
    writer.set_content_methods(vec![method]);
    let mut hashes = HashMap::new();
    let manifest = subset.manifest.as_bytes();
    writer.push_archive_entry(ArchiveEntry::new_file("manifest.xml"), Some(manifest))?;
    hashes.insert("manifest.xml".to_owned(), crc32fast::hash(manifest));
    let mut source = catalog.source()?;
    visit(&catalog.archive, &mut source, &subset.files, |e, r| {
        let mut input = Controlled(control, r);
        let mut buf = Vec::new();
        let stream: &mut dyn Read = if !compress && e.name.to_lowercase().ends_with(".ema") {
            input.read_to_end(&mut buf)?;
            inspect(&e.name, &buf);
            &mut buf.as_slice()
        } else {
            &mut input
        };
        let path = e.name.replace('\\', "/");
        let saved = writer.push_archive_entry(ArchiveEntry::new_file(&path), Some(stream))?;
        ensure!(
            saved.size == e.size && (!e.has_crc || saved.crc == e.crc),
            "原始条目不完整 {path}"
        );
        hashes.insert(path, saved.crc as u32);
        Ok(())
    })?;
    control.check()?;
    Ok((writer.finish()?, hashes))
}

pub fn decode(
    catalog: &Catalog,
    ids: &[usize],
    preview: bool,
    control: &Control,
    inspect: impl FnMut(&str, &[u8]),
) -> Result<edz_worker::intermediate::IntermediatePackage> {
    let subset = catalog.select(ids, preview)?;
    let size: u64 = catalog
        .archive
        .files
        .iter()
        .filter(|e| subset.files.contains(&e.name))
        .map(|e| e.size)
        .sum();
    ensure!(
        size <= 500 * MB,
        "所选资源超过 500 MiB，请分批转换或选择逐个导出"
    );
    let (bytes, _) = write_edz(
        catalog,
        &subset,
        Cursor::new(Vec::new()),
        control,
        false,
        inspect,
    )?;
    control.check()?;
    let pkg = edz_worker::convert_bytes(bytes.get_ref(), "selection.edz", &Default::default())?;
    control.check()?;
    let expected: HashSet<_> = ids
        .iter()
        .map(|&i| catalog.rows[i].number.as_str())
        .collect();
    let actual: HashSet<_> = pkg.parts.iter().map(|p| p.source_number.as_str()).collect();
    ensure!(actual == expected, "解析出的部件与勾选项不一致");
    Ok(pkg)
}

#[derive(Clone, Copy, PartialEq)]
pub enum Format {
    Ads,
    Edz,
}

pub struct Options {
    pub ids: Vec<usize>,
    pub split: bool,
    pub format: Format,
    pub name: String,
    pub verify: bool,
    pub link_macros: bool,
    pub workers: usize,
}
#[derive(Default)]
pub struct Report {
    pub files: Vec<PathBuf>,
    pub errors: Vec<String>,
    pub stopped: bool,
    pub warnings: Vec<String>,
}

fn filename(s: &str) -> String {
    let stem: String = s
        .trim()
        .chars()
        .take(92)
        .map(|c| {
            if c.is_control() || r#"\/:*?"<>|"#.contains(c) {
                '_'
            } else {
                c
            }
        })
        .collect();
    let name = stem.trim_end_matches([' ', '.']);
    let first = name
        .split('.')
        .next()
        .unwrap_or("")
        .trim_end()
        .to_ascii_uppercase();
    if name.is_empty() {
        return "EDZ".into();
    }
    if matches!(
        first.as_str(),
        "AUX" | "NUL" | "PRN" | "CON" | "CONIN$" | "CONOUT$"
    ) || (first.starts_with("COM") || first.starts_with("LPT")) && first.chars().count() == 4
    {
        return format!("_{name}");
    }
    name.to_owned()
}

fn save(
    mut tmp: NamedTempFile,
    dir: &Path,
    name: &str,
    ext: &str,
    control: &Control,
) -> Result<PathBuf> {
    tmp.flush()?;
    tmp.as_file().sync_all()?;
    let stem = filename(name);
    for n in 0..100_000 {
        control.check()?;
        let filename = if n == 0 {
            format!("{stem}.{ext}")
        } else {
            format!("{stem} ({n}).{ext}")
        };
        let path = dir.join(filename);
        match tmp.persist_noclobber(&path) {
            Ok(_) => return Ok(path),
            Err(e) if e.error.kind() == io::ErrorKind::AlreadyExists => tmp = e.file,
            Err(e) => return Err(e.error.into()),
        }
    }
    anyhow::bail!("文件名冲突过多")
}

fn one(
    c: &Catalog,
    o: &Options,
    ids: &[usize],
    dir: &Path,
    control: &Control,
) -> Result<(PathBuf, Vec<String>)> {
    control.check()?;
    let name = if o.split {
        &c.rows[ids[0]].number
    } else {
        &o.name
    };
    let mut tmp = NamedTempFile::new_in(dir)?;
    if o.format == Format::Edz {
        let subset = c.select(ids, false)?;
        let (_, hashes) = write_edz(c, &subset, tmp.as_file_mut(), control, true, |_, _| {})?;
        if o.verify {
            control.check()?;
            let check = Catalog::open(tmp.path(), |_, _| {})?;
            check.verify(
                &hashes,
                &ids.iter().map(|&i| c.rows[i].number.as_str()).collect(),
            )?;
        }
        Ok((save(tmp, dir, name, "edz", control)?, Vec::new()))
    } else {
        let ads = convert_ads(c, ids, control, o.verify, o.link_macros)?;
        tmp.write_all(&ads.bytes)?;
        if o.verify {
            control.check()?;
            tmp.flush()?;
            ensure!(std::fs::read(tmp.path())? == ads.bytes, "ADS 写入校验失败");
        }
        Ok((save(tmp, dir, name, "ads", control)?, ads.warnings))
    }
}

pub struct Ads {
    pub bytes: Vec<u8>,
    pub count: usize,
    pub warnings: Vec<String>,
}

/// Both delivery paths use the same selection, mapper options and validation.
pub fn convert_ads(
    c: &Catalog,
    ids: &[usize],
    control: &Control,
    verify: bool,
    link_macros: bool,
) -> Result<Ads> {
    ensure!(
        !ids.is_empty() && ids.iter().all(|&i| i < c.rows.len()),
        "无效的勾选项"
    );
    let pkg = decode(c, ids, false, control, |_, _| {})?;
    let mut expected: Vec<_> = pkg.parts.iter().map(|p| p.part_number.clone()).collect();
    let count = expected.len();
    let json = serde_json::to_string(&pkg)?;
    drop(pkg);
    control.check()?;
    let converted = embed::convert_intermediate(
        &json,
        &serde_json::json!({"emitMacros": true,"linkDeviceMacros": link_macros,
           "emitExtensionRemark": true,"nameOverride": "off"})
        .to_string(),
    )?;
    drop(json);
    let result: Value = serde_json::from_str(&converted.validation)?;
    ensure!(
        result["valid"] == true && converted.material_count == count,
        "ADS 映射校验失败 {}",
        result["errors"]
    );
    let warnings = serde_json::from_value(result["warnings"].clone())?;
    if verify {
        control.check()?;
        let saved: Value = serde_json::from_str(&embed::unpack_ads(&converted.ads_gz)?)?;
        let mut actual: Vec<_> = saved["materials"]
            .as_array()
            .context("缺少物料")?
            .iter()
            .map(|m| m["materialNo"].as_str().unwrap_or_default())
            .collect();
        expected.sort_unstable();
        actual.sort_unstable();
        ensure!(actual == expected, "ADS 物料号或数量不符");
    }
    control.check()?;
    Ok(Ads {
        bytes: converted.ads_gz,
        count,
        warnings,
    })
}

pub struct Progress {
    pub done: usize,
    pub total: usize,
    pub message: String,
}

pub fn run(
    c: &Catalog,
    o: &Options,
    dir: &Path,
    control: &Control,
    notify: impl Fn(Progress) + Sync,
) -> Result<Report> {
    ensure!(dir.is_dir(), "输出目录不存在");
    ensure!(
        !o.ids.is_empty()
            && o.ids.iter().all(|&id| id < c.rows.len())
            && o.ids.iter().collect::<HashSet<_>>().len() == o.ids.len(),
        "无效的勾选项"
    );
    let total = if o.split { o.ids.len() } else { 1 };
    let workers = o
        .workers
        .clamp(1, if o.format == Format::Edz { 8 } else { 2 })
        .min(total);
    let next = AtomicUsize::new(0);
    let report = Mutex::new(Report::default());
    notify(Progress {
        done: 0,
        total,
        message: String::new(),
    });
    thread::scope(|scope| -> Result<()> {
        for _ in 0..workers {
            thread::Builder::new()
                .stack_size(16 * 1024 * 1024)
                .spawn_scoped(scope, || {
                    while control.check().is_ok() {
                        let i = next.fetch_add(1, Ordering::Relaxed);
                        if i >= total {
                            break;
                        }
                        let ids = if o.split { &o.ids[i..=i] } else { &o.ids[..] };
                        let result = one(c, o, ids, dir, control);
                        let mut state = report.lock().unwrap();
                        let message = match result {
                            Ok((path, warnings)) => {
                                let name = path.file_name().unwrap().to_string_lossy().into_owned();
                                state.files.push(path);
                                state
                                    .warnings
                                    .extend(warnings.into_iter().map(|w| format!("{name} · {w}")));
                                format!("已导出 {name}")
                            }
                            Err(_) if control.stopped() => break,
                            Err(e) => {
                                let msg = format!("{} · {e:#}", c.rows[ids[0]].number);
                                state.errors.push(msg.clone());
                                msg
                            }
                        };
                        notify(Progress {
                            done: state.files.len() + state.errors.len(),
                            total,
                            message,
                        });
                    }
                })?;
        }
        Ok(())
    })?;
    let mut result = report.into_inner().unwrap();
    result.stopped = control.stopped();
    Ok(result)
}
