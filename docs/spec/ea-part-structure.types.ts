/**
 * =============================================================================
 * 部件 ADS 文件结构类型定义（自包含，可单独转发）
 * =============================================================================
 *
 * 本文件描述**当前新导出**写出的 `.ads` 包结构（不以旧包 / 导入兼容为对象）。
 *
 * ## 物理格式
 *
 * ```
 * .ads 文件字节 = gzip( UTF-8 JSON 文本 )
 * JSON 根对象   = AdsPackage
 * ```
 *
 * - 不是 zip / 多文件归档；解压后只有一份 JSON。
 * - 导出流程：stringify(AdsPackage) → gzip → 下载为 `.ads`。
 *
 * ## 用途
 *
 * 私有 / 公库部件导出：把选中的材料（物料）及其关联 CAD 资源
 * （主图、布局图、原理图符号、宏、器件模型、功能、品牌系列、分类树等）打成一个可移植包。
 *
 * ## 包内引用约定
 *
 * - 包内实体用稳定字符串 `refKey` 互指，不写入导出环境的数据库 / 本地数字 id 作为关联键。
 * - 路径类字段（`folderPath` / `categoryPath` / `featurePath`）均为**自根到叶的名称数组**，
 *   例如 `['电气', '开关', '断路器']`，不含 id。
 * - 系列只嵌套在 `resources.brands[].series`，根下**不**写平铺 `resources.series`。
 *
 * ## 版本
 *
 * - `format` 固定为 `'ea-part-ads'`。
 * - 当前导出 `version` 为 `'1.0'`。
 */

/** 文件格式标识，导出固定写此字面量 */
export const ADS_FORMAT = 'ea-part-ads' as const

/** 当前导出所使用的 schema 版本 */
export const ADS_CURRENT_VERSION = '1.0' as const

/** 当前导出写入的 schema 版本类型 */
export type AdsVersion = typeof ADS_CURRENT_VERSION

/** 分类功能模板类型（与分类管理下拉一致） */
export const ADS_FEATURE_TEMPLATE_TYPES = ['common', 'terminal', 'plc', 'cab'] as const
export type AdsFeatureTemplateType = (typeof ADS_FEATURE_TEMPLATE_TYPES)[number]

/**
 * 符号表达类型（**当前导出写出的规范值**；字符串与数字等价）。
 *
 * | 值 | 含义 | 资源落点 |
 * |----|------|----------|
 * | `1` | 功能符号（原理图） | `resources.symbols` |
 * | `10` | 布局图 | `resources.layouts` |
 * | `11` | 主图 | `resources.pictures` |
 *
 * 导入侧对 ea 别名的映射见 {@link ADS_EA_SYMBOL_REPRESENTATION_ALIAS}。
 */
export const ADS_SYMBOL_REPRESENTATION_TYPES = ['1', '10', '11', 1, 10, 11] as const
export type AdsSymbolRepresentationType = (typeof ADS_SYMBOL_REPRESENTATION_TYPES)[number]

/**
 * 符号资源 `AdsSymbol.type`（**强约束**）。
 * 产品侧创建接口恒为数字 `1`；主图 / 布局 / 功能符号均写 `1`，用 `representationType` 区分。
 */
export const ADS_SYMBOL_RESOURCE_TYPES = [1] as const
export type AdsSymbolResourceType = (typeof ADS_SYMBOL_RESOURCE_TYPES)[number]

/**
 * ea-part-ads 包内可能出现的符号表达类型别名 → 规范值。
 * 导入时应映射后再创建（与 `normalizeEaEmbeddedImages` 一致）。
 */
export const ADS_EA_SYMBOL_REPRESENTATION_ALIAS = {
  /** 主图 → `11` */
  Graphics: '11',
  /** 布局 → `10` */
  ArticlePlacement: '10',
} as const satisfies Record<string, '10' | '11'>
export type AdsEaSymbolRepresentationAlias = keyof typeof ADS_EA_SYMBOL_REPRESENTATION_ALIAS

/** 宏变体表达类型（含 ea：`MultiLine`→`Multi-line`，`SingleLine`→`Single-line`） */
export const ADS_MACRO_REPRESENTATION_TYPES = [
  'Multi-line',
  'Single-line',
  'Overview',
  'D2_layout',
] as const
export type AdsMacroRepresentationType = (typeof ADS_MACRO_REPRESENTATION_TYPES)[number]

/** 宏类别 */
export const ADS_MACRO_CATEGORIES = ['WINDOW_MACRO', 'SYMBOL_MACRO', 'PAGE_MACRO'] as const
export type AdsMacroCategory = (typeof ADS_MACRO_CATEGORIES)[number]

/** 连接点方向（由旋转推导；空串表示未设置） */
export const ADS_PIN_DIRECTIONS = ['', 'left', 'right', 'up', 'down'] as const
export type AdsPinDirection = (typeof ADS_PIN_DIRECTIONS)[number]

/** 连接点业务类型 */
export const ADS_PIN_TYPES = ['source', 'target', 'none'] as const
export type AdsPinType = (typeof ADS_PIN_TYPES)[number]

/** pin 旁文本类型 */
export const ADS_PIN_TEXT_TYPES = ['index', 'desc'] as const
export type AdsPinTextType = (typeof ADS_PIN_TEXT_TYPES)[number]

/**
 * 隐藏类型（与画布 TextHideType 一致）：
 * - `0` 显示
 * - `1` 隐藏
 * - `2` 源自层
 */
export const ADS_HIDE_TYPES = [0, 1, 2] as const
export type AdsHideType = (typeof ADS_HIDE_TYPES)[number]

/**
 * 属性文本停靠方向 id（与 DockingId 一致）：
 * - `'0'` 上 / `'1'` 下 / `'2'` 左 / `'3'` 右
 */
export const ADS_DOCKING_IDS = ['0', '1', '2', '3'] as const
export type AdsDockingId = (typeof ADS_DOCKING_IDS)[number]

/** 文本样式（小驼峰）。fontSize 如 `'13.5px'`，color 为 CSS 色。 */
export interface AdsTextStyle {
  fontFamily?: '微软雅黑' | '宋体' | '黑体' | 'Tahoma'
  fontSize?: string
  lineHeight?: 1 | 1.2 | 1.5 | 2 | '1' | '1.2' | '1.5' | '2'
  textAlign?: 'left' | 'center' | 'right'
  anchor?: 'flex-start' | 'center' | 'flex-end'
  fontWeight?: 'normal' | 'bold'
  fontStyle?: 'normal' | 'italic'
  textDecoration?: 'none' | 'underline'
  color?: string
  autoWrap?: boolean
}

/**
 * 基元图元描边/填充（SVG kebab-case attrs）。
 * 与 `getSvgAttrs` / `normalize-ea-shapes.mergeSvgPaintAttrs` / 合并路径写出键对齐。
 */
export interface AdsGraphicAttrs {
  stroke?: string
  'stroke-width'?: number | string
  'stroke-dasharray'?: string
  'stroke-linecap'?: string
  'stroke-linejoin'?: string
  'stroke-miterlimit'?: number | string
  fill?: string
  rx?: number | string
  ry?: number | string
  opacity?: number | string
  /** picture 等 */
  preserveAspectRatio?: string
}

