/**
 * `Prim2d`（mm）→ **ADS 产品形态图元**（px）。
 *
 * ## 为什么布局必须走产品形态，而不是 EA 精简 svg
 *
 * 平台导入器 `normalizeEaShapes`（`iX`）逐字取证：
 *
 * ```js
 * const r = n.filter(OP).length;          // OP: typeof shape.svg === 'string'
 * if (r === 0) return e;                  // ← 全产品形态：原样透传，不缩放不改写
 * if (r !== n.length) throw new Error('符号 shapes 混有 EA 精简格式与产品格式…');
 * ```
 *
 * 走 svg 精简路径时每个图元经 `Vde` 升格，其中：
 *
 * - 几何（line/polyline/circle/rect）经 `Ode` 读
 *   `stroke / stroke-width / stroke-dasharray / stroke-linecap / fill / rx / ry / opacity`，
 *   `stroke-width` 经 `Kd`（×5）换算 ⇒ **样式能保真**；
 * - **文本经 `KKe` → `tE`，字号被硬写 `VC(2.5) = 5*1.5*2.5 = 18.75px`**，
 *   且 `text-anchor` 完全不读 ⇒ 厂商 2mm 字号（应 15px）与 Center 锚点**必丢**。
 *
 * ⇒ 文本无解，且 `iX` 禁止混用，故**整包统一产品形态**。
 * 产品形态同时是平台落库的原生形态（`nvt` → `sl(type)` + `fromJson` → `toJson`），
 * 直接写它可少一次有损升格，最贴 ADS 标准。
 *
 * ## 单位契约（与 svg 精简路径的关键差异）
 *
 * | 字段 | svg 精简 | 产品形态 |
 * |------|----------|----------|
 * | 坐标 | mm（`iX`/`wl` ×5） | **px（自己 ×5）** |
 * | 描边宽 | mm（`Ode`/`Kd` ×5） | **px（自己 ×5）** |
 * | 字号 | 被 `tE` 重置 | **px 字符串 `"Npx"`（自己 ×7.5）** |
 * | `content.symbol` | mm（`aX` 包 scale(5)） | mm（不变，仍由 `aX` ×5） |
 * | `content.offset` | mm（`aX` ×5） | mm（不变） |
 *
 * **注意**：`aX` 对 content 的换算与 shapes 形态无关，故 content 一律仍写 mm。
 *
 * ## `fromJson` 必填字段（逐字取证各产品类）
 *
 * - 基类 `iu.fromJson`：`id` / `type` / `transform.rotate` / `macroInfo`
 *   ⇒ `transform` 与 `macroInfo` **不可缺**，否则读 `.rotate` 抛错。
 * - `pm`（line）：`startPoint` / `endPoint` / `attrs` / `transform`
 * - `cd`（polyline）/ `Bd`（polygon）：`points`（`[[x,y],…]` 或 `[['M',x,y],…]`）/ `attrs` / `transform`
 * - `rh`（circle）：`center` / `radius` / `attrs` / `transform`
 * - `W0`（rect）：`position` / `size` / `attrs` / `transform`
 * - `ma`（text）：`text` / `position` / `attrs` / `wrapperAttrs` / `borderAttrs`
 *   / `isDxfText` / `dxfTextAlign` / `transform`；`autoWrap:false` + `isDxfText:true`
 *   时走 `tryAutoResize()` 按 DOM 实测尺寸，再由 `ep()` 按 `dxfTextAlign` 定位
 *   ⇒ **不需要也不应该硬写 size**（硬写会被 DOM 实测覆盖）。
 *
 * ## 落库二次加工不会破坏样式
 *
 * `Nhe` → `nvt`（严格 `fromJson`）→ `Az`（按 `gOe` 合并几何为 path）→ `a4`
 * （按 `T7e` 样式分组建 path）。`T7e` 的分组键**含 `stroke-width`**
 * ⇒ 不同线宽分到不同 path，**不会被合并抹平**。
 */

import { rotationAttribute, textLines } from './text-geometry.js'
import { EA_FONT_MM_TO_PX, EA_MM_TO_PX } from './types/ads.js'
import type { Prim2d, Prim2dStroke } from './types/intermediate.js'

