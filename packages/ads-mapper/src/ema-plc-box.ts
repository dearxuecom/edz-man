import type { AdsMacroGraphJson, AdsMaterialFeatureItem } from './types/ads.js'
import type { EmaFunction, EplanVariant, Part, XY } from './types/intermediate.js'
import type { groupedPorts } from './ema-connections.js'
import type { PlcLink, PlcWindow } from './ema-plc.js'
import { templateTargets } from './device-points.js'
import { plcFrames } from './ema-plc-frame.js'
import { contactDrawing } from './ema-dual.js'
import { symbolToEaShapes } from './geometry.js'
import { macroRepFromEplanFuncType, macroVariantLetter, repCodeFromMacroRep } from './representation.js'
import { LIB_SPECIAL } from './symbol-rename.js'

// Only a plug-qualified, unique terminal with the same source tuple and
// final ADS definition can identify a material row. Never join on text alone.
export function plcLookup(part: Part, rows: AdsMaterialFeatureItem[], groups: ReturnType<typeof groupedPorts>) {
  const placeholders = new Map<string, string | undefined>()
  const templates = new Map<string, { tuple: string; leaf: string; description: string } | undefined>()
  for (const [f, match] of templateTargets(part)) {
    const label = f.pins?.[0]
    if (!label || f.pins?.length !== 1) continue
    if (match.definition === '1302/1/1' && !match.target && label.endsWith('..')) {
      placeholders.set(label, placeholders.has(label) ? undefined : match.description)
    }
    if (!match.definition.startsWith('300/') && match.definition !== '1302/1/1') continue
    templates.set(label, templates.has(label) || !match.target ? undefined : {
      tuple: match.definition, leaf: match.target.featureDefinition, description: match.description,
    })
  }
  const byLabel = new Map<string, AdsMaterialFeatureItem[]>()
  for (const row of rows) {
    const key = row.linkPointIndex
    if (!key) continue
    const list = byLabel.get(key) ?? []
    list.push(row)
    byLabel.set(key, list)
  }
  // A multiline network connector can omit the plug present in its
  // single-line and overview counterparts. Conflicting evidence vetoes it.
  const plugs = new Map<string, string>()
  for (const links of groups.values()) for (const link of links) {
    const key = link.multilineVariant + ':' + link.multilineObject
    plugs.set(key, plugs.has(key) && plugs.get(key) !== link.plug ? '' : link.plug)
  }
  return {
    plug: (v: EplanVariant, r: EmaFunction) => r.plug || plugs.get(v.variant_id + ':' + r.object) || '',
    placeholder(r: EmaFunction) {
      return r.definition.join('/') === '1302/1/1' && r.plug && r.designation === '.' && r.description &&
        (part.eplan_source ? placeholders.get(r.plug + '..') === r.description : !part.features.length)
    },
    match(label: string, tuple: string, description: string) {
      const t = templates.get(label)
      const candidates = byLabel.get(label) ?? []
      if (!t || t.tuple !== tuple || (description && t.description && t.description !== description)) return
      if (candidates.length !== 1 || candidates[0].featureDefinition !== t.leaf) return
      return candidates[0]
    },
  }
}

type Anchor = NonNullable<EplanVariant['library_anchors']>[number]
type Contact = {
  symbolName: 'PLCCP' | 'NWB1CPPOJIC' | 'DCP'
  variant: PlcLink['variant']
  plug: string
  designation: string
  description: string
  tuple: string
}

// Directions are the *external* ends of the four millimetre stems in
// local Y-down coordinates. Mirrored H points left, unlike unmirrored D.
const directions = {
  Up:    { variant: 'A', dx: 0, dy: 1, orientations: ['0', '4'] },
  Left:  { variant: 'B', dx: 1, dy: 0, orientations: ['1', '7'] },
  Down:  { variant: 'C', dx: 0, dy: -1, orientations: ['2', '6'] },
  Right: { variant: 'D', dx: -1, dy: 0, orientations: ['3', '5'] },
} as const

