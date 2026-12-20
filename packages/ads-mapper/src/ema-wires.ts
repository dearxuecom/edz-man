import type { AdsMacroGraphJson, AdsMacroWireJson } from './types/ads.js'
import type { EmaTopology, EplanVariant, XY } from './types/intermediate.js'
import { deviceModel, junctionModel, turn, type Corner, type Direction, type WindowPort, type wireModels } from './ema-wire-models.js'

type End = EmaTopology['candidates'][number][number]
type Node = { pos: XY; kind?: string }
type Models = ReturnType<typeof wireModels>
type Leg = { end: End; dir: Direction }
type Segment = { arms: Leg[]; routes: number[] }

export interface WirePlan {
  issues: string[]
  wires: AdsMacroWireJson[]
  graphs: AdsMacroGraphJson[]
  nativeWires: { wireId: string; route: number; segment?: number; routes?: number[] }[]
  nativeJunctions: { graphId: string; junction: number; object: string; symbolName: Corner; variant: string
    pins: { direction: Direction; adsPinId: number }[] }[]
}

const same = (a: End, b: End) => 'pin' in a ? 'pin' in b && a.pin === b.pin :
  'junction' in b && a.junction === b.junction

/** Recheck geometry and ordered walks before accepting target models.
 * One segment per arm. Several paths can share a segment at a tee. */
function segments(v: EplanVariant, t: EmaTopology, nodes: Node[]) {
  if (!t.routes?.length || t.untraced?.length || nodes.length !== t.junction_links.length) return
  const blocked = new Set<number>()
  for (const [a,b,stops] of t.blocked) {
    if (!stops.length || !('pin' in a) || !('pin' in b) ||
        stops.some(i => !v.connection_markers?.[i])) return
    blocked.add(a.pin)
    blocked.add(b.pin)
  }
  const position = (end: End) => 'pin' in end ? v.symbol.pins[end.pin]?.pos : nodes[end.junction]?.pos
  const result: Segment[] = []
  const arms = new Set<string>()
  const turns = new Set<string>()
  for (const [a, b] of t.candidates) {
    const p = position(a), q = position(b)
    if (!p || !q || ![p.x,p.y,q.x,q.y].every(Number.isFinite) ||
        (p.x === q.x) === (p.y === q.y)) return
    if (v.connection_markers?.some(({ position: m }) =>
      m.x >= Math.min(p.x, q.x) && m.x <= Math.max(p.x, q.x) &&
      m.y >= Math.min(p.y, q.y) && m.y <= Math.max(p.y, q.y))) return
    const edge: Leg[] = []
    for (const end of [a,b]) {
      const [start, finish] = end === a ? [p,q] : [q,p]
      const dir: Direction = start.x === finish.x ? (start.y < finish.y ? 'Down' : 'Up') :
        start.x < finish.x ? 'Right' : 'Left'
      const arm = 'pin' in end ? 'p' + end.pin : 'j' + end.junction + dir
      if (arms.has(arm) || ('pin' in end && (blocked.has(end.pin) || t.ports[end.pin]?.direction !== dir))) return
      arms.add(arm)
      edge.push({ end, dir })
    }
    result.push({ arms: edge, routes: [] })
  }
  const paths = new Set<string>()
  for (const [index, { from, to, segments: walk }] of t.routes.entries()) {
    const pair = from + '/' + to
    if (from >= to || !walk.length || paths.has(pair) || t.ports[from]?.object === t.ports[to]?.object) return
    paths.add(pair)
    let current: End = { pin: from }
    let incoming: Direction | undefined
    const visited = new Set<number>()
    for (const i of walk) {
      const segment = result[i]
      if (!segment || !Number.isSafeInteger(i)) return
      const [a,b] = segment.arms
      const [start, finish]: [Leg, Leg] = same(a.end, current) ? [a,b] : [b,a]
      if (!same(start.end, current)) return
      if (incoming) {
        if (!('junction' in current) || visited.has(current.junction)) return
        const j = current.junction
        visited.add(j)
        const key = turn(incoming, start.dir)
        if (!t.junction_links[j]?.some(([u,w]) => turn(u,w) === key)) return
        turns.add(j + key)
      }
      segment.routes.push(index)
      current = finish.end
      incoming = finish.dir
    }
    if (!same(current, { pin: to })) return
  }
  if (result.some(s => !s.routes.length) ||
      t.junction_links.some((links, i) => links.some(([a,b]) => !turns.has(i + turn(a,b))))) return
  return result
}

