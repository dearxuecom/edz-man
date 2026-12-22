import type { WindowPort } from './ema-wire-models.js'
import type { PlcLink, plcWindows } from './ema-plc.js'
import type { DualWindow } from './ema-dual.js'
import type { AdsMaterialFeatureItem } from './types/ads.js'
import type { EplanVariant, Part, UserSymbol } from './types/intermediate.js'
import { devicePointName, dualDescription, templateTargets } from './device-points.js'
import { devicePins, matchingRows, type windowPinLinks } from './ema-window.js'

function pinGraph(symbol: UserSymbol, matched?: ReturnType<typeof devicePins>, topology?: EplanVariant['topology'],
  routeRows?: Map<number, number>) {
  const pins = symbol.pins ?? []
  const bridges = symbol.bridges ?? []
  const isPin = (index: number) => Number.isInteger(index) && index >= 0 && index < pins.length
  const valid = bridges.filter(([a, b]) => isPin(a) && isPin(b) && a !== b)
  return {
    pins: pins.map((p, i) => ({
      label: p.label, pos: p.pos, internal: p.internal, object: p.source_object ?? topology?.ports[i].object ?? matched?.[i].object,
      slot: p.source_slot ?? topology?.ports[i].slot, direction: topology?.ports[i].direction,
      featureRowId: routeRows?.get(i),
      description: p.description, unnamed: p.unnamed,
    })),
    // Zero-based indices reference this array, including internal pins.
    bridges: valid, invalidBridgeCount: bridges.length - valid.length,
  }
}

type AnchorSource = NonNullable<EplanVariant['library_anchors']>[number]['source']

/** A bus glyph in a single-line or overview drawing may stand for a whole
 * plug. Cross-reference its ordered terminals to a unique multiline master.
 * Never add coincident physical pins or infer a bridge from this association. */
export function groupedPorts(part: Part) {
  type Link = { object: string; plug: string; terminals: string[]; multilineObject: string; multilineVariant: number }
  const result = new Map<EplanVariant, Link[]>()
  const candidates = new Map<string, { object: string; variant: number; plug: string }[]>()
  const signature = (view: EplanVariant, source: AnchorSource) =>
    JSON.stringify([view.macro_source?.path, source.designations, source.descriptions])
  for (const view of part.variants ?? []) {
    if (view.function_type !== 1 || !view.macro_source?.path) continue
    for (const { applied, source, slots } of view.library_anchors ?? []) {
      if (!applied || !/^SPECIAL\/(260|264|265)\/6$/.test(source.master) ||
          source.designations.length !== slots.length ||
          !view.ema_functions?.some(r => r.object === source.object && r.definition.join('/') === '300/4/1')) continue
      const key = signature(view, source)
      const list = candidates.get(key) ?? []
      list.push({ object: source.object, variant: view.variant_id, plug: source.plug })
      candidates.set(key, list)
    }
  }
  if (!candidates.size) return result
  const templates = templateTargets(part)
  const labels = new Map<string, boolean>()
  for (const f of part.features) {
    if (f.feature_type !== 'function-template' || f.pins?.length !== 1) continue
    const label = f.pins[0]
    labels.set(label, !labels.has(label) && templates.get(f)?.definition === '300/4/1')
  }
  for (const view of part.variants ?? []) {
    const expected = view.function_type === 2 ? 'SPECIAL/236/2' : view.function_type === 4 ? 'SPECIAL/13/7' : null
    if (!expected) continue
    for (const { source, slots, applied } of view.library_anchors ?? []) {
      if (applied || source.master !== expected || !source.plug || slots.length !== 1 ||
          source.designations.length < 2 || source.designations.some(n => !n || /^\.+$/.test(n))) continue
      const matches = candidates.get(signature(view, source))?.filter(m => !m.plug || m.plug === source.plug)
      const terminals = source.designations.map(n => source.plug + '.' + n)
      if (matches?.length !== 1 || terminals.some(t => !labels.get(t)) ||
          new Set(terminals).size !== terminals.length) continue
      const links = result.get(view) ?? []
      links.push({ object: source.object, plug: source.plug, terminals,
        multilineObject: matches[0].object, multilineVariant: matches[0].variant })
      result.set(view, links)
    }
  }
  return result
}

