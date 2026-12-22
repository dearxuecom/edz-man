import type { AdsMacroGraphJson as Graph } from './types/ads.js'
import { EA_MM_TO_PX } from './types/ads.js'
import type { EmaFunction, EplanVariant, Prim, XY } from './types/intermediate.js'
import type { groupedPorts } from './ema-connections.js'
import { contactDrawing } from './ema-dual.js'
import { matchesBoxBorder, type SymbolGeometry } from './geometry.js'
import { macroRepFromEplanFuncType, macroVariantLetter, repCodeFromEplanFuncType } from './representation.js'
import { LIB_IEC, LIB_SPECIAL } from './symbol-rename.js'
import { SYMBOL_NUMBER_ENTRIES } from './symbol-number-data.js'
import { IDENTITY_TRANSFORM_PX } from './product-shapes.js'

type Reference = NonNullable<EplanVariant['library_anchors']>[number]['source']
type PortGroup = NonNullable<ReturnType<ReturnType<typeof groupedPorts>['get']>>[number]
type Binding = {
  object: string
  master: string
  graphId: string
  position: XY
  slot?: number
  role: 'contact' | 'component' | 'control' | 'frame' | 'outline' | 'group'
  terminals?: string[]
}
const targets = new Set(
  SYMBOL_NUMBER_ENTRIES.flatMap((s) =>
    s.variants.map((letter) => [s.symbolLibraryName, s.symbolName, letter].join('/')),
  ),
)
const finite = (p?: XY): p is XY => !!p && Number.isFinite(p.x) && Number.isFinite(p.y)
const multi = (s: string) => (s.replace(/;/g, '') ? s.replace(/;/g, '¶') : '')
const same = (a: XY, b: XY) => Math.abs(a.x - b.x) <= 0.001 && Math.abs(a.y - b.y) <= 0.001
const signs = ['A', 'B', 'C', 'D', 'A', 'D', 'C', 'B']
const steps: Record<string, [number, number]> = { A: [0, -1], B: [-1, 0], C: [0, 1], D: [1, 0] }

// O42 junctions, O59 definition points and O130 structural connections.
// Match both the record class and the measured master orientation.
const controls = new Map([
  ['O42/SPECIAL/66/0', 'TOUR/A'],
  ['O42/SPECIAL/66/1', 'TOUR/B'],
  ['O59/SPECIAL/308/0', 'CDP/A'],
  ['O130/SPECIAL/75/0', 'COST/A'],
  ['O130/SPECIAL/75/2', 'COST/C'],
  ['O130/SPECIAL/78/0', 'TST/A'],
  ['O130/SPECIAL/78/2', 'TST/C'],
])
const components = new Map([
  ['1', 'S'],
  ['2', 'O'],
  ['35', 'SSD'],
  ['50', 'F1'],
  ['56', 'G22'],
  ['57', 'G32'],
  ['99', 'VTHY3'],
  ['119', 'RST2'],
  ['312', 'A3FILTER'],
  ['1012', 'W3'],
  ['1025', 'G33'],
])

// A source object can have several logical slots but just one measured
// socket. Retain the group in order without assigning individual pin positions.
function groupTerminals(r: EmaFunction, ref: Reference, groups: PortGroup[]) {
  const labels = ref.designations
  if (
    !r.plug ||
    r.definition.join('/') !== '300/4/1' ||
    labels.length < 2 ||
    labels.some((n) => !n.trim() || /^\.+$/.test(n)) ||
    new Set(labels).size !== labels.length
  )
    return
  const names = labels.map((n) => r.plug + '.' + n)
  const hits = groups.filter(
    (g) => g.object === r.object && g.plug === r.plug && JSON.stringify(g.terminals) === JSON.stringify(names),
  )
  return hits.length === 1 ? names : undefined
}

