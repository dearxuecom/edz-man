import type { AdsMacroGraphJson, AdsMacroVariant, AdsMaterialFeatureItem } from './types/ads.js'
import type { EplanVariant, Part } from './types/intermediate.js'
import type { PlcFrame } from './ema-plc-frame.js'
import type { wireModels } from './ema-wire-models.js'
import { planWires, type WirePlan } from './ema-wires.js'
import { applyPlcAddresses, type PlcAddressMap, type PlcPoint } from './ema-plc-address.js'
import { plcBox, plcLookup } from './ema-plc-box.js'
import type { groupedPorts } from './ema-connections.js'
import { macroVariantLetter } from './representation.js'
import { symbolToEaShapes } from './geometry.js'
import { LIB_IEC } from './symbol-rename.js'

export type PlcLink = {
  symbolName: 'PLC_CBOX_LEFT' | 'PLC_CBOX_CON' | 'PLCCP' | 'NWB1CPPOJIC' | 'DCP'
  variant: 'A' | 'B' | 'C' | 'D'
  qualifiedLabel?: string
  featureRowId?: number
  graphId: string
  pin: number
  matchingRowCount: number
  adsPinId?: number
  plc?: PlcPoint
}
export type PlcWindow = {
  variant: AdsMacroVariant
  links: PlcLink[]
  originShift: [number, number]
  kind: 'strip' | 'box'
  hiddenPin?: number
  boxCount?: number
  frames?: PlcFrame[]
  plan?: WirePlan
}

// A plug strip can omit the designation attribute or supply a single value.
// Keep the caption and measured terminals independently of the article.
// IEC 352 variant G and IEC 351 variant C both place a downward terminal
// at the origin. The ADS PLC family folds G to C. Check the measured
// direction as well as the letter to exclude rotated or mirrored groups.
function strip(view: EplanVariant): PlcWindow | undefined {
  const name = macroVariantLetter(view.variant_id)
  const { symbol, topology, ema_functions: records, library_anchors: anchors } = view
  if (view.function_type !== 1 || view.connection_markers?.length || !name || !records?.length || !topology ||
      records.length !== symbol.pins.length || anchors?.length !== records.length) return
  const plug = records[0].plug
  const down = records[0].orientation === '6'
  const variant = down ? 'C' : 'A'
  const graphs: AdsMacroGraphJson[] = []
  let dx = 0, dy = 0
  if (symbol.prims.length || plug) {
    const prim = symbol.prims[0]
    const text = prim && 'Text' in prim ? prim.Text as { text?: string } : undefined
    if (!plug || symbol.prims.length !== 1 || text?.text !== plug) return
    const geo = symbolToEaShapes(symbol, { prefix: name + 'g', allowFlatDrawing: true })
    if (!geo || geo.renderedPrimCount !== 1 || geo.shapes.some(g => g.type !== 'text')) return
    // Apply the very same translation to caption and device coordinates.
    graphs.push(...geo.shapes as AdsMacroGraphJson[])
    ;[dx, dy] = geo.originShift
  }
  const links: PlcLink[] = []
  const seen = new Set<number>()
  for (const [pin, r] of records.entries()) {
    const port = topology.ports[pin], p = symbol.pins[pin], a = anchors[pin]
    const symbolName = pin ? 'PLC_CBOX_CON' : 'PLC_CBOX_LEFT'
    const master = pin ? '351' : '352'
    const label = r.designation && plug ? plug + '.' + r.designation : r.designation
    if (!r.object || r.special || r.master !== master || r.orientation !== (down ? (pin ? '2' : '6') : '0') ||
        r.definition[0] !== '300' || /[;¶\r\n]/.test(r.designation) || /^\.+$/.test(r.designation) ||
        r.plug !== plug || /[;¶]/.test(r.description) ||
        a.name !== symbolName || !a.applied || a.source.record !== 'O17' ||
        a.source.master !== 'IEC_symbol/' + master + '/' + r.orientation || a.source.object !== r.object ||
        a.source.plug !== plug || a.source.designations.length > 1 || (a.source.designations[0] ?? '') !== r.designation ||
        a.source.descriptions.length > 1 || (a.source.descriptions[0] ?? '') !== r.description ||
        a.slots.length !== 1 || a.slots[0].join() !== (down ? '0,0,4' : '0,0,1') ||
        port.object !== r.object || port.slot !== 1 || port.direction !== (down ? 'Down' : 'Up') ||
        p.internal || Boolean(p.unnamed) !== !label || p.label !== label || p.source_object !== r.object || p.source_slot !== 1 ||
        p.pos.x !== a.source.placement.x || p.pos.y !== a.source.placement.y ||
        !Number.isFinite(p.pos.x) || !Number.isFinite(p.pos.y) ||
        p.pos.y !== symbol.pins[0].pos.y || seen.has(p.pos.x)) return
    seen.add(p.pos.x)
    const graphId = name + 'p' + pin
    links.push({ graphId, pin, symbolName, variant, matchingRowCount: 0, qualifiedLabel: label || undefined })
    const symbolInfo = { symbolLibraryName: LIB_IEC, symbolName, variantName: variant, variant, representationType: 1 as const }
    graphs.push({
      type: 'symbol', id: graphId, position: [p.pos.x + dx, p.pos.y + dy], rotation: 0,
      symbolInfo,
      fields: { mainFunction: false },
      ...(plug && { param: { plugLocation: plug, plugLocationAuto: plug } }),
      attributeRecord: { ...(plug && { 3301: plug, 3316: plug }), ...(r.designation && { 3003: r.designation }),
        ...(r.description && { 3004: r.description }) },
    })
  }
  const content = JSON.stringify({ graphs, wires: [], linkInfos: [], defs: [] })
  return { variant: { name, type: name, representationType: 'Multi-line', content }, links, kind: 'strip', originShift: [dx, dy] }
}

