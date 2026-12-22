/**
 * 变体 `content` / `shapes` 构造 —— 全程 **mm**，导入器自动 ×5 换算 px。
 *
 * ## 取证要点（`eleace_index.js`）
 *
 * - `iX(shapes)`：`JSON.parse` → `{shapes:[...]}`；若**每项**都有字符串 `svg`
 *   （`OP`）则逐项 `Vde` 升格为产品图元；若一项都没有则原样返回；
 *   **混用直接 throw**。→ 本模块只产 EA 精简项，绝不混产品格式。
 * - `aX(content)`：`content.symbol` 走 `QKe`（包 `<g data-ea-mm-scaled="1"
 *   transform="scale(5)">`）；`content.offset` / `pins[].offset` /
 *   `pinTexts[].offset` 全部 ×5。→ 我们写 mm，不写 px。
 * - `tHe('SYMBOL')` = `[5*224, 5*160]` px = **224×160 mm** 画布；
 *   其余 `[5*420, 5*297]` = **420×297 mm**（A3）。
 * - `content.offset` 语义：图形包围盒左上相对**画布中心**的偏移。
 *   居中放置时 `offset = [-w/2, -h/2]`（mm）。
 * - `_de(uuid)` 主图固定 `offset:[-395,-400]` px、图 800×800 px。
 *   主图走 `asMainImage` 分支：导入器扫 `data:image` 上传后**整体重写**
 *   content/shapes/graphicalPreview，故主图 content 只需带 data URL 即可。
 *
 * ## EA 精简 shape 契约（必需 SVG 属性）
 *
 * | type | 必需 | 备注 |
 * |------|------|------|
 * | line | x1 y1 x2 y2 | |
 * | rect | width height | x/y 缺省 0 |
 * | circle | cx cy r | |
 * | ellipse | cx cy rx ry | |
 * | polyline/polygon | points | ≥2 点、偶数个、全有限 |
 * | path | d | |
 * | text | 标签内文本 | 空文本返回 null 被丢弃；位置取 transform translate 或 x/y |
 * | pin | 中心点 | `pinId ?? index` 必须 Number 且 >0，否则 throw |
 * | picture | position + href | `position[1] -= height`（y 翻转） |
 * | placeholder | 空 `<g></g>` | 非空 throw |
 */

import type {
  AdsPictureVariant,
  AdsSymbolPin,
  AdsSymbolPinText,
  AdsSymbolVariantContent,
  AdsSymbolVariantShapes,
} from './types/ads.js'
import type { EaShape } from './types/ads.js'
import { EA_IDENTITY_TRANSFORM } from './types/ads.js'
import { devicePins } from './ema-window.js'
import { escapeXml, shapesToSvgGroup, symbolToEaShapes, prim2dBounds } from './geometry.js'
import { prim2dToProductShapes, productShapesToSvgGroup } from './product-shapes.js'
import type { EplanVariant, Model2d, Prim2d, UserSymbol } from './types/intermediate.js'

/** 原理图符号画布 mm（`tHe('SYMBOL')` / 5） */
export const SYMBOL_CANVAS_MM: [number, number] = [224, 160]
/** 布局/主图画布 mm（A3，`tHe(...)` / 5） */
export const PAGE_CANVAS_MM: [number, number] = [420, 297]

/** 把 EA 精简 shapes 序列化为 `variant.shapes` 字符串 */
export function shapesPayload(shapes: EaShape[]): string {
  const payload: AdsSymbolVariantShapes = { shapes: shapes as never }
  return JSON.stringify(payload)
}

/** 把 content 对象序列化为 `variant.content` 字符串（mm） */
export function contentPayload(content: AdsSymbolVariantContent): string {
  return JSON.stringify(content)
}

/**
 * 连接点 → EA 精简 pin shape。
 *
 * `ZKe` 要求 `pinId ?? index` 为 Number 且 >0；中心点优先取 `position`。
 * `indexOffset` / `descOffset` **单位是 px**（`wl` 再 ×5），故这里给 px 值：
 * 缺省 `[5,-5]` / `[5,-15]`（平台默认）。
 */
export function pinShape(
  id: string,
  pinId: number,
  xMm: number,
  yMm: number,
  index: string,
  desc: string,
): EaShape {
  return {
    id,
    type: 'pin',
    // 中心点由 position 提供（XKe 首选），svg 用 circle 便于人读
    svg: `<circle cx="${round(xMm)}" cy="${round(yMm)}" r="0.5" stroke="#0000ff" stroke-width="0.25" fill="none"/>`,
    position: [xMm, yMm],
    pinId,
    index,
    desc,
    indexOffset: [5, -5],
    descOffset: [5, -15],
  }
}

