/**
 * 中间模型类型定义 —— 与 `edz-worker/src/intermediate.rs` 的 serde 输出逐字段对齐。
 *
 * 约定：
 * - 字段名 snake_case（Rust 默认 serde 命名）。
 * - `attributes[].key` 为 **camelCase**，直接对齐 ADS `AdsMaterialAttributes`
 *   （导入侧 `normalizeEaPartAttributes` 按 camelCase → 属性码映射）。
 * - 所有 id 确定性生成（`part::{number}` / `brand::{name}` / `cat::{path}` /
 *   `feat::{name}` / `asset::{part}::{file}`），同输入两次解析完全一致。
 * - `variants` / `model_2d` / `source_data` 沿用 OpenECraft 可移植表示。
 *   EMA 变体可包含经核对的库端点和对象来源。
 */

export interface IntermediatePackage {
  metadata: PackageMetadata
  brands: Brand[]
  categories: Category[]
  parts: Part[]
  assets: Asset[]
  series?: Series[]
  feature_definitions?: FeatureDefinition[]
}

export interface PackageMetadata {
  /** eplan-edz archive or eplan-ema standalone window macro */
  source_format: string
  source_file: string
  extracted_at: string
  diagnostics: Diagnostic[]
  /** `zip` | `7z` */
  container?: string
  file_count?: number
  expanded_bytes?: number
  archive?: {
    xml_files: number
    ema_files: number
    image_files: number
    other_files: number
    attachment_references: number
    manifest?: { packages: number; items: number; unresolved: number }
  }
  /** 例如 `openecraft-edz 0.1.0` */
  engine?: string
}

export interface Brand {
  id: string
  name: string
  logo_asset_id?: string | null
  /** EPLAN 厂商缩写（如 `SIE`），未归一化时为空 */
  source_code?: string
  /** 是否命中缩写 → 品牌名映射表 */
  normalized?: boolean
}

export interface Series {
  id: string
  name: string
  brand_id: string
}

export interface Category {
  id: string
  name: string
  parent_id?: string | null
  /** 自根到叶的名称数组 */
  path: string[]
}

export interface FeatureDefinition {
  id: string
  name: string
  path: string[]
  /** `eplan-generic` 等来源标记 */
  source: string
  /** true = 落 Generic，导入前必须人工对齐系统功能树 */
  needs_mapping: boolean
}

/** XML attributes in source order, including unmapped vendor keys. */
export interface XmlScope {
  attributes: [string, string][]
  function_templates: [string, string][][]
  accessory_positions?: [string, string][][]
  component_positions?: XmlRecord[]
  construction_positions?: XmlRecord[]
  properties?: XmlRecord[]
  localized?: LocalizedField[]
}

export interface XmlRecord {
  definition?: { attributes: [string, string][]; localized: LocalizedField[] }
  kind: string
  attributes: [string, string][]
  text?: string
  localized?: LocalizedField[]
}

export interface LocalizedField {
  field: string
  entries: [string, string][]
  preferred: string
}

export interface EplanSource {
  part: XmlScope
  variant?: XmlScope
  length_unit?: string
  weight_unit?: string
  manifest_items?: { kind: string; role: string; locator: string; resolved: boolean }[]
  /** Zero-based indices in the effective XML template scope. Boxes have no pins. */
  device_boxes?: { template_index: number; position: string | null; definition: [string, string, string] }[]
  note_fields?: [string, string][]
  /** Actual positions in the manufacturer's physical pattern, not schematic pins. */
  terminal_positions?: XmlRecord[]
  drilling_positions?: XmlRecord[]
}

export interface Part {
  eplan_source?: EplanSource
  id: string
  part_number: string
  order_number?: string | null
  name: string
  description?: string | null
  brand_id: string
  category_id?: string | null
  attributes: Attribute[]
  features: Feature[]
  relationships: Relationship[]
  image_asset_ids: string[]
  /** Part-local filename and effective asset id after byte deduplication. */
  picture_files?: [string, string][]
  symbol_asset_ids: string[]
  macro_asset_ids: string[]
  diagnostics: Diagnostic[]

  /** EPLAN 原始部件号（含厂商前缀，如 `ABB.2CSA255908R9135`） */
  source_number?: string
  type_number?: string | null
  /** 自分类树回填的名称路径 */
  category_path?: string[]
  identifier?: string | null
  note?: string | null
  accessory?: boolean
  connection_points?: ConnectionPointInfo[]
  /** OpenECraft `eplan_variants` 原样透传 */
  variants?: EplanVariant[]
  /** OpenECraft `Model2d` 原样透传（mm，左上原点，y 向下） */
  model_2d?: Model2d | null
  thumbnail_asset_id?: string | null
  model_3d_asset_id?: string | null
  links?: Link[]
  source_data?: Record<string, unknown> | null
}