// The target catalog only has single network contacts. Split an ordered
// bank only at individually measured source slots, never a shared glyph.
const banks = new Map([['260', 5], ['264', 9], ['265', 10]])
function network(v: EplanVariant, r: EmaFunction, a: Anchor, start: number, plug: string): Contact[] | undefined {
  const { source, slots } = a
  const count = banks.get(r.master)
  const single = r.master === '236'
  if (r.definition.join('/') !== '300/4/1' || !a.applied || source.record !== 'O17' ||
      source.object !== r.object || source.master !== 'SPECIAL/' + r.master + '/' + r.orientation ||
      source.plug !== r.plug || source.designations.join(';') !== r.designation ||
      source.descriptions.join(';') !== r.description) return
  if (single) {
    if (a.name !== 'NWBCP' || !plug || slots.length !== 1 || source.descriptions.length > 1 || r.designation || !['0', '2'].includes(r.orientation)) return
  } else if (!count || v.function_type !== 1 || r.orientation !== '6' ||
      a.name !== 'NWB' + count + 'CPPO' || slots.length !== count ||
      source.designations.length !== count || new Set(source.designations).size !== count ||
      source.descriptions.length > count || source.designations.some(n => !n || /^\.+$|[;¶\s]/.test(n))) return

  const down = r.orientation !== '0'
  const points: Contact[] = []
  for (const [j, slot] of slots.entries()) {
    const p = v.symbol.pins[start + j], port = v.topology!.ports[start + j]
    const designation = source.designations[j] ?? '', description = source.descriptions[j] ?? ''
    const label = r.plug && designation ? r.plug + '.' + designation : designation
    if (!p || p.source_object !== r.object || p.source_slot !== j + 1 ||
        port.object !== r.object || port.slot !== j + 1 || port.direction !== (down ? 'Down' : 'Up') ||
        Boolean(p.unnamed) !== single || p.label !== label || (p.description ?? '') !== description ||
        slot.join() !== [4 * j, down ? -4 : 4, down ? 4 : 1].join() ||
        p.pos.x !== source.placement.x + slot[0] || p.pos.y !== source.placement.y - slot[1]) return
    points.push({ symbolName: 'NWB1CPPOJIC', variant: down ? 'C' : 'A', plug, designation, description, tuple: '300/4/1' })
  }
  return points
}

// Hidden slots are retained as evidence only. Both break points must
// bracket that exact measured slot. Do not replace it with a visible DCP.
function isolatedSlot(v: EplanVariant, r: EmaFunction, a: Anchor, pin: number) {
  const p = v.symbol.pins[pin], port = v.topology!.ports[pin]
  const markers = v.connection_markers
  return v.function_type === 1 && r.orientation === '2' && a.name === 'DCPNG' && a.applied &&
    a.source.master === 'SPECIAL/38/2' && a.source.record === 'O17' && a.source.plug === r.plug &&
    a.source.designations.join(';') === '.' && a.source.descriptions.join(';') === r.description &&
    a.slots.length === 1 && a.slots[0].join() === '0,0,4' &&
    p?.unnamed && !p.label && p.source_object === r.object && p.source_slot === 1 &&
    port.direction === 'Down' && port.object === r.object && port.slot === 1 &&
    p.pos.x === a.source.placement.x && p.pos.y === a.source.placement.y &&
    markers?.length === 2 && markers[0].object !== markers[1].object &&
    [-4, 4].every(dy => markers.some(m => m.kind === 'autoconnect break point' && m.object &&
      m.position.x === p.pos.x && m.position.y === p.pos.y + dy))
}

