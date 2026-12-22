//! EDZ 提取器：调用 OpenECraft 引擎（`openecraft-edz`）把 EPLAN 数据包
//! 解析成供应商中立的中间模型。
//!
//! 引擎为本地 vendored 副本（`cursor-ws/vendor/openecraft`，源自 OpenECraft，MIT/Apache-2.0），不依赖外部目录。
//! 上游线上工具 https://openecraft.org/tools/edz-viewer/ 用的是同一个
//! `openecraft_edz::import` / `read` 入口，本提取器复用同一能力并补上
//! ADS 所需的分类 / 品牌 / 属性 / 功能 / 资产映射。

use crate::intermediate::*;
use crate::limits::ResourceLimits;
use anyhow::{Context, Result};
use openecraft_edz::{read, Edz, EdzFile};
use openecraft_parts::portal::AttachmentKind;
use openecraft_parts::{FnKind, Part as SrcPart};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::path::Path;

/// EPLAN 制造商缩写 → 展示名。未命中时原样透传并给出告警。
const MANUFACTURERS: &[(&str, &str)] = &[
    ("SIE", "Siemens"),
    ("SIEMENS", "Siemens"),
    ("ABB", "ABB"),
    ("SE", "Schneider Electric"),
    ("SCHNEIDER", "Schneider Electric"),
    ("SCH", "Schneider Electric"),
    ("PILZ", "Pilz"),
    ("PHOENIX", "Phoenix Contact"),
    ("PXC", "Phoenix Contact"),
    ("WAGO", "WAGO"),
    ("WEIDMULLER", "Weidmüller"),
    ("WDH", "Weidmüller"),
    ("RITTAL", "Rittal"),
    ("EATON", "Eaton"),
    ("MOELLER", "Eaton"),
    ("MURR", "Murrelektronik"),
    ("TURCK", "Turck"),
    ("IFM", "ifm electronic"),
    ("BALLUFF", "Balluff"),
    ("FESTO", "Festo"),
    ("SMC", "SMC"),
    ("OMRON", "Omron"),
    ("MITSUBISHI", "Mitsubishi Electric"),
    ("BECKHOFF", "Beckhoff"),
    ("B&R", "B&R"),
    ("LENZE", "Lenze"),
    ("SEW", "SEW-EURODRIVE"),
    ("DANFOSS", "Danfoss"),
    ("WIELAND", "Wieland"),
    ("HARTING", "HARTING"),
    ("LEGRAND", "Legrand"),
    ("HAGER", "Hager"),
    ("ENTRELEC", "ABB"),
    ("KL", "Klockner-Moeller"),
];

/// 未内联的**确切**原因（旧实现把「超单文件上限」和「预算耗尽」混在一句话里，
/// 用户无法判断该调哪个参数）。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Skip {
    /// Effective per-file limit for this asset class.
    TooLarge(usize),
    /// 总内联预算 max_inline_asset_bytes 放不下
    TotalBudget,
    /// 3D 子预算 max_inline_mesh_bytes 放不下
    MeshBudget,
}

impl Skip {
    fn reason(self) -> &'static str {
        match self {
            Skip::TooLarge(_) => "single-file inline limit exceeded",
            Skip::TotalBudget => "total inline budget exhausted",
            Skip::MeshBudget => "3d inline sub-budget exhausted",
        }
    }
}

/// 资产内联存储：**按内容去重** + 双预算（总量 / 3D 子量）。
///
/// EPLAN 数据包里同一张图 / 同一个宏会被几十个部件各引用一次。旧实现按
/// `asset::{part}::{file}` 逐部件各存一份字节，西门子 5SY 包因此把 256 MB
/// 预算烧在 55 份唯一内容上（1255 个资产里 856 个被跳过）。
///
/// 现在相同字节只内联一次，后续部件复用同一个 asset id，**不重复扣预算**。
struct AssetStore<'a> {
    limits: &'a ResourceLimits,
    used: usize,
    mesh_used: usize,
    skipped: usize,
    /// (字节长度, FNV-1a 64) → pkg.assets 下标。命中后仍逐字节比对，杜绝哈希碰撞误合。
    by_content: HashMap<(usize, u64), usize>,
    /// 去重命中次数 / 省下的字节数
    dedup_hits: usize,
    dedup_saved: usize,
}

impl<'a> AssetStore<'a> {
    fn new(limits: &'a ResourceLimits) -> Self {
        Self {
            limits,
            used: 0,
            mesh_used: 0,
            skipped: 0,
            by_content: HashMap::new(),
            dedup_hits: 0,
            dedup_saved: 0,
        }
    }

    /// 预算判定（不修改状态）。3D 先过子预算，再过总预算。
    fn allow(&self, n: usize, is3d: bool) -> Result<(), Skip> {
        let l = self.limits;
        if is3d && l.max_inline_mesh_bytes > 0 && self.mesh_used + n > l.max_inline_mesh_bytes {
            return Err(Skip::MeshBudget);
        }
        if l.max_inline_asset_bytes > 0 && self.used + n > l.max_inline_asset_bytes {
            return Err(Skip::TotalBudget);
        }
        Ok(())
    }