/**
 * 图元变换（BaseShape / SVG.js `transform()` 摘要）。
 * 产品 `fromJson` 以 `rotate` 还原旋转角。
 */
export interface AdsTransform {
  scaleX?: number
  scaleY?: number
  shear?: number
  /** 旋转角（度） */
  rotate?: number
  translateX?: number
  translateY?: number
  originX?: number
  originY?: number
  a?: number
  b?: number
  c?: number
  d?: number
  e?: number
  f?: number
}

/** 黑盒 / PLC 方向 */
export const ADS_BP_DIRECTIONS = ['In', 'Out', 'In/Out'] as const
export type AdsBpDirection = (typeof ADS_BP_DIRECTIONS)[number]

/**
 * 符号编辑画布图元 `type`（BaseShape / Graph.toJson）。
 * 宏 `graphs[]` 亦复用本集合（另含 `symbol` / `formTable` 等）。
 */
export const ADS_SHAPE_TYPES = [
  'line',
  'rect',
  'polyline',
  'polygon',
  'path',
  'circle',
  'arc',
  'ellipse',
  'text',
  'picture',
  'dxf',
  'dynamicText',
  'pin',
  'group',
  'rowText',
  'colText',
  'rowGroup',
  'colGroup',
  'attrArea',
  'combinedAttribute',
  'crossArea',
  'tableHeader',
  'tableFooter',
  'tableRow',
  'symbol',
  'formTable',
  'baselinemark',
  'incrementmark',
  'continuousmark',
  'linemark',
  'radiusmark',
] as const
export type AdsShapeType = (typeof ADS_SHAPE_TYPES)[number]

/** 私有库导出固定的物料来源 id */
export const ADS_MATERIAL_SOURCE_ID = '2' as const
export type AdsMaterialSourceId = typeof ADS_MATERIAL_SOURCE_ID

/**
 * 树节点：用于分类树、宏/主图/布局等文件夹树。
 * 节点仅按 `name` 表达层级，不携带环境 id。
 */
export interface AdsTreeNode {
  /** 节点显示名 */
  name: string
  /** 子节点；叶子可省略或为空数组 */
  children?: AdsTreeNode[]
  /**
   * 扩展元数据。
   * 分类树节点可带功能模板类型，供对端按路径重建分组时使用。
   */
  meta?: {
    /** 功能模板类型（仅分类树使用） */
    featureTemplateType?: AdsFeatureTemplateType
  }
}

/**
 * 品牌。
 * 系列嵌套在 `series` 中。
 */
export interface AdsBrand {
  /**
   * 包内品牌稳定键；材料通过 `brandRefKey` 引用。
   *
   * **作用**：作为包内品牌主键，供材料 `brandRefKey` 关联；
   * 对端据此在包内唯一定位品牌后再映射本地品牌。
   *
   * **生成规则（纯名称拼接，不用环境 id）**：`brand::{brandName}`
   * - 段之间用 `::` 拼接；各段 trim，空段丢弃
   * - 仅当材料有 `brandName` 时生成
   * - 例：品牌名 `Siemens` → `brand::Siemens`
   */
  refKey: string
  /** 品牌名称（与 `refKey` 中 `{brandName}` 段一致） */
  name: string
  /** 品牌缩写；可为 null */
  abbreviation?: string | null
  /** 品牌全称；可为 null */
  fullName?: string | null
  /** 该品牌下的系列列表 */
  series: AdsSeries[]
}

/**
 * 系列（挂在所属 `AdsBrand.series` 下）。
 */
export interface AdsSeries {
  /**
   * 包内系列稳定键；材料通过 `seriesRefKey` 引用。
   *
   * **作用**：作为包内「品牌下系列」主键，供材料 `seriesRefKey` 关联；
   * 键内嵌套完整 `brandRefKey`，保证同名系列在不同品牌下不冲突；
   * 对端先定位品牌再按本键匹配/创建系列。
   *
   * **生成规则（纯名称拼接，不用环境 id）**：`series::brand::{brandName}::{seriesName}`
   *（即 `series::{brandRefKey}::{seriesName}`）
   * - 仅当同时有品牌名与系列名时生成
   * - 例：品牌 `Siemens`、系列 `3RT` → `series::brand::Siemens::3RT`
   */
  refKey: string
  /** 系列名称（与 `refKey` 末段 `{seriesName}` 一致） */
  name: string
}

/**
 * 符号变体 `content` 解析后的对象（SaveGraph 去掉 `shapes`）。
 *
 * 保存符号时由 `stringifySymbol` 写出：
 * `JSON.stringify(omit(SaveGraph, 'shapes'))`
 *
 * ADS 包内 `AdsPictureVariant.content` 即为该对象的 JSON 字符串；
 * 对接方应先 `JSON.parse` 再按本结构使用。
 * 与宏 `AdsMacroVariantContent`（`graphs` / `wires` / …）形状不同，不可混用。
 */
export interface AdsSymbolVariantContent {
  /** 图形包围盒左上相对符号画布中心的偏移；放置符号时用 */
  offset: [number, number]
  /**
   * 符号几何 SVG 标记字符串（group 导出）。
   * 不含 pin / 动态属性文本 DOM；空画布时为 `''`。
   */
  symbol: string
  /** 连接点摘要（供放置 Graph 用），见 {@link AdsSymbolPin} */
  pins: AdsSymbolPin[]
  /** pin 序号 / 描述文本布局，见 {@link AdsSymbolPinText} */
  pinTexts?: AdsSymbolPinText[]
  /** 属性文本组，见 {@link AdsSymbolAttributeTextGroup} */
  attributeTextGroups?: AdsSymbolAttributeTextGroup[]
  /** 标识字母（来自功能特性） */
  markLetter?: string
  /** 功能分类名（来自功能树） */
  featureCategoryName?: string
}

/**
 * `content.pins[]` 单项（放置用连接点摘要）。
 */
export interface AdsSymbolPin {
  /** 连接点 id（对应画布 pin.pinId） */
  id: number
  /** 源 / 目标 / 无 */
  type: AdsPinType
  /** 电位传递目标 pin id 列表等 */
  transfer?: string[]
  /** 连接点序号文本 */
  index: string
  /** 连接点描述文本 */
  desc: string
  /** 旋转角 */
  rotation: number
  /** 连接方向（由旋转推导） */
  direction: AdsPinDirection
  /** 相对画布中心的偏移 */
  offset: [number, number]
  /** 连接线宽 */
  linkWidth?: number
  /** 连接线颜色 */
  linkColor?: string
}

/**
 * `content.pinTexts[]` 单项（pin 旁序号/描述文本布局）。
 */
export interface AdsSymbolPinText {
  /** 文本图元 id */
  id: string
  /** 相对画布中心的偏移 */
  offset: [number, number]
  /** 文本框尺寸 `[w, h]` */
  size: [number, number]
  /** 隐藏类型 */
  hideType?: AdsHideType
  /** 文本值 */
  value?: string
  /** 所属 pin id */
  pinId: number
  /** 旋转角 */
  rotation: number
  /** 序号文本或描述文本 */
  type: AdsPinTextType
  /** 文本样式，见 {@link AdsTextStyle} */
  style?: AdsTextStyle
}