// Resolve a route endpoint only when its O17, source template and final
// material row all agree. A DCP2 has two physical slots but one material
// designation, which can include spaces ("OUT 1 (2)"). Never split on spaces.
function routeRowLookup(part: Part, rows: AdsMaterialFeatureItem[]) {
  const unique = <T>(map: Map<string, T | undefined>, key: string, value: T) =>
    map.set(key, map.has(key) ? undefined : value)
  const targets = new Map<string, string | undefined>()
  for (const [feature, match] of templateTargets(part)) {
    if (!feature.pins?.length || !match.target || !match.definition.startsWith('1302/')) continue
    const label = feature.pins.flatMap(p => p.split('¶')).filter(Boolean).join(' ')
    unique(targets, label, match.definition)
  }
  const byLabel = new Map<string, AdsMaterialFeatureItem | undefined>()
  for (const row of rows) if (row.linkPointIndex) unique(byLabel, row.linkPointIndex, row)

  return (view: EplanVariant, graph: NonNullable<EplanVariant['topology']>, all = false) => {
    if (!all && !graph.routes?.length) return
    const objects = new Map<string, string | undefined>()
    const matches = new Map<string, number>()
    for (const f of view.ema_functions ?? []) {
      if (!f.special || f.plug || !f.designation) continue
      const slots = f.designation.split(';').map(s => s.trim())
      const label = slots[0]
      if (!label || /^\.+$/.test(label) || slots.some(n => n && n !== label)) continue
      const [category, group, id] = f.definition
      if (category !== '1302' || !((group === '1' && f.master === '17' && slots.length === 1) ||
          (group === '2' && f.master === '22' && slots.length <= 2))) continue
      unique(objects, label, f.object)
      const index = slots.filter(Boolean).join(' ')
      const row = byLabel.get(index)
      const dual = group === '2' && row?.symbolLibraryName === 'SPECIAL' && row.symbolName === 'DCP2' &&
        (id === '1' ? !row.featureDesc : !!row.featureDesc && row.featureDesc === dualDescription(id))
      if (targets.get(index) === f.definition.join('/') && row?.id != null &&
          (dual || row.featureDefinition === devicePointName([category, '1', id]))) matches.set(f.object, row.id)
    }
    const result = new Map<number, number>()
    const indices = all ? graph.ports.keys() : graph.routes!.flatMap(r => [r.from, r.to])
    for (const i of indices) {
      const pin = view.symbol.pins[i]
      const port = graph.ports[i]
      if (!pin?.label || pin.unnamed || !port || objects.get(pin.label) !== port.object) continue
      const id = matches.get(port.object)
      if (id != null) result.set(i, id)
    }
    return result
  }
}

interface WindowLink extends Partial<Omit<WindowPort, 'symbolName' | 'variant'>> {
  symbolName?: WindowPort['symbolName'] | PlcLink['symbolName']
  variant?: PlcLink['variant']
  graphId: string
  pin: number
  qualifiedLabel?: string
  plc?: PlcLink['plc']
  definitionConflict?: boolean
  primaryPin?: number
  featureRowId?: number
  matchingRowCount: number
  peGroup?: { sourcePosition: string; phases: string[] }
}

/** Potential transfer is not evidence of a physical wire. Keep the raw marker
 * positions and native pin indices in the same local EMA coordinate frame. */
