/**
 * OpenECraft 图元 → EA 精简图元（mm）。
 *
 * 两套坐标系：
 * - **符号**（`UserSymbol.prims`）：局部 mm，**y 向上**，原点在插入点。
 *   连接点在 4 mm 网格上（`openecraft_core::geom::GRID`）。
 * - **布局**（`Model2d.prims` / `Prim2d`）：mm，**左上原点，y 向下**。
 *
 * OpenECraft 的 EMA 解码器已翻转 y，EMA 与布局可直接使用。
 *
 * `fitSymbol()` 参照 `openecraft-core/src/symlib/front_view.rs::fit()`：
 * 包围盒只算几何图元（Image/PartPicture/Line/Path/Poly/Circle），
 * 忽略 Text/Field/PropertyBlock；`scale = min(w/bw, h/bh)`；居中 margin。
 */

import { rotationAttribute, textLines } from './text-geometry.js'
import type { EaShape } from './types/ads.js'
import type { BoxFrame, Model2d, Prim, Prim2d, UserPin, UserSymbol, XY } from './types/intermediate.js'

// Match all four ordered edges before replacing a drawn outline with a symbol.
export function matchesBoxBorder(prim: Prim, f: BoxFrame) {
  if (!('Poly' in prim)) return false
  const { pts, closed, fill } = prim.Poly as { pts: XY[]; closed: boolean; fill: boolean }
  if (!closed || fill || pts.length !== 4) return false
  const close = (a: number, b: number) => Math.abs(a - b) <= 0.001
  const corners = new Set<number>()
  for (const [i, p] of pts.entries()) {
    const next = pts[(i + 1) % 4]
    if (close(p.x, next.x) === close(p.y, next.y)) return false
    const x = close(p.x, f.x) ? 0 : close(p.x, f.x + f.width) ? 1 : -1
    const y = close(p.y, f.y) ? 0 : close(p.y, f.y + f.height) ? 1 : -1
    if (x < 0 || y < 0) return false
    corners.add(2 * y + x)
  }
  return corners.size === 4
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface FitResult {
  /** 请求的物理宽 mm（画布尺寸） */
  width: number
  /** 请求的物理高 mm（画布尺寸） */
  height: number
  /**
   * 实际图形包围盒 mm（`scale = min(w/bw, h/bh)` 保持长宽比，
   * 故通常有一边小于请求值）。`content.offset` 必须用这个，不能用 width/height。
   */
  contentWidth: number
  contentHeight: number
  /** 已缩放到物理尺寸、左上原点、y 向下的图元 */
  prims: Prim2d[]
  scale: number
  bounds: Bounds
}

const GEOMETRY_KEYS = new Set(['Line', 'Poly', 'Path', 'Circle', 'Image', 'PartPicture'])

function primKind(p: Prim): string {
  const k = Object.keys(p)[0]
  return k ?? ''
}

function primBody(p: Prim): Record<string, unknown> {
  return (p as Record<string, Record<string, unknown>>)[primKind(p)] ?? {}
}

/** 几何图元包围盒（忽略文本/字段/属性块），与 front_view.rs 一致 */
export function symbolBounds(prims: Prim[], includeText = false): Bounds | null {
  let b: Bounds | null = null
  const inc = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    if (!b) b = { minX: x, minY: y, maxX: x, maxY: y }
    else {
      b.minX = Math.min(b.minX, x)
      b.minY = Math.min(b.minY, y)
      b.maxX = Math.max(b.maxX, x)
      b.maxY = Math.max(b.maxY, y)
    }
  }
  for (const p of prims) {
    const kind = primKind(p)
    if (includeText && kind === 'Text') {
      const pos = (primBody(p) as { pos?: XY }).pos
      if (pos) inc(pos.x, pos.y)
    }
    if (!GEOMETRY_KEYS.has(kind)) continue
    const o = primBody(p) as {
      a?: XY
      b?: XY
      pts?: XY[]
      c?: XY
      r?: number
      corners?: XY[]
    }
    if (kind === 'Image' || kind === 'PartPicture') {
      for (const q of o.corners ?? []) inc(q.x, q.y)
    } else if (kind === 'Line') {
      if (o.a) inc(o.a.x, o.a.y)
      if (o.b) inc(o.b.x, o.b.y)
    } else if (kind === 'Poly' || kind === 'Path') {
      for (const q of o.pts ?? []) inc(q.x, q.y)
    } else if (kind === 'Circle' && o.c) {
      const r = o.r ?? 0
      inc(o.c.x - r, o.c.y - r)
      inc(o.c.x + r, o.c.y + r)
    }
  }
  return b
}