/**
 * `content.attributeTextGroups[].texts[]` 单项。
 */
export interface AdsSymbolAttributeTextGroupText {
  /** 文本图元 id */
  id: string
  /** 属性 code */
  code: number
  /** 属性名称 */
  name: string
  /** 文本框尺寸 `[w, h]` */
  size: [number, number]
  /** 隐藏类型 */
  hideType?: AdsHideType
  /** 文本样式，见 {@link AdsTextStyle} */
  style?: AdsTextStyle
  /** 边框样式 */
  borderStyle?: Record<string, string | number>
  /** 显示值 */
  value?: string
  /** 是否重排 */
  reflow?: boolean
  /** 是否组内 leading 文本 */
  leading?: boolean
}

/**
 * `content.attributeTextGroups[]` 单项（动态属性文本组）。
 */
export interface AdsSymbolAttributeTextGroup {
  /** leading 文本图元 id */
  leadingId: string
  /** 停靠方向，见 {@link AdsDockingId} */
  dockingId: AdsDockingId | number
  /** 旋转角 */
  rotation?: number
  /** 相对画布中心的偏移 */
  offset: [number, number]
  /** 组内文本列表 */
  texts: AdsSymbolAttributeTextGroupText[]
  /** 手动偏移 */
  manualOffset?: [number, number]
  /** 默认停靠 */
  defaultDockingId?: AdsDockingId | number
  /** 默认偏移 */
  defaultOffset?: [number, number]
  /** 默认垂直锚点：flex-start / center / flex-end */
  defaultAnchor?: string
  /** 默认水平对齐：left / center / right */
  defaultAlign?: string
  /** 显示位置 */
  displayPosition?: string
}

/**
 * 符号变体 `shapes` 解析后的对象。
 *
 * 保存符号时由 `stringifySymbol` 写出：
 * `JSON.stringify({ shapes: BaseShape.toJson()[] })`
 *
 * ADS 包内 `AdsPictureVariant.shapes` 即为该对象的 JSON 字符串。
 * 供符号编辑画布还原；与 `content`（放置用参数包）分工不同。
 */
export interface AdsSymbolVariantShapes {
  /**
   * 画布可编辑图元：几何 + `dynamicText` + `pin`（pin 内嵌 `indexText` / `descText`）。
   * 每项为对应 shape 的 `toJson()`；常见 `type` 见 {@link AdsSymbolShapeJson}。
   */
  shapes: AdsSymbolShapeJson[]
}

/**
 * `shapes.shapes[]` 单项（BaseShape.toJson 摘要）。
 * 字段随 `type` 变化；均至少含 `id`、`type`。
 */
export interface AdsSymbolShapeJson {
  /** 图元 id */
  id: string
  /**
   * 图元类型，见 {@link AdsShapeType}。
   * - 基元：`line` / `rect` / `polyline` / `polygon` / `path` / `circle` /
   *   `arc` / `ellipse` / `text` / `picture` / `dxf` 等
   * - `dynamicText`：属性动态文本
   * - `pin`：连接点（常含嵌套 `indexText` / `descText`）
   * - `group`：编组
   */
  type: AdsShapeType
  /** 隐藏类型 */
  hideType?: AdsHideType
  /**
   * 变换；旋转以 {@link AdsTransform.rotate} 为准（`BaseShape.fromJson` 读取）。
   */
  transform?: AdsTransform
  /**
   * 顶层旋转角（度）。与 `transform.rotate` 应对齐；
   * pin / 面板 props / 部分导出路径会写出本字段。
   */
  rotation?: number
  /**
   * SVG / 样式。
   * - 基元描边填充：{@link AdsGraphicAttrs}
   * - text/dynamicText：{@link AdsTextStyle}
   */
  attrs?: AdsTextStyle | AdsGraphicAttrs
  /** 位置（视类型为点或坐标对） */
  position?: [number, number] | Array<number | string>
  /** 尺寸（如 text 文本框） */
  size?: [number, number] | Array<number | string>
  /** 中心点（如 pin / circle） */
  center?: [number, number] | Array<number | string>
  /** 折线 / 多边形顶点等 */
  points?: unknown
  /** text：是否自动换行 */
  autoWrap?: boolean
  /** text/dynamicText：DXF 对齐 `{ h, v }` */
  dxfTextAlign?: { h: string; v: string }
  /** pin：连接点业务 id */
  pinId?: number
  /** pin：序号文本（嵌套 toJson） */
  indexText?: AdsSymbolShapeJson
  /** pin：描述文本（嵌套 toJson） */
  descText?: AdsSymbolShapeJson
  /** pin：序号相对偏移 */
  indexOffset?: [number, number]
  /** pin：描述相对偏移 */
  descOffset?: [number, number]
  /** pin：连接线宽 */
  linkWidth?: number
  /** pin：连接线颜色 */
  linkColor?: string
  /** dynamicText：属性绑定 */
  binding?: { code: number; name: string; [key: string]: unknown }
  /** dynamicText：是否组内 leading */
  leading?: boolean
  /** dynamicText：跟随的 leading 文本 id */
  follow?: string
  /** dynamicText：组内顺序 */
  sequence?: number
  /** dynamicText：停靠方向，见 {@link AdsDockingId} */
  leadingDirection?: AdsDockingId | number
  /** group：子图元 id 列表 */
  children?: string[]
  /** 允许其它按图元类型扩展的字段 */
  [key: string]: unknown
}

/**
 * 主图 / 原理图符号的单个变体。
 * 图形内容以字符串内嵌在 JSON 中，无外部附件；**不含** `graphicalPreview`。
 */
export interface AdsPictureVariant {
  /** 变体名称（无名称时导出侧会落成默认名，如 `'A'`） */
  name: string
  /**
   * 变体类型；产品侧常与 `name` 相同（如 `'A'`）。
   * 允许任意非空字符串；缺省表示未设置。
   */
  type?: string
  /** 表达类型，见 {@link AdsSymbolRepresentationType} */
  representationType?: AdsSymbolRepresentationType
  /**
   * 符号放置用参数包。
   * 物理形态为字符串：`JSON.stringify(AdsSymbolVariantContent)`。
   * 解析后字段见 {@link AdsSymbolVariantContent}
   *（`offset` / `symbol` / `pins` / `pinTexts` / `attributeTextGroups` 等）。
   */
  content?: string
  /**
   * 符号编辑画布图元。
   * 物理形态为字符串：`JSON.stringify(AdsSymbolVariantShapes)`。
   * 解析后字段见 {@link AdsSymbolVariantShapes}（`{ shapes: [...] }`）。
   */
  shapes?: string
  /** 变体说明 */
  description?: string
  /** 扩展字段 */
  extra?: unknown
}

/**
 * 布局图的单个变体。
 * 在 {@link AdsPictureVariant} 基础上增加图形预览。
 */
export interface AdsLayoutVariant extends AdsPictureVariant {
  /** 图形预览（序列化字符串） */
  graphicalPreview?: string
}

