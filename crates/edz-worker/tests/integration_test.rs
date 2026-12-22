//! 集成测试：中间模型结构 + 真实 EDZ 样本端到端解析。
//!
//! 样本查找顺序（找到第一个存在的目录即用）：
//!   1. 环境变量 `EDZ_SAMPLES_DIR`（显式指定，优先级最高）
//!   2. `<crate>/../../samples`      —— draft 布局：edz-ads/{draft,samples}
//!   3. `<crate>/../samples`         —— cursor-ws 与 samples 同级
//!   4. `<crate>/../..`              —— 样本直接放在 edz-man 根目录（当前布局）
//!   5. `<crate>/../../../edz-ads/samples` —— 从 cursor-ws 跨到 eleace-MCP 镜像
//!
//! 样本缺失时相关测试自动跳过，保证 CI 在无大文件环境下仍可通过。
//! **本地验收必须确认样本被找到**，否则「8 passed」是假绿（全在 0.00s 内跳过）。
//! 用 `cargo test -- --nocapture` 看 `SAMPLES DIR = ...` 一行确认。

use edz_worker::intermediate::*;
use edz_worker::limits::ResourceLimits;
use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::OnceLock;

fn samples_dir() -> PathBuf {
    static DIR: OnceLock<PathBuf> = OnceLock::new();
    DIR.get_or_init(|| {
        let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        let mut candidates: Vec<PathBuf> = Vec::new();
        if let Ok(p) = std::env::var("EDZ_SAMPLES_DIR") {
            if !p.is_empty() {
                candidates.push(PathBuf::from(p));
            }
        }
        candidates.push(manifest.join("../../samples"));
        candidates.push(manifest.join("../samples"));
        candidates.push(manifest.join("../.."));
        candidates.push(manifest.join("../../../edz-ads/samples"));
        let found = candidates
            .iter()
            .find(|p| p.is_dir())
            .cloned()
            .unwrap_or_else(|| manifest.join("../../samples"));
        eprintln!("SAMPLES DIR = {}", found.display());
        found
    })
    .clone()
}

fn sample(name: &str) -> Option<Vec<u8>> {
    let p = samples_dir().join(name);
    match std::fs::read(&p) {
        Ok(b) => Some(b),
        Err(_) => {
            eprintln!("SAMPLE MISSING (test skipped): {}", p.display());
            None
        }
    }
}

fn extract(name: &str) -> Option<IntermediatePackage> {
    let bytes = sample(name)?;
    Some(edz_worker::convert_bytes(&bytes, name, &ResourceLimits::default()).expect("解析失败"))
}

// ---------------------------------------------------------------------------
// 结构
// ---------------------------------------------------------------------------

#[test]
fn package_defaults() {
    let mut pkg = IntermediatePackage::new("test.edz".into());
    assert_eq!(pkg.metadata.source_format, "eplan-edz");
    assert!(pkg.parts.is_empty());
    assert!(pkg.series.is_empty());
    assert!(pkg.feature_definitions.is_empty());
    pkg.add_diagnostic(DiagnosticSeverity::Info, "TEST".into(), "x".into());
    assert_eq!(pkg.metadata.diagnostics.len(), 1);
}

#[test]
fn ids_are_deterministic() {
    // 同一输入两次解析，id 必须完全一致（ADS refKey 稳定性前提）
    let Some(bytes) = sample("西门子5SY小型断路器_3D大学.edz") else { return };
    let a = edz_worker::convert_bytes(&bytes, "a.edz", &ResourceLimits::default()).unwrap();
    let b = edz_worker::convert_bytes(&bytes, "b.edz", &ResourceLimits::default()).unwrap();
    let ids = |p: &IntermediatePackage| p.parts.iter().map(|x| x.id.clone()).collect::<Vec<_>>();
    assert_eq!(ids(&a), ids(&b));
    assert!(a.parts.iter().all(|p| p.id.starts_with("part::")));
    assert!(a.brands.iter().all(|b| b.id.starts_with("brand::")));
    assert!(a.categories.iter().all(|c| c.id.starts_with("cat::")));
}