/**
 * 把符号图元拟合进物理尺寸（mm），输出左上原点、y 向下的 `Prim2d`。
 * 与 `front_view.rs::fit()` 等价：忽略 pins 与属性字段。
 */
export function fitSymbol(symbol: UserSymbol, width: number, height: number, opts: { includeText?: boolean } = {}): FitResult | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  const b = symbolBounds(symbol.prims ?? [], opts.includeText)
  if (!b) return null
  const bw = b.maxX - b.minX
  const bh = b.maxY - b.minY
  if (bw <= 0 || bh <= 0) return null

  const scale = Math.min(width / bw, height / bh)
  const marginX = (width - bw * scale) * 0.5
  const marginY = (height - bh * scale) * 0.5
  // EMA 已使用向下的 Y 轴，只有普通库符号需要翻转。
  const down = symbol.key?.startsWith('user:ema:')
  const pt = (q: XY): [number, number] => [
    (q.x - b.minX) * scale + marginX,
    (down ? q.y - b.minY : b.maxY - q.y) * scale + marginY,
  ]
  const prims: Prim2d[] = []
  for (const p of symbol.prims ?? []) {
    const kind = primKind(p)
    const o = primBody(p) as {
      a?: XY
      b?: XY
      pts?: XY[]
      closed?: boolean
      fill?: boolean
      c?: XY
      r?: number
      pos?: XY
      text?: string
      size?: number
      anchor?: string
      angle?: number | null
      color?: [number, number, number] | null
      width?: number
      dashed?: boolean
    }
    // 厂商描边样式透传。线宽随拟合同比缩放，保持与图形的相对粗细；
    // 平台 `Ode` 会 ×5 换算成 px，故这里必须仍是 mm。
    const stroke = {
      width: (o.width ?? 0) * scale || undefined,
      color: o.color ?? undefined,
      dashed: o.dashed ?? undefined,
    }
    if (kind === 'Line' && o.a && o.b) {
      prims.push({ type: 'line', a: pt(o.a), b: pt(o.b), ...stroke })
    } else if ((kind === 'Poly' || kind === 'Path') && o.pts?.length) {
      prims.push({
        type: 'polyline',
        pts: o.pts.map(pt),
        closed: !!o.closed,
        fill: !!o.fill,
        ...stroke,
      })
    } else if (kind === 'Circle' && o.c) {
      prims.push({ type: 'circle', c: pt(o.c), r: (o.r ?? 0) * scale, fill: !!o.fill, ...stroke })
    } else if (kind === 'Text' && o.pos) {
      // 不再按包围盒裁剪文本：`symbolBounds` 只算几何图元，端子编号等
      // 标注常落在几何包围盒之外（西门子实测 381 个文本中 161 个在外），
      // 裁掉会丢失极信息。包围盒仍只由几何决定，故不影响 offset/居中。
      prims.push({
        type: 'text',
        pos: pt(o.pos),
        text: o.text ?? '',
        size: (o.size ?? 0) * scale,
        anchor: o.anchor,
        angle: o.angle ?? undefined,
        color: o.color ?? undefined,
      })
    }
  }
  return { width, height, contentWidth: bw * scale, contentHeight: bh * scale, prims, scale, bounds: b }
}

/**
 * `Prim2d[]` 的几何包围盒（mm，忽略 text）。
 *
 * 用途：`content.offset` 必须反映**实际落盘坐标**，不能拿请求尺寸算 ——
 * `fitSymbol` 保长宽比、`prim2dToEaShapes` 又做 6 位小数取整，
 * 二者都会让实际包围盒略小于请求值。
 */