    fn charge(&mut self, n: usize, is3d: bool) {
        self.used += n;
        if is3d {
            self.mesh_used += n;
        }
    }

    /// 登记一个资产。返回**实际生效的 asset id**（去重命中时为既有 id）与跳过原因。
    ///
    /// `owner` 为引用该资产的部件号，用于在共享资产上累积 `sharedBy` 列表。
    #[allow(clippy::too_many_arguments)]
    fn register(
        &mut self,
        pkg: &mut IntermediatePackage,
        id: String,
        asset_type: AssetType,
        filename: String,
        mime: Option<String>,
        bytes: &[u8],
        owner: &str,
        mut md: HashMap<String, serde_json::Value>,
    ) -> (String, Option<Skip>) {
        md.insert("size".into(), serde_json::json!(bytes.len()));

        // ---- 内容去重 ----
        if !bytes.is_empty() {
            let key = (bytes.len(), fnv1a64(bytes));
            if let Some(&idx) = self.by_content.get(&key) {
                if pkg.assets[idx].data == bytes {
                    let existing = pkg.assets[idx].id.clone();
                    let shared = pkg.assets[idx]
                        .metadata
                        .entry("sharedBy".into())
                        .or_insert_with(|| serde_json::json!([]));
                    if let Some(arr) = shared.as_array_mut() {
                        let v = serde_json::json!(owner);
                        if !arr.contains(&v) {
                            arr.push(v);
                        }
                    }
                    self.dedup_hits += 1;
                    self.dedup_saved += bytes.len();
                    return (existing, None);
                }
            }
        }

        // ---- 预算 ----
        let is3d = matches!(asset_type, AssetType::Macro3d);
        let single = if is3d {
            self.limits.max_mesh_bytes
        } else if matches!(asset_type, AssetType::Image)
            && md.get("role").and_then(|v| v.as_str()) == Some("picture")
            && ((mime.as_deref() == Some("image/png") && bytes.starts_with(b"\x89PNG\r\n\x1a\n"))
                || (mime.as_deref() == Some("image/jpeg") && bytes.starts_with(&[0xff, 0xd8, 0xff])))
        {
            self.limits.max_picture_bytes
        } else {
            self.limits.max_asset_bytes
        };
        let verdict = if bytes.len() > single { Err(Skip::TooLarge(single)) } else { self.allow(bytes.len(), is3d) };
        let (data, skip) = match verdict {
            Ok(()) if !bytes.is_empty() => {
                self.charge(bytes.len(), is3d);
                (bytes.to_vec(), None)
            }
            Ok(()) => (Vec::new(), None),
            Err(s) => {
                self.skipped += 1;
                md.insert("skipped".into(), serde_json::json!(true));
                md.insert("reason".into(), serde_json::json!(s.reason()));
                md.insert("limit".into(), serde_json::json!(single));
                (Vec::new(), Some(s))
            }
        };

        md.insert("part".into(), serde_json::json!(owner));
        md.insert("sharedBy".into(), serde_json::json!([owner]));
        let idx = pkg.assets.len();
        pkg.assets.push(Asset {
            id: id.clone(),
            asset_type,
            filename,
            mime_type: mime,
            data,
            metadata: md,
        });
        if !pkg.assets[idx].data.is_empty() {
            self.by_content.insert((bytes.len(), fnv1a64(bytes)), idx);
        }
        (id, skip)
    }

    /// 跳过原因的人话解释（含具体阈值与当前用量，便于定位该调哪个参数）
    fn explain(&self, name: &str, n: usize, skip: Skip) -> String {
        match skip {
            Skip::TooLarge(single) => format!(
                "{name} ({n} bytes) 超单文件内联上限 {single} bytes，仅登记元数据（调 max_asset_bytes / max_picture_bytes / max_mesh_bytes）"
            ),
            Skip::TotalBudget => format!(
                "{name} ({n} bytes) 未内联：总预算 {} bytes 已用 {}，放不下（调 max_inline_asset_bytes）",
                self.limits.max_inline_asset_bytes, self.used
            ),
            Skip::MeshBudget => format!(
                "{name} ({n} bytes) 未内联：3D 子预算 {} bytes 已用 {}，放不下（调 max_inline_mesh_bytes）",
                self.limits.max_inline_mesh_bytes, self.mesh_used
            ),
        }
    }
}

/// FNV-1a 64：无依赖、跨平台确定，用于资产内容去重的一级键。
/// 命中后仍做逐字节比对，哈希碰撞不会导致误合并。
pub(super) fn fnv1a64(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for &b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(0x100_0000_01b3);
    }
    h
}

