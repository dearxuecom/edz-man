//! EDZ → 中间模型 转换库（WASM + native 双目标）
//!
//! 解析引擎为 OpenECraft `openecraft-edz`（只读 path 依赖）。
//! 上游线上工具 https://openecraft.org/tools/edz-viewer/ 使用同一入口，
//! 本库在其之上补 ADS 所需的品牌 / 分类 / 属性 / 功能 / 资产映射。

use wasm_bindgen::prelude::*;

pub mod b64;
pub mod extractor;
pub mod intermediate;
pub mod limits;
mod source_xml;
mod standalone;
mod ema;
mod ema_artwork;
mod ema_anchors;
mod ema_topology;
mod picture;

pub use source_xml::is_manufacturer_placeholder;

use intermediate::IntermediatePackage;
use limits::ResourceLimits;

#[cfg(target_arch = "wasm32")]
use web_sys::console;

/// 初始化 panic hook，在控制台显示友好的错误信息。
///
/// **函数名不能叫 `init`**：`wasm-bindgen` 的 `--target web` 胶水代码用
/// `export default function init(module_or_path)` 作为模块加载器，
/// 同名导出会把它顶掉，调用方 `await init()` 变成
/// `TypeError: Cannot read properties of undefined (reading 'init')`。
/// `start` 属性已让它在实例化时自动执行，无需手动调用。
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen(start)]
pub fn __wasm_start() {
    console_error_panic_hook::set_once();
}

/// 转换 EDZ 文件为中间模型 JSON。
///
/// * `edz_data` — EDZ 文件字节（7z 或含 manifest.xml 的 ZIP）
/// * `filename` — 原始文件名（.ema 启用独立窗口宏解析）
#[wasm_bindgen]
pub fn convert_edz(edz_data: &[u8], filename: &str) -> Result<String, JsValue> {
    #[cfg(target_arch = "wasm32")]
    console::log_1(&format!("EDZ 转换: {filename}, {} bytes", edz_data.len()).into());

    let limits = wasm_limits();
    let package = extractor::extract_bytes(edz_data, filename, &limits)
        .map_err(|e| JsValue::from_str(&format!("提取失败: {e}")))?;

    serde_json::to_string(&package).map_err(|e| JsValue::from_str(&format!("序列化失败: {e}")))
}

/// 指定资源档转换。
///
/// `profile`：
/// - `"wasm"`（默认浏览器档）：解包上限 512 MB、内联资产 48 MB
/// - `"native"`：解包上限 2 GB、内联资产 256 MB —— 供 **Node / 插件后台**
///   处理大归档（实测西门子 5SY 解包 1039 MB，wasm 档会拒绝）
/// - `"meta"`：只登记元数据，不内联任何二进制，用于超大归档快速预览
///
/// 浏览器 UI 仍走 `convert_edz`（wasm 档），避免低配机 OOM；
/// 需要大文件时由调用方显式选 `"native"`。
#[wasm_bindgen]
pub fn convert_edz_with_profile(
    edz_data: &[u8],
    filename: &str,
    profile: &str,
) -> Result<String, JsValue> {
    let limits = match profile {
        "native" => ResourceLimits::default(),
        "meta" | "metadata" => ResourceLimits::metadata_only(),
        _ => ResourceLimits::wasm(),
    };
    let package = extractor::extract_bytes(edz_data, filename, &limits)
        .map_err(|e| JsValue::from_str(&format!("提取失败: {e}")))?;
    serde_json::to_string(&package).map_err(|e| JsValue::from_str(&format!("序列化失败: {e}")))
}

/// 自定义解包上限（MB）转换，其余限额沿用浏览器 wasm 档。
///
/// `expanded_limit_mb`：512 = 默认浏览器档；大内存机可提到 2048（2 GB）。
/// **硬顶 3072 MB**（wasm32 线性内存 4 GB，JSON 序列化峰值约 2~3 倍），
/// 超限直接报错而不是让页面 OOM。内联资产预算不变（48 MB），
/// 提高的是解包/登记上限；超预算资产仍只登记元数据并出 INLINE_BUDGET 诊断。
#[wasm_bindgen]
pub fn convert_edz_with_limit(
    edz_data: &[u8],
    filename: &str,
    expanded_limit_mb: u32,
) -> Result<String, JsValue> {
    let limits = ResourceLimits::wasm_with_expanded_mb(expanded_limit_mb)
        .map_err(|e| JsValue::from_str(&e))?;
    let package = extractor::extract_bytes(edz_data, filename, &limits)
        .map_err(|e| JsValue::from_str(&format!("提取失败: {e}")))?;
    serde_json::to_string(&package).map_err(|e| JsValue::from_str(&format!("序列化失败: {e}")))
}