// Library order can differ from junction order after replay. Match by
// position and verify the original O42 slots and permitted direction pairs.
function sourceJunctions(v: EplanVariant, t: EmaTopology, nodes: Node[]) {
  const anchors = (v.library_anchors ?? []).filter(a => a.source.record === 'O42')
  const at = (p: XY) => [p.x,p.y].join()
  const byPos = new Map(anchors.map(a => [at(a.source.placement), a]))
  if (byPos.size !== anchors.length || byPos.size !== nodes.length ||
      new Set(anchors.map(a => a.source.object)).size !== anchors.length) return
  const result: { name: Corner; object: string }[] = []
  for (const [i, { pos, kind }] of nodes.entries()) {
    const anchor = byPos.get(at(pos))
    if (!anchor?.applied || !anchor.source.object) return
    byPos.delete(at(pos))
    const { name, source, slots } = anchor
    const links = t.junction_links[i]
    if (name === 'CO') {
      if (kind !== 'Corner' || !/^SPECIAL\/70\/[0-3]$/.test(source.master) || links.length !== 1) return
    } else if (name === 'TLRU' || name === 'TOUR') {
      if ((kind && kind !== 'Tee') || source.master !== (name === 'TLRU' ? 'SPECIAL/64/0' : 'SPECIAL/66/0') ||
          links.length !== 2 || !links.every(pair => pair.includes('Down'))) return
    } else return
    const expected = name === 'CO' ? [[2,4],[2,1],[8,1],[8,4]][Number(source.master.slice(-1))] :
      name === 'TLRU' ? [4,8,2] : [4,1,2]
    if (slots.length !== expected.length || slots.some((slot, index) => slot[2] !== expected[index])) return
    const directions = new Set(links.flat())
    const code = { Up: 1, Right: 2, Down: 4, Left: 8 }
    if (directions.size !== links.length + 1 || slots.length !== directions.size ||
        ![...directions].every(d => slots.some(([x,y,k]) => k === code[d] && y === 0 &&
          x === (name !== 'CO' && d === 'Right' ? 2 : 0)))) return
    result.push({ name, object: source.object })
  }
  return result
}

/** A complete view or no wires. Commit graph references and pin IDs only
 * after validating all segments, markers, target devices and junctions. */
export function planWires(v: EplanVariant, t: EmaTopology, links: WindowPort[], models: Models,
  [dx,dy]: [number,number]): WirePlan {
  const empty: WirePlan = { issues: [], wires: [], graphs: [], nativeJunctions: [], nativeWires: [] }
  if (!t.candidates.length) return empty
  const nodes = (v.connections?.junctions ?? []) as Node[]
  const edges = segments(v, t, nodes)
  const anchors = edges && sourceJunctions(v, t, nodes)
  if (!edges || !anchors) return { ...empty, issues: ['连接段、断点或转向关系不完整'] }
  const ports = new Map(links.map(l => [l.pin, l]))
  const devices = new Map<string, WindowPort[]>()
  for (const link of links) {
    const group = devices.get(link.graphId) ?? []
    group.push(link)
    devices.set(link.graphId, group)
  }
  const issues = new Set<string>()
  const active = new Set(edges.flatMap(s => s.arms.flatMap(a => 'pin' in a.end ? [a.end.pin] : [])))
  const ids = new Map<number, number>()
  for (const group of devices.values()) {
    if (!group.some(l => active.has(l.pin))) continue
    const pins = deviceModel(v, group, models, issues)
    if (pins) for (const [i, id] of pins) if (active.has(i)) ids.set(i, id)
  }
  const junctions = anchors.map(({ name }, i) => junctionModel(name, t.junction_links[i], models, issues))
  if (issues.size) return { ...empty, issues: [...issues] }
  const plan: WirePlan = { issues: [], wires: [], graphs: [], nativeWires: [], nativeJunctions: [] }
  for (const [i, { name, object }] of anchors.entries()) {
    const { variant, pins } = junctions[i]!
    const graphId = 'Aj' + i
    const { x,y } = nodes[i].pos
    const symbolInfo = { symbolLibraryName: 'SPECIAL', symbolName: name, variantName: variant, variant }
    plan.graphs.push({ id: graphId, type: 'symbol', position: [x + dx,y + dy], rotation: 0, symbolInfo })
    plan.nativeJunctions.push({ graphId, junction: i, object, symbolName: name, variant,
      pins: [...pins].map(([direction, adsPinId]) => ({ direction, adsPinId })) })
  }
  const resolve = ({ end, dir }: Leg) => 'pin' in end ?
    { graphId: ports.get(end.pin)?.graphId, pin: ids.get(end.pin) } :
    { graphId: 'Aj' + end.junction, pin: junctions[end.junction]?.pins.get(dir) }
  // Preserve direct-wire IDs and from/to ordering in pre-existing views.
  const order = nodes.length ? [...edges.keys()] : t.routes!.map(r => r.segments[0])
  for (const [index, segment] of order.entries()) {
    const { arms: [a,b], routes } = edges[segment]
    const route = routes[0]
    const [from, to] = !nodes.length && !same(a.end, { pin: t.routes![route].from }) ? [b,a] : [a,b]
    const p = resolve(from), q = resolve(to)
    if (!p.graphId || !q.graphId || !p.pin || !q.pin || p.graphId === q.graphId)
      return { ...empty, issues: ['连接段缺少独立的图元或引脚'] }
    const wireId = 'Aw' + index
    plan.wires.push({ id: wireId, fromSymbol: p.graphId, fromPin: p.pin, toSymbol: q.graphId, toPin: q.pin })
    plan.nativeWires.push({ wireId, route, ...(nodes.length && { segment, routes }) })
  }
  for (const [pin, id] of ids) ports.get(pin)!.adsPinId = id
  return plan
}