pub fn extract_edz(path: &Path, limits: &ResourceLimits) -> Result<IntermediatePackage> {
    let filename = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown.edz")
        .to_string();

    let meta = std::fs::metadata(path).with_context(|| format!("读取文件失败: {}", path.display()))?;
    if meta.len() as usize > limits.max_compressed_size {
        anyhow::bail!(
            "文件过大: {} bytes（上限 {} bytes）",
            meta.len(),
            limits.max_compressed_size
        );
    }
    let bytes = std::fs::read(path).with_context(|| format!("读取文件失败: {}", path.display()))?;
    extract_bytes(&bytes, &filename, limits)
}

/// 从内存字节提取（WASM 与 native 共用入口）。
pub fn extract_bytes(bytes: &[u8], filename: &str, limits: &ResourceLimits) -> Result<IntermediatePackage> {
    let mut package = IntermediatePackage::new(filename.to_string());
    package.metadata.engine = format!("openecraft-edz {}", env!("CARGO_PKG_VERSION"));

    if bytes.len() > limits.max_compressed_size {
        anyhow::bail!(
            "文件过大: {} bytes（上限 {} bytes）",
            bytes.len(),
            limits.max_compressed_size
        );
    }
    if filename.to_ascii_lowercase().ends_with(".ema") {
        return crate::standalone::extract(bytes, filename, limits);
    }
    if !openecraft_edz::is_edz(bytes) {
        anyhow::bail!("不是有效的 EDZ 文件（既非 7z 归档，也非含 manifest.xml + items/partxml 的 ZIP）");
    }
    package.metadata.container = if bytes.starts_with(b"PK\x03\x04") { "zip".into() } else { "7z".into() };

    let edz = read(bytes).map_err(|e| anyhow::anyhow!("EDZ 解析失败: {e}"))?;
    build(&edz, limits, &mut package)?;
    drop(edz);
    if let Err(reason) = crate::source_xml::attach(bytes, &mut package, limits.max_inline_asset_bytes > 1) {
        package.diagnostic(DiagnosticSeverity::Warning, "SOURCE_XML_SKIPPED",
            format!("无法保留原始部件属性和功能模板：{reason}"));
    }
    anyhow::ensure!(package.metadata.expanded_bytes <= limits.max_expanded_size,
        "解包后过大: {} bytes（上限 {}）", package.metadata.expanded_bytes, limits.max_expanded_size);
    Ok(package)
}

// ---------------------------------------------------------------------------
// 主映射
// ---------------------------------------------------------------------------