/** 平台单位变换 `wT`（`iu.fromJson` 读 `transform.rotate`，不可缺） */
export const IDENTITY_TRANSFORM_PX = {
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
} as const

/** 平台默认描边 `CKe`（已是 px） */
const DEFAULT_STROKE_PX = {
  stroke: '#0000ff',
  'stroke-width': EA_MM_TO_PX * 0.25,
  'stroke-dasharray': 'none',
  'stroke-linecap': 'round',
  fill: 'none',
} as const

/** 平台文本字体 `EKe` */
export const EA_TEXT_FONT_FAMILY = "SimSun, '宋体', 'Songti SC', 'STSong', serif"

/** 平台文本 `wrapperAttrs`（`wKe`，四边 padding 0） */
const TEXT_WRAPPER_ATTRS = {
  paddingLeft: '0px',
  paddingRight: '0px',
  paddingTop: '0px',
  paddingBottom: '0px',
} as const

/** 平台隐藏类型 `oG`：Show=0 / Hide=1 / Layer=2 */
const HIDE_SHOW = 0
const HIDE_LAYER = 2

/** 产品形态图元。字段按各 `fromJson` 契约，坐标与描边宽一律 px。 */
export interface ProductShape {
  id: string
  type: string
  hideType: number
  macroInfo: Record<string, unknown>
  transform: Record<keyof typeof IDENTITY_TRANSFORM_PX, number>
  attrs?: Record<string, unknown>
  position?: [number, number]
  size?: [number, number]
  startPoint?: [number, number]
  endPoint?: [number, number]
  points?: Array<[number, number]>
  center?: [number, number]
  radius?: number
  text?: string
  isDxfText?: boolean
  autoWrap?: boolean
  dxfTextAlign?: { h: string; v: string }
  wrapperAttrs?: Record<string, string>
  borderAttrs?: Record<string, string>
  [key: string]: unknown
}

export interface ProductShapeOptions {
  /** Fixed drawing dash length, in mm. Layouts default to three stroke widths. */
  dashLengthMm?: number
  /** id 前缀，保证包内唯一 */
  prefix?: string
  /** 缺省描边色（厂商未给 color 时） */
  stroke?: string
  /** 缺省描边宽 mm */
  strokeWidth?: number
  /**
   * 线段最小长度 mm。缺省 0（**不剔除**）。
   *
   * 取证：退化图元提示 `IPe` / `l9=0.5px` 只在**宏编辑器保存前** `ji()` 调用，
   * `nM`（含折线长度判定）只被 **DXF 导入** `Ide` 调用；
   * **ADS 导入链完全不调用二者** ⇒ 短线不是导入障碍，剔除纯属自损。
   * 实测西门子 95265 条线中 15707 条 <0.1mm 被无谓剔除。
   * 仅零长线（len===0）仍剔除：它不产生可见图形且污染包围盒。
   */
  minLineMm?: number
}

function px(mm: number): number {
  if (!Number.isFinite(mm)) return 0
  return Number((mm * EA_MM_TO_PX).toFixed(6))
}