export interface Attribute {
  key: string
  value: string
  unit?: string | null
  category: 'physical' | 'electrical' | 'mechanical' | 'other'
}

export interface Feature {
  feature_type: 'terminal' | 'function-template' | 'connection-point' | 'other'
  name: string
  properties: Record<string, string>
  definition_id?: string | null
  /** 连接点代号列表（功能模板的 pins 串按空白拆分） */
  pins?: string[]
  is_main?: boolean
  index?: number
}

export interface Relationship {
  relationship_type: 'accessory' | 'component' | 'alternative' | 'fits'
  target_part_id: string
  properties: Record<string, string>
  /** 目标部件是否在本包内解析到 */
  resolved?: boolean
}

export interface ConnectionPointInfo {
  pin: string
  /** 3D 坐标 mm：x 右、y 上、z 朝观察者 */
  pos: [number, number, number]
  /** `up` | `down` | `left` | `right` | `front` */
  exit: string
  min_cross_section?: number | null
  max_cross_section?: number | null
  max_wires?: number | null
}

export interface Link {
  kind: string
  name: string
  url: string
}

export interface Asset {
  id: string
  /**
   * serde `rename_all = "kebab-case"`：`Macro2d` → `macro2d`（数字前不插连字符）。
   * 实测 ABB/Siemens 输出为 `image` / `macro2d` / `macro3d`。
   */
  asset_type: 'image' | 'symbol' | 'macro2d' | 'macro3d' | 'document'
  filename: string
  mime_type?: string | null
  /**
   * 原始字节。JSON 中为 **base64 字符串**（Rust 侧 `crate::b64`）：
   * `number[]` 每字节约 3.9 字符，268 MB 资产会膨胀成 1 GB JSON 写满磁盘。
   * 旧文件仍可能是 `number[]`，故两型并存；用 `assetBytes()` 统一取字节。
   * 超预算被跳过时为空串 / 空数组。
   */
  data: string | number[]
  metadata: Record<string, unknown>
}

export interface Diagnostic {
  severity: 'info' | 'warning' | 'error'
  code: string
  message: string
  context?: Record<string, unknown> | null
}

/* ------------------------------------------------------------------ *
 * OpenECraft 可移植表示（透传，非 ADS）
 * ------------------------------------------------------------------ */

/** S89x5 border in local millimetres (Y down), with optional P144 letter. */
export type BoxFrame = { x: number; y: number; width: number; height: number; mark: string }

/** Source O17 metadata, ordered as in the selected schematic EMA variant. */
export interface EmaFunction {
  object: string
  library?: 'SPECIAL' | 'IEC_symbol'
  placement?: XY
  plc_envelope?: Omit<BoxFrame, 'mark'>
  part_reference?: string
  definition: [string, string, string]
  special: boolean
  master: string
  orientation: string
  plug: string
  designation: string
  description: string
  /** P11 values on PLC points. Preserve the source spelling, including channel zero. */
  plc?: { address?: string; channel?: string; dataType?: string }
  plc_frame?: BoxFrame
  /** Local EMA P20010 default, never a project assignment. */
  tag_default?: { mark: string; counter: string; pos: XY }
  device_frame?: BoxFrame
  /** S61x183 and its S16x1062 rows, in source order. */
  logic?: { attributes: [string, string][]; rows: [string, string][][] }
}

type EmaDirection = 'Up' | 'Right' | 'Down' | 'Left'
type EmaEnd = { pin: number } | { junction: number }
export interface EmaTopology {
  /** In symbol.pins order. Object slots start at 1, array references at 0. */
  ports: { object: string; slot: number; direction: EmaDirection }[]
  junction_links: [EmaDirection, EmaDirection][][]
  /** Transfer record, source pin, target pin. The transfer status still applies. */
  transfer_pins: [number, number, number][]
  /** Geometric candidates and the pairs excluded by indexed break markers. */
  candidates: [EmaEnd, EmaEnd][]
  blocked: [EmaEnd, EmaEnd, number[]][]
  /** Local pin indices and an ordered walk through candidates, never wires. */
  routes?: { from: number; to: number; segments: number[] }[]
  /** Whole components withheld when a unique, complete walk cannot be established. */
  untraced?: { reason: 'open' | 'cycle' | 'ambiguous' | 'limit'; segments: number[] }[]
}