pub(super) fn build(edz: &Edz, limits: &ResourceLimits, pkg: &mut IntermediatePackage) -> Result<()> {
    if edz.parts.is_empty() {
        anyhow::bail!("EDZ 中没有部件");
    }
    if edz.files.len() > limits.max_file_count {
        pkg.diagnostic(
            DiagnosticSeverity::Warning,
            "FILE_COUNT",
            format!("部件附件引用数 {} 超过上限 {}，仍全部登记", edz.files.len(), limits.max_file_count),
        );
    }
    let expanded: usize = edz.files.iter().map(|f| f.data.len()).sum();
    pkg.metadata.file_count = edz.files.len();
    pkg.metadata.expanded_bytes = expanded;
    if expanded > limits.max_expanded_size {
        anyhow::bail!("解包后过大: {expanded} bytes（上限 {}）", limits.max_expanded_size);
    }

    // 按部件号索引附件
    let mut by_part: BTreeMap<&str, Vec<&EdzFile>> = BTreeMap::new();
    for f in &edz.files {
        by_part.entry(f.part.as_str()).or_default().push(f);
    }

    let mut brands: BTreeMap<String, Brand> = BTreeMap::new();
    let mut cats: BTreeMap<String, Category> = BTreeMap::new();
    let mut defs: BTreeMap<String, FeatureDefinition> = BTreeMap::new();
    let mut store = AssetStore::new(limits);

    let mut ema_budget = 16 * 1024 * 1024;
    for src in &edz.parts {
        let id = part_id(&src.number);
        let brand = brand_of(src, &mut brands, pkg);
        let cat_id = category_of(src, &mut cats);
        let mut part = map_part(src, &id, &brand, cat_id.clone(), &mut defs, pkg);
        part.category_path = cat_id
            .as_ref()
            .and_then(|cid| cats.get(cid))
            .map(|c| c.path.clone())
            .unwrap_or_default();

        // 缩略图（引擎已生成 192px JPEG base64）——优先占预算，体积小、ADS 主图必需
        if !src.picture.is_empty() {
            if let Some(data) = openecraft_parts::base64::decode(&src.picture) {
                let aid = format!("asset::{id}::thumbnail");
                let mut md = HashMap::new();
                md.insert("role".into(), serde_json::json!("thumbnail"));
                md.insert("source".into(), serde_json::json!("openecraft picture::thumbnail"));
                let (effective, skip) = store.register(
                    pkg,
                    aid,
                    AssetType::Image,
                    format!("{}.jpg", sanitize(&src.number)),
                    Some("image/jpeg".into()),
                    &data,
                    &src.number,
                    md,
                );
                if let Some(s) = skip {
                    part.diagnostics.push(Diagnostic::new(
                        DiagnosticSeverity::Warning,
                        "ASSET_SKIPPED",
                        store.explain("缩略图", data.len(), s),
                    ));
                }
                part.thumbnail_asset_id = Some(effective.clone());
                part.image_asset_ids.push(effective);
            }
        }

        // 附件（按体积升序，小文件优先占预算；图片/宏优先于大 3D）
        if let Some(files) = by_part.get(src.number.as_str()) {
            let mut ordered: Vec<&EdzFile> = files.to_vec();
            ordered.sort_by_key(|f| (asset_priority(f), f.data.len()));
            for f in ordered {
                collect_asset(f, src, &mut part, pkg, &mut store);
            }
        }

        // 可移植图形表示
        for v in &src.eplan_variants {
            let value = serde_json::to_value(v.as_ref()).unwrap_or(serde_json::Value::Null);
            if let Some(err) = value.get("error").and_then(|e| e.as_str()) {
                let source = value.get("source").and_then(|s| s.as_str()).unwrap_or("?");
                part.diagnostics.push(Diagnostic::new(
                    DiagnosticSeverity::Warning,
                    "MACRO_DECODE",
                    format!("{source}: {err}"),
                ));
                continue;
            }
            let ft = value.get("function_type").and_then(|v| v.as_u64()).unwrap_or(0);
            let prims = value
                .get("symbol")
                .and_then(|s| s.get("prims"))
                .and_then(|p| p.as_array())
                .map(|a| a.len())
                .unwrap_or(0);
            if prims == 0 {
                part.diagnostics.push(Diagnostic::new(
                    DiagnosticSeverity::Info,
                    "VARIANT_EMPTY",
                    format!("表示 function_type={ft} 无图元（多为 3D 或未支持的表示）"),
                ));
            }
            part.variants.push(value);
        }
        if limits.max_inline_asset_bytes != 1 {
            if let Some(files) = by_part.get(src.number.as_str()) {
                if let Err(err) = crate::ema::attach(files, &mut part.variants, limits.max_asset_bytes, &mut ema_budget) {
                    part.diagnostics.push(Diagnostic::new(
                        DiagnosticSeverity::Warning, "EMA_FUNCTIONS", err,
                    ));
                }
            }
        }
        if let Some(m2) = &src.model_2d {
            part.model_2d = serde_json::to_value(m2.as_ref()).ok();
        }

        // 3D 网格
        if let Some(mesh) = &src.model_3d {
            if let Ok(value) = serde_json::to_value(mesh.as_ref()) {
                let data = serde_json::to_vec(&value).unwrap_or_default();
                let aid = format!("asset::{id}::model3d");
                let mut md = HashMap::new();
                md.insert("role".into(), serde_json::json!("model3d"));
                md.insert("triangles".into(), serde_json::json!(mesh.triangles.len()));
                let (effective, skip) = store.register(
                    pkg,
                    aid,
                    AssetType::Macro3d,
                    format!("{}.mesh.json", sanitize(&src.number)),
                    Some("application/json".into()),
                    &data,
                    &src.number,
                    md,
                );
                if let Some(s) = skip {
                    part.diagnostics.push(Diagnostic::new(
                        DiagnosticSeverity::Warning,
                        "MESH_SKIPPED",
                        store.explain("3D 网格", data.len(), s),
                    ));
                }
                part.model_3d_asset_id = Some(effective);
            }
        }

        // 覆盖率诊断
        if src.picture.is_empty() {
            part.diagnostics.push(Diagnostic::new(DiagnosticSeverity::Warning, "NO_PICTURE", "无产品图片"));
        }
        if src.functions.is_empty() {
            // 附件（信号触点 / 脱扣器 / 汇流排 / 机械件）在 EPLAN 里本就常无功能模板。
            // 映射层会按名称声明或类别补功能行，故这里是「待映射层处理」而非缺陷。
            part.diagnostics.push(Diagnostic::new(
                DiagnosticSeverity::Info,
                "NO_FUNCTIONS",
                "EDZ 无功能模板，交由映射层按名称声明/类别补功能行",
            ));
        }
        if src.size().is_none() {
            part.diagnostics.push(Diagnostic::new(DiagnosticSeverity::Warning, "NO_SIZE", "无外形尺寸"));
        }

        pkg.parts.push(part);
    }

    // 关系解析（第二遍，目标 id 已知）
    let known: HashSet<String> = pkg.parts.iter().map(|p| p.id.clone()).collect();
    for p in &mut pkg.parts {
        for r in &mut p.relationships {
            r.resolved = known.contains(&r.target_part_id);
            if !r.resolved {
                p.diagnostics.push(Diagnostic::new(
                    DiagnosticSeverity::Info,
                    "UNRESOLVED_REF",
                    format!("关联部件 {} 不在本包内", r.target_part_id),
                ));
            }
        }
    }

    pkg.brands = brands.into_values().collect();
    pkg.categories = cats.into_values().collect();
    pkg.feature_definitions = defs.into_values().collect();

    // Generic 只是 EPLAN 侧的 FnKind，映射层会按连接点代号 / 名称关键词落到系统功能定义。
    // 因此这里报「待映射」而不是「必须人工处理」，真实缺口以映射层的 FEATURE_UNMAPPED 为准。
    let generic = pkg.parts.iter().flat_map(|p| &p.features).filter(|f| f.properties.get("kind").map(|s| s.as_str()) == Some("Generic")).count();
    if generic > 0 {
        pkg.diagnostic(
            DiagnosticSeverity::Info,
            "GENERIC_FUNCTION",
            format!("{generic} 条功能模板的 EPLAN 类型为 Generic，将由映射层按连接点代号/名称推断系统功能定义；未能推断的会单独报 FEATURE_UNMAPPED"),
        );
    }
    if store.skipped > 0 {
        pkg.diagnostic(
            DiagnosticSeverity::Warning,
            "INLINE_BUDGET",
            format!(
                "{} 个资产未内联，仅登记元数据；已内联 {} bytes（其中 3D {} bytes）。逐条原因见各部件 ASSET_SKIPPED / MESH_SKIPPED",
                store.skipped, store.used, store.mesh_used
            ),
        );
    }
    if store.dedup_hits > 0 {
        pkg.diagnostic(
            DiagnosticSeverity::Info,
            "ASSET_DEDUP",
            format!(
                "{} 次重复内容命中去重，复用既有资产，省下 {} bytes",
                store.dedup_hits, store.dedup_saved
            ),
        );
    }
    pkg.diagnostic(
        DiagnosticSeverity::Info,
        "EXTRACT_OK",
        format!(
            "部件 {} / 品牌 {} / 分类 {} / 功能定义 {} / 唯一资产 {}（内联 {} bytes，其中 3D {} bytes，跳过 {}）",
            pkg.parts.len(),
            pkg.brands.len(),
            pkg.categories.len(),
            pkg.feature_definitions.len(),
            pkg.assets.len(),
            store.used,
            store.mesh_used,
            store.skipped
        ),
    );
    Ok(())
}