export function plcBox(v: EplanVariant, lookup: ReturnType<typeof plcLookup>, keepSymbols: boolean): PlcWindow | undefined {
  const { symbol, topology, ema_functions: records } = v
  const name = macroVariantLetter(v.variant_id)
  const representationType = macroRepFromEplanFuncType(v.function_type)
  if (!name || !representationType || !records?.length || !topology) return
  const rep = repCodeFromMacroRep(representationType)
  if (rep !== 1 && rep !== 2 && rep !== 4) return
  const boxes = records.filter(r => r.master === '1' ||
    (v.function_type === 2 && r.master === '14' && r.plc_frame))
  if (!boxes.length || boxes.some(r => !r.special || !r.object || r.orientation !== '0' ||
      r.designation || r.definition.join('/') !== '301/1/1')) return

  const terminals = v.library_anchors?.filter(a => a.source.record === 'O17') ?? []
  const anchors = new Map(terminals.map(a => [a.source.object, a]))
  if (anchors.size !== terminals.length) return
  const drawing = contactDrawing(symbol.prims)
  const contacts: (Contact | undefined)[] = []
  let hiddenPin: number | undefined
  for (const r of records) {
    if (boxes.includes(r)) continue
    if (!r.special || !r.object || r.plug.includes('¶')) return
    const a = anchors.get(r.object)
    if (r.master === '38' && a && lookup.placeholder(r)) {
      if (hiddenPin != null || !isolatedSlot(v, r, a, contacts.length)) return
      hiddenPin = contacts.length
      contacts.push(undefined)
      anchors.delete(r.object)
      continue
    }
    if (a) {
      const points = network(v, r, a, contacts.length, lookup.plug(v, r))
      if (!points) return
      contacts.push(...points)
      anchors.delete(r.object)
      continue
    }
    const port = topology.ports[contacts.length], p = symbol.pins[contacts.length]
    const { designation, description, plug } = r
    const tuple = r.definition.join('/')
    const placeholder = r.master === '17' && lookup.placeholder(r)
    if (!p || port.object !== r.object || port.slot !== 1 || p.source_object || p.unnamed) return
    const dcp = r.master === '17' && tuple === '1302/1/1' && v.function_type === 1
    if (placeholder) {
      if (v.function_type !== 1 || p.label !== plug + '..') return
    } else if ((!dcp && (r.master !== '13' ||
        !/^300\/(1\/[1-6]|[23]\/[2456]|4\/1|99\/0)$/.test(tuple))) ||
        (!designation && !(plug && tuple === '300/4/1')) || /^\.+$|[;¶]/.test(designation) ||
        /[;¶]/.test(description) || p.label !== (plug && designation ? plug + '.' + designation : designation)) return
    const d = directions[port.direction]
    if (!d || !d.orientations.some(o => o === r.orientation)) return
    const at = (mm: number): XY => ({ x: p.pos.x + mm * d.dx, y: p.pos.y + mm * d.dy })
    if (!drawing.take('ring', at(4)) || !drawing.take('stem', at(3), p.pos)) return
    contacts.push({ symbolName: dcp ? 'DCP' : 'PLCCP', variant: d.variant,
      plug, designation: placeholder ? '' : designation, description, tuple })
  }
  if (contacts.length !== symbol.pins.length || anchors.size ||
      (v.connection_markers?.length && hiddenPin == null) ||
      !contacts.some(c => c && c.symbolName !== 'DCP')) return

  // Keep the original bounds during layout. Replace only verified borders after translation.
  const prims = drawing.remaining().filter(p => !('Field' in p && (p.Field as {kind: string}).kind === 'Tag'))
  if (prims.filter(p => 'Poly' in p && (p.Poly as {closed: boolean}).closed).length < boxes.length) return
  const prefix = (rep === 1 ? '' : rep === 2 ? 'o' : 's') + name
  const geo = symbolToEaShapes({ ...symbol, prims }, { prefix: prefix + 'g' })
  if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some(s => s.type === 'picture')) return
  const [dx, dy] = geo.originShift
  const graphs: AdsMacroGraphJson[] = []
  const links: PlcLink[] = []
  const positions = new Set<string>()
  const labels = new Set<string>()
  for (const [pin, c] of contacts.entries()) {
    const { pos, internal } = symbol.pins[pin]
    const key = [pos.x, pos.y].join()
    if (internal || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || positions.has(key)) return
    positions.add(key)
    if (!c) continue
    const { symbolName, variant, plug, designation, description } = c
    const label = designation && (plug ? plug + '.' + designation : designation)
    if (label && labels.has(label)) return
    if (label) labels.add(label)
    const row = label ? lookup.match(label, c.tuple, description) : undefined
    const graphId = prefix + 'p' + pin
    const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName, variantName: variant, variant, representationType: rep } as const
    graphs.push({
      id: graphId, type: 'symbol', position: [pos.x + dx, pos.y + dy], rotation: 0, symbolInfo,
      fields: { mainFunction: false, featureDefinition: row?.featureDefinition },
      ...(plug && { param: { plugLocation: plug, plugLocationAuto: plug } }),
      attributeRecord: { ...(designation && { 3003: designation }), ...(description && { 3004: description }),
        ...(plug && { 3301: plug, 3316: plug }) },
    })
    links.push({ pin, graphId, symbolName, variant, qualifiedLabel: label || undefined,
      featureRowId: row?.id, matchingRowCount: row ? 1 : 0 })
  }
  for (const [i, marker] of (v.connection_markers ?? []).entries()) {
    const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: 'ACBP', variantName: 'A', variant: 'A' }
    graphs.push({ id: prefix + 'b' + i, type: 'symbol', symbolInfo, rotation: 0,
      position: [marker.position.x + dx, marker.position.y + dy] })
  }
  const shapes = geo.shapes as AdsMacroGraphJson[]
  const frames = plcFrames(boxes, prims, shapes, links, graphs, prefix, rep, geo.originShift, v, keepSymbols)
  const plcBasePoints = frames.flatMap(f => f.adaptedBase ? [{ boxGraph: f.graphId, ...f.adaptedBase }] : [])
  const content = JSON.stringify({ graphs: [...shapes, ...graphs], wires: [], linkInfos: [], defs: [],
    ...(plcBasePoints.length && { extra: { plcBasePoints } }) })
  return { variant: { name, type: name, representationType, content }, links, hiddenPin, frames, boxCount: boxes.length, kind: 'box', originShift: geo.originShift }
}