export function prim2dBounds(prims: Prim2d[]): Bounds | null {
  let b: Bounds | null = null
  const inc = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    if (!b) b = { minX: x, minY: y, maxX: x, maxY: y }
    else {
      b.minX = Math.min(b.minX, x)
      b.minY = Math.min(b.minY, y)
      b.maxX = Math.max(b.maxX, x)
      b.maxY = Math.max(b.maxY, y)
    }
  }
  for (const p of prims) {
    switch (p.type) {
      case 'line':
        inc(p.a[0], p.a[1])
        inc(p.b[0], p.b[1])
        break
      case 'rect':
        inc(p.min[0], p.min[1])
        inc(p.max[0], p.max[1])
        break
      case 'circle':
        inc(p.c[0] - p.r, p.c[1] - p.r)
        inc(p.c[0] + p.r, p.c[1] + p.r)
        break
      case 'polyline':
        for (const [x, y] of p.pts) inc(x, y)
        break
      // text 不进包围盒，与 front_view.rs 一致
    }
  }
  return b
}

/* ------------------------------------------------------------------ *
 * Prim2d（mm，y 向下）→ EA 精简 shape
 * ------------------------------------------------------------------ */

export interface ShapeOptions {
  /** A standalone drawing may contain just a label or a single horizontal line. */
  allowFlatDrawing?: boolean
  /** id 前缀，保证包内唯一 */
  prefix?: string
  /** 描边色，缺省用平台默认蓝 */
  stroke?: string
  /** 描边宽 mm；缺省 0.25（平台默认） */
  strokeWidth?: number
  /** 填充色；缺省 none */
  fill?: string
}

/**
 * 线段最小长度 mm。平台 `l9 = 0.5` px，`Fx = 5` px/mm ⇒ 0.1 mm。
 * 小于此值的线段在宏编辑器保存时会被提示删除，故在源头剔除。
 */
export const MIN_LINE_MM = 0.1

function n(v: number): string {
  if (!Number.isFinite(v)) return '0'
  // 6 位小数足够（mm 精度 1e-6），去掉无意义尾零
  return String(Number(v.toFixed(6)))
}

function paint(o: ShapeOptions, filled: boolean, dashed = false): string {
  const stroke = o.stroke ?? '#0000ff'
  const w = o.strokeWidth ?? 0.25
  const fill = filled ? (o.fill ?? stroke) : 'none'
  return ` stroke="${stroke}" stroke-width="${n(w)}" stroke-dasharray="${dashed ? '1,1' : 'none'}" stroke-linecap="round" fill="${fill}"`
}

function textShapes(
  id: string, text: string, pos: [number, number], size: number, angle?: number | null,
  anchor?: string, color?: [number, number, number] | null,
): EaShape[] {
  const align = anchor === 'Center' ? 'middle' : anchor === 'Right' ? 'end' : 'start'
  const ink = color ? rgb(color) : '#000000'
  return textLines(id, text, pos, size, angle ?? 0).map(line => {
    const x = n(line.x), y = n(line.y)
    const transform = rotationAttribute(line.rotation, x, y)
    const svg = `<text x="${x}" y="${y}" font-size="${n(size)}" text-anchor="${align}"${transform} fill="${ink}">${escapeXml(line.text)}</text>`
    return { id: line.id, type: 'text', svg }
  })
}