#[test]
fn rejects_non_edz() {
    let limits = ResourceLimits::default();
    assert!(edz_worker::convert_bytes(b"not an archive at all", "x.edz", &limits).is_err());
    assert!(edz_worker::convert_bytes(b"PK\x03\x04junk", "x.edz", &limits).is_err());
    assert!(!openecraft_edz::is_edz(b"PK\x03\x04junk"));
}

// ---------------------------------------------------------------------------
// 真实样本：西门子 5SY（7z，276 部件）
// ---------------------------------------------------------------------------

#[test]
fn siemens_5sy_parse() {
    let Some(pkg) = extract("西门子5SY小型断路器_3D大学.edz") else { return };
    assert_eq!(pkg.metadata.container, "7z");
    assert!(pkg.parts.len() > 100, "parts={}", pkg.parts.len());
    assert!(!pkg.brands.is_empty());
    assert!(!pkg.categories.is_empty());
    assert!(!pkg.assets.is_empty());

    // 品牌缩写归一化：SIE -> Siemens
    let sie = pkg.brands.iter().find(|b| b.source_code.eq_ignore_ascii_case("SIE"));
    if let Some(b) = sie {
        assert_eq!(b.name, "Siemens");
        assert!(b.normalized);
    }

    // 分类路径为名称数组，且首层为 EPLAN 顶层产品组
    for c in &pkg.categories {
        assert!(!c.path.is_empty());
        assert_eq!(c.path.last().unwrap(), &c.name);
    }

    // 属性键为 camelCase，且与 ADS 字段对齐
    let p = &pkg.parts[0];
    assert!(p.attributes.iter().all(|a| {
        let first = a.key.chars().next().unwrap();
        first.is_ascii_lowercase()
    }));
    let with_size = pkg.parts.iter().filter(|p| p.attributes.iter().any(|a| a.key == "width")).count();
    assert!(with_size > 0, "没有任何部件带宽度");

    // 功能模板 + 连接点均进入 features
    assert!(pkg.parts.iter().any(|p| p.features.iter().any(|f| matches!(f.feature_type, FeatureType::FunctionTemplate))));
    // pins 按空白切分（源串含 \n）
    for p in &pkg.parts {
        for f in &p.features {
            assert!(f.pins.iter().all(|s| !s.contains(char::is_whitespace)));
        }
    }

    // 缩略图资产
    assert!(pkg.parts.iter().any(|p| p.thumbnail_asset_id.is_some()));
    // 图片资产带真实字节
    assert!(pkg.assets.iter().filter(|a| matches!(a.asset_type, AssetType::Image)).any(|a| !a.data.is_empty()));

    // 功能定义摘要
    assert!(!pkg.feature_definitions.is_empty());
    assert!(pkg.feature_definitions.iter().all(|d| d.id.starts_with("feat::")));
}

// ---------------------------------------------------------------------------
// 真实样本：ABB（7z，单部件 + 大 EMA）
// ---------------------------------------------------------------------------

#[test]
fn abb_single_part_parse() {
    let Some(pkg) = extract("ABB.2CSA255908R9135.edz") else { return };
    assert_eq!(pkg.parts.len(), 1);
    let manifest = pkg.metadata.archive.as_ref().unwrap().manifest.as_ref().unwrap();
    assert_eq!((manifest.items, manifest.unresolved), (5, 0));
    let p = &pkg.parts[0];
    assert!(!p.source_number.is_empty());
    assert!(!p.connection_points.is_empty(), "ABB 样本应有连接点");
    for cp in &p.connection_points {
        assert!(["up", "down", "left", "right", "front"].contains(&cp.exit.as_str()));
    }
    // 重量单位 kg
    if let Some(w) = p.attributes.iter().find(|a| a.key == "weight") {
        assert_eq!(w.unit.as_deref(), Some("kg"));
    }
    // 至少一个带图元的可移植表示（function_type 6/4）
    let with_prims = p.variants.iter().filter(|v| {
        v.get("symbol").and_then(|s| s.get("prims")).and_then(|x| x.as_array()).map(|a| !a.is_empty()).unwrap_or(false)
    }).count();
    assert!(with_prims > 0, "没有任何带图元的表示");
    // 品牌 ABB
    assert!(pkg.brands.iter().any(|b| b.name == "ABB"));
    // 关系 / 链接
    assert!(!p.links.is_empty());
}