/**
 * CAD 符号类资源。
 * 在 `AdsResources` 中用于：
 * - `pictures`：主图
 * - `symbols`：原理图符号（非系统库；可含功能路径）
 *
 * 布局图见 {@link AdsLayout}。
 */
export interface AdsSymbol {
  /**
   * 包内稳定键；材料 `pictureRefKey` / `layoutRefKey` 指向此处
   *（主图落 `pictures`，布局落 `layouts`，原理图符号落 `symbols`，规则相同）。
   *
   * **生成规则**：`sym::{folderPath...}::{name}::{id}`
   * - 段之间用 `::` 拼接；各段 trim，空段丢弃
   * - `folderPath` 为自根到叶的文件夹名称，按路径顺序展开为多段
   * - `{name}` 为资源名称；`{id}` 为导出环境符号数字 id（保证同路径同名不冲突）
   * - 例：路径 `['电气','开关']`、名 `主图A`、id `123` → `sym::电气::开关::主图A::123`
   * - 导入按表达类型拆分时可能再派生：`{原refKey}::rep{10|11}`
   */
  refKey: string
  /** 资源名称 */
  name: string
  /** 资源描述 */
  description?: string
  /** 表达类型，见 {@link AdsSymbolRepresentationType} */
  representationType: AdsSymbolRepresentationType
  /**
   * 符号资源类型，见 {@link AdsSymbolResourceType}。
   * 固定为 `1`（主图 / 功能符号均同；靠 `representationType` 区分）。
   */
  type: AdsSymbolResourceType
  /**
   * 所在文件夹路径（自根到叶）。
   * 主图对应 `folderTrees.mainImage`。
   */
  folderPath: string[]
  /**
   * 功能路径（自根到叶）。
   * 功能型原理图符号导出时写入；与 `features[].featurePath` 对应。
   */
  featurePath?: string[]
  /**
   * 导出环境中的功能数字 id（辅助信息）。
   * 跨环境消费应以 `featurePath` 为主。
   */
  featureId?: number
  /** 连接点逻辑（序列化字符串） */
  connectionPointLogic?: string
  /**
   * 导出环境中的符号库 id（辅助信息）。
   * 跨环境消费应以 `symbolLibraryName` + 路径为主。
   */
  symbolLibraryId?: number
  /** 符号库名称 */
  symbolLibraryName?: string
  /** 变体列表（至少一个；无变体时导出侧会补默认项）；无 graphicalPreview */
  variants: AdsPictureVariant[]
}

/**
 * 布局图资源。
 * 字段同 {@link AdsSymbol}，变体为 {@link AdsLayoutVariant}（可含 `graphicalPreview`）。
 */
export interface AdsLayout extends Omit<AdsSymbol, 'variants'> {
  /**
   * 所在文件夹路径（自根到叶）。
   * 对应 `folderTrees.layout`。
   */
  folderPath: string[]
  /** 变体列表（至少一个；可含 graphicalPreview） */
  variants: AdsLayoutVariant[]
}

/**
 * 宏变体 `content` 解析后的画布对象（与页 content 同形）。
 *
 * 保存宏时写出：
 * `JSON.stringify({ graphs, wires, linkInfos, defs, extra? })`
 *
 * ADS 包内 `AdsMacroVariant.content` 即为该对象的 JSON 字符串；
 * 对接方应先 `JSON.parse` 再按本结构使用。
 */
export interface AdsMacroVariantContent {
  /**
   * 图元列表。每项为对应 shape 的 `toJson()` 结果。
   * `type` 取值见 {@link AdsShapeType}，常见：
   * - `'symbol'`：设备/符号 Graph（主要字段见 {@link AdsMacroGraphJson}）
   * - `'formTable'`：表格
   * - `'group'`：编组（含 `children` / `wires` 等 id 引用）
   * - `'text'`：普通静态文本
   * - `'dynamicText'`：属性文本（绑定属性 code，显示属性名/值）
   * - 基元：`line` / `rect` / `polyline` / `polygon` / `path` / `circle` 等
   *
   * **属性文本（两种落点，勿混用）**
   *
   * 1. 独立图元：`type === 'dynamicText'`，直接出现在本数组中。
   *    关键字段与符号编辑侧一致，见 {@link AdsSymbolShapeJson}：
   *    - `binding`：见 {@link AdsMacroAttributeTextBinding}；**宏仅接收**
   *      {@link ADS_MACRO_ATTRIBUTE_TEXT_CODES} 三者，其它 code 丢弃：
   *      - `22001` 部件编号[1]
   *      - `22002` 型号[1]
   *      - `22003` 订货号[1]
   *    - `leading` / `follow` / `sequence` / `leadingDirection`：组内主从与停靠
   *    - `attrs`：文本样式，见 {@link AdsTextStyle}
   *    - `position` / `size` / `rotation`（或 `transform.rotate`）
   *    宏导入时默认显示绑定属性名。
   *
   * 2. 符号放置参数包：`type === 'symbol'` 时，属性文本在
   *    `param.attributeTextGroups`（见 {@link AdsSymbolAttributeTextGroup}），
   *    与符号库变体 `content.attributeTextGroups` 同形；
   *    组内单项见 {@link AdsSymbolAttributeTextGroupText}（`code` / `name` / `value` /
   *    `style` / `leading` 等）。停靠方向见 {@link AdsDockingId}。
   *    宏侧组内 `code` 同样仅接收上述三个属性码。
   *
   * 属性**取值**不在文本图元上，而在同图元的 `attributeRecord`（code → value）
   * 及材料侧属性字典；文本仅负责绑定与版式。
   *
   * 其它 `type` 同样带 `id`、`type` 及各自几何/样式字段。
   */
  graphs: AdsMacroGraphJson[]
  /** 连线列表，见 {@link AdsMacroWireJson} */
  wires: AdsMacroWireJson[]
  /** 连接/跨页等链路信息，见 {@link AdsMacroLinkInfo} */
  linkInfos: AdsMacroLinkInfo[]
  /**
   * 符号 SVG 定义缓存，供预览/离屏使用。
   * `id` 一般为符号变体 id；`group` 为 SVG 标记字符串。
   */
  defs: AdsMacroDefJson[]
  /**
   * 可选扩展。有宏设计点时写出：
   * `{ designPointPosition: [x, y] }`
   */
  extra?: AdsMacroContentExtra
}

/** `content.extra`：宏设计点等 */
export interface AdsMacroContentExtra {
  /** 宏设计点中心坐标 `[x, y]` */
  designPointPosition?: [number | string, number | string]
  [key: string]: unknown
}

/**
 * `content.defs[]` 单项。
 */
export interface AdsMacroDefJson {
  /** 符号变体 id（或等价缓存键） */
  id: number
  /** SVG 标记 / group 字符串 */
  group: string
}

/**
 * `content.wires[]` 单项（Wire.toJson）。
 */
export interface AdsMacroWireJson {
  /** 连线 id */
  id: string
  /** 起点所属符号图元 id（`graphs` 中对应项的 id） */
  fromSymbol: string
  /** 终点所属符号图元 id */
  toSymbol: string
  /** 起点 pin id */
  fromPin: number
  /** 终点 pin id */
  toPin: number
  /** 关联的 linkInfo key 等 */
  linkInfos?: unknown
  /** 线型/颜色等样式 */
  styles?: Record<string, unknown>
}