/** `Prim2d[]` → EA 精简 shapes（mm）。text 走 `text` 标签，导入器按标签内文本取值。 */
export function prim2dToEaShapes(prims: Prim2d[], opts: ShapeOptions = {}): EaShape[] {
  const prefix = opts.prefix ?? 'sh'
  const out: EaShape[] = []
  prims.forEach((p, i) => {
    const id = `${prefix}${i + 1}`
    switch (p.type) {
      case 'line': {
        // 退化线段守卫。宏编辑器保存时 `IPe` 对 max(w,h) < 0.5px（=0.1mm）
        // 的图元弹「是否删除图形」，零长线还会让包围盒计算失真。
        // 实测西门子包：95265 条线中 74 条零长、10257 条 < 0.1mm。
        const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1])
        if (!(len > MIN_LINE_MM)) break
        out.push({
          id,
          type: 'line',
          svg: `<line x1="${n(p.a[0])}" y1="${n(p.a[1])}" x2="${n(p.b[0])}" y2="${n(p.b[1])}"${paint(opts, false, p.dashed)}/>`,
        })
        break
      }
      case 'rect': {
        const w = p.max[0] - p.min[0]
        const h = p.max[1] - p.min[1]
        if (w <= 0 || h <= 0) break
        out.push({
          id,
          type: 'rect',
          svg: `<rect x="${n(p.min[0])}" y="${n(p.min[1])}" width="${n(w)}" height="${n(h)}"${paint(opts, !!p.fill, p.dashed)}/>`,
        })
        break
      }
      case 'circle':
        if (!(p.r > 0)) break
        out.push({
          id,
          type: 'circle',
          svg: `<circle cx="${n(p.c[0])}" cy="${n(p.c[1])}" r="${n(p.r)}"${paint(opts, !!p.fill, p.dashed)}/>`,
        })
        break
      case 'polyline': {
        if (p.pts.length < 2) break
        const pts = p.pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')
        out.push({
          id,
          type: p.closed ? 'polygon' : 'polyline',
          svg: `<${p.closed ? 'polygon' : 'polyline'} points="${pts}"${paint(opts, !!p.fill, p.dashed)}/>`,
        })
        break
      }
      case 'text': {
        for (const shape of textShapes(id, p.text ?? '', p.pos, p.size || 2.5, p.angle, p.anchor, p.color)) out.push(shape)
        break
      }
    }
  })
  return out
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/* ------------------------------------------------------------------ *
 * 符号（y 向上）→ EA 精简 shapes + content.symbol SVG
 * ------------------------------------------------------------------ */

export interface SymbolGeometry {
  /** 成功写出的源图元数。多行文本生成多个 shape，只计一次。 */
  renderedPrimCount: number
  /** 画布图元（mm，y 向下，已归一到非负坐标） */
  shapes: EaShape[]
  /** content.symbol：SVG group 串（mm） */
  svg: string
  /** 包围盒宽高 mm */
  width: number
  height: number
  /** 原点到画布左上的偏移 mm（用于把 pins 对齐同一坐标系） */
  originShift: [number, number]
  /** 连接点（mm，y 向下，与 shapes 同坐标系） */
  pins: Array<{ label: string; description?: string; x: number; y: number; internal: boolean }>
}

/**
 * 符号图元 → EA 精简 shapes。
 *
 * 不做物理缩放（原理图符号按 4 mm 网格原尺寸保留），按来源统一方向并平移到非负象限。
 * 保留 `Path.width` / `color` / `dashed`，避免线宽信息丢失。
 */
