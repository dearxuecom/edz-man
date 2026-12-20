import type { EmaTopology, EplanVariant } from './types/intermediate.js'
import type { PlcLink } from './ema-plc.js'
import type { ComponentName } from './ema-components.js'

export type Direction = EmaTopology['ports'][number]['direction']
export type Corner = 'CO' | 'TLRU' | 'TOUR'
export interface WindowPort {
  pin: number
  graphId: string
  symbolName: 'DCP' | 'DCP2' | ComponentName | PlcLink['symbolName']
  variant: PlcLink['variant']
  adsPinId?: number
}

// IDs verified against list-symbol-brief. Single-slot models are only
// accepted when the local ADS pin is at the source insertion point.
export const targetIds = {
  PLCCP: 310, DCP: 160,
  DCP2: 161, S: 396, O: 419, F1: 367, G32: 1209, W3: 459, VTHY3: 92586,
  CO: 140, TLRU: 141, TOUR: 212,
}
const directions = { up: 'Up', down: 'Down', left: 'Left', right: 'Right' } as const
interface Pin {
  id: number
  dir: Direction
  x: number
  y: number
  transfer?: unknown
}
type Model = { variant: string; pins: Pin[] }
type Models = Map<string, Model | undefined>

function readModel(content: unknown, variant: string): Model | undefined {
  if (typeof content === 'string') {
    try { content = JSON.parse(content) } catch { return }
  }
  const raw = (content as { pins?: unknown } | null)?.pins
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 5) return
  const pins: Pin[] = []
  for (const p of raw) {
    if (!Number.isSafeInteger(p?.id) || p.id <= 0 || pins.some(q => q.id === p.id) ||
        !Array.isArray(p.offset) || p.offset.length !== 2 || !p.offset.every(Number.isFinite) ||
        typeof p.direction !== 'string' || !Object.hasOwn(directions, p.direction)) return
    pins.push({ id: p.id, dir: directions[p.direction as keyof typeof directions],
      x: p.offset[0], y: p.offset[1], transfer: p.transfer })
  }
  return { variant, pins }
}

/** User-supplied list-variant-content data. Never copy the vendor payload
 * into a material. Repeated symbol/variant keys are ambiguous. */
export function wireModels(rows: unknown[]): Models {
  const models: Models = new Map()
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !('symbolId' in row) || !('name' in row) ||
        typeof row.symbolId !== 'number' || !Object.values(targetIds).includes(row.symbolId) ||
        typeof row.name !== 'string' || !/^[ABCD]$/.test(row.name)) continue
    const key = row.symbolId + row.name
    models.set(key, !models.has(key) && 'content' in row ? readModel(row.content, row.name) : undefined)
  }
  return models
}

/** Match all slots of one device, even if only one of them is wired.
 * Same-facing pins must be strictly ordered by column. Check all column
 * alignments and both rows, independently of array order, scale and origin. */
export function deviceModel(v: EplanVariant, links: WindowPort[], models: Models, issues: Set<string>) {
  const { symbolName: name, variant } = links[0]
  if (!(name in targetIds)) {
    issues.add(name + ' 暂不支持接线')
    return
  }
  const id = targetIds[name as keyof typeof targetIds]
  const key = id + variant
  const model = models.get(key)
  const fail = () => {
    issues.add(`${name} #${id} ${variant}（${models.has(key) ? '重复或引脚布局不符' : '缺少模型'}）`)
    return undefined
  }
  if (!model || model.pins.length !== links.length) return fail()
  const source = links.map(l => ({ link: l, dir: v.topology!.ports[l.pin].direction, ...v.symbol.pins[l.pin].pos }))
  if (name === 'PLCCP' || name === 'DCP') {
    const p = model.pins[0]
    if (links.length !== 1 || p.dir !== source[0].dir || p.x !== 0 || p.y !== 0) return fail()
    return new Map([[links[0].pin, p.id]])
  }
  if (model.pins.length < 2) return fail()
  const compare = (a: {dir: Direction; x: number}, b: {dir: Direction; x: number}) =>
    a.dir === b.dir ? a.x - b.x : a.dir === 'Up' ? -1 : 1
  const target = [...model.pins].sort(compare)
  source.sort(compare)
  for (const [i, p] of target.entries()) {
    if (source[i].dir !== p.dir || (target.length === 2 && p.x !== 0)) return fail()
    for (let j = 0; j < i; j++) {
      if (Math.sign(p.x - target[j].x) !== Math.sign(source[i].x - source[j].x) ||
          Math.sign(p.y - target[j].y) !== Math.sign(source[i].y - source[j].y) ||
          (p.dir === target[j].dir && p.x === target[j].x)) return fail()
    }
  }
  return new Map(source.map(({ link }, i) => [link.pin, target[i].id]))
}

export const turn = (a: Direction, b: Direction) => [a, b].sort().join('/')

function fitsJunction(pins: Pin[], links: [Direction, Direction][]) {
  const arms = new Set(links.flat())
  if (pins.length !== arms.size || new Set(pins.map(p => p.dir)).size !== arms.size ||
      pins.some(p => !arms.has(p.dir))) return false
  // Junction pins lie at the origin or on the corresponding outgoing ray.
  for (const { dir, x, y } of pins) {
    if (dir === 'Up' || dir === 'Down') {
      if (x !== 0 || (dir === 'Up' ? y > 0 : y < 0)) return false
    } else if (y !== 0 || (dir === 'Left' ? x > 0 : x < 0)) return false
  }
  if (pins.length === 2 && pins.every(p => p.transfer == null)) return true
  // A tee must explicitly describe both pairs and no third pair. Never
  // assume a three-pin symbol short-circuits all three arms.
  const actual = new Set<string>()
  for (const p of pins) {
    if (!Array.isArray(p.transfer)) return false
    for (const id of p.transfer) {
      if (typeof id !== 'number' && typeof id !== 'string') return false
      const other = pins.find(q => String(q.id) === String(id))
      if (!other || other === p) return false
      actual.add(turn(p.dir, other.dir))
    }
  }
  return actual.size === links.length && links.every(([a,b]) => actual.has(turn(a,b)))
}

/** Resolve orientation by measured pin directions, not an EPLAN variant
 * number. Reject multiple equally plausible ADS variants. */
export function junctionModel(name: Corner, links: [Direction, Direction][], models: Models, issues: Set<string>) {
  const id = targetIds[name]
  const variants = [...'ABCD'].map(v => models.get(id + v)).filter((m): m is Model =>
    !!m && fitsJunction(m.pins, links))
  if (variants.length !== 1) {
    const reason = variants.length ? '多个匹配' : [...'ABCD'].some(v => models.has(id + v)) ? '方向或传递不符' : '缺少模型'
    issues.add(`${name} #${id} ${[...new Set(links.flat())].sort().join('+')}（${reason}）`)
    return
  }
  const { variant, pins } = variants[0]
  return { variant, pins: new Map(pins.map(p => [p.dir, p.id])) }
}