/**
 * `content.linkInfos[]` 单项（连接链路描述）。
 */
export interface AdsMacroLinkInfo {
  /** 链路唯一键 */
  key?: string
  /** 源端连接数据 */
  source?: unknown
  /** 目标端连接数据 */
  target?: unknown
  /** CDP 图元 id 列表 */
  cdps?: string[]
  /** PDP 图元 id 列表 */
  pdps?: string[]
  /** 属性 */
  attrs?: unknown
  /** 用户覆盖前的属性 */
  coverAttrs?: unknown
  /** 覆盖样式 */
  coverStyles?: unknown
  /** 电缆等场景的合并属性 */
  mergeAttrs?: unknown
  /** 样式 */
  styles?: unknown
  /** 是否同端子 */
  isSameTerminal?: boolean
  /** 导线针脚索引 */
  wirePinIndex?: string
  /** 关联 wire id 列表 */
  wireIds: string[]
  /** 页 id（跨页场景） */
  pageId?: number
  /** 方向是否反转 */
  reverse?: boolean
  /** 电缆相关定位 */
  cabdlInfo?: { pageId: number; graphId: string }
  coverCabdlInfo?: { pageId: number; graphId: string }
  [key: string]: unknown
}

/**
 * 连接端数据（`fields.source` / `fields.target`）。
 * 在 GraphFields 标识字段基础上，附加对端图元与针脚定位信息。
 */
export interface AdsMacroLinkData extends AdsMacroGraphFields {
  /** 设备标识符:连接点名称 */
  name: string
  /** 对端图元 id */
  graphId: string
  /** 所在页 id */
  pageId?: number
  /** 功能连接点 id（端子场景可能是排号） */
  pinId: string
  /** 符号真实连接点 id（始终为 pin.pinId） */
  rawPinId?: string
  /** 连接点编码 */
  pinCode: string
  /** 是否外侧 */
  isOuter?: boolean
  /** 功能信息 */
  featureInfo?: unknown
  /** 属性记录 */
  attributeRecord?: Record<number, string>
  /** 导线针脚索引 */
  wirePinIndex?: string
  /** 关联链路列表 */
  linkInfoList?: AdsMacroLinkInfo[]
  /** 完整页名 */
  fullPageName?: string
}

/**
 * 图元 `fields`：设备标识、结构、功能分类、连接端等业务字段。
 * 对应运行时 `GraphFields`。
 */
export interface AdsMacroGraphFields {
  /** 标识字母 */
  markLetter?: string
  /** 标识计数器 */
  identifierCounter?: number
  /** 设备标识是否以 `-` 开头 */
  startsWithMinus?: boolean
  /** 标识前缀 */
  identifierPrefix?: string
  /** 子计数器 */
  identifierSubCounter?: string
  /**
   * @deprecated 弃用：以 attributeRecord 3001 为准；写 3001 时仍可能同步本字段
   */
  deviceIdentifier?: string
  /**
   * @deprecated 弃用：以 attributeRecord 3002 为准；写 3002 时仍可能同步本字段
   */
  fullDeviceIdentifier?: string
  /** 结构映射（结构类型 → 值） */
  structureMap?: Record<string, string>
  /** 关联参考目标页面 id */
  crossReferencePageId?: number
  /** 关联参考目标符号图元 id */
  crossReferenceSymbolId?: string
  /** 列（网格定位） */
  col?: string
  /** 行（网格定位） */
  row?: string
  /** 功能分类名 */
  featureCategoryName?: string
  /** 功能定义 */
  featureDefinition?: string
  /** 功能 id */
  featureId?: number
  /** 针脚类型 */
  pinType?: string
  /** 是否主功能 */
  mainFunction?: boolean
  /** 是否子部件（安装板布局上的组合/散放子件） */
  isSubParts?: boolean
  /** 连接源端 */
  source?: AdsMacroLinkData
  /** 连接目标端 */
  target?: AdsMacroLinkData
  /** 黑盒/PLC 等方向 */
  bpDirection?: AdsBpDirection
  /** 端子排名称 */
  terminalIdentifier?: string
}

/**
 * 宏属性文本仅接收的属性码：
 * - `22001` 部件编号[1]
 * - `22002` 型号[1]
 * - `22003` 订货号[1]
 *
 * 其它 code 在宏导入时丢弃（见 normalize 侧 `EA_DYNAMIC_TEXT_CODE_MAP`）。
 */
export const ADS_MACRO_ATTRIBUTE_TEXT_CODES = [22001, 22002, 22003] as const
export type AdsMacroAttributeTextCode =
  (typeof ADS_MACRO_ATTRIBUTE_TEXT_CODES)[number]

/** 宏属性文本 `binding`：code 与显示名一一对应 */
export type AdsMacroAttributeTextBinding =
  | { code: 22001; name: '部件编号[1]'; [key: string]: unknown }
  | { code: 22002; name: '型号[1]'; [key: string]: unknown }
  | { code: 22003; name: '订货号[1]'; [key: string]: unknown }

/** 宏内符号图元的 `symbolInfo` */
export interface AdsMacroGraphSymbolInfo {
  symbolId?: number
  symbolName?: string
  symbolNumber?: number
  symbolLibraryId?: number
  symbolLibraryName?: string
  variantId?: number
  variantName?: string
  /** 1 多线 / 2 总览 / 4 单线 / 9 图形 */
  representationType?: 1 | 2 | 4 | 9
  representationTypeName?: string
}

/**
 * 宏 symbol 图元 `param`（放置参数包摘要）。
 * 插头 / 查找方向常见于连接点（DCP/PCP）图元。
 */
export interface AdsMacroGraphParam {
  /**
   * 符号几何 SVG 标记字符串（group 导出）。
   * 不含 pin / 动态属性文本 DOM；空时为 `''`。
   */
  symbol?: string
  /** 连接点，见 {@link AdsSymbolPin} */
  pins?: AdsSymbolPin[]
  /** pin 序号 / 描述文本布局，见 {@link AdsSymbolPinText} */
  pinTexts?: AdsSymbolPinText[]
  /**
   * 属性文本组（符号放置用），见 {@link AdsSymbolAttributeTextGroup}。
   * 与 {@link AdsSymbolVariantContent.attributeTextGroups} 同形；
   * 组内文本绑定 `code`/`name`，取值来自图元 `attributeRecord`。
   */
  attributeTextGroups?: AdsSymbolAttributeTextGroup[]
  /** 插头代号（3301） */
  plugLocation?: string
  /** 插头代号自动（3316） */
  plugLocationAuto?: string
  /** 查找方向（3116） */
  placementDirection?: '向左查找' | '向上查找' | '不查找'
}

/**
 * `content.graphs[]` 中 `type === 'symbol'` 时的主要字段（Graph.toJson 摘要）。
 * 其它 `type` 的图元亦出现在同一数组中，字段随类型变化；均至少含 `id`、`type`。
 */