// ---------------------------------------------------------------------------
// 品牌 / 分类
// ---------------------------------------------------------------------------

fn brand_of(src: &SrcPart, brands: &mut BTreeMap<String, Brand>, pkg: &mut IntermediatePackage) -> String {
    let code = src.manufacturer.trim().to_string();
    let key = if code.is_empty() { "UNKNOWN".to_string() } else { code.to_ascii_uppercase() };
    if let Some(b) = brands.get(&key) {
        return b.id.clone();
    }
    let mapped = MANUFACTURERS.iter().find(|(c, _)| *c == key).map(|(_, n)| n.to_string());
    let normalized = mapped.is_some();
    let name = mapped.unwrap_or_else(|| if code.is_empty() { "Unknown".to_string() } else { code.clone() });
    let id = format!("brand::{name}");
    if !normalized && !code.is_empty() {
        pkg.diagnostic(
            DiagnosticSeverity::Warning,
            "BRAND_UNMAPPED",
            format!("制造商代码 `{code}` 未在映射表中，按原样作为品牌名，请确认"),
        );
    }
    brands.insert(key, Brand { id: id.clone(), name, logo_asset_id: None, source_code: code, normalized });
    id
}

fn category_of(src: &SrcPart, cats: &mut BTreeMap<String, Category>) -> Option<String> {
    let mut path: Vec<String> = Vec::new();
    let top = src.top_group.title();
    path.push(top.to_string());
    if !src.group.trim().is_empty() {
        path.push(src.group.trim().to_string());
    }
    if !src.subgroup.trim().is_empty() {
        path.push(src.subgroup.trim().to_string());
    }
    let mut parent: Option<String> = None;
    let mut leaf: Option<String> = None;
    for i in 0..path.len() {
        let sub = &path[..=i];
        let id = format!("cat::{}", sub.join("::"));
        let name = path[i].clone();
        cats.entry(id.clone()).or_insert_with(|| Category {
            id: id.clone(),
            name,
            parent_id: parent.clone(),
            path: sub.to_vec(),
        });
        parent = Some(id.clone());
        leaf = Some(id);
    }
    leaf
}

// ---------------------------------------------------------------------------
// 部件
// ---------------------------------------------------------------------------