function rgb(c: [number, number, number]): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${h(c[0])}${h(c[1])}${h(c[2])}`
}

/** 描边属性（px）。厂商 width/color/dashed 优先，缺省回落平台默认。 */
function graphicAttrs(
  p: Prim2dStroke,
  filled: boolean,
  opts: ProductShapeOptions,
): Record<string, unknown> {
  const stroke = p.color ? rgb(p.color) : (opts.stroke ?? DEFAULT_STROKE_PX.stroke)
  const widthMm = p.width && p.width > 0 ? p.width : (opts.strokeWidth ?? 0.25)
  const dash = px(opts.dashLengthMm ?? widthMm * 3)
  return {
    stroke,
    'stroke-width': px(widthMm),
    'stroke-dasharray': p.dashed ? `${dash},${dash}` : 'none',
    'stroke-linecap': 'round',
    fill: filled ? stroke : 'none',
  }
}

function base(id: string, type: string, hideType = HIDE_SHOW): ProductShape {
  return {
    id,
    type,
    hideType,
    macroInfo: {},
    transform: { ...IDENTITY_TRANSFORM_PX },
  }
}

// Keep the matrix and rotate field consistent for readers that use
// either representation. The text anchor is the fixed centre, in px.
function textTransform(rotate: number, [x, y]: [number, number]): ProductShape['transform'] {
  if (!rotate) return { ...IDENTITY_TRANSFORM_PX }
  const radians = rotate * Math.PI / 180
  const c = Number(Math.cos(radians).toFixed(12)), s = Number(Math.sin(radians).toFixed(12))
  return {
    ...IDENTITY_TRANSFORM_PX, rotate, originX: x, originY: y,
    a: c, b: s, c: -s, d: c, e: x - c * x + s * y, f: y - s * x - c * y,
  }
}

/**
 * 厂商水平锚点 → 平台 `dxfTextAlign.h`。
 *
 * `ep()` 逐字：`h==='center' → x -= w/2`，`h==='right' → x -= w`，否则左对齐。
 * 厂商 `Text.anchor` 实测只有 `Center`（161）与 `Left`（220）。
 */
function textAlignH(anchor?: string): string {
  if (anchor === 'Center') return 'center'
  if (anchor === 'Right') return 'right'
  return 'left'
}

/**
 * `Prim2d[]` → 产品形态 shapes（px）。
 *
 * 与 `prim2dToEaShapes` 的差异：
 * 1. 坐标/描边宽 ×5 写 px，字号 ×7.5 写 `"Npx"`；
 * 2. 文本走 `ma` 产品契约，字号与锚点**都保真**；
 * 3. 短线默认不剔除（只剔零长线）。
 */
export function prim2dToProductShapes(
  prims: Prim2d[],
  opts: ProductShapeOptions = {},
): ProductShape[] {
  const prefix = opts.prefix ?? 'sh'
  const minLine = opts.minLineMm ?? 0
  const out: ProductShape[] = []
  prims.forEach((p, i) => {
    const id = `${prefix}${i + 1}`
    switch (p.type) {
      case 'line': {
        const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1])
        if (!(len > 0) || len < minLine) break
        const a: [number, number] = [px(p.a[0]), px(p.a[1])]
        const b: [number, number] = [px(p.b[0]), px(p.b[1])]
        out.push({
          ...base(id, 'line'),
          startPoint: a,
          endPoint: b,
          position: a,
          attrs: graphicAttrs(p, false, opts),
        })
        break
      }
      case 'rect': {
        const w = p.max[0] - p.min[0]
        const h = p.max[1] - p.min[1]
        if (!(w > 0) || !(h > 0)) break
        out.push({
          ...base(id, 'rect'),
          position: [px(p.min[0]), px(p.min[1])],
          size: [px(w), px(h)],
          attrs: graphicAttrs(p, !!p.fill, opts),
        })
        break
      }
      case 'circle': {
        if (!(p.r > 0)) break
        out.push({
          ...base(id, 'circle'),
          center: [px(p.c[0]), px(p.c[1])],
          radius: px(p.r),
          attrs: graphicAttrs(p, !!p.fill, opts),
        })
        break
      }
      case 'polyline': {
        if (p.pts.length < 2) break
        out.push({
          ...base(id, p.closed ? 'polygon' : 'polyline'),
          points: p.pts.map(([x, y]) => [px(x), px(y)] as [number, number]),
          attrs: graphicAttrs(p, !!p.fill, opts),
        })
        break
      }
      case 'text': {
        const size = p.size || 2.5
        const fontPx = Number((size * EA_FONT_MM_TO_PX).toFixed(6))
        const color = p.color ? rgb(p.color) : '#000000'
        for (const line of textLines(id, p.text ?? '', p.pos, size, p.angle)) {
          const position: [number, number] = [px(line.x), px(line.y)]
          out.push({
            ...base(line.id, 'text', HIDE_LAYER),
            text: line.text, position, transform: textTransform(line.rotation, position),
            isDxfText: true,
            autoWrap: false,
            attrs: {
              fontFamily: EA_TEXT_FONT_FAMILY,
              fontSize: `${fontPx}px`,
              lineHeight: '1',
              color,
              fontWeight: 'normal',
              fontStyle: 'normal',
              textDecoration: 'none',
              textAlign: textAlignH(p.anchor),
              anchor: 'flex-end',
            },
            wrapperAttrs: { ...TEXT_WRAPPER_ATTRS },
            borderAttrs: { stroke: 'none', fill: 'none' },
            dxfTextAlign: { h: textAlignH(p.anchor), v: 'flex-end' },
          })
        }
        break
      }
    }
  })
  return out
}

/**
 * 产品形态 shapes → `content.symbol` 的 SVG group 串（**mm**）。
 *
 * `content.symbol` 由 `aX` 统一 ×5 并包 `scale(5)`，故这里必须写 mm，
 * 即把 px 反算回 mm。文本写 `font-size`（mm）与 `text-anchor`：
 * `content.symbol` 只用于预览 SVG（`rvt`/`NF` 会重算），不经 `KKe`，
 * 故 svg 属性在这里是安全的。
 */
export function productShapesToSvgGroup(shapes: ProductShape[]): string {
  const mm = (v: number) => Number((v / EA_MM_TO_PX).toFixed(6))
  const parts: string[] = []
  for (const s of shapes) {
    const a = (s.attrs ?? {}) as Record<string, unknown>
    const dash = String(a['stroke-dasharray'] ?? 'none')
    const dashMm = dash === 'none' ? dash : dash.split(',').map(n => mm(Number(n))).join(',')
    const paint =
      ` stroke="${a.stroke ?? '#0000ff'}"` +
      ` stroke-width="${mm(Number(a['stroke-width'] ?? EA_MM_TO_PX * 0.25))}"` +
      ` stroke-dasharray="${dashMm}"` +
      ` stroke-linecap="${a['stroke-linecap'] ?? 'round'}"` +
      ` fill="${a.fill ?? 'none'}"`
    switch (s.type) {
      case 'line': {
        const [x1, y1] = s.startPoint ?? [0, 0]
        const [x2, y2] = s.endPoint ?? [0, 0]
        parts.push(
          `<line x1="${mm(x1)}" y1="${mm(y1)}" x2="${mm(x2)}" y2="${mm(y2)}"${paint}/>`,
        )
        break
      }
      case 'rect': {
        const [x, y] = s.position ?? [0, 0]
        const [w, h] = s.size ?? [0, 0]
        parts.push(`<rect x="${mm(x)}" y="${mm(y)}" width="${mm(w)}" height="${mm(h)}"${paint}/>`)
        break
      }
      case 'circle': {
        const [cx, cy] = s.center ?? [0, 0]
        parts.push(`<circle cx="${mm(cx)}" cy="${mm(cy)}" r="${mm(s.radius ?? 0)}"${paint}/>`)
        break
      }
      case 'polyline':
      case 'polygon': {
        const pts = (s.points ?? []).map(([x, y]) => `${mm(x)},${mm(y)}`).join(' ')
        parts.push(`<${s.type} points="${pts}"${paint}/>`)
        break
      }
      case 'text': {
        const [x, y] = s.position ?? [0, 0]
        const transform = rotationAttribute(s.transform.rotate, mm(x), mm(y))
        const ta = (s.attrs ?? {}) as Record<string, unknown>
        const fontPx = Number.parseFloat(String(ta.fontSize ?? '18.75px')) || 18.75
        const fontMm = Number((fontPx / EA_FONT_MM_TO_PX).toFixed(6))
        const h = String(ta.textAlign ?? 'left')
        const anchor = h === 'center' ? 'middle' : h === 'right' ? 'end' : 'start'
        parts.push(
          `<text x="${mm(x)}" y="${mm(y)}" font-size="${fontMm}" text-anchor="${anchor}"${transform}` +
            ` fill="${ta.color ?? '#000000'}">${escapeText(s.text ?? '')}</text>`,
        )
        break
      }
    }
  }
  return `<g group-type="graph">${parts.join('')}</g>`
}

function escapeText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