export interface AdsMacroGraphJson {
  /** 图元 id */
  id: string
  /**
   * 图元类型，见 {@link AdsShapeType}。
   * 符号为 `'symbol'`，表格为 `'formTable'`，另含各类基元。
   */
  type: AdsShapeType
  /** 符号参数包，见 {@link AdsMacroGraphParam} */
  param?: AdsMacroGraphParam
  /** 变换；旋转见 {@link AdsTransform.rotate} */
  transform?: AdsTransform
  /** 位置，常为字符串化的坐标对 */
  position?: Array<number | string>
  /** 符号基准点（相对定位原点的偏移） */
  offset?: Array<number | string>
  /** 旋转角（度）；与 `transform.rotate` 应对齐 */
  rotation?: number
  /** 关联物料列表 */
  partsList?: unknown
  /** 是否手动设置完整设备标识 */
  isManualSetFullId?: boolean
  /** 连接选项 */
  linkOptions?: unknown
  /** 连接点逻辑 */
  linkPointLogic?: unknown
  /** 功能信息 */
  featureInfo?: unknown
  /** 符号信息（库名、表达类型等），见 {@link AdsMacroGraphSymbolInfo} */
  symbolInfo?: AdsMacroGraphSymbolInfo
  /** 宏信息（若图元来自宏） */
  macroInfo?: unknown
  /** 子图 */
  subGraphs?: unknown
  /** 盒体图 */
  boxGraph?: unknown
  cabdlGraphId?: string
  showIdentifier?: boolean
  showPlugLocation?: boolean
  controlPoints?: unknown
  /** 属性记录：code → value */
  attributeRecord?: Record<string | number, unknown>
  layoutPartsIds?: unknown
  layoutSymbolScale?: number
  terminalName?: string
  /**
   * 图元业务字段包（设备标识、结构、功能、连接端等）。
   * 对应运行时 `Graph.fields` / `GraphFields`。
   */
  fields?: AdsMacroGraphFields
  cdpStyle?: unknown
  drawAsPoint?: boolean
  /**
   * 基元描边填充 / 文本样式（与符号 `shapes[].attrs` 同槽）。
   * - 基元：{@link AdsGraphicAttrs}
   * - text/dynamicText：{@link AdsTextStyle}
   */
  attrs?: AdsTextStyle | AdsGraphicAttrs
  /**
   * `dynamicText`：属性绑定。
   * 宏**仅接收** {@link ADS_MACRO_ATTRIBUTE_TEXT_CODES}：
   * `22001` 部件编号[1] / `22002` 型号[1] / `22003` 订货号[1]。
   */
  binding?: AdsMacroAttributeTextBinding
  /** SVG 节点属性快照（符号 Graph，非基元描边槽） */
  shapeAttr?: Record<string, unknown>
  contactImage?: unknown
  contactImageMode?: unknown
  /**
   * group 类型：子图元 id 列表。
   */
  children?: string[]
  /**
   * group 类型：组内 wire id 列表。
   */
  wires?: string[]
  /** 允许其它按图元类型扩展的字段 */
  [key: string]: unknown
}

/**
 * 宏的单个变体。
 */
export interface AdsMacroVariant {
  /** 变体名称 */
  name: string
  /** 变体类型 */
  type?: string
  /** 表达类型，见 {@link AdsMacroRepresentationType} */
  representationType?: AdsMacroRepresentationType
  /**
   * 宏画布内容。
   * 物理形态为字符串：`JSON.stringify(AdsMacroVariantContent)`。
   * 解析后字段见 {@link AdsMacroVariantContent}（`graphs` / `wires` / `linkInfos` / `defs` / `extra`）。
   */
  content?: string
  /** 图形预览 */
  graphicalPreview?: string
  /** 变体说明 */
  description?: string
  /**
   * 变体顶层扩展（与 `content` 内的 `extra` 不同；导出时常同步设计点等信息）。
   */
  extra?: unknown
  /** 左比例（窗口宏等） */
  ratioLeft?: number
  /** 右比例 */
  ratioRight?: number
  /** 导出环境图框 id（辅助信息） */
  frameId?: number
  /** 图框名称 */
  frameName?: string
}

/**
 * 宏资源（窗口宏 / 符号宏 / 页宏）。
 */
export interface AdsMacro {
  /**
   * 包内稳定键；材料通过 `macroRefKey` 引用。
   *
   * **生成规则**：`macro::{folderPath...}::{name}::{id}`
   * - 段之间用 `::` 拼接；各段 trim，空段丢弃
   * - `folderPath` 为自根到叶的宏文件夹名称，按路径顺序展开为多段
   * - `{name}` 为宏名称；`{id}` 为导出环境宏数字 id
   * - 例：路径 `['电气','宏']`、名 `宏B`、id `456` → `macro::电气::宏::宏B::456`
   */
  refKey: string
  /** 宏名称 */
  name: string
  /** 宏描述 */
  description?: string
  /**
   * 宏类别，见 {@link AdsMacroCategory}：
   * - `WINDOW_MACRO` 窗口宏
   * - `SYMBOL_MACRO` 符号宏
   * - `PAGE_MACRO` 页宏
   */
  category: AdsMacroCategory
  /** 所在宏文件夹路径（对应 `folderTrees.macro`） */
  folderPath: string[]
  /** 是否按页比例缩放 */
  toPageScale?: boolean
  /** 变体列表 */
  variants: AdsMacroVariant[]
}

/**
 * 功能（Feature）摘要。
 * 导出不携带完整功能树，只写路径列表。
 */
export interface AdsFeature {
  /** 包内稳定键 */
  refKey: string
  /** 功能名称（通常为路径叶节点名） */
  name: string
  /** 功能路径（自根到叶） */
  featurePath: string[]
}

/**
 * 部件组子件 / 附件在 `otherAttributes` 中的持久化项。
 * `clientId`：前端生成的稳定短键；`id` + `materialNo`：已选中的私库部件。
 */
export interface AdsComponentGroupItem {
  /** 私库部件 id；占位行在选部件前可省略；允许与别行重复 */
  id?: number
  /** 行级唯一键（短随机串），每条记录都应持久化 */
  clientId?: string
  /** 物料号 */
  materialNo: string
}

/**
 * `otherAttributes.features[]` 单项（部件连接功能行）。
 *
 * 字段对齐功能模板网格（`parts-feature-grid`）的行数据。
 * 包内不写 `featureId` / `symbolId` / `symbolLibraryId`。
 * 材料有宏时，导入用 `parseMacroFeatures` 从已导入宏生成 `features`；
 * 无宏时按符号库名 + 符号名查系统符号（无符号时按功能定义名查功能树）补全 id 与功能属性。
 * 端子层、通道代号、电缆连接列在包内用小驼峰；导入时再映射为网格字段。
 */
