import type { AdsMacroGraphJson, AdsMacroVariant, AdsMaterialFeatureItem } from './types/ads.js'
import type { EmaFunction, EplanVariant, Part, Prim, XY } from './types/intermediate.js'
import { libraryComponent, placeholderPlugs } from './ema-components.js'
import { devicePointName } from './device-points.js'
import { escapeXml, symbolToEaShapes } from './geometry.js'
import { BREAK_NEAR_MM, LIB_IEC, LIB_SPECIAL } from './symbol-rename.js'
import type { WindowPort, wireModels } from './ema-wire-models.js'
import { planWires, type WirePlan } from './ema-wires.js'

interface Placement {
  pin: number
  point: XY
  name: WindowPort['symbolName']
  variant: WindowPort['variant']
  labels: string[]
  source: EmaFunction
}

export interface DualWindow {
  view: EplanVariant
  variant: AdsMacroVariant
  links: WindowPort[]
  foldedPins: { pin: number; marker: string; graphId: string }[]
  isolatedBreaks: { pin: number; marker: string; graphId: string }[]
  nativeWires: WirePlan['nativeWires']
  nativeJunctions: WirePlan['nativeJunctions']
  wireIssues: string[]
  originShift: [number, number]
}

// Match complete OpenECraft ring/stem sets and replayed library lines.
// Do not erase coincident or ambiguous graphics from the device outline.
export function contactDrawing(prims: Prim[]) {
  const index = new Map<string, number | null>()
  const removed = new Set<number>()
  const magenta = new Set<number>()
  const key = (kind: string, a: XY, b?: XY) => [kind, a.x, a.y, b?.x, b?.y].join()
  prims.forEach((prim, i) => {
    const p = prim as Extract<Prim, { Circle: unknown } | { Path: unknown } | { Line: unknown }>
    let k: string
    if ('Circle' in p && p.Circle.color?.join() === '255,0,255' && !p.Circle.fill && p.Circle.r === 1) {
      magenta.add(i)
      k = key('ring', p.Circle.c)
    } else if ('Path' in p && p.Path.color?.join() === '255,0,255' && p.Path.pts.length === 2 &&
        !p.Path.dashed && !p.Path.closed && !p.Path.fill && p.Path.width === 0.25) {
      magenta.add(i)
      k = key('stem', p.Path.pts[0], p.Path.pts[1])
    } else if ('Line' in p && !p.Line.dashed) {
      k = key('line', p.Line.a, p.Line.b)
    } else return
    index.set(k, index.has(k) ? null : i)
  })
  return {
    // For partial drawings, remove the decoder ink only as a complete
    // set. An annotation that happens to touch the pin is not a stem.
    contact(center: XY, outer: XY, inner?: XY) {
      const near = (end: XY) => ({ x:center.x + (end.x-center.x)/4, y:center.y + (end.y-center.y)/4 })
      const keys = [key('ring',center), key('stem',near(outer),outer)]
      if (inner) keys.push(key('stem',{x:(center.x+inner.x)/2,y:(center.y+inner.y)/2},inner))
      const indices = keys.map(k => index.get(k))
      if (indices.every(i => i != null)) return indices as number[]
      return []
    },
    take(kind: string, a: XY, b?: XY) {
      const i = index.get(key(kind, a, b))
      if (i == null || removed.has(i)) return false
      removed.add(i)
      magenta.delete(i)
      return true
    },
    remaining: () => magenta.size ? [] : prims.filter((p, i) => !removed.has(i) &&
      !('Text' in p && (p.Text as { text: string }).text === '')),
  }
}

function render(placements: Placement[], [dx, dy]: [number, number], v: EplanVariant) {
  const graphs: AdsMacroGraphJson[] = []
  const visible = new Set(v.symbol.prims.flatMap(p =>
    'Text' in p ? [(p.Text as { text: string }).text.trim()] : []))
  for (const { point, pin, name, variant, labels, source } of placements) {
    const symbolInfo = { symbolLibraryName: source.special ? LIB_SPECIAL : LIB_IEC, symbolName: name,
      variantName: variant, variant }
    const featureDefinition = name === 'DCP' ? devicePointName(['1302', '1', source.definition[2]]) : undefined
    const description = source.description.split(';').slice(0, name === 'DCP' ? 1 : undefined)
    graphs.push({
      type: 'symbol', id: 'Ap' + pin, position: [point.x + dx, point.y + dy], rotation: 0, symbolInfo,
      fields: { mainFunction: false, featureDefinition },
      ...((labels.length || description.some(Boolean)) && { attributeRecord: {
        ...(labels.length && { 3003: labels.join('¶') }),
        ...(description.some(Boolean) && { 3004: description.join('¶') }) } }),
    })
    // Keep a plug visible even if its source did not carry a separate
    // text primitive. It must never become a fabricated pin designation.
    const texts = source.plug && !visible.has(source.plug) ? [source.plug] : labels
    for (const [j, label] of texts.entries()) {
      if (!label || (j && labels[0] === label)) continue
      const { x, y } = v.symbol.pins[pin + j].pos
      const up = v.topology!.ports[pin + j].direction === 'Up'
      graphs.push({ id: 'At' + (pin + j), type: 'text',
        svg: `<text x="${x + dx}" y="${y + dy + (up ? -1 : 2.5)}" font-size="1.6" text-anchor="middle" fill="#000000">${escapeXml(label)}</text>`,
      } as AdsMacroGraphJson)
    }
  }
  return graphs
}