// The alternate PLC box has measured selection bounds but no border primitive.
// Include its dashed outline in the bounds of both the window and symbol.
export function addEnvelopes(v: EplanVariant, prims: Prim[]) {
  for (const r of v.ema_functions ?? []) {
    const f = r.plc_envelope
    if (
      !f ||
      r.library !== 'SPECIAL' ||
      r.master !== '14' ||
      r.orientation !== '0' ||
      r.definition.join('/') !== '301/1/1' ||
      !finite(r.placement) ||
      !same(r.placement, f) ||
      !Number.isFinite(f.width) ||
      !Number.isFinite(f.height) ||
      f.width < 1 ||
      f.height < 1
    )
      continue
    const { x, y, width, height } = f
    if (prims.some((p) => matchesBoxBorder(p, { ...f, mark: '' }))) continue
    const poly = {
      dashed: true,
      closed: true,
      fill: false,
      pts: [
        { x, y },
        { x: x + width, y },
        { x: x + width, y: y + height },
        { x, y: y + height },
      ],
    }
    prims.push({ Poly: poly })
  }
}

// Only the independent EDZ window uses this pass. It never writes material
// rows or routes and cannot displace an existing electrical window.
export function editableDrawing(
  v: EplanVariant,
  prims: Prim[],
  geo: SymbolGeometry,
  prefix: string,
  groups: PortGroup[],
) {
  const shapes = [...geo.shapes] as Graph[]
  const graphs: Graph[] = []
  const bindings: Binding[] = []
  const resolved = new Set<string>()
  const [dx, dy] = geo.originShift
  const rep = repCodeFromEplanFuncType(v.function_type)
  const records = v.ema_functions ?? []
  const raw = (v.unresolved ?? []).filter((value): value is Reference => {
    const r = value as Partial<Reference> | null
    return (
      !!r?.object &&
      !!r.master &&
      !!r.record &&
      finite(r.placement) &&
      Array.isArray(r.designations) &&
      Array.isArray(r.descriptions)
    )
  })
  const ids = new Set<string>()
  const repeated = new Set<string>()
  for (const r of [...records, ...raw.filter((u) => u.record !== 'O17')]) {
    if (ids.has(r.object)) repeated.add(r.object)
    ids.add(r.object)
  }
  const refs = new Map<string, Reference>()
  for (const r of raw) {
    if (refs.has(r.object)) repeated.add(r.object)
    refs.set(r.object, r)
  }
  const anchors = new Map((v.library_anchors ?? []).filter((a) => a.applied).map((a) => [a.source.object, a]))
  const removed = new Set<number>()
  const drawing = contactDrawing(prims)
  function place(
    object: string,
    master: string,
    role: Binding['role'],
    pos: XY,
    name: string,
    variant: string,
    label = '',
    description = '',
    plug = '',
    slot?: number,
    terminals?: string[],
  ) {
    const lib = master.startsWith('IEC_symbol/') ? LIB_IEC : LIB_SPECIAL
    if (
      !object ||
      repeated.has(object) ||
      !finite(pos) ||
      (rep !== 1 && rep !== 2 && rep !== 4) ||
      !targets.has([lib, name, variant].join('/'))
    )
      return
    const id = prefix + 's' + (graphs.length + 1)
    const symbolInfo = {
      symbolLibraryName: lib,
      symbolName: name,
      variant,
      variantName: variant,
      representationType: rep,
    } as const
    const graph: Graph = {
      id,
      type: 'symbol',
      rotation: 0,
      position: [pos.x + dx, pos.y + dy],
      symbolInfo,
      fields: { mainFunction: false },
      ...(plug && { param: { plugLocation: plug, plugLocationAuto: plug } }),
      attributeRecord: {
        ...(label && { 3003: label }),
        ...(description && { 3004: description }),
        ...(plug && { 3301: plug, 3316: plug }),
      },
    }
    graphs.push(graph)
    bindings.push({ object, master, graphId: id, position: pos, role, slot, terminals })
    return graph
  }
  for (const ref of raw) {
    const target = controls.get(ref.record + '/' + ref.master)
    if (
      !target ||
      ref.designations?.length ||
      ref.descriptions?.length ||
      ref.plug ||
      !ref.object.startsWith(ref.record.slice(1) + '/')
    )
      continue
    const [name, variant] = target.split('/')
    if (place(ref.object, ref.master, 'control', ref.placement, name, variant)) resolved.add(ref.object)
  }
  const frames: EmaFunction[] = []
  const pins = v.symbol.pins ?? []
  const unbound = new Map<string, typeof pins>()
  const sourcePins = new Map<string, typeof pins>()
  pins.forEach((p, i) => {
    const object = p.source_object ?? v.topology?.ports[i]?.object
    const index = object ? sourcePins : unbound
    const key = object ?? p.label
    const list = index.get(key) ?? []
    list.push(p)
    index.set(key, list)
  })
  for (const r of records) {
    const pos = r.placement
    if (
      !finite(pos) ||
      !r.object?.startsWith('17/') ||
      /[¶\r\n]/.test(r.plug + r.designation + r.description) ||
      repeated.has(r.object) ||
      r.library !== (r.special ? 'SPECIAL' : 'IEC_symbol') ||
      !/^[0-7]$/.test(r.orientation)
    )
      continue
    const master = [r.library, r.master, r.orientation].join('/')
    const ref = refs.get(r.object)
    const tuple = r.definition.join('/')
    const letter = signs[Number(r.orientation)]
    const [sx, sy] = steps[letter]
    const offset = (d: number) => ({ x: pos.x + d * sx, y: pos.y + d * sy })
    if (
      ref &&
      (ref.record !== 'O17' ||
        ref.master !== master ||
        !finite(ref.placement) ||
        !same(pos, ref.placement) ||
        ref.plug !== r.plug ||
        ref.designations.join(';') !== r.designation ||
        ref.descriptions.join(';') !== r.description)
    )
      continue
    if (r.special && r.orientation === '0' && (r.plc_frame || r.device_frame || r.plc_envelope)) {
      frames.push(r)
      continue
    }
    const emit = (
      point: XY,
      name: string,
      orient: string,
      label: string,
      desc: string,
      slot?: number,
      terminals?: string[],
    ) =>
      place(
        r.object,
        master,
        terminals ? 'group' : 'contact',
        point,
        name,
        orient,
        label === '.' ? '' : label,
        desc,
        r.plug,
        slot,
        terminals,
      )
    if (ref) {
      // A trailing empty logical field on ANT is not a second physical pin.
      // The DCP2OL contact has two opposite ends at the very same position.
      const [label, tail] = ref.designations
      const single =
        label &&
        label !== '.' &&
        ref.designations.length === 2 &&
        tail === '' &&
        ref.descriptions.length <= 2 &&
        !ref.descriptions[1]
      const desc = ref.descriptions[0] ?? ''
      if (
        master === 'IEC_symbol/1573/0' &&
        tuple === '430/1/1' &&
        single &&
        !r.plug &&
        emit(pos, 'ANT', 'A', label, desc, 1)
      )
        resolved.add(r.object)
      if (
        master === 'SPECIAL/23/2' &&
        tuple === '300/99/0' &&
        single &&
        r.plug &&
        emit(pos, 'PLCCP', 'C', label, desc, 1)
      )
        resolved.add(r.object)
      const bank = v.function_type === 2 && master === 'SPECIAL/236/2'
      const overview = v.function_type === 4 && master === 'SPECIAL/13/7'
      const terminals = (bank || overview) && groupTerminals(r, ref, groups)
      if (
        terminals &&
        emit(
          bank ? offset(4) : { x: pos.x + 2, y: pos.y },
          'NWB1CPPOJIC',
          bank ? 'C' : 'D',
          '',
          '',
          undefined,
          terminals,
        )
      )
        resolved.add(r.object)
      continue
    }
    const a = anchors.get(r.object)
    const linked = sourcePins.get(r.object) ?? []
    if (a) {
      if (
        a.source.record !== 'O17' ||
        a.source.master !== master ||
        !same(pos, a.source.placement) ||
        a.source.plug !== r.plug ||
        a.source.designations.join(';') !== r.designation ||
        a.source.descriptions.join(';') !== r.description ||
        a.slots.length !== linked.length ||
        !linked.every(
          (p, i) =>
            p.source_slot === i + 1 &&
            !p.internal &&
            finite(p.pos) &&
            same(p.pos, { x: pos.x + a.slots[i][0], y: pos.y - a.slots[i][1] }),
        )
      )
        continue
      if (!r.special) {
        const name = components.get(r.master)
        // The ADS SH is a cable screen. The IEC 195 here is a NO contact.
        const contact = r.master === '195' && tuple === '201/1/2'
        if ((contact && a.name === 'SH') || (name && name === a.name))
          place(
            r.object,
            master,
            'component',
            pos,
            contact ? 'S' : a.name,
            String.fromCharCode(65 + Number(r.orientation)),
            multi(r.designation),
            multi(r.description),
            r.plug,
          )
        continue
      }
      if (r.master === '22' && a.slots.length === 2 && tuple.startsWith('1302/2/')) {
        emit(pos, 'DCP2', letter, multi(r.designation), multi(r.description))
        continue
      }
      const network = (r.master === '36' && tuple === '300/4/5') || (r.master === '236' && tuple === '300/4/1')
      const device =
        (['427', '512', '529'].includes(r.master) && tuple === '1302/99/1') ||
        (r.master === '408' && tuple.startsWith('1302/1/'))
      const plc = ['385', '43', '13'].includes(r.master) && tuple.startsWith('300/')
      if (!network && !device && !plc) continue
      for (const [i, pin] of linked.entries()) {
        const variant = ({ 1: 'A', 2: 'D', 4: 'C', 8: 'B' } as Record<number, string>)[a.slots[i][2]]
        emit(
          pin.pos,
          network ? 'NWB1CPPOJIC' : device ? 'DCP' : 'PLCCP',
          variant,
          a.source.designations[i] ?? '',
          a.source.descriptions[i] ?? '',
          i + 1,
        )
      }
      continue
    }
    // Built-in SPECIAL points have a four mm stem. Corroborate the
    // expected external end with the actual decoded pin and its label.
    const device = ['17', '22'].includes(r.master) && tuple.startsWith('1302/')
    const plc = ['13', '34', '35'].includes(r.master) && tuple.startsWith('300/')
    if (!r.special || (!device && !plc)) continue
    const names = r.designation.split(';')
    const dual = r.master === '22'
    if (names.length > (dual ? 2 : 1) || names.some((n) => n && n !== names[0])) continue
    const expected = names[0] && r.plug ? r.plug + '.' + names[0] : names[0]
    const actual = linked.length
      ? linked
      : (unbound.get(expected) ?? []).filter((p) => same(p.pos, offset(4)) || (dual && same(p.pos, offset(-2))))
    if (
      actual.length !== (dual ? 2 : 1) ||
      actual.some((p) => p.internal || p.label !== expected) ||
      !actual.some((p) => same(p.pos, offset(4))) ||
      (dual && !actual.some((p) => same(p.pos, offset(-2))))
    )
      continue
    const target = dual ? 'DCP2' : device ? 'DCP' : r.master === '35' ? 'NWB1CPPOJIC' : 'PLCCP'
    if (!emit(dual ? pos : offset(4), target, letter, multi(r.designation), multi(r.description), 1)) continue
    for (const i of drawing.contact(pos, offset(4), dual ? offset(-2) : undefined)) removed.add(i)
  }
  for (const r of frames) {
    const bounds = r.device_frame ?? r.plc_frame ?? r.plc_envelope!
    const { x, y, width, height } = bounds
    if (![x, y, width, height].every(Number.isFinite) || width < 1 || height < 1) continue
    const master = 'SPECIAL/' + r.master + '/0'
    const ref = refs.get(r.object)
    if (
      ref &&
      (!same(ref.placement, bounds) ||
        r.designation.replace(/;/g, '') ||
        r.description.replace(/;/g, '') ||
        !['SPECIAL/14/0', 'SPECIAL/0/0'].includes(master))
    )
      continue
    const found = prims.flatMap((p, i) => (matchesBoxBorder(p, { ...bounds, mark: '' }) ? [i] : []))
    if (found.length !== 1) continue
    // A single border cannot belong to two coincident source frames.
    if (frames.some(other => other !== r && matchesBoxBorder(prims[found[0]], {
      ...(other.device_frame ?? other.plc_frame ?? other.plc_envelope!), mark: '',
    }))) continue
    const id = prefix + (found[0] + 1)
    const border = shapes.find((g) => g.id === id && g.type === 'polygon')
    if (!border) continue
    const members = graphs.filter((g) => {
      const [px, py] = g.position!.map(Number)
      return (
        !g.boxGraph &&
        ['DCP', 'NWB1CPPOJIC', 'PLCCP', 'DCP2'].includes(g.symbolInfo!.symbolName!) &&
        px >= x + dx - 0.001 &&
        px <= x + dx + width + 0.001 &&
        py >= y + dy - 0.001 &&
        py <= y + dy + height + 0.001
      )
    })
    // A selection envelope alone never establishes a box or its members.
    // A drawn box also needs a real DCP or PCP base.
    if (!r.plc_envelope && frames.length === 1 && members.some((g) => g.symbolInfo!.symbolName === 'DCP')) {
      const box = place(r.object, master, 'frame', { x, y }, r.device_frame ? 'DC' : 'PLCC', 'A')
      if (!box) continue
      Object.assign(box, { width, height, fields: { mainFunction: true, bpDirection: 'In/Out' } })
      // Preserve an explicit mark, never a counter or project identity.
      const mark = r.device_frame?.mark
      if (mark && /^(700|801)\/99\/1$/.test(r.definition.join('/')) && /^[A-Z]{1,8}\??$/.test(mark))
        box.fields!.markLetter = mark.replace(/\?$/, '')
      removed.add(found[0])
      for (const g of members) g.boxGraph = box.id
    } else {
      bindings.push({ object: r.object, master, graphId: id, role: 'outline', position: { x, y } })
    }
    if (ref) resolved.add(r.object)
  }
  const erased = new Set([...removed].map((i) => prefix + (i + 1)))
  // One variable device point is one selectable object, even when ADS
  // needs a separate DCP at every measured position. No wire is implied.
  const pointGroups: Graph[] = []
  for (const r of records) {
    if (!r.special || r.definition.join('/') !== '1302/99/1' || !['427', '512', '529'].includes(r.master)) continue
    const slots = r.designation.split(';')
    const members = bindings.filter(b => b.object === r.object)
    if (slots.length !== (r.master === '529' ? 4 : 2) || members.length !== slots.length ||
        new Set(slots).size !== slots.length || !slots.every(Boolean) ||
        members.some((b, i) => b.slot !== i + 1 || b.role !== 'contact' ||
          !graphs.some(g => g.id === b.graphId && g.symbolInfo?.symbolName === 'DCP' &&
            g.attributeRecord?.[3003] === slots[i]))) continue
    pointGroups.push({ id: prefix + '_point' + (pointGroups.length + 1), type: 'group',
      transform: { ...IDENTITY_TRANSFORM_PX }, children: members.map(b => b.graphId), wires: [] })
  }
  return {
    graphs: [...shapes.filter((g) => !erased.has(g.id)), ...graphs, ...pointGroups],
    bindings,
    resolved: [...resolved],
    symbols: graphs.length,
  }
}