export interface AdsMaterialFeatureItem {
  /** 行序号（网格行 id） */
  id?: number
  /** 功能定义 */
  featureDefinition?: string
  /** 符号名称 */
  symbolName?: string
  /** 符号库名称 */
  symbolLibraryName?: string
  /** 连接点代号 */
  linkPointIndex?: string | null
  /** 连接点描述 */
  linkPointDesc?: string
  /** 插头代号 */
  plugLocationAuto?: string
  /** 功能安全状态 */
  featureSafety?: string
  /** 本质安全 */
  intrinsicallySafety?: string
  /** 功能描述 */
  featureDesc?: string
  /** 是否主功能 */
  isMainFunction?: boolean
  /** 变量名 */
  variantName?: string
  /** 变量描述 */
  variantDescription?: string
  /** 端子层 */
  terminalLevel?: string
  /** 通道代号 */
  channelCode?: string
  /** 连接颜色/编号 */
  cableColor?: string
  /** 连接：截面积/直径 */
  cabDiameter?: string
  /** 连接：截面积/直径单位 */
  cabUnit?: string
  /** 屏蔽自 */
  shieldedFrom?: string
  /** 电位类型 */
  potentialType?: string
}

/**
 * 材料 `otherAttributes.attributes` 中会映射为产品属性码的字段（EA 导出 camelCase）。
 * 导入映射见 `normalizeEaPartAttributes`（`EA_PART_ATTR_FIELD_TO_CODE`）。
 * boolean（如 `externalPlacement`）导入后转为字符串「是」/「否」。
 */
export interface AdsMaterialAttributes {
  /** 宽度（mm） */
  width?: number
  /** 深度（mm） */
  depth?: number
  /** 高度（mm） */
  height?: number
  /** 需占面积（mm²）；无值时导入按宽×高计算 */
  spaceRequirement?: number
  /** 重量（kg） */
  weight?: number
  /** 外部放置 */
  externalPlacement?: boolean
  /** 夹持高度 */
  clipOnHeight?: number
  /** 安装深度 */
  mountingDepth?: number
  /** 中点偏移量 */
  centerOffset?: number
  /** 安装面 */
  mountingSurface?: string
  /** 纹理（文件名） */
  texture?: string
  /** 左侧安装间隙宽度 */
  leftClearanceWidth?: number
  /** 右侧安装间隙宽度 */
  rightClearanceWidth?: number
  /** 上方安装间隙高度 */
  topClearanceHeight?: number
  /** 下方安装间隙高度 */
  bottomClearanceHeight?: number
  /** 后方安装间隙深度 */
  rearClearanceDepth?: number
  /** 前方安装间隙深度 */
  frontClearanceDepth?: number
  [key: string]: unknown
}

/**
 * 材料 `otherAttributes` 解析后的对象。
 *
 * 物理形态为字符串：`JSON.stringify(AdsMaterialOtherAttributes)`。
 * ADS 包内 `AdsMaterial.otherAttributes` 即为该对象的 JSON 字符串；
 * 对接方应先 `JSON.parse` 再按本结构使用。
 *
 * `features` 为功能模板行。材料有宏时由已导入宏生成；无宏时映射小驼峰列并补全系统 id。
 */
export interface AdsMaterialOtherAttributes {
  /**
   * 部件属性字典，见 {@link AdsMaterialAttributes}。
   * EA 包内多为 camelCase；导入后机械尺寸等字段映射为产品属性码。
   */
  attributes?: AdsMaterialAttributes
  /**
   * 部件功能 / 连接功能列表，见 {@link AdsMaterialFeatureItem}。
   * 关联的功能摘要亦出现在 `resources.features`；非系统库符号可出现在 `resources.symbols`。
   */
  features?: AdsMaterialFeatureItem[]
  /** 部件组子件列表，见 {@link AdsComponentGroupItem} */
  componentGroupItems?: AdsComponentGroupItem[]
  /** 附件列表，结构同部件组子件 */
  accessoryItems?: AdsComponentGroupItem[]
  /** 分散放置部件（2D 布局导航） */
  scatterPlaceParts?: boolean
  /** 分散统计部件（箱柜设备清单、设备列表、部件汇总表等） */
  scatterCountParts?: boolean
  /** 允许其它业务扩展字段 */
  [key: string]: unknown
}

/**
 * 材料（物料）条目。
 *
 * - 通过 `*RefKey` 指向 `resources` 内资源；通过 `*Name` 冗余写出品牌/系列名称。
 * - 导出时剥离环境 id 字段（如 `id` / `pictureId` / `categoryId` 等），改为路径与 refKey。
 * - 允许透传其余业务字段（索引签名）。
 */
export interface AdsMaterial {
  /** 包内材料稳定键（必填），勿与物料号混淆 */
  refKey: string
  /** 物料号 */
  materialNo?: string
  /** 名称 */
  name?: string
  /** 名称 2 */
  name2?: string
  /** 名称 3 */
  name3?: string
  /** 订货号 */
  orderNo?: string
  /** 型号 */
  model?: string
  /** 描述 */
  description?: string
  /** 规格 */
  specification?: string
  /**
   * 物料分类路径（自根到叶，必填语义上应有值）。
   * 对应 `resources.categoryTree`。
   */
  categoryPath: string[]
  /**
   * 材料关联的品牌包内键，指向 `resources.brands[].refKey`。
   *
   * **作用**：在包内把材料与品牌实体关联起来；对端按此键定位品牌后再匹配/创建本地品牌。
   *
   * **规则（纯名称拼接，不用环境 id）**：`brand::{brandName}`；
   * 无 `brandName` 时不写。须与 `resources.brands` 对应项的 `refKey` / `name` 一致。
   */
  brandRefKey?: string
  /**
   * 材料关联的系列包内键，指向所属品牌下 `series[].refKey`。
   *
   * **作用**：在包内把材料与「某品牌下的系列」关联起来；
   * 对端先凭 `brandRefKey` 找到品牌，再凭本键定位系列并匹配/创建。
   *
   * **规则（纯名称拼接，不用环境 id）**：`series::brand::{brandName}::{seriesName}`
   *（即 `series::{brandRefKey}::{seriesName}`）；
   * 仅当品牌名与系列名都存在时写出。例：`series::brand::Siemens::3RT`。
   */
  seriesRefKey?: string
  /** 品牌名称（拼 `brandRefKey` 用；亦供展示/名称匹配） */
  brandName?: string
  /** 品牌缩写（冗余） */
  brandAbbreviation?: string
  /** 品牌全称（冗余） */
  brandFullName?: string
  /** 系列名称（拼 `seriesRefKey` 用；亦供展示/名称匹配） */
  seriesName?: string
  /**
   * 指向 `resources.pictures[].refKey`（主图）。
   *
   * **规则**：直接等于目标主图资源的 `refKey`，材料侧不再另拼。
   * 资源侧生成规则见 {@link AdsSymbol.refKey}：`sym::{folderPath...}::{name}::{id}`。
   * 无主图时不写。
   */
  pictureRefKey?: string
  /**
   * 指向 `resources.layouts[].refKey`（布局）。
   *
   * **规则**：直接等于目标布局资源的 `refKey`，材料侧不再另拼。
   * 资源侧生成规则同 {@link AdsSymbol.refKey}：`sym::{folderPath...}::{name}::{id}`。
   * 无布局时不写。
   */
  layoutRefKey?: string
  /**
   * 指向 `resources.macros[].refKey`（宏）。
   *
   * **规则**：直接等于目标宏资源的 `refKey`，材料侧不再另拼。
   * 资源侧生成规则见 {@link AdsMacro.refKey}：`macro::{folderPath...}::{name}::{id}`。
   * 无宏时不写。
   */
  macroRefKey?: string
  /**
   * 指向 `resources.deviceModels[].refKey`（器件模型）。
   *
   * **规则**：直接等于目标器件模型资源的 `refKey`，材料侧不再另拼。
   * 资源侧生成规则：`dm::{folderPath...}::{name}`。
   * 无器件模型时不写。勿写入环境 `deviceModelId`。
   */
  deviceModelRefKey?: string
  /**
   * 其它属性。
   * 物理形态为字符串：`JSON.stringify(AdsMaterialOtherAttributes)`。
   * 解析后字段见 {@link AdsMaterialOtherAttributes}
   *（`attributes` / `features` / `componentGroupItems` / `accessoryItems` 等）。
   * 材料有宏时 `features` 从已导入宏生成；无宏时映射小驼峰列并按系统符号 / 功能定义补全 id。
   */
  otherAttributes?: string
  /** 是否组件组 */
  componentGroup?: boolean
  /** 是否附件 */
  accessory?: boolean
  /** 单位 */
  unit?: string
  /** 物料类型 id（产品字典） */
  materialTypeId?: string
  /** MRP 类型 id */
  mrpTypeId?: string
  /** 供料类型 id */
  feedingTypeId?: string
  /** 状态 id */
  stateId?: string
  /**
   * 物料来源 id。
   * 当前私有库导出固定为 {@link ADS_MATERIAL_SOURCE_ID}（`'2'`）。
   */
  materialSourceId?: AdsMaterialSourceId
  /** 其余透传的业务字段（如 `categoryName` 等） */
  [key: string]: unknown
}