export function plcWindows(part: Part, rows: AdsMaterialFeatureItem[], groups: ReturnType<typeof groupedPorts>,
  models: ReturnType<typeof wireModels>, addresses: PlcAddressMap, keepSymbols: boolean, addressCode?: number) {
  const views = part.variants?.filter(v => [1, 2, 4].includes(v.function_type))
    .sort((a, b) => a.function_type - b.function_type || a.variant_id - b.variant_id)
  const path = views?.[0]?.macro_source?.path
  if (!views?.length || !path?.toLowerCase().endsWith('.ema') ||
      views.some(v => v.macro_source?.path !== path) ||
      new Set(views.map(v => v.function_type + ':' + v.variant_id)).size !== views.length ||
      !views.some(v => v.ema_functions?.some(r => r.special ? r.master === '1' : r.master === '352'))) return
  const lookup = plcLookup(part, rows, groups)
  const result = new Map<EplanVariant, PlcWindow>()
  for (const view of views) {
    const { symbol, topology, ema_functions: records } = view
    // A candidate path may only become a wire through planWires. Keep
    // complex devices and potential transfers out of this renderer.
    if (!records?.length || !symbol?.key?.startsWith('user:ema:') || !symbol.pins.length ||
        !topology || topology.ports.length !== symbol.pins.length || topology.transfer_pins.length ||
        view.devices?.length || view.transfers?.length ||
        (view.connections && Object.entries(view.connections).some(([k, values]) => k !== 'junctions' && values.length)) ||
        (view.function_type !== 1 && (topology.candidates.length || topology.junction_links.length)) ||
        symbol.bridges?.length || view.unresolved?.length ||
        new Set(records.map(r => r.object)).size !== records.length) continue
    const item = strip(view) ?? plcBox(view, lookup, keepSymbols)
    if (item) result.set(view, item)
  }
  // Require an A drawing in each exported representation. A failed A must
  // never silently promote a later letter or mix two distinct source files.
  const primary = new Set([...result.keys()].filter(v => v.variant_id === 0).map(v => v.function_type))
  for (const v of result.keys()) if (!primary.has(v.function_type)) result.delete(v)
  if (!result.size) return
  applyPlcAddresses(part.part_number || part.id, result, addresses, addressCode)
  for (const [view, item] of result) {
    if (!view.topology?.candidates.length) continue
    // Never connect a placeholder plug, an anonymous strip or an
    // approximate network contact to a project wire.
    const routable = item.links.filter(l => l.qualifiedLabel && (l.symbolName === 'PLCCP' || l.symbolName === 'DCP'))
    const plan = planWires(view, view.topology, routable, models, item.originShift)
    item.plan = plan
    if (!plan.wires.length) continue
    const content = JSON.parse(item.variant.content!)
    content.wires = plan.wires
    content.graphs.push(...plan.graphs)
    item.variant.content = JSON.stringify(content)
  }
  return result
}