/** `openecraft_core::symlib::ema::Variant` */
export interface EplanVariant {
  /** Measured library offsets in mm, Y up. Placed pins use local EMA Y down. */
  library_anchors?: Array<{
    name: string
    slots: [number, number, number][]
    applied?: boolean
    source: {
      object: string; record: string; master: string; placement: XY; plug: string
      designations: string[]; descriptions: string[]; reason: string
    }
  }>
  ema_functions?: EmaFunction[]
  ema_view?: { reference_point?: string; selection_area?: string; layout_objects?: EmaFunction[] }
  topology?: EmaTopology
  connection_markers?: Array<{
    object: string; kind: string; position: XY; properties: Record<string, string>; designations?: string[]
  }>
  transfers?: Array<{ object: string; slot: number; label: string; target: string; status: string }>
  connections?: Record<string, unknown[]>
  unresolved?: unknown[]
  macro_source?: { attr?: string; path?: string }
  /**
   * EPLAN `MacroFuncType`（官方 API 属性 #23007 `MACROBOX_REPRESENTATION_TYPE`）：
   * **1 多线 / 2 单线 / 3 成对关联参考 / 4 总览 / 5 图形 / 6 安装板布局 /
   * 7 P&ID / 8 多线流体 / 9 拓扑 / 10 3D 安装布局 / 11 功能 / 12 预规划**。
   *
   * ★ ADS 侧的 2/4 与此**对调**（ADS 2=总览、4=单线），换算见 `representation.ts`。
   * 早期注释把 4 写成「单线总览」是错的，已按官方文档纠正。
   */
  function_type: number
  variant_id: number
  description: string
  symbol: UserSymbol
  warnings?: string[]
  devices?: Array<{ tag: string; position: XY; symbol: UserSymbol }>
  [key: string]: unknown
}

/** `openecraft_core::model::symlib::UserSymbol`（局部 mm，EMA 解码后 y 向下） */
export interface UserSymbol {
  key: string
  name: string
  library: string
  letter: string
  func: unknown
  domain?: unknown
  default_label?: string
  show_tag?: boolean
  show_pin_labels?: boolean
  auto_number?: boolean
  /** serde externally-tagged：`{ Line: {...} }` / `{ Path: {...} }` … */
  prims: Prim[]
  pins: UserPin[]
  bridges?: [number, number][]
  [key: string]: unknown
}

export interface UserPin {
  source_object?: string
  source_slot?: number
  description?: string
  /** Physical anchor without a manufacturer designation. Never auto-number. */
  unnamed?: boolean
  pos: XY
  label: string
  internal?: boolean
}

export interface XY {
  x: number
  y: number
}

export type Prim =
  | { Line: { a: XY; b: XY; dashed: boolean } }
  | { Poly: { pts: XY[]; closed: boolean; fill: boolean } }
  | {
      Path: {
        pts: XY[]
        closed: boolean
        fill: boolean
        color?: [number, number, number] | null
        width: number
        dashed: boolean
      }
    }
  | { Circle: { c: XY; r: number; fill: boolean; color?: [number, number, number] | null } }
  | { Text: { pos: XY; text: string; size: number; anchor: 'Left' | 'Center' | 'Right'; angle?: number | null; color?: [number, number, number] | null } }
  | { Field: { kind: unknown; pos: XY; size: number; anchor: string; angle?: number | null } }
  | { Image: { name: string; data: string; corners: [XY, XY, XY, XY] } }
  | { PartPicture: { source: unknown; corners: [XY, XY, XY, XY]; name?: string; data?: string } }
  | { PropertyBlock: unknown }
  | Record<string, unknown>

/** `openecraft_parts::Model2d`（mm，左上原点，y 向下；`type` 小写 tag） */
export interface Model2d {
  width: number
  height: number
  prims: Prim2d[]
}

/**
 * 图元描边样式（mm）。厂商 `Path.width` / `color` / `dashed` 的透传载体。
 *
 * 取证：平台 `Ode` 读 svg 的 `stroke-width` 并经 `Kd`（×5）换算，
 * `stroke` / `stroke-dasharray` / `stroke-linecap` / `fill` 原样保留
 * ⇒ 样式只要写出来就不会丢，丢失只发生在转换器不透传时。
 */
export interface Prim2dStroke {
  /** 描边宽 mm。厂商实测：西门子 0.010 / 0.050，ABB 0.010 */
  width?: number
  /** 描边色 RGB 0-255；缺省用平台默认蓝 */
  color?: [number, number, number] | null
  /** 虚线 */
  dashed?: boolean
}

export type Prim2d =
  | ({ type: 'line'; a: [number, number]; b: [number, number] } & Prim2dStroke)
  | ({ type: 'rect'; min: [number, number]; max: [number, number]; fill?: boolean } & Prim2dStroke)
  | ({ type: 'circle'; c: [number, number]; r: number; fill?: boolean } & Prim2dStroke)
  | ({ type: 'polyline'; pts: [number, number][]; closed?: boolean; fill?: boolean } & Prim2dStroke)
  | ({
      type: 'text'
      pos: [number, number]
      text: string
      /** 字号 mm（厂商 `Text.size`，实测 2mm） */
      size: number
      /** 原始逆时针角度（度），导出为 SVG 或产品图元时转换。 */
      angle?: number
      /** 厂商水平锚点：`Center` / `Left` / `Right` */
      anchor?: string
    } & Prim2dStroke)
