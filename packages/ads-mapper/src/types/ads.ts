/**
 * ADS 类型出口。
 *
 * `ads-schema.ts` 是 `edz-ads/schema/ea-part-structure.types.ts`（1416 行）的**逐字副本**，
 * 为唯一权威来源；本文件只做两件事：
 *
 * 1. 原样 re-export，保证 mapper 与平台 schema 不漂移；
 * 2. 补充 **EA 精简图元格式**（`EaShape`）—— 平台导入器实际接受、但 schema 未描述的形状。
 *
 * ## EA 精简格式（取证自 eleace 前端 bundle）
 *
 * 导入器 `normalizeEaShapes`（`iX`）判定：`typeof shape.svg === 'string'` 即为 EA 精简项。
 * 同一 `shapes[]` 内**不可混用**精简格式与产品格式（混用直接 throw）。
 * 精简项经 `Vde` 升格为产品格式，坐标一律 **mm → px（×5）**：
 *
 * | 类型 | 必需 SVG 属性 | 可选 shape 字段 |
 * |------|---------------|-----------------|
 * | line | x1 y1 x2 y2 | — |
 * | rect | width height（x/y 缺省 0） | — |
 * | polyline / polygon | points（≥2 点） | — |
 * | path | d | — |
 * | circle | cx cy r | — |
 * | ellipse | cx cy rx ry | — |
 * | arc | path 的 d 含 A 段 | center / radius / startAngle / endAngle / showRadius |
 * | text | 标签内文本 + transform 或 x/y | — |
 * | picture | width height + href（data:image 或 preview-file/{uuid}） | position（必需）/ size / uuid |
 * | pin | circle 的 cx/cy 或 transform | pinId（必需 >0）/ position / index / desc / indexOffset / descOffset |
 * | dynamicText | — | binding.code ∈ {22001,22002,22003}，否则丢弃 |
 *
 * `content.symbol`（SVG group 串）与 `content.offset` / `pins[].offset` /
 * `pinTexts[].offset` 同样按 mm 写入，导入器 `aX` 统一 ×5 并给 symbol 包一层
 * `<g data-ea-mm-scaled="1" transform="scale(5)">`。
 *
 * **结论：mapper 全程以 mm 输出，不做任何 px 换算。**
 */

export * from './ads-schema.js'

import type { AdsGraphicAttrs, AdsHideType, AdsShapeType, AdsTextStyle, AdsTransform } from './ads-schema.js'

/** mm → px 换算系数（平台 `Fx` / `ey`，取证值 5） */
export const EA_MM_TO_PX = 5

/** 字号 mm → px（平台 `VC = Fx * 1.5 * mm`） */
export const EA_FONT_MM_TO_PX = 7.5

/** EA 精简图元：几何以 SVG 字符串承载，坐标 mm */
export interface EaShape {
  id: string
  /** 缺省时按 SVG 根标签推断 */
  type?: EaShapeType
  /** 单根 SVG 元素标记，属性值 mm */
  svg: string
  hideType?: AdsHideType
  transform?: AdsTransform
  /** picture / pin / dynamicText 的位置（mm） */
  position?: [number, number]
  /** picture / text 的尺寸（mm） */
  size?: [number, number]
  /** picture：data:image URL 或已上传 uuid */
  uuid?: string
  /** pin：连接点业务 id，必须 > 0 */
  pinId?: number
  index?: string | number
  desc?: string
  indexOffset?: [number, number]
  descOffset?: [number, number]
  indexText?: Record<string, unknown>
  descText?: Record<string, unknown>
  linkWidth?: number
  linkColor?: string
  /** arc */
  center?: [number, number]
  radius?: number
  startAngle?: number
  endAngle?: number
  showRadius?: boolean
  /** dynamicText */
  binding?: { code: number; name: string }
  leading?: boolean
  follow?: string
  sequence?: number
  leadingDirection?: string | number
  /** text / dynamicText 样式 */
  attrs?: AdsTextStyle | AdsGraphicAttrs
  style?: AdsTextStyle
  text?: string
  value?: string
  autoWrap?: boolean
  rotation?: number
  [key: string]: unknown
}