function round(v: number): string {
  return Number.isFinite(v) ? String(Number(v.toFixed(6))) : '0'
}

/**
 * `content.pins[]`（放置用摘要，mm）。
 *
 * `type` 缺省 `none`（EDZ 无源/目标语义）；`direction` 由旋转推导，
 * 无旋转信息时留空串（平台允许 `''`）。
 */
export function contentPin(
  pinId: number,
  xMm: number,
  yMm: number,
  index: string,
  desc: string,
  centerMm: [number, number],
): AdsSymbolPin {
  return {
    id: pinId,
    type: 'none',
    index,
    desc,
    rotation: 0,
    direction: '',
    offset: [xMm - centerMm[0], yMm - centerMm[1]],
  }
}

/** pin 旁文本布局（mm）。与 `pinShape` 的 offset 语义一致但单位为 mm。 */
export function pinTexts(
  pins: Array<{ id: string; pinId: number; x: number; y: number; index: string; desc: string }>,
  centerMm: [number, number],
): AdsSymbolPinText[] {
  const out: AdsSymbolPinText[] = []
  for (const p of pins) {
    // indexOffset [5,-5]px = [1,-1]mm；descOffset [5,-15]px = [1,-3]mm
    out.push({
      id: `${p.id}_index`,
      offset: [p.x + 1 - centerMm[0], p.y - 1 - centerMm[1]],
      size: [Math.max(2, String(p.index).length * 1.6), 3.24],
      pinId: p.pinId,
      rotation: 0,
      type: 'index',
      value: p.index,
    })
    out.push({
      id: `${p.id}_desc`,
      offset: [p.x + 1 - centerMm[0], p.y - 3 - centerMm[1]],
      size: [14, 2.34],
      pinId: p.pinId,
      rotation: 0,
      type: 'desc',
      value: p.desc,
    })
  }
  return out
}

export interface SymbolVariantResult {
  variant: AdsPictureVariant
  /** 包围盒 mm（用于诊断） */
  width: number
  height: number
  /** 连接点数 */
  pinCount: number
  renderedPrimCount?: number
}

/**
 * OpenECraft 符号变体 → ADS 变体（原理图符号 / 布局）。
 *
 * 坐标处理：`symbolToEaShapes` 统一 y 方向并平移到非负象限（保 4 mm 网格，不缩放），
 * 默认居中。无端子窗口图的独立副本按源参考点定位，允许参考点在图形外。
 *
 * @param repType `'1'` 原理图符号 / `'10'` 布局
 */
export function symbolVariant(
  v: EplanVariant,
  name: string,
  repType: '1' | '10',
  idPrefix: string,
  options?: { useEmaOrigin?: boolean; pinData?: Map<number, { desc?: string; transfer?: string[] }> },
): SymbolVariantResult | null {
  const symbol: UserSymbol | undefined = v.symbol
  if (!symbol?.prims?.length) return null
  // Match the window bounds, including labels outside the frame.
  const geo = symbolToEaShapes(symbol, { prefix: `${idPrefix}g`, allowFlatDrawing: options?.useEmaOrigin })
  if (!geo) return null

  const canvas = repType === '1' ? SYMBOL_CANVAS_MM : PAGE_CANVAS_MM
  const center: [number, number] = [canvas[0] / 2, canvas[1] / 2]
  const [ox, oy] = options?.useEmaOrigin && !geo.pins.length && repType === '1'
    ? geo.originShift : [geo.width / 2, geo.height / 2]
  const dx = center[0] - ox
  const dy = center[1] - oy

  const shapes = geo.shapes.map((s) => shiftShape(s, dx, dy))
  const records = devicePins(v)
  const pins = geo.pins.map((p, i) => ({
    id: `${idPrefix}p${i + 1}`,
    pinId: i + 1,
    x: p.x + dx,
    y: p.y + dy,
    index: p.label || String(i + 1),
    desc: options?.pinData?.get(i + 1)?.desc || records?.[i].description || p.description || p.label || `连接点描述[${i + 1}]`,
  }))
  // ABB/Siemens 的 ft6 符号 pins 为空（引擎未解出 native pin）；
  // 此时不产 pin shape（避免 pinId 无意义），由 features 行承载连接点代号。
  const pinShapes = pins.map((p) => pinShape(p.id, p.pinId, p.x, p.y, p.index, p.desc))
  const allShapes = [...shapes, ...pinShapes]

  const content: AdsSymbolVariantContent = {
    offset: [-ox, -oy],
    // 预览与编辑坐标必须完全一致。
    symbol: shapesToSvgGroup(shapes),
    pins: pins.map((p) => {
      const pin = contentPin(p.pinId, p.x, p.y, p.index, p.desc, center)
      const transfer = options?.pinData?.get(p.pinId)?.transfer
      if (transfer) pin.transfer = transfer
      return pin
    }),
    pinTexts: pinTexts(pins, center),
    markLetter: symbol.letter || undefined,
    featureCategoryName: '',
  }

  return {
    variant: {
      name,
      type: name,
      representationType: repType,
      content: contentPayload(content),
      shapes: shapesPayload(allShapes),
      description: v.description || undefined,
    },
    width: geo.width,
    height: geo.height,
    pinCount: pins.length,
    renderedPrimCount: geo.renderedPrimCount,
  }
}