/// 只做格式校验（不解包），用于前端选文件后的快速反馈。
#[wasm_bindgen]
pub fn validate_edz(edz_data: &[u8]) -> Result<bool, JsValue> {
    Ok(openecraft_edz::is_edz(edz_data))
}

/// 探测归档解包后体量与容器类型，**不内联资产**。
///
/// 供 UI 在转换前判断该走哪一档：超过 wasm 档上限时提示
/// 「文件较大，将在后台处理」而不是直接失败。
#[wasm_bindgen]
pub fn probe_edz(edz_data: &[u8], filename: &str) -> Result<String, JsValue> {
    let package = extractor::extract_bytes(edz_data, filename, &ResourceLimits::metadata_only())
        .map_err(|e| JsValue::from_str(&format!("探测失败: {e}")))?;
    let summary = serde_json::json!({
        "container": package.metadata.container,
        "fileCount": package.metadata.file_count,
        "expandedBytes": package.metadata.expanded_bytes,
        "parts": package.parts.len(),
        "assets": package.assets.len(),
        "wasmProfileOk": package.metadata.expanded_bytes <= ResourceLimits::wasm().max_expanded_size,
        "nativeProfileOk": package.metadata.expanded_bytes <= ResourceLimits::default().max_expanded_size,
    });
    serde_json::to_string(&summary).map_err(|e| JsValue::from_str(&format!("序列化失败: {e}")))
}

/// 快速摘要：部件数 / 品牌 / 分类 / 资产 / 诊断，不携带二进制与图元，
/// 供前端在完整转换前展示预览。
#[wasm_bindgen]
pub fn summarize_edz(edz_data: &[u8], filename: &str) -> Result<String, JsValue> {
    let package = extractor::extract_bytes(edz_data, filename, &wasm_limits())
        .map_err(|e| JsValue::from_str(&format!("提取失败: {e}")))?;
    let summary = serde_json::json!({
        "sourceFile": package.metadata.source_file,
        "container": package.metadata.container,
        "parts": package.parts.len(),
        "brands": package.brands.iter().map(|b| &b.name).collect::<Vec<_>>(),
        "categories": package.categories.iter().map(|c| &c.path).collect::<Vec<_>>(),
        "assets": package.assets.len(),
        "fileCount": package.metadata.file_count,
        "expandedBytes": package.metadata.expanded_bytes,
        "diagnostics": package.metadata.diagnostics,
        "preview": package.parts.iter().take(50).map(|p| serde_json::json!({
            "id": p.id,
            "partNumber": p.part_number,
            "name": p.name,
            "brandId": p.brand_id,
            "categoryPath": p.category_path,
            "functions": p.features.iter().filter(|f| matches!(f.feature_type, intermediate::FeatureType::FunctionTemplate | intermediate::FeatureType::Terminal)).count(),
            "connectionPoints": p.connection_points.len(),
            "variants": p.variants.len(),
            "hasPicture": p.thumbnail_asset_id.is_some(),
        })).collect::<Vec<_>>(),
    });
    serde_json::to_string(&summary).map_err(|e| JsValue::from_str(&format!("序列化失败: {e}")))
}

/// 获取版本信息
#[wasm_bindgen]
pub fn get_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// WASM 线性内存上限 4 GB，实际可用远低于此；浏览器侧收紧限额。
fn wasm_limits() -> ResourceLimits {
    ResourceLimits::wasm()
}

/// native 侧入口（axum / CLI 复用）
pub fn convert_bytes(bytes: &[u8], filename: &str, limits: &ResourceLimits) -> anyhow::Result<IntermediatePackage> {
    extractor::extract_bytes(bytes, filename, limits)
}