fn map_part(
    src: &SrcPart,
    id: &str,
    brand_id: &str,
    category_id: Option<String>,
    defs: &mut BTreeMap<String, FeatureDefinition>,
    _pkg: &mut IntermediatePackage,
) -> Part {
    let mut attributes = Vec::new();
    let mut push = |key: &str, value: String, unit: Option<&str>, cat: AttributeCategory| {
        if value.is_empty() {
            return;
        }
        attributes.push(Attribute { key: key.to_string(), value, unit: unit.map(String::from), category: cat });
    };

    // 外形尺寸：优先显式字段，缺失回落 3D（Part::size）
    let size = src.size();
    let w = if src.width > 0.0 { src.width } else { size.map(|s| s[0]).unwrap_or(0.0) };
    let h = if src.height > 0.0 { src.height } else { size.map(|s| s[1]).unwrap_or(0.0) };
    let d = if src.depth > 0.0 { src.depth } else { size.map(|s| s[2]).unwrap_or(0.0) };
    push("width", num(w), Some("mm"), AttributeCategory::Physical);
    push("height", num(h), Some("mm"), AttributeCategory::Physical);
    push("depth", num(d), Some("mm"), AttributeCategory::Physical);
    if w > 0.0 && h > 0.0 {
        push("spaceRequirement", num(w * h), Some("mm²"), AttributeCategory::Physical);
    }
    push("weight", num(src.weight), Some("kg"), AttributeCategory::Physical);

    // 安装数据
    let md = &src.mounting_data;
    push("clipOnHeight", num(md.rail.clip_on), Some("mm"), AttributeCategory::Mechanical);
    push("centerOffset", num(md.rail.center_offset), Some("mm"), AttributeCategory::Mechanical);
    push("topClearanceHeight", num(md.clearance_top), Some("mm"), AttributeCategory::Mechanical);
    push("bottomClearanceHeight", num(md.clearance_bottom), Some("mm"), AttributeCategory::Mechanical);
    push("leftClearanceWidth", num(md.clearance_left), Some("mm"), AttributeCategory::Mechanical);
    push("rightClearanceWidth", num(md.clearance_right), Some("mm"), AttributeCategory::Mechanical);
    push("frontClearanceDepth", num(md.clearance_front), Some("mm"), AttributeCategory::Mechanical);
    push("emcClearance", num(md.emc_clearance), Some("mm"), AttributeCategory::Mechanical);
    push("serviceSpace", num(md.service_space), Some("mm"), AttributeCategory::Mechanical);
    push("powerLoss", num(md.power_loss), Some("W"), AttributeCategory::Electrical);
    push("mountingSite", src.mounting.trim().to_string(), None, AttributeCategory::Mechanical);
    push("holeThread", md.hole_thread.clone(), None, AttributeCategory::Mechanical);
    push("fastening", md.fastening.clone(), None, AttributeCategory::Mechanical);
    if !md.holes.is_empty() {
        push("mountingHoles", serde_json::to_string(&md.holes).unwrap_or_default(), Some("mm"), AttributeCategory::Mechanical);
    }

    // 电气 / 商务 / 其它文本
    push("voltage", src.voltage.trim().to_string(), None, AttributeCategory::Electrical);
    push("current", src.current.trim().to_string(), None, AttributeCategory::Electrical);
    push("power", src.power.trim().to_string(), None, AttributeCategory::Electrical);
    push("techData", src.tech_data.trim().to_string(), None, AttributeCategory::Other);
    push("certificates", src.certificates.trim().to_string(), None, AttributeCategory::Other);
    push("datasheet", src.datasheet.trim().to_string(), None, AttributeCategory::Other);
    push("identifier", src.identifier.trim().to_string(), None, AttributeCategory::Other);
    push("quantityUnit", src.quantity_unit.trim().to_string(), None, AttributeCategory::Other);
    if src.price > 0.0 {
        push("price", num(src.price), Some(&src.currency), AttributeCategory::Other);
        if src.price_unit > 0 {
            push("priceUnit", src.price_unit.to_string(), None, AttributeCategory::Other);
        }
    }
    if src.pack_quantity > 0 {
        push("packQuantity", src.pack_quantity.to_string(), None, AttributeCategory::Other);
    }
    if !src.supplier.trim().is_empty() {
        push("supplier", src.supplier.trim().to_string(), None, AttributeCategory::Other);
    }
    if !src.symbol.trim().is_empty() {
        push("symbolKey", src.symbol.trim().to_string(), None, AttributeCategory::Other);
    }
    if !src.plan_symbol.trim().is_empty() {
        push("planSymbolKey", src.plan_symbol.trim().to_string(), None, AttributeCategory::Other);
    }
    if !src.successor.trim().is_empty() {
        push("successor", src.successor.trim().to_string(), None, AttributeCategory::Other);
    }

    // 功能模板
    let mut features = Vec::new();
    for (i, f) in src.functions.iter().enumerate() {
        let pins = f.pin_list();
        let kind = format!("{:?}", f.kind);
        let title = f.kind.title().to_string();
        let generic = f.kind == FnKind::Generic;
        let name = if !f.description.trim().is_empty() { f.description.trim().to_string() } else { title.clone() };
        let def_id = format!("feat::{title}");
        defs.entry(def_id.clone()).or_insert_with(|| FeatureDefinition {
            id: def_id.clone(),
            name: title.clone(),
            path: vec!["功能定义".to_string(), title.clone()],
            source: if generic { "eplan-generic".into() } else { "eplan-fnkind".into() },
            needs_mapping: generic,
        });
        let mut props = HashMap::new();
        props.insert("kind".to_string(), kind);
        props.insert("kindTitle".to_string(), title);
        props.insert("pins".to_string(), pins.join(" "));
        props.insert("index".to_string(), i.to_string());
        if generic {
            props.insert("needsMapping".to_string(), "true".to_string());
        }
        // 厂商模板上的 `symbol` 属性原值透传（实测四段 `IEC_symbol;1;1139;0`）。
        // 只在非空时写入，避免给无此属性的行凭空加字段。
        // ★ 这是 EPLAN 标准符号号，不是 ADS 符号号，下游不得直接当 ADS 号查表；
        //   第二段含义未确证，保持原样不猜。
        if !f.symbol.trim().is_empty() {
            props.insert("symbol".to_string(), f.symbol.trim().to_string());
        }
        features.push(Feature {
            feature_type: if f.kind == FnKind::Terminal { FeatureType::Terminal } else { FeatureType::FunctionTemplate },
            name,
            properties: props,
            definition_id: Some(def_id),
            pins,
            is_main: i == 0,
            index: i,
        });
    }

    // 连接点 → feature 行（保留几何，供布局/接线用）
    for (i, cp) in src.connection_points.iter().enumerate() {
        let mut props = HashMap::new();
        props.insert("pin".to_string(), cp.pin.clone());
        props.insert("pos".to_string(), serde_json::to_string(&cp.pos).unwrap_or_default());
        props.insert("exit".to_string(), cp.exit.code().to_string());
        if cp.min_cross_section > 0.0 {
            props.insert("minCrossSection".to_string(), num(cp.min_cross_section));
        }
        if cp.max_cross_section > 0.0 {
            props.insert("maxCrossSection".to_string(), num(cp.max_cross_section));
        }
        if cp.max_wires > 0 {
            props.insert("maxWires".to_string(), cp.max_wires.to_string());
        }
        features.push(Feature {
            feature_type: FeatureType::ConnectionPoint,
            name: if cp.pin.is_empty() { format!("连接点 {}", i + 1) } else { cp.pin.clone() },
            properties: props,
            definition_id: None,
            pins: if cp.pin.is_empty() { Vec::new() } else { vec![cp.pin.clone()] },
            is_main: false,
            index: src.functions.len() + i,
        });
    }

    // 关系
    let mut relationships = Vec::new();
    for a in &src.accessories {
        let mut props = HashMap::new();
        props.insert("source".to_string(), "accessories".to_string());
        relationships.push(Relationship {
            relationship_type: RelationshipType::Accessory,
            target_part_id: part_id(a),
            properties: props,
            resolved: false,
        });
    }
    for f in &src.fits {
        let mut props = HashMap::new();
        props.insert("source".to_string(), "fits".to_string());
        relationships.push(Relationship {
            relationship_type: RelationshipType::Fits,
            target_part_id: part_id(f),
            properties: props,
            resolved: false,
        });
    }
    for c in &src.components {
        let mut props = HashMap::new();
        props.insert("partNumber".to_string(), c.number.clone());
        props.insert("quantity".to_string(), c.quantity.to_string());
        relationships.push(Relationship {
            relationship_type: RelationshipType::Component,
            target_part_id: part_id(&c.number),
            properties: props,
            resolved: false,
        });
    }
    if !src.successor.trim().is_empty() {
        relationships.push(Relationship {
            relationship_type: RelationshipType::Alternative,
            target_part_id: part_id(src.successor.trim()),
            properties: HashMap::new(),
            resolved: false,
        });
    }

    let name = if !src.description.trim().is_empty() {
        src.description.trim().to_string()
    } else if !src.type_number.trim().is_empty() {
        src.type_number.trim().to_string()
    } else {
        src.number.clone()
    };

    Part {
        id: id.to_string(),
        part_number: if src.order_number.trim().is_empty() { src.number.clone() } else { src.order_number.trim().to_string() },
        order_number: non_empty(&src.order_number),
        name,
        description: non_empty(&src.description),
        brand_id: brand_id.to_string(),
        category_id,
        attributes,
        features,
        relationships,
        image_asset_ids: Vec::new(),
        picture_files: Vec::new(),
        symbol_asset_ids: Vec::new(),
        macro_asset_ids: Vec::new(),
        diagnostics: Vec::new(),
        eplan_source: None,
        source_number: src.number.clone(),
        type_number: src.type_number.trim().to_string(),
        category_path: Vec::new(),
        identifier: src.identifier.trim().to_string(),
        note: src.note.trim().to_string(),
        accessory: src.accessory,
        connection_points: src
            .connection_points
            .iter()
            .map(|cp| ConnectionPointInfo {
                pin: cp.pin.clone(),
                pos: cp.pos,
                exit: cp.exit.code().to_string(),
                min_cross_section: cp.min_cross_section,
                max_cross_section: cp.max_cross_section,
                max_wires: cp.max_wires,
            })
            .collect(),
        variants: Vec::new(),
        model_2d: None,
        thumbnail_asset_id: None,
        model_3d_asset_id: None,
        links: src
            .links
            .iter()
            .map(|l| Link { kind: format!("{:?}", l.kind), url: l.url.clone(), name: l.title.clone() })
            .collect(),
        source_data: src.source_data.as_ref().and_then(|s| serde_json::to_value(s.as_ref()).ok()),
    }
}