/** 平移 EA 精简 shape 的 SVG 坐标（mm）。只处理本转换器产出的标签。 */
function shiftShape(s: EaShape, dx: number, dy: number): EaShape {
  if (dx === 0 && dy === 0) return s
  const svg = shiftSvgCoords(s.svg, dx, dy)
  const out: EaShape = { ...s, svg }
  if (Array.isArray(s.position)) out.position = [s.position[0] + dx, s.position[1] + dy]
  return out
}

/**
 * 平移 SVG 内的坐标属性。
 *
 * 覆盖本转换器产出的全部标签：line / rect / circle / ellipse /
 * polyline / polygon / text / image。`points` 逐对平移。
 */
export function shiftSvgCoords(svg: string, dx: number, dy: number): string {
  if (dx === 0 && dy === 0) return svg
  let out = svg
  // x / x1 / x2 / cx 加 dx；y / y1 / y2 / cy 加 dy
  for (const k of ['x', 'x1', 'x2', 'cx']) out = shiftAttrOn(out, k, dx)
  for (const k of ['y', 'y1', 'y2', 'cy']) out = shiftAttrOn(out, k, dy)
  // The text rotation pivot must move with the text's x/y attributes.
  out = out.replace(/transform="rotate\(([-\d.e+]+) ([-\d.e+]+) ([-\d.e+]+)\)"/g,
    (_m, angle, x, y) => `transform="rotate(${angle} ${round(Number(x) + dx)} ${round(Number(y) + dy)})"`)
  out = out.replace(/points="([^"]*)"/g, (_m, pts: string) => {
    const shifted = pts
      .trim()
      .split(/\s+/)
      .map((pair) => {
        const [x, y] = pair.split(',').map(Number)
        if (!Number.isFinite(x) || !Number.isFinite(y)) return pair
        return `${round(x + dx)},${round(y + dy)}`
      })
      .join(' ')
    return `points="${shifted}"`
  })
  return out
}

function shiftAttrOn(svg: string, name: string, d: number): string {
  // 前置必须是空白，避免 x 命中 x1 / cx / rx
  return svg.replace(
    new RegExp(`(\\s)${name}="([-\\d.e+]+)"`, 'g'),
    (_m, sp, v) => `${sp}${name}="${round(Number(v) + d)}"`,
  )
}

/**
 * `Model2d` → 布局变体（mm，左上原点 y 向下，无需翻 y）。
 *
 * 平移到画布中心，`content.offset = [-w/2,-h/2]`。
 */
export function layoutVariantFromModel(
  model: Model2d,
  name: string,
  idPrefix: string,
  referenceDescription?: string,
): SymbolVariantResult | null {
  if (!model?.prims?.length || !(model.width > 0) || !(model.height > 0)) return null
  const canvas = PAGE_CANVAS_MM
  const center: [number, number] = [canvas[0] / 2, canvas[1] / 2]

  // 实际包围盒可能与 model.width/height 不同（保长宽比缩放 + 6 位取整），
  // 居中平移量按实际包围盒算，否则图形中心偏离画布中心。
  // Reference drawings already include the outlying text in their bounds.
  const b = referenceDescription ? null : prim2dBounds(model.prims)
  const bw = b ? b.maxX - b.minX : model.width
  const bh = b ? b.maxY - b.minY : model.height
  if (!(bw > 0) || !(bh > 0)) return null
  const dx = center[0] - bw / 2 - (b ? b.minX : 0)
  const dy = center[1] - bh / 2 - (b ? b.minY : 0)

  // 布局走**产品形态**（px），不走 EA 精简 svg：
  // svg 文本经 `KKe`→`tE` 会把字号硬写 18.75px 并丢 text-anchor，
  // 厂商 2mm 字号与 Center 锚点必丢；产品形态被 `iX` 原样透传，两者都保真。
  // 平移必须在 **mm 阶段**做（`Prim2d` 是 mm），转 px 后不能再按 mm 平移。
  const shifted = shiftPrim2d(model.prims, dx, dy)
  const shapes = prim2dToProductShapes(shifted, { prefix: `${idPrefix}g`, dashLengthMm: referenceDescription ? 1 : undefined })
  if (!shapes.length) return null
  const content: AdsSymbolVariantContent = {
    // content 仍写 mm：`aX` 对 content 的 ×5 与 shapes 形态无关。
    offset: [-bw / 2, -bh / 2],
    symbol: productShapesToSvgGroup(shapes),
    pins: [],
    featureCategoryName: '',
  }
  return {
    variant: {
      name,
      type: name,
      representationType: '10',
      ...(referenceDescription && { description: referenceDescription }),
      content: contentPayload(content),
      shapes: JSON.stringify({ shapes }),
    },
    width: bw,
    height: bh,
    pinCount: 0,
  }
}