/** EA 精简格式支持的图元类型（平台 `xKe` 白名单，取证逐字） */
export const EA_SHAPE_TYPES = [
  'line',
  'rect',
  'polyline',
  'polygon',
  'path',
  'circle',
  'arc',
  'pin',
  'ellipse',
  'text',
  'baseText',
  'dynamicText',
  'picture',
  'placeholder',
] as const
export type EaShapeType = (typeof EA_SHAPE_TYPES)[number]

/** `shapes` 字符串解析后的对象：要么全 EA 精简，要么全产品格式 */
export interface EaShapesPayload {
  shapes: EaShape[]
}

/** 平台默认描边（`CKe`，stroke-width 已按 px 写出） */
export const EA_DEFAULT_STROKE: AdsGraphicAttrs = {
  stroke: '#0000ff',
  'stroke-width': 1.25,
  'stroke-dasharray': 'none',
  'stroke-linecap': 'round',
  fill: 'none',
}

/** 平台默认变换（`wT`） */
export const EA_IDENTITY_TRANSFORM: AdsTransform = {
  scaleX: 1,
  scaleY: 1,
  shear: 0,
  rotate: 0,
  translateX: 0,
  translateY: 0,
  originX: 0,
  originY: 0,
  a: 1,
  b: 0,
  c: 0,
  d: 1,
  e: 0,
  f: 0,
}

/** 宏动态文本仅接收的三个属性码（`SKe`） */
export const EA_MACRO_TEXT_BINDINGS: Record<number, { code: number; name: string }> = {
  22001: { code: 3401, name: '部件编号[1]' },
  22002: { code: 3406, name: '型号[1]' },
  22003: { code: 3411, name: '订货号[1]' },
}

/** camelCase 部件属性 → 产品属性码（`wHe`，取证逐字） */
export const EA_PART_ATTR_FIELD_TO_CODE: Record<string, string> = {
  width: '6101',
  depth: '6102',
  height: '6103',
  spaceRequirement: '6104',
  weight: '6105',
  externalPlacement: '6106',
  clipOnHeight: '6107',
  mountingDepth: '6108',
  centerOffset: '6109',
  mountingSurface: '6110',
  texture: '6111',
  leftClearanceWidth: '6112',
  rightClearanceWidth: '6113',
  topClearanceHeight: '6115',
  bottomClearanceHeight: '6116',
  rearClearanceDepth: '6117',
  frontClearanceDepth: '6118',
}

/** 功能行 camelCase → 网格属性码（`VHe`） */
export const EA_FEATURE_FIELD_TO_CODE: Record<string, string> = {
  terminalLevel: '3107',
  cableColor: '3205',
  cabDiameter: '3206',
  cabUnit: '3207',
  channelCode: '3308',
}

/** 材料侧注入的资源名属性码（`$He` / `OHe` / `jHe`） */
export const EA_RESOURCE_NAME_CODES = {
  mainImage: '6303',
  macro: '6304',
  layout: '6305',
} as const

/** 判定是否 EA 精简项（平台 `OP`） */
export function isEaShape(shape: unknown): shape is EaShape {
  return !!shape && typeof shape === 'object' && typeof (shape as EaShape).svg === 'string'
}

/** 产品格式图元（非 EA 精简）判定：带 transform 对象（平台 `oX`） */
export function isProductShape(shape: unknown): boolean {
  if (isEaShape(shape)) return false
  const t = (shape as { transform?: unknown } | null)?.transform
  return t != null && typeof t === 'object' && !Array.isArray(t)
}

/** 形状类型是否属于符号画布白名单 */
export function isKnownShapeType(type: string): type is AdsShapeType {
  return (EA_SHAPE_TYPES as readonly string[]).includes(type)
}