// ---------------------------------------------------------------------------
// 附件
// ---------------------------------------------------------------------------

fn collect_asset(
    f: &EdzFile,
    src: &SrcPart,
    part: &mut Part,
    pkg: &mut IntermediatePackage,
    store: &mut AssetStore<'_>,
) {
    let lower = f.name.to_ascii_lowercase();
    let is_ema = lower.ends_with(".ema");
    let (asset_type, role) = if is_ema {
        // 同一 EMA 可能同时含原理图符号与 3D 宏；按 function_type 判定在 variants 里做。
        // 文件名带 3D 的是纯 3D 宏源（可达上百 MB），必须归 macro-3d 走 3D 子预算，
        // 否则会用 2D 的单文件上限误判、并挤占图片预算。
        if lower.contains("3d") {
            (AssetType::Macro3d, "eplan-macro-3d")
        } else {
            (AssetType::Macro2d, "eplan-macro")
        }
    } else {
        match f.kind {
            AttachmentKind::Image => (AssetType::Image, "picture"),
            AttachmentKind::Drawing => (AssetType::Image, "drawing"),
            AttachmentKind::Model3d => (AssetType::Macro3d, "model3d"),
            AttachmentKind::Macro => (AssetType::Macro2d, "macro"),
            _ => (AssetType::Document, "document"),
        }
    };

    let id = format!("asset::{}::{}", part.id, sanitize(&f.name));
    let mut md = HashMap::new();
    md.insert("role".into(), serde_json::json!(role));
    md.insert("attachmentKind".into(), serde_json::json!(format!("{:?}", f.kind)));

    let mut mime = openecraft_parts::portal::content_type(&f.name).to_string();
    let mut png = None;
    if role == "picture" && crate::picture::is_tiff(&f.data) {
        // Preserve the manifest filename for binding, but trust the byte
        // signature for decoding. Never put TIFF bytes in a JPEG data URI.
        png = crate::picture::as_png(&f.data, store.limits.max_picture_bytes);
        mime = if png.is_some() { "image/png" } else { "image/tiff" }.into();
        md.insert("sourceMime".into(), serde_json::json!("image/tiff"));
    } else if role == "picture" {
        // Catalogs also put actual PNG images under .jpg manifest names.
        // Keep f.name for matching and pass the real media type to ADS.
        if f.data.starts_with(b"\x89PNG\r\n\x1a\n") {
            mime = "image/png".into();
        } else if f.data.starts_with(b"\xff\xd8\xff") {
            mime = "image/jpeg".into();
        }
    }
    let bytes = png.as_deref().unwrap_or(&f.data);
    let (effective, skip) = store.register(
        pkg,
        id,
        asset_type.clone(),
        f.name.clone(),
        Some(mime),
        bytes,
        &src.number,
        md,
    );
    if let Some(s) = skip {
        part.diagnostics.push(Diagnostic::new(
            DiagnosticSeverity::Warning,
            "ASSET_SKIPPED",
            store.explain(&f.name, bytes.len(), s),
        ));
    }

    if role == "picture" && skip.is_none() && !f.data.is_empty() {
        part.picture_files.push((f.name.clone(), effective.clone()));
    }
    match asset_type {
        AssetType::Image => push_unique(&mut part.image_asset_ids, effective),
        AssetType::Macro2d | AssetType::Macro3d => push_unique(&mut part.macro_asset_ids, effective),
        AssetType::Symbol => push_unique(&mut part.symbol_asset_ids, effective),
        AssetType::Document => {}
    }
}