/**
 * 器件模型资源（网格 + 可选源文件，二进制以 base64 内嵌）。
 *
 * 材料通过 {@link AdsMaterial.deviceModelRefKey} 指向本项 `refKey`。
 * 所在目录对应 `resources.folderTrees.deviceModel`。
 *
 * **去重**：导入时按「目标文件夹路径（`folderPath`）+ `name`」与目标库同目录已有模型比对；
 * 同目录同名视为冲突，需选择忽略或覆盖。
 */
export interface AdsDeviceModel {
  /**
   * 包内稳定键。
   * **规则**：`dm::{folderPath...}::{name}`（路径段与名称用 `::` 连接）。
   */
  refKey: string
  /** 器件模型名称 */
  name: string
  /**
   * 所在文件夹路径（自根到叶）。
   * 对应 `folderTrees.deviceModel`。
   */
  folderPath: string[]
  /** 模型属性 JSON 字符串（与环境 `DeviceModelDTO.attributes` 同形） */
  attributes?: string
  /** 模型预览（常见为 PNG data URL / 预览串） */
  modelPreview?: string
  /** 当前网格文件名（如 `xxx.glb`） */
  fileName: string
  /** 当前网格文件内容（base64，无 data URL 前缀） */
  fileData: string
  /**
   * 源文件名。
   * 仅当存在独立源文件且与当前网格 `fileId` 不同时写出。
   */
  sourceFileName?: string
  /** 源文件内容（base64）；与 `sourceFileName` 成对出现 */
  sourceFileData?: string
}

/**
 * 包内共享资源区。
 * 材料通过 refKey / 路径引用此处实体；无独立二进制附件目录。
 * 器件模型网格 / 源文件以内嵌 base64 落在 `deviceModels[]`，不另建附件目录。
 */
export interface AdsResources {
  /**
   * 物料分类树（按本次导出材料用到的分类路径裁剪）。
   * 节点可带 `meta.featureTemplateType`。
   */
  categoryTree: AdsTreeNode[]
  /**
   * 各资源库的文件夹树（仅结构，按本次导出用到的路径裁剪）。
   * 资源本体在 `macros` / `pictures` / `layouts` / `deviceModels` 等数组中，通过各自 `folderPath` 挂接。
   */
  folderTrees: {
    /** 宏文件夹树 */
    macro: AdsTreeNode[]
    /** 主图文件夹树 */
    mainImage: AdsTreeNode[]
    /** 布局文件夹树 */
    layout: AdsTreeNode[]
    /** 器件模型文件夹树 */
    deviceModel: AdsTreeNode[]
  }
  /** 品牌列表（系列嵌套在品牌下） */
  brands: AdsBrand[]
  /**
   * 宏资源列表。
   *
   * **去重**：导入时按「目标文件夹路径（`folderPath`）+ `name`」与平台同目录已有宏比对；
   * 同目录同名视为冲突，需选择忽略或覆盖（不能按包内 `refKey` 直接对齐环境 id）。
   * 包内条目以 `refKey` 唯一。
   */
  macros: AdsMacro[]
  /**
   * 主图资源列表（变体无 graphicalPreview）。
   *
   * **去重**：导入时按「目标文件夹路径（`folderPath`）+ `name`」与平台同目录已有主图比对
   *（匹配名无扩展名时会按嵌入图 mime 补后缀，默认 `.png`）；
   * 同目录同名视为冲突，需选择忽略或覆盖（不能按包内 `refKey` 直接对齐环境 id）。
   * 包内条目以 `refKey` 唯一。
   */
  pictures: AdsSymbol[]
  /**
   * 布局图资源列表（变体可含 graphicalPreview）。
   *
   * **去重**：导入时按「目标文件夹路径（`folderPath`）+ `name`」与平台同目录已有布局比对；
   * 同目录同名视为冲突，需选择忽略或覆盖（不能按包内 `refKey` 直接对齐环境 id）。
   * 包内条目以 `refKey` 唯一。
   */
  layouts: AdsLayout[]
  /** 功能摘要列表 */
  features: AdsFeature[]
  /**
   * 原理图符号列表。
   * 当前导出：**不包含系统库符号**；功能型符号可带 `featurePath` / `symbolLibraryName`。
   */
  symbols: AdsSymbol[]
  /**
   * 器件模型资源列表（网格 / 源文件 base64 内嵌）。
   *
   * **去重**：导入时按「目标文件夹路径（`folderPath`）+ `name`」与目标库同目录已有模型比对；
   * 同目录同名视为冲突，需选择忽略或覆盖。
   * 包内条目以 `refKey` 唯一；材料侧用 `deviceModelRefKey` 引用。
   */
  deviceModels: AdsDeviceModel[]
}

/**
 * ADS 包根对象（新导出写出的 JSON 根）。
 *
 * 导出固定写出：
 * - `format: 'ea-part-ads'`
 * - `version: '1.0'`
 * - `exportedAt`: ISO 8601
 * - `materials` + 完整 `resources`（含 `folderTrees.deviceModel` 与 `deviceModels`）
 */
export interface AdsPackage {
  /** 格式标识，固定为 `ADS_FORMAT`（`'ea-part-ads'`） */
  format: typeof ADS_FORMAT
  /** schema 版本，当前为 `'1.0'` */
  version: AdsVersion
  /** 导出时间（ISO 8601，如 `2026-01-01T00:00:00.000Z`） */
  exportedAt: string
  /** 材料列表 */
  materials: AdsMaterial[]
  /** 关联资源（树、品牌、符号、宏、器件模型等） */
  resources: AdsResources
}