/** One multiline A box. Validate each O17 against both decoded slots and
 * geometry before replacing any strokes. No partial or material-bound macro. */
export function dualWindow(part: Part, rows: AdsMaterialFeatureItem[],
  models: ReturnType<typeof wireModels>): DualWindow | undefined {
  const views = part.variants?.filter(v => v.function_type === 1)
  if (views?.length !== 1) return
  const [v] = views
  const { symbol, topology, ema_functions: records, connection_markers: markers = [] } = v
  if (v.variant_id !== 0 || !v.macro_source?.path?.toLowerCase().endsWith('.ema') ||
      !symbol?.key?.startsWith('user:ema:') || v.unresolved?.length || v.devices?.length ||
      !topology || topology.ports.length !== symbol.pins.length ||
      !records?.some(r => r.special && r.master === '22') ||
      new Set(records.map(r => r.object)).size !== records.length) return
  const boxes = records.filter(r => r.special && r.master === '0' && r.definition.join('/') === '1303/1/1' && !r.designation)
  if (boxes.length !== 1 || markers.some(m => m.kind !== 'autoconnect break point' || !m.object)) return
  const plugs = placeholderPlugs(part)
  if (!plugs || rows.length + plugs.size !== part.features.filter(f => f.feature_type === 'function-template').length ||
      new Set(markers.map(m => m.object)).size !== markers.length) return
  const anchors = (v.library_anchors ?? []).filter(a => a.source.record === 'O17')
  const library = new Map(anchors.map(a => [a.source.object, a]))
  if (library.size !== anchors.length) return
  const active = new Set(topology.candidates.flat().flatMap(e => 'pin' in e ? [e.pin] : []))
  const usedMarkers = new Set<string>()
  const positions = new Set<string>()
  const drawing = contactDrawing(symbol.prims)
  const placements: Placement[] = [], links: WindowPort[] = []
  const foldedPins: DualWindow['foldedPins'] = []
  let pin = 0
  for (const r of records) {
    if (!r.object || r.description.includes('¶')) return
    if (r === boxes[0]) continue
    const variant = r.orientation === '0' ? 'A' : r.orientation === '2' ? 'C' : null
    if (!variant) return
    const d = variant === 'A' ? 1 : -1
    const def = r.definition.join('/')
    const auxiliary = !r.special || r.master === '236'
    const anchor = library.get(r.object)
    const count = auxiliary ? anchor?.slots.length : r.master === '17' ? 1 : 2
    const labels = r.designation.split(';')
    const graphId = 'Ap' + pin
    const a = symbol.pins[pin]?.pos, b = symbol.pins[pin + 1]?.pos
    if (!a || !count || labels.length !== count || r.description.split(';').length > count) return
    for (let j = 0; j < count; j++) {
      const p = symbol.pins[pin + j], port = topology.ports[pin + j]
      if (!p || p.internal || !port || port.object !== r.object || port.slot !== j + 1 ||
          (p.source_object != null && (p.source_object !== r.object || p.source_slot !== j + 1)) ||
          !Number.isFinite(p.pos.x) || !Number.isFinite(p.pos.y)) return
      const key = [p.pos.x, p.pos.y].join()
      if (positions.has(key)) return
      positions.add(key)
    }
    if (auxiliary) {
      const name = libraryComponent(v, topology, pin, r, anchor)
      if (!anchor || !name || (r.special && active.has(pin))) return
      library.delete(r.object)
      for (let j = 0; j < count; j++) links.push({ pin: pin + j, graphId, symbolName: name, variant })
      placements.push({ pin, point: anchor.source.placement, name, variant, labels: [], source: r })
      pin += count
      continue
    }
    const placeholder = r.plug && r.master === '22' && def === '1302/2/1' &&
      r.designation === '.;' && plugs.delete(r.plug)
    if (r.plug && !placeholder) return
    if (!labels[0] || (!placeholder && labels.some(s => s.trim() !== s || /^\.+$/.test(s) || s.includes('¶'))) ||
        !devicePointName(['1302', '1', r.definition[2]]) ||
        !(count === 1 ? def.startsWith('1302/1/') : r.master === '22' && def.startsWith('1302/2/'))) return
    for (let j = 0; j < count; j++) {
      const p = symbol.pins[pin + j]
      if (p.unnamed || p.pos.x !== a.x || p.label !== (placeholder ? r.plug + '..' : labels[j] || labels[0]) ||
          topology.ports[pin + j].direction !== ((j ? -d : d) === 1 ? 'Up' : 'Down')) return
    }
    let point = a
    let name: WindowPort['symbolName'] = count === 1 ? 'DCP' : 'DCP2'
    if (anchor) {
      const { source, slots } = anchor
      const expected = d > 0 ? [[0,3,1],[0,-1,4]] : [[0,-4,4],[0,1,1]]
      if (!anchor.applied || anchor.name !== name || count !== 2 || source.plug || source.designations.length !== count ||
          source.master !== 'SPECIAL/22/' + r.orientation ||
          source.designations.join(';') !== r.designation || JSON.stringify(slots) !== JSON.stringify(expected) ||
          source.placement.x !== a.x || source.placement.y - slots[0][1] !== a.y ||
          source.placement.y - slots[1][1] !== b.y ||
          !drawing.take('line', a, b)) return
      library.delete(r.object)
      point = source.placement
    } else {
      const at = (mm: number) => ({ x: a.x, y: a.y + mm * d })
      if (!drawing.take('ring', at(4)) || !drawing.take('stem', at(3), a)) return
      if (count === 2) {
        if ((labels[1] && labels[1] !== labels[0]) || b.y !== at(6).y || !drawing.take('stem', at(5), b)) return
        point = at(4)
      }
    }
    if (name === 'DCP2') {
      const hits = markers.filter(m => m.position.x === b.x && d * (m.position.y - b.y) >= 0 &&
        d * (m.position.y - point.y) <= BREAK_NEAR_MM)
      if (hits.length) {
        if (hits.length !== 1 || active.has(pin + 1) || usedMarkers.has(hits[0].object) ||
            (labels[1] && labels[1] !== labels[0])) return
        usedMarkers.add(hits[0].object)
        foldedPins.push({ pin: pin + 1, marker: hits[0].object, graphId })
        name = 'DCP'
        point = a
      }
    }
    const visible = name === 'DCP' ? 1 : 2
    for (let j = 0; j < visible; j++) links.push({ pin: pin + j, graphId, symbolName: name, variant })
    placements.push({ pin, point, name, variant, labels: placeholder ? [] : labels.slice(0, visible), source: r })
    pin += count
  }
  if (library.size || plugs.size || pin !== symbol.pins.length) return
  // An IEC pin can carry its own ACBP. Require a unique unused port
  // directly at the marker or within 2 mm in the outward direction.
  const isolatedBreaks: DualWindow['isolatedBreaks'] = []
  const stopped = new Set<number>()
  for (const m of markers) {
    if (usedMarkers.has(m.object)) continue
    const hits = links.filter(l => {
      const p = symbol.pins[l.pin]
      const delta = (m.position.y - p.pos.y) * (topology.ports[l.pin].direction === 'Up' ? -1 : 1)
      return p.unnamed && l.symbolName !== 'NWB1CPPOJIC' && m.position.x === p.pos.x && delta >= 0 && delta <= 2
    })
    if (hits.length !== 1 || active.has(hits[0].pin) || stopped.has(hits[0].pin)) return
    stopped.add(hits[0].pin)
    isolatedBreaks.push({ pin: hits[0].pin, marker: m.object, graphId: 'Ab' + isolatedBreaks.length })
  }
  const prims = drawing.remaining()
  if (!prims.some(p => 'Poly' in p && (p.Poly as { closed: boolean }).closed)) return
  const geo = symbolToEaShapes({ ...symbol, prims }, { prefix: 'Ag' })
  if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some(s => s.type === 'picture')) return
  const graphs = [...geo.shapes, ...render(placements, geo.originShift, v)]
  for (const { graphId, marker } of isolatedBreaks) {
    const { x, y } = markers.find(m => m.object === marker)!.position
    const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: 'ACBP', variant: 'A', variantName: 'A' }
    graphs.push({ type: 'symbol', id: graphId, symbolInfo, rotation: 0,
      position: [x + geo.originShift[0], y + geo.originShift[1]] })
  }
  const plan = planWires(v, topology, links, models, geo.originShift)
  graphs.push(...plan.graphs)
  return {
    view: v, links, foldedPins, isolatedBreaks, originShift: geo.originShift,
    nativeWires: plan.nativeWires, nativeJunctions: plan.nativeJunctions, wireIssues: plan.issues,
    variant: { name: 'A', type: 'A', representationType: 'Multi-line',
      content: JSON.stringify({ graphs, wires: plan.wires, linkInfos: [], defs: [] }) },
  }
}
