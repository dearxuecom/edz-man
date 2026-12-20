import type { AdsMacroGraphJson } from './types/ads.js'
import type { EmaFunction, EplanVariant, Prim, XY } from './types/intermediate.js'
import type { PlcLink } from './ema-plc.js'
import { LIB_SPECIAL } from './symbol-rename.js'

type Frame = NonNullable<EmaFunction['plc_frame']>
export interface PlcBasePoint {
  graphId: string
  object: string
  slot: number
  role: 'common' | 'network'
  originalSymbol: 'PLCCP' | 'NWB1CPPOJIC'
  originalDefinition?: string
}

export type PlcFrame = {
  object: string
  graphId: string
  native: boolean
  members: string[]
  adaptedBase?: PlcBasePoint
}

// A DCP can represent an existing common or a single network socket at its
// measured position. Never allocate a new pin, move a contact, or retype an
// addressable or routed signal. Prefer a return over a network socket.
function baseCandidates(view: EplanVariant, links: PlcLink[], byId: Map<string, AdsMacroGraphJson>) {
  const t = view.topology!
  const busy = new Set<number>()
  for (const [a,b] of [...t.candidates, ...t.blocked]) {
    if ('pin' in a) busy.add(a.pin)
    if ('pin' in b) busy.add(b.pin)
  }
  const records = new Map(view.ema_functions!.map(o => [o.object, o]))
  const options = new Map<string, PlcBasePoint>()
  for (const { graphId, pin, symbolName, qualifiedLabel } of links) {
    if (busy.has(pin) || (symbolName !== 'PLCCP' && symbolName !== 'NWB1CPPOJIC')) continue
    const { object, slot } = t.ports[pin]
    const o = records.get(object)
    if (!o?.special || o.plc?.address || o.plc?.channel || o.plc?.dataType) continue
    const tuple = o.definition.join('/')
    const graph = byId.get(graphId)!
    const desc = String(graph.attributeRecord?.[3004] ?? '').trim()
    const common = qualifiedLabel && (
      ((tuple === '300/2/6' || tuple === '300/3/6' || tuple === '300/4/1') && /^\d*M$/i.test(desc)) ||
      (tuple === '300/99/0' && /^GND(?: IN)?$/i.test(desc)))
    const network = !qualifiedLabel && view.function_type === 2 && tuple === '300/4/1' &&
      o.master === '236' && o.plug && !o.designation && symbolName === 'NWB1CPPOJIC'
    if (!common && !network) continue
    options.set(graphId, { graphId, object, slot, role: common ? 'common' : 'network',
      originalSymbol: symbolName, originalDefinition: graph.fields?.featureDefinition })
  }
  return options
}

function matches(prim: Prim, f: Frame) {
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

// Only replace an exact source border. Nearby annotation rectangles are not
// boxes. Each terminal must belong unambiguously to a single source frame.
export function plcFrames(boxes: EmaFunction[], prims: Prim[], shapes: AdsMacroGraphJson[],
  links: PlcLink[], contacts: AdsMacroGraphJson[], prefix: string, rep: 1 | 2 | 4,
  [dx,dy]: [number, number], view: EplanVariant, keepSymbols: boolean): PlcFrame[] {
  const frames: PlcFrame[] = []
  const byId = new Map(contacts.map(g => [g.id, g]))
  const owners = new Map<string, PlcFrame>()
  const outlines = new Set<number>()
  for (const box of boxes) {
    const f = box.plc_frame
    if (!f || f.width < 1 || f.height < 1 || ![f.x,f.y,f.width,f.height].every(Number.isFinite)) return []
    const indices = prims.flatMap((p,i) => matches(p, f) ? [i] : [])
    if (indices.length !== 1 || outlines.has(indices[0])) return []
    outlines.add(indices[0])
    const graphId = prefix + 'g' + (indices[0] + 1)
    if (!shapes.some(g => g.id === graphId && g.type === 'polygon')) return []
    const frame: PlcFrame = { object: box.object, graphId, native: false, members: [] }
    for (const { graphId: member } of links) {
      const [x,y] = byId.get(member)!.position!.map(Number)
      if (x < f.x + dx - 0.001 || x > f.x + dx + f.width + 0.001 ||
          y < f.y + dy - 0.001 || y > f.y + dy + f.height + 0.001) continue
      if (owners.has(member)) return []
      owners.set(member, frame)
      frame.members.push(member)
    }
    frames.push(frame)
  }
  if (owners.size !== links.length) return []
  const options = keepSymbols ? new Map<string, PlcBasePoint>() : baseCandidates(view, links, byId)
  const byGraph = new Map(links.map(l => [l.graphId, l]))
  for (const [i, frame] of frames.entries()) {
    if (!frame.members.some(id => byId.get(id)!.symbolInfo?.symbolName === 'DCP')) {
      const choices = frame.members.flatMap(id => options.get(id) ?? [])
      const base = choices.find(c => c.role === 'common') ?? choices[0]
      if (!base) continue
      const graph = byId.get(base.graphId)!
      graph.symbolInfo!.symbolName = 'DCP'
      // The original leaf belongs to the material row. Let ADS select the
      // system DCP leaf for this graph, keeping the old leaf in provenance.
      if (graph.fields) delete graph.fields.featureDefinition
      byGraph.get(base.graphId)!.symbolName = 'DCP'
      frame.adaptedBase = base
    }
    const f = boxes[i].plc_frame!
    const index = shapes.findIndex(g => g.id === frame.graphId)
    const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: 'PLCC', variant: 'A', variantName: 'A', representationType: rep }
    shapes[index] = {
      id: frame.graphId, type: 'symbol', rotation: 0, position: [f.x + dx, f.y + dy],
      width: f.width, height: f.height,
      symbolInfo,
      fields: { bpDirection: 'In/Out', mainFunction: true, featureCategoryName: 'PLC盒子',
        ...(/^[A-Z]{1,8}$/.test(f.mark) && { markLetter: f.mark }) },
    }
    for (const member of frame.members) byId.get(member)!.boxGraph = frame.graphId
    frame.native = true
  }
  return frames
}
