import type { EmaFunction, EplanVariant, EmaTopology, Part } from './types/intermediate.js'
import { templateTargets } from './device-points.js'

type Anchor = NonNullable<EplanVariant['library_anchors']>[number]
type PlacementRule = { name: string; definition: string; slots: number[][] }
const vertical = [[0,4,1],[0,-4,4]]

// Source O17 layouts measured in ema_anchors.rs. Never treat a source
// master number as an ADS catalog number or infer a pin from a label.
const components = {
  'IEC_symbol/1/0':    { name: 'S', definition: '201/1/2', slots: vertical },
  'IEC_symbol/2/0':    { name: 'O', definition: '202/1/2', slots: vertical },
  'IEC_symbol/35/0':   { name: 'SSD', definition: '600/1/2', slots: vertical },
  'IEC_symbol/50/0':   { name: 'F1', definition: '500/1/1', slots: vertical },
  'IEC_symbol/119/0':  { name: 'RST2', definition: '1203/1/1', slots: vertical },
  'IEC_symbol/99/0':   { name: 'VTHY3', definition: '1204/2/1', slots: [[8,4,1],[8,-4,4],[0,-4,4]] },
  'IEC_symbol/1012/0': { name: 'W3', definition: '203/1/2', slots: [[0,4,1],[4,-4,4],[8,4,1]] },
  'IEC_symbol/57/0':   { name: 'G32', definition: '802/99/1', slots: [[0,8,1],[0,-8,4],[8,8,1],[16,8,1],[16,-8,4]] },
  'SPECIAL/236/2':     { name: 'NWBCP', definition: '300/4/1', slots: [[0,-4,4]] },
} as const satisfies Record<string, PlacementRule>
type Rule = (typeof components)[keyof typeof components]
export type ComponentName = Exclude<Rule['name'], 'NWBCP'> | 'NWB1CPPOJIC'

/** Only unnumbered components. The ADS network contact is a functional
 * approximation for a single isolated port, never a multi-terminal group. */
export function libraryComponent(v: EplanVariant, t: EmaTopology, pin: number, r: EmaFunction,
  anchor: Anchor | undefined): ComponentName | undefined {
  if (!anchor?.applied || anchor.source.record !== 'O17') return
  const { source, slots, name } = anchor
  const master = [r.special ? 'SPECIAL' : 'IEC_symbol', r.master, r.orientation].join('/')
  const rule = components[master as keyof typeof components]
  if (!rule || source.master !== master || name !== rule.name || rule.definition !== r.definition.join('/') ||
      source.plug !== r.plug || Boolean(r.plug) !== r.special ||
      source.designations.length !== slots.length || source.designations.join(';') !== r.designation ||
      r.designation.replace(/;/g, '') || r.description.replace(/;/g, '') ||
      JSON.stringify(rule.slots) !== JSON.stringify(slots)) return
  for (const [j, [x, y, dir]] of slots.entries()) {
    const p = v.symbol.pins[pin + j], port = t.ports[pin + j]
    if (!p?.unnamed || p.label || p.source_object !== r.object || p.source_slot !== j + 1 ||
        port.direction !== (dir === 1 ? 'Up' : 'Down') ||
        p.pos.x !== source.placement.x + x || p.pos.y !== source.placement.y - y) return
  }
  return rule.name === 'NWBCP' ? 'NWB1CPPOJIC' : rule.name
}

// A plug plus "." is a source placeholder. Require a unique vetoed XML
// template for it, retain the plug text and never invent a material row.
export function placeholderPlugs(part: Part) {
  const plugs = new Set<string>()
  for (const [f, m] of templateTargets(part)) {
    const label = f.pins?.join(' ')
    if (m.target === null && m.definition === '1302/2/1' && label?.endsWith('..')) {
      const plug = label.slice(0, -2)
      if (!plug || plugs.has(plug)) return
      plugs.add(plug)
    }
  }
  return plugs
}