/** `Prim2d[]` 整体平移（mm）。产品形态路径专用：转 px 前完成居中。 */
function shiftPrim2d(prims: Prim2d[], dx: number, dy: number): Prim2d[] {
  if (dx === 0 && dy === 0) return prims
  const mv = (p: [number, number]): [number, number] => [p[0] + dx, p[1] + dy]
  return prims.map((p) => {
    switch (p.type) {
      case 'line':
        return { ...p, a: mv(p.a), b: mv(p.b) }
      case 'rect':
        return { ...p, min: mv(p.min), max: mv(p.max) }
      case 'circle':
        return { ...p, c: mv(p.c) }
      case 'polyline':
        return { ...p, pts: p.pts.map(mv) }
      case 'text':
        return { ...p, pos: mv(p.pos) }
    }
  })
}

/**
 * 图片资产 → 主图变体。
 *
 * 导入器 `asMainImage` 分支会扫 `data:image` 上传并**整体重写**
 * content/shapes/graphicalPreview（`_de`/`Lde`/`Rde`），
 * 故这里只需把 data URL 放进 content.symbol 即可，坐标无关紧要。
 *
 * 名称由导入器取上传文件名（`CR(name, ext)`），我们提供无扩展名基名。
 */
export function pictureVariant(dataUrl: string, name = 'A'): AdsPictureVariant {
  const content: AdsSymbolVariantContent = {
    offset: [-79, -80], // -395/5, -400/5（mm，与平台 _de 一致）
    symbol: `<g group-type="graph"><image width="160" height="160" x="0" y="0" preserveAspectRatio="xMidYMid" xlink:href="${dataUrl}"/></g>`,
    pins: [],
    featureCategoryName: '',
  }
  return {
    name,
    type: name,
    representationType: '11',
    content: contentPayload(content),
    shapes: shapesPayload([]),
  }
}

/**
 * 资产字节归一：接受 base64 字符串（新格式）/ `number[]`（旧格式）/ `Uint8Array`。
 *
 * 空串与空数组都返回长度 0，调用方据此判断「资产被内联预算跳过」。
 */
export function assetBytes(data: string | number[] | Uint8Array | null | undefined): Uint8Array {
  if (data == null) return new Uint8Array(0)
  if (data instanceof Uint8Array) return data
  if (Array.isArray(data)) return Uint8Array.from(data)
  const s = data.trim()
  if (!s) return new Uint8Array(0)
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(s, 'base64'))
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** 字节 → data URL（Node/浏览器通用）。已是 base64 串时直接拼接，不做二次编解码。 */
export function toDataUrl(bytes: string | number[] | Uint8Array, mime: string): string {
  if (typeof bytes === 'string') {
    const s = bytes.trim()
    if (s.startsWith('data:')) return s
    return `data:${mime};base64,${s}`
  }
  const u8 = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes)
  let b64: string
  if (typeof Buffer !== 'undefined') b64 = Buffer.from(u8).toString('base64')
  else {
    let bin = ''
    for (const b of u8) bin += String.fromCharCode(b)
    b64 = btoa(bin)
  }
  return `data:${mime};base64,${b64}`
}

/** 供文本图元使用（保留给后续宏路径） */
export function textShape(id: string, xMm: number, yMm: number, text: string, sizeMm = 2.5): EaShape {
  return {
    id,
    type: 'text',
    svg: `<text x="${round(xMm)}" y="${round(yMm)}" font-size="${round(sizeMm)}" fill="#000000">${escapeXml(text)}</text>`,
  }
}

export { EA_IDENTITY_TRANSFORM }