fn push_unique(list: &mut Vec<String>, id: String) {
    if !list.contains(&id) {
        list.push(id);
    }
}

// ---------------------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------------------

fn part_id(number: &str) -> String {
    format!("part::{number}")
}

/// 内联优先级：图片 > 原理图宏(EMA/2D) > 文档 > 3D。同级按体积升序。
fn asset_priority(f: &EdzFile) -> u8 {
    let lower = f.name.to_ascii_lowercase();
    if matches!(f.kind, AttachmentKind::Image | AttachmentKind::Drawing) {
        return 0;
    }
    if lower.ends_with(".ema") {
        return if lower.contains("3d") { 3 } else { 1 };
    }
    match f.kind {
        AttachmentKind::Macro => 1,
        AttachmentKind::Model3d => 3,
        _ => 2,
    }
}

fn non_empty(s: &str) -> Option<String> {
    let t = s.trim();
    if t.is_empty() { None } else { Some(t.to_string()) }
}

/// 0 视为「未知」，不产出属性
fn num(v: f32) -> String {
    if v == 0.0 || !v.is_finite() {
        String::new()
    } else if v.fract() == 0.0 {
        format!("{}", v as i64)
    } else {
        format!("{v}")
    }
}

fn sanitize(s: &str) -> String {
    s.chars().map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' { c } else { '_' }).collect()
}