// Validate saved geometry and symbol keys without relying on material remarks.
export function checkDrawingBindings(
  graphs: Graph[],
  extra: unknown,
  rep: string,
  letter: string,
  artwork: ReadonlyMap<string, string | undefined>,
): boolean {
  const d = (
    extra as {
      edzGraphic?: {
        functionType: number
        variantId: number
        originShift: number[]
        bindings?: Binding[]
        symbols: number
        resolved: string[]
        artwork?: { refKey: string; variant: string }
        pinlessGroup?: string
        referencePoint?: string
        tagFields?: unknown[]
        omittedFields?: number
        tagLabels?: { index: number; object: string; graphId: string; mark: string; counter: string }[]
      }
    }
  )?.edzGraphic
  if (!d || typeof d !== 'object' || !('bindings' in d)) return true // legacy window
  if (
    !Array.isArray(d.bindings) ||
    !Array.isArray(d.resolved) ||
    !Array.isArray(d.originShift) ||
    d.originShift.length !== 2 ||
    !d.originShift.every(Number.isFinite) ||
    macroRepFromEplanFuncType(d.functionType) !== rep ||
    macroVariantLetter(d.variantId) !== letter
  )
    return false
  const ids = new Map(graphs.map((g) => [g?.id, g]))
  if (d.tagLabels !== undefined) {
    const labels = d.tagLabels
    if (!Array.isArray(labels) || !Array.isArray(d.tagFields) ||
        d.omittedFields !== d.tagFields.length - labels.length ||
        new Set(labels.map(l => l?.index)).size !== labels.length ||
        new Set(labels.map(l => l?.object)).size !== labels.length ||
        new Set(labels.map(l => l?.graphId)).size !== labels.length) return false
    for (const label of labels) {
      const g = ids.get(label?.graphId)
      if (!label || !Number.isInteger(label.index) || label.index < 0 || label.index >= d.tagFields.length ||
          !label.object || !/^\??[A-Z]{1,8}$/.test(label.mark) || !/^\d{0,9}$/.test(label.counter) ||
          g?.type !== 'text') return false
      const text = label.mark + label.counter
      if (d.pinlessGroup ? g.text !== text : !String(g.svg).endsWith('>' + text + '</text>')) return false
    }
  }
  if (d.pinlessGroup !== undefined) {
    const point = (extra as { designPointPosition?: number[] }).designPointPosition
    if (point !== undefined && (!Array.isArray(point) || point.length !== 2 ||
        point.some((n, i) => !Number.isFinite(n) || Math.abs(n - d.originShift[i] * EA_MM_TO_PX) > 0.001))) return false
    const group = ids.get(d.pinlessGroup)
    const children = graphs.filter((g) => g !== group)
    if (
      !group || group.type !== 'group' || d.symbols !== 0 ||
      !Array.isArray(group.wires) || group.wires.length ||
      !Array.isArray(group.children) || group.children.length !== children.length || children.length < 2 ||
      Object.entries(IDENTITY_TRANSFORM_PX).some(([k, n]) => group.transform?.[k as keyof typeof IDENTITY_TRANSFORM_PX] !== n) ||
      children.some((g, i) => !g || group.children![i] !== g.id || g.svg != null ||
        !['line', 'polyline', 'polygon', 'circle', 'text'].includes(g.type))
    ) return false
  }
  const used = new Set<string>()
  const objects = new Set<string>()
  const groupedPoints = new Set<string>()
  for (const group of graphs.filter(g => g?.type === 'group' && g.id !== d.pinlessGroup)) {
    const children = group.children
    if (!Array.isArray(children) || ![2, 4].includes(children.length) ||
        !Array.isArray(group.wires) || group.wires.length ||
        Object.entries(IDENTITY_TRANSFORM_PX).some(([k, v]) => (group.transform as Record<string, unknown>)?.[k] !== v))
      return false
    const first = d.bindings.find(b => b?.graphId === children[0])
    if (!first || groupedPoints.has(first.object) || !/^SPECIAL\/(427|512|529)\//.test(first.master)) return false
    groupedPoints.add(first.object)
    const members = d.bindings.filter(b => b?.object === first.object)
    if (children.length !== (first.master.startsWith('SPECIAL/529/') ? 4 : 2) ||
        members.length !== children.length || members.some((b, i) =>
      b.master !== first.master || b.slot !== i + 1 || b.graphId !== children[i] ||
      ids.get(b.graphId)?.symbolInfo?.symbolName !== 'DCP')) return false
  }
  let count = 0
  for (const b of d.bindings) {
    const g = ids.get(b?.graphId)
    if (!g || used.has(g.id) || !b.object || !finite(b.position)) return false
    used.add(g.id)
    objects.add(b.object)
    if (b.role === 'outline') {
      if (g.type !== 'polygon' || (d.pinlessGroup ? !Array.isArray(g.points) : !g.svg)) return false
      continue
    }
    const s = g.symbolInfo
    if (
      g.type !== 'symbol' ||
      !s ||
      !Array.isArray(g.position) ||
      s.representationType !== repCodeFromEplanFuncType(d.functionType) ||
      !targets.has([s.symbolLibraryName, s.symbolName, s.variantName].join('/')) ||
      !same({ x: Number(g.position[0]) - d.originShift[0], y: Number(g.position[1]) - d.originShift[1] }, b.position)
    )
      return false
    count++
  }
  if (d.artwork) {
    const raw = artwork.get(JSON.stringify([d.artwork.refKey, d.artwork.variant]))
    if (count || !raw) return false
    if (d.referencePoint) {
      const point = (extra as { designPointPosition?: number[] }).designPointPosition
      if (!point || !d.pinlessGroup) return false
      try {
        const { pins, offset } = JSON.parse(raw)
        if (!Array.isArray(pins) || pins.length || !Array.isArray(offset) || offset.length !== 2 ||
            offset.some((mm, i) => !Number.isFinite(mm) || Math.abs(mm * EA_MM_TO_PX + point[i]) > .001)) return false
      } catch { return false }
    }
  }
  return (
    ids.size === graphs.length &&
    count === d.symbols &&
    count === graphs.filter((g) => g?.type === 'symbol').length &&
    new Set(d.resolved).size === d.resolved.length &&
    d.resolved.every((id) => objects.has(id))
  )
}