export function emaConnections(part: Part, rows: AdsMaterialFeatureItem[], linkWindow: ReturnType<typeof windowPinLinks> | undefined,
  dual?: DualWindow, plc?: ReturnType<typeof plcWindows>, ports = groupedPorts(part),
  drawings?: { functionType: number; variantId: number; resolved: string[] }[]) {
  const linkRoutes = dual || part.variants?.some(v => v.topology?.routes?.length) ? routeRowLookup(part, rows) : undefined
  return (part.variants ?? []).flatMap(v => {
    const { symbol, connection_markers: markers, transfers, connections, unresolved } = v
    if (!symbol) return []
    const devices = v.devices?.filter(d => d.symbol.bridges?.length).map(d => ({
      tag: d.tag, position: d.position, ...pinGraph(d.symbol),
    }))
    const objects = v.ema_functions
    const graph = v.topology?.ports.length === symbol.pins?.length ? v.topology : undefined
    if (!(symbol.bridges?.length || devices?.length || markers?.length || transfers?.length ||
      connections || graph || objects?.length || unresolved?.length || v.library_anchors?.length)) return []
    const window = plc?.get(v)
    const resolved = new Set(drawings?.find(d => d.functionType === v.function_type && d.variantId === v.variant_id)?.resolved)
    const recovered = (r: unknown) => !!r && resolved.has((r as AnchorSource).object)
    const complex = dual?.view === v ? dual : undefined
    const plan = window?.plan ?? complex
    const rowMap = graph && linkRoutes?.(v, graph, !!complex)
    const routed = complex ? new Set(graph?.routes?.flatMap(r => [r.from, r.to])) : undefined
    const routeRows = routed && rowMap ? new Map([...rowMap].filter(([pin]) => routed.has(pin))) : rowMap
    const windowPins: WindowLink[] | undefined = complex ? complex.links.map(l => ({
      ...l, primaryPin: l.pin, featureRowId: rowMap?.get(l.pin), matchingRowCount: rowMap?.has(l.pin) ? 1 : 0,
    })) : window?.links ?? linkWindow?.(v)
    return [{
      path: v.macro_source?.path, functionType: v.function_type, variantId: v.variant_id,
      ...pinGraph(symbol, devicePins(v), graph, routeRows),
      objects, markers, transfers, connections, devices, libraryAnchors: v.library_anchors,
      unresolved: resolved.size ? unresolved?.filter(r => !recovered(r)) : unresolved,
      resolvedReferences: resolved.size ? unresolved?.filter(recovered) : undefined,
      groupedPorts: ports.get(v), windowPins,
      plcFrames: window?.frames, plcBoxCount: window?.boxCount,
      plcKind: window?.kind, plcOriginShift: window?.originShift, hiddenPlcPin: window?.hiddenPin,
      foldedPins: complex?.foldedPins, isolatedBreaks: complex?.isolatedBreaks,
      nativeJunctions: plan?.nativeJunctions, wireIssues: window?.plan?.issues ?? complex?.wireIssues,
      nativeWires: plan?.nativeWires, windowOriginShift: complex?.originShift ?? (window?.plan && window.originShift),
      topology: graph && {
        junctionLinks: graph.junction_links, transferPins: graph.transfer_pins,
        candidates: graph.candidates, blocked: graph.blocked,
        routes: graph.routes, untraced: graph.untraced,
      },
    }]
  })
}

/** Apply A186 only to unique, concordant pins. A must cover all applicable
 * device rows with the exact tuple and multiplicity. Secondary views may veto an
 * ambiguous description but never supply one missing from A. */
export function applyEmaDescriptions(part: Part, rows: AdsMaterialFeatureItem[]): number {
  const views = (part.variants ?? []).filter(v => v.function_type === 1)
  const full = views.filter(v => v.variant_id === 0)
  if (full.length !== 1 || !full[0].macro_source?.path ||
      rows.length !== part.features.filter(f => f.feature_type === 'function-template').length) return 0
  const primary = full[0]
  const points = devicePins(primary)
  if (!points) return 0
  rows = matchingRows(points, rows)
  if (points.length !== rows.length) return 0
  const names = new Map<string, string>()
  const counts = new Map<string, number>()
  const key = (label: string, definition?: string) => JSON.stringify([label, definition])
  for (const [i, point] of points.entries()) {
    const label = primary.symbol.pins[i].label
    const k = key(label, devicePointName(point.definition))
    counts.set(k, (counts.get(k) ?? 0) + 1)
    names.set(label, names.has(label) ? '' : point.description)
  }
  for (const row of rows) {
    const k = key(row.linkPointIndex ?? '', row.featureDefinition)
    const count = counts.get(k)
    if (!count) return 0
    counts.set(k, count - 1)
  }
  for (const v of views) {
    if (v === primary) continue
    const other = devicePins(v)
    if (!other || v.macro_source?.path !== primary.macro_source?.path) return 0
    for (const [i, point] of other.entries()) {
      const label = v.symbol.pins[i].label
      if (point.description && names.get(label) !== point.description) names.delete(label)
    }
  }
  let added = 0
  for (const row of rows) {
    const description = names.get(row.linkPointIndex ?? '')
    if (description && !row.linkPointDesc) {
      row.linkPointDesc = description
      added++
    }
  }
  return added
}
