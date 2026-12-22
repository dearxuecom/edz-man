/// 中间模型：供应商中立的组件数据表示
///
/// 这个模型解耦了EPLAN特定格式和ADS特定格式，
/// 使得未来可以支持其他来源格式（AutoCAD Electrical、E3.series等）
///
/// 约定：
/// - 所有 id 均为**确定性**字符串（`brand::{name}` / `cat::{path}` / `part::{number}` /
///   `asset::{part}::{name}`），不使用随机 UUID —— ADS 的 refKey 必须跨次导出稳定。
/// - `Attribute.key` 采用 **camelCase**，与 `AdsMaterialAttributes` 字段名一一对应
///   （width / height / depth / weight / clipOnHeight / centerOffset / …），
///   使 ADS mapper 只做搬运，不再做语义翻译。
/// - 图形（符号 / 布局 / 宏）以 OpenECraft 的可移植表示保存在
///   `Part.variants` / `Part.model_2d`，由 mapper 转成 ADS shapes；
///   原始二进制附件走 `assets`。

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IntermediatePackage {
    pub metadata: PackageMetadata,
    pub brands: Vec<Brand>,
    pub categories: Vec<Category>,
    pub parts: Vec<Part>,
    pub assets: Vec<Asset>,
    /// 品牌下的系列（EPLAN 无系列概念，默认空；可由启发式派生）
    #[serde(default)]
    pub series: Vec<Series>,
    /// 功能定义摘要（对应 ADS `resources.features`）
    #[serde(default)]
    pub feature_definitions: Vec<FeatureDefinition>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PackageMetadata {
    pub source_format: String, // "eplan-edz" or "eplan-ema"
    pub source_file: String,
    pub extracted_at: String, // ISO 8601
    pub diagnostics: Vec<Diagnostic>,
    /// 容器类型："7z" | "zip" | "ema"
    #[serde(default)]
    pub container: String,
    /// Physical files in the archive, excluding directory entries.
    #[serde(default)]
    pub file_count: usize,
    /// Uncompressed bytes, counting each archive entry once.
    #[serde(default)]
    pub expanded_bytes: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub archive: Option<ArchiveInventory>,
    /// 引擎版本（openecraft-edz crate 版本）
    #[serde(default)]
    pub engine: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ArchiveInventory {
    pub xml_files: usize,
    pub ema_files: usize,
    pub image_files: usize,
    pub other_files: usize,
    pub attachment_references: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub manifest: Option<ManifestCounts>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ManifestCounts {
    pub packages: usize,
    pub items: usize,
    pub unresolved: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Brand {
    pub id: String,
    pub name: String,
    pub logo_asset_id: Option<String>,
    /// EPLAN 原始制造商代码（如 `SIE`），便于回溯
    #[serde(default)]
    pub source_code: String,
    /// 名称是否来自缩写映射表（false = 原样透传，需人工确认）
    #[serde(default)]
    pub normalized: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Series {
    pub id: String,
    pub brand_id: String,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub parent_id: Option<String>,
    pub path: Vec<String>,
}

/// 功能定义摘要。`needs_mapping` 为 true 表示名称并非来自确定的功能类型
/// （EPLAN 侧落 `Generic`），导入 eleace 前需人工对齐系统功能树。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeatureDefinition {
    pub id: String,
    pub name: String,
    pub path: Vec<String>,
    #[serde(default)]
    pub source: String,
    #[serde(default)]
    pub needs_mapping: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EplanSource {
    /// XML attribute pairs in document order, including unknown vendor keys.
    pub part: XmlScope,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub variant: Option<XmlScope>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_unit: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub weight_unit: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub manifest_items: Vec<ManifestItem>,
    /// Zero-based indices in the effective template scope. These are boxes, never pins.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub device_boxes: Vec<DeviceBoxTemplate>,
    /// Label/value pairs from a multi-line catalog note. Retain repeated labels and units.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub note_fields: Vec<(String, String)>,
    /// Raw pattern rows in the source reference frame. Do not mix physical
    /// installation positions with schematic pins or inferred wiring.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub terminal_positions: Vec<XmlRecord>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub drilling_positions: Vec<XmlRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceBoxTemplate {
    pub template_index: usize,
    pub position: Option<String>,
    pub definition: [String; 3],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ManifestItem {
    pub kind: String,
    pub role: String,
    pub locator: String,
    pub resolved: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct XmlScope {
    pub attributes: Vec<(String, String)>,
    pub function_templates: Vec<Vec<(String, String)>>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub accessory_positions: Vec<Vec<(String, String)>>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub component_positions: Vec<XmlRecord>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub construction_positions: Vec<XmlRecord>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub properties: Vec<XmlRecord>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub localized: Vec<LocalizedField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct XmlRecord {
    pub kind: String,
    pub attributes: Vec<(String, String)>,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub text: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub definition: Option<PropertyDefinition>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub localized: Vec<LocalizedField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PropertyDefinition {
    pub attributes: Vec<(String, String)>,
    pub localized: Vec<LocalizedField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocalizedField {
    pub field: String,
    /// Ordered language/text pairs. Neutral and repeated language tags are significant.
    pub entries: Vec<(String, String)>,
    pub preferred: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Part {
    /// Original template scopes, independent of normalized electrical features.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub eplan_source: Option<EplanSource>,
    pub id: String,
    pub part_number: String,
    pub order_number: Option<String>,
    pub name: String,
    pub description: Option<String>,
    pub brand_id: String,
    pub category_id: Option<String>,
    pub attributes: Vec<Attribute>,
    pub features: Vec<Feature>,
    pub relationships: Vec<Relationship>,
    pub image_asset_ids: Vec<String>,
    /// This owner's source filename and the effective asset after byte deduplication.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub picture_files: Vec<(String, String)>,
    pub symbol_asset_ids: Vec<String>,
    pub macro_asset_ids: Vec<String>,
    pub diagnostics: Vec<Diagnostic>,

    // ---- 真实 EDZ 提取补充字段（全部 serde(default)，旧数据可反序列化）----
    /// EPLAN 部件号 `MANUFACTURER.TYPE`（归档 manifest 的 key）
    #[serde(default)]
    pub source_number: String,
    /// 型号
    #[serde(default)]
    pub type_number: String,
    /// 分类路径（自根到叶名称）
    #[serde(default)]
    pub category_path: Vec<String>,
    /// 设备标识字母（IEC 81346）
    #[serde(default)]
    pub identifier: String,
    /// 备注
    #[serde(default)]
    pub note: String,
    /// 是否附件
    #[serde(default)]
    pub accessory: bool,
    /// 端子 / 连接点（mm，前视图坐标系）
    #[serde(default)]
    pub connection_points: Vec<ConnectionPointInfo>,
    /// OpenECraft 可移植 EPLAN 表示。EMA 可追加来源记录、库端点、拓扑候选和按转向规则追踪的端点路径。
    #[serde(default)]
    pub variants: Vec<serde_json::Value>,
    /// 2D 前视图（Model2d），原样透传
    #[serde(default)]
    pub model_2d: Option<serde_json::Value>,
    /// 产品缩略图 asset id（192px JPEG）
    #[serde(default)]
    pub thumbnail_asset_id: Option<String>,
    /// 3D 网格 asset id（受资源限制，可能缺省）
    #[serde(default)]
    pub model_3d_asset_id: Option<String>,
    /// 外部链接（数据手册 / 产品页 / 3D 下载）
    #[serde(default)]
    pub links: Vec<Link>,
    /// 供应商原始记录的关键字段快照（不含图元与网格）
    #[serde(default)]
    pub source_data: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Link {
    pub kind: String,
    pub url: String,
    #[serde(default)]
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionPointInfo {
    pub pin: String,
    /// [x, y, z] mm
    pub pos: [f32; 3],
    /// up / down / left / right / front
    pub exit: String,
    #[serde(default)]
    pub min_cross_section: f32,
    #[serde(default)]
    pub max_cross_section: f32,
    #[serde(default)]
    pub max_wires: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Attribute {
    /// camelCase，对齐 AdsMaterialAttributes
    pub key: String,
    pub value: String,
    pub unit: Option<String>,
    pub category: AttributeCategory,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AttributeCategory {
    Physical,
    Electrical,
    Mechanical,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Feature {
    pub feature_type: FeatureType,
    pub name: String,
    pub properties: HashMap<String, String>,
    /// 指向 IntermediatePackage.feature_definitions
    #[serde(default)]
    pub definition_id: Option<String>,
    /// 连接点代号（按符号顺序）
    #[serde(default)]
    pub pins: Vec<String>,
    /// 是否主功能
    #[serde(default)]
    pub is_main: bool,
    /// 行序号（0 起）
    #[serde(default)]
    pub index: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum FeatureType {
    Terminal,
    FunctionTemplate,
    ConnectionPoint,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Relationship {
    pub relationship_type: RelationshipType,
    /// 目标部件的中间模型 id；跨包目标以 `part::{number}` 形式给出
    pub target_part_id: String,
    pub properties: HashMap<String, String>,
    /// 目标是否在本包内
    #[serde(default)]
    pub resolved: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RelationshipType {
    Accessory,
    Component,
    Alternative,
    /// 本附件适配的主部件（EPLAN `fits`）
    Fits,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Asset {
    pub id: String,
    pub asset_type: AssetType,
    pub filename: String,
    pub mime_type: Option<String>,
    /// 原始字节；超限被跳过时为空且 metadata.skipped = true。
    ///
    /// JSON 表示为 **base64 字符串**（`crate::b64`）：`Vec<u8>` 默认的
    /// `number[]` 每字节约 3.9 字符，268 MB 资产会膨胀成 1 GB JSON 写满磁盘。
    /// 反序列化仍兼容旧 `number[]`。
    #[serde(with = "crate::b64")]
    pub data: Vec<u8>,
    pub metadata: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum AssetType {
    Image,
    Symbol,
    Macro2d,
    Macro3d,
    Document,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagnostic {
    pub severity: DiagnosticSeverity,
    pub code: String,
    pub message: String,
    pub context: Option<HashMap<String, serde_json::Value>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DiagnosticSeverity {
    Info,
    Warning,
    Error,
}

impl IntermediatePackage {
    pub fn new(source_file: String) -> Self {
        Self {
            metadata: PackageMetadata {
                source_format: "eplan-edz".to_string(),
                source_file,
                extracted_at: chrono::Utc::now().to_rfc3339(),
                diagnostics: Vec::new(),
                container: String::new(),
                file_count: 0,
                expanded_bytes: 0,
                archive: None,
                engine: String::new(),
            },
            brands: Vec::new(),
            categories: Vec::new(),
            parts: Vec::new(),
            assets: Vec::new(),
            series: Vec::new(),
            feature_definitions: Vec::new(),
        }
    }

    pub fn add_diagnostic(&mut self, severity: DiagnosticSeverity, code: String, message: String) {
        self.metadata.diagnostics.push(Diagnostic {
            severity,
            code,
            message,
            context: None,
        });
    }

    pub fn diagnostic(&mut self, severity: DiagnosticSeverity, code: &str, message: String) {
        self.add_diagnostic(severity, code.to_string(), message);
    }
}

impl Diagnostic {
    pub fn new(severity: DiagnosticSeverity, code: &str, message: impl Into<String>) -> Self {
        Self { severity, code: code.to_string(), message: message.into(), context: None }
    }
}