// ---------------------------------------------------------------------------
// 资产去重 / 预算隔离（P0 + P1 回归）
// ---------------------------------------------------------------------------

#[test]
fn siemens_assets_deduped_and_no_skips() {
    let Some(pkg) = extract("西门子5SY小型断路器_3D大学.edz") else { return };

    // 同一份图/宏被几十个部件引用：去重后唯一资产数应远小于引用次数
    assert!(pkg.assets.len() < 100, "assets={} 未去重", pkg.assets.len());

    // 内联字节按内容只算一次，必须远低于 256 MB 预算
    let inlined: usize = pkg.assets.iter().map(|a| a.data.len()).sum();
    assert!(inlined < 64 * 1024 * 1024, "inlined={inlined} 疑似重复内联");

    // 没有资产被跳过，也没有跳过类诊断
    assert!(pkg.assets.iter().all(|a| !a.data.is_empty()), "存在空数据资产");
    let skipped = pkg
        .parts
        .iter()
        .flat_map(|p| &p.diagnostics)
        .filter(|d| d.code == "ASSET_SKIPPED" || d.code == "MESH_SKIPPED")
        .count();
    assert_eq!(skipped, 0, "仍有 {skipped} 条跳过警告");
    assert!(pkg.metadata.diagnostics.iter().all(|d| d.code != "INLINE_BUDGET"));

    // 所有部件的资产引用都能解析（去重后 id 复用不得产生悬空引用）
    let ids: HashSet<&str> = pkg.assets.iter().map(|a| a.id.as_str()).collect();
    for p in &pkg.parts {
        let refs = p
            .image_asset_ids
            .iter()
            .chain(p.macro_asset_ids.iter())
            .chain(p.symbol_asset_ids.iter())
            .chain(p.thumbnail_asset_id.iter())
            .chain(p.model_3d_asset_id.iter());
        for r in refs {
            assert!(ids.contains(r.as_str()), "悬空资产引用 {} ({})", r, p.part_number);
        }
    }

    // 3D 宏源（文件名带 3D）必须归 macro3d，走 3D 子预算
    for a in &pkg.assets {
        if a.filename.to_ascii_lowercase().ends_with(".ema") && a.filename.to_ascii_lowercase().contains("3d") {
            assert!(matches!(a.asset_type, AssetType::Macro3d), "{} 应归 macro3d", a.filename);
        }
    }
}

#[test]
fn skip_reason_is_unambiguous() {
    // ABB 的 162 MB 3D EMA 超单文件上限：原因必须明确是「超单文件上限」，
    // 不能与「预算耗尽」混为一谈（旧文案二义，用户不知该调哪个参数）。
    let Some(pkg) = extract("ABB.2CSA255908R9135.edz") else { return };
    let skipped: Vec<&Asset> = pkg.assets.iter().filter(|a| a.data.is_empty()).collect();
    assert!(!skipped.is_empty(), "ABB 样本应有一个超限资产");
    for a in &skipped {
        let reason = a.metadata.get("reason").and_then(|v| v.as_str()).unwrap_or("");
        assert_eq!(reason, "single-file inline limit exceeded", "asset={} reason={reason}", a.filename);
        assert!(a.metadata.contains_key("limit"), "缺具体阈值");
    }
}

// ---------------------------------------------------------------------------
// 序列化往返
// ---------------------------------------------------------------------------

#[test]
fn json_roundtrip() {
    let Some(pkg) = extract("ABB.2CSA255908R9135.edz") else { return };
    let json = serde_json::to_string(&pkg).unwrap();
    let back: IntermediatePackage = serde_json::from_str(&json).unwrap();
    assert_eq!(back.parts.len(), pkg.parts.len());
    assert_eq!(back.assets.len(), pkg.assets.len());
    assert_eq!(back.parts[0].id, pkg.parts[0].id);
}