export function symbolToEaShapes(symbol: UserSymbol, opts: ShapeOptions = {}): SymbolGeometry | null {
  const prims = symbol.prims ?? []
  const b = symbolBounds(prims, opts.allowFlatDrawing)
  if (!b) return null
  const bw = b.maxX - b.minX
  const bh = b.maxY - b.minY
  if (!opts.allowFlatDrawing && (bw <= 0 || bh <= 0)) return null

  const shiftX = -b.minX
  const down = symbol.key?.startsWith('user:ema:')
  const shiftY = down ? -b.minY : b.maxY
  const pt = (q: XY): [number, number] => [q.x + shiftX, shiftY + (down ? q.y : -q.y)]
  const prefix = opts.prefix ?? 'g'
  const shapes: EaShape[] = []
  let renderedPrimCount = 0

  prims.forEach((p, i) => {
    const before = shapes.length
    const kind = primKind(p)
    const o = primBody(p) as {
      a?: XY
      b?: XY
      pts?: XY[]
      closed?: boolean
      fill?: boolean
      color?: [number, number, number] | null
      width?: number
      dashed?: boolean
      c?: XY
      r?: number
      pos?: XY
      text?: string
      size?: number
      anchor?: string
      angle?: number | null
      corners?: XY[]
      data?: string
      name?: string
    }
    const id = `${prefix}${i + 1}`
    const color = o.color ? rgb(o.color) : (opts.stroke ?? '#0000ff')
    const paintOpts: ShapeOptions = {
      stroke: color,
      strokeWidth: kind === 'Path' ? (o.width || 0.25) : (opts.strokeWidth ?? 0.25),
      fill: o.fill ? color : 'none',
    }

    if (kind === 'Line' && o.a && o.b) {
      const [x1, y1] = pt(o.a)
      const [x2, y2] = pt(o.b)
      const svg = `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${paint(paintOpts, false, o.dashed)}/>`
      shapes.push({ id, type: 'line', svg })
    } else if ((kind === 'Poly' || kind === 'Path') && o.pts && o.pts.length >= 2) {
      const mapped = o.pts.map(pt)
      const tag = o.closed ? 'polygon' : 'polyline'
      const pts = mapped.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')
      const svg = `<${tag} points="${pts}"${paint(paintOpts, !!o.fill, o.dashed)}/>`
      shapes.push({ id, type: tag, svg })
    } else if (kind === 'Circle' && o.c && (o.r ?? 0) > 0) {
      const [cx, cy] = pt(o.c)
      const svg = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(o.r ?? 0)}"${paint(paintOpts, !!o.fill, o.dashed)}/>`
      shapes.push({ id, type: 'circle', svg })
    } else if (kind === 'Text' && o.pos) {
      for (const shape of textShapes(id, o.text ?? '', pt(o.pos), o.size || 2.5, o.angle, o.anchor, o.color)) {
        shapes.push(shape)
      }
    } else if ((kind === 'Image' || kind === 'PartPicture') && o.corners?.length === 4) {
      const xs = o.corners.map((q) => q.x)
      const ys = o.corners.map((q) => q.y)
      const [x, yTop] = pt({ x: Math.min(...xs), y: down ? Math.min(...ys) : Math.max(...ys) })
      const w = Math.max(...xs) - Math.min(...xs)
      const h = Math.max(...ys) - Math.min(...ys)
      if (!(w > 0 && h > 0)) return
      const data = (o.data ?? '').trim()
      const href = data.startsWith('data:image') ? data : data ? `data:image/png;base64,${data}` : ''
      if (!href) return
      const svg = `<image x="${n(x)}" y="${n(yTop)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid" xlink:href="${href}"/>`
      shapes.push({ id, type: 'picture', svg, position: [x, yTop], size: [w, h], uuid: href })
    }
    if (shapes.length > before) renderedPrimCount++
  })

  if (!shapes.length) return null

  const pins = (symbol.pins ?? [])
    .filter((p: UserPin) => !p.internal && !p.unnamed)
    .map((p: UserPin) => {
      const [x, y] = pt(p.pos)
      return { label: p.label ?? '', description: p.description, x, y, internal: !!p.internal }
    })

  return {
    shapes,
    renderedPrimCount,
    svg: shapesToSvgGroup(shapes),
    width: bw,
    height: bh,
    originShift: [shiftX, shiftY],
    pins,
  }
}

function rgb(c: [number, number, number]): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${h(c[0])}${h(c[1])}${h(c[2])}`
}

/** `Model2d` → EA 精简 shapes（已是 mm / y 向下，无需换算） */
export function model2dToEaShapes(model: Model2d, opts: ShapeOptions = {}): EaShape[] {
  return prim2dToEaShapes(model.prims ?? [], opts)
}

/** 由 EA 精简 shapes 生成 `content.symbol` 的 SVG group 串（mm） */
export function shapesToSvgGroup(shapes: EaShape[]): string {
  const geo = shapes.filter((s) => s.type !== 'pin' && s.type !== 'dynamicText').map((s) => s.svg)
  return `<g group-type="graph">${geo.join('')}</g>`
}
