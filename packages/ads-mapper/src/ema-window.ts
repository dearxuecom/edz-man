import type { AdsMacroGraphJson, AdsMacroVariant, AdsMaterialFeatureItem } from './types/ads.js'
import type { EmaFunction, EplanVariant, Part, Prim, XY } from './types/intermediate.js'
import { escapeXml, symbolToEaShapes } from './geometry.js'
import { devicePointName, isDevicePoint } from './device-points.js'

/** One SPECIAL box and its single-ended contacts. Keep document order,
 * including duplicate designations. The box itself can occur anywhere. */
export function devicePins(v: EplanVariant): EmaFunction[] | null {
  const records = v.ema_functions
  const pins = v.symbol?.pins
  if (!records || !pins?.length || records.length !== pins.length + 1 ||
      !records.every(r => r.special && r.object) ||
      new Set(records.map(r => r.object)).size !== records.length) return null
  const boxes = records.filter(r => r.master === '0' && !r.designation && r.definition.join('/') === '1303/1/1')
  if (boxes.length !== 1) return null
  const points = records.filter(r => r !== boxes[0])
  const anchors = new Map(v.library_anchors?.filter(a => a.applied && a.name === 'DCPM')
    .map(a => [a.source.object, a]))
  return points.every((r, i) => {
    const p = pins[i]
    const label = r.plug ? r.plug + '.' + r.designation : r.designation
    if (!devicePointName(r.definition) || p.internal || p.unnamed || !r.designation ||
        r.designation.includes(';') || p.label !== label) return false
    if (r.master === '17') return true
    const anchor = anchors.get(r.object)
    if (r.master !== '391' || !anchor || anchor.slots.length !== 1 ||
        anchor.source.master !== 'SPECIAL/391/' + r.orientation || anchor.source.record !== 'O17' ||
        anchor.source.plug !== r.plug || anchor.source.designations.length !== 1 ||
        anchor.source.designations[0] !== r.designation ||
        p.source_object !== r.object || p.source_slot !== 1) return false
    // A mirrored or rotated parent may change the axis. Only place a DCP
    // when its measured direction agrees with the resulting local offset.
    const [dx, dy, dir] = anchor.slots[0]
    return dx === 0 && ((dir === 1 && dy === 4 && r.orientation === '0') ||
      (dir === 4 && dy === -4 && r.orientation === '2')) &&
      p.pos.x === anchor.source.placement.x && p.pos.y === anchor.source.placement.y - dy
  }) ? points : null
}

// OpenECraft draws a 1 mm ring and 3 mm stem for these SPECIAL contacts.
// Replace only complete pairs at the decoded anchors with native DCPs.
function contactGraphics(prims: Prim[], anchors: Map<string, number>): Set<number> | null {
  const rings = new Set<string>(), stems = new Set<string>(), remove = new Set<number>()
  prims.forEach((prim, i) => {
    const { Circle: c, Path: path } = prim as {
      Circle?: { c: XY; r: number; color?: number[] }
      Path?: { pts: XY[]; color?: number[] }
    }
    if (c?.color?.join() === '255,0,255' && c.r === 1) {
      for (const dir of [1, -1]) {
        const key = [c.c.x, c.c.y - dir * 4].join()
        if (anchors.get(key) === dir) { rings.add(key); remove.add(i) }
      }
    }
    if (path?.color?.join() === '255,0,255' && path.pts.length === 2) {
      const [a, b] = path.pts
      const key = [b.x, b.y].join()
      if (a.x === b.x && anchors.get(key) === (a.y - b.y) / 3) {
        stems.add(key)
        remove.add(i)
      }
    }
  })
  return rings.size === anchors.size && stems.size === anchors.size && remove.size === 2 * anchors.size
    ? remove : null
}

/** DCPM boxes can have relay contacts in the part XML that aren't placed
 * in this EMA. Match every device point, leave other rows on the material. */
export function matchingRows(records: EmaFunction[], rows: AdsMaterialFeatureItem[]): AdsMaterialFeatureItem[] {
  return records.every(r => r.master === '391') ? rows.filter(row => isDevicePoint(row.featureDefinition)) : rows
}

// Some DCPM exports split X2.S21 across A185=X2 and A186=S21.
// Only accept the complete one-to-one set from the same material. A
// matching label alone is never enough to link a conflicting function.
function splitLabels(v: EplanVariant, records: EmaFunction[], rows: AdsMaterialFeatureItem[]) {
  if (v.variant_id !== 0 || new Set(records.map(r => r.designation)).size === records.length ||
      !records.every((r, i) => r.master === '391' && !r.plug && /^X\d+$/i.test(r.designation) &&
        /^[\w+-]+$/.test(r.description) && v.symbol.pins[i].description === r.description)) return
  const targets = matchingRows(records, rows)
  const byName = new Map(targets.map(row => [row.linkPointIndex, row.featureDefinition]))
  const labels = records.map(r => r.designation + '.' + r.description)
  if (targets.length !== labels.length || byName.size !== labels.length ||
      new Set(labels).size !== labels.length || !labels.every(l => byName.has(l))) return
  const conflicts = labels.map((l, i) => byName.get(l) !== devicePointName(records[i].definition))
  // A source GND recorded as PE must not imply protective earth in ADS.
  if (conflicts.some((conflict, i) => conflict && !(records[i].description === 'GND' &&
      records[i].definition.join('/') === '1302/1/2' &&
      byName.get(labels[i]) === devicePointName(['1302', '1', '1'])))) return
  return { labels, conflicts }
}

function pointId(variant: number, pin: number) {
  return String.fromCharCode(65 + variant) + 'p' + pin
}

/** Called only for accepted independent windows. Resolve contacts against
 * final material rows by name and definition. The primary drawing also has
 * orientation, so two PE points can be distinguished across drawings even
 * when the corresponding material rows remain indistinguishable. */
export function windowPinLinks(part: Part, rows: AdsMaterialFeatureItem[]) {
  const primary = part.variants!.find(v => v.function_type === 1 && v.variant_id === 0)!
  const rowKey = (label?: string | null, leaf?: string) => JSON.stringify([label, leaf])
  const byRow = new Map<string, (number | undefined)[]>()
  for (const row of rows) {
    const key = rowKey(row.linkPointIndex, row.featureDefinition)
    const ids = byRow.get(key) ?? []
    ids.push(row.id)
    byRow.set(key, ids)
  }
  const full = devicePins(primary)!
  const pointKey = (label: string, r: EmaFunction) =>
    JSON.stringify([label, r.definition, r.master, r.orientation, r.plug, r.designation])
  const indices = new Map<string, number | undefined>()
  for (const [i, r] of full.entries()) {
    const key = pointKey(primary.symbol.pins[i].label, r)
    indices.set(key, indices.has(key) ? undefined : i)
  }
  return (v: EplanVariant) => {
    if (v.function_type !== 1) return undefined
    const points = devicePins(v)!
    const split = splitLabels(v, points, rows)
    return points.map((r, pin) => {
      const label = split?.labels[pin] ?? v.symbol.pins[pin].label
      const ids = byRow.get(rowKey(label, devicePointName(r.definition))) ?? []
      const i = v === primary ? pin : indices.get(pointKey(label, r))
      const conflict = i !== undefined && r.description && full[i].description && r.description !== full[i].description
      return {
        ...(split && { qualifiedLabel: label, definitionConflict: split.conflicts[pin] }),
        graphId: pointId(v.variant_id, pin), pin, primaryPin: conflict ? undefined : i,
        featureRowId: ids.length === 1 ? ids[0] : undefined, matchingRowCount: ids.length,
      }
    })
  }
}

function windowVariant(v: EplanVariant, rows: AdsMaterialFeatureItem[], standalone: boolean): AdsMacroVariant | null {
  const records = devicePins(v)
  if (!records) return null
  rows = matchingRows(records, rows)
  const split = splitLabels(v, records, rows)
  const measured = records.every(r => r.master === '391')
  if (!Number.isInteger(v.variant_id) || v.variant_id < 0 || v.variant_id > 25 ||
      (!standalone && v.variant_id === 0 && records.length !== rows.length)) return null
  const name = String.fromCharCode(65 + v.variant_id)
  const available = new Map<string, number>()
  for (const row of rows) {
    const key = JSON.stringify([row.linkPointIndex, row.featureDefinition])
    available.set(key, (available.get(key) ?? 0) + 1)
  }
  const anchors = new Map<string, number>()
  for (const [i, point] of records.entries()) {
    const { pos } = v.symbol.pins[i]
    anchors.set([pos.x, pos.y].join(), point.orientation === '0' ? 1 : -1)
  }
  if (anchors.size !== records.length || v.unresolved?.length) return null
  const remove = measured ? new Set<number>() : contactGraphics(v.symbol.prims, anchors)
  if (!remove) return null
  const prims = v.symbol.prims.filter((_, i) => !remove.has(i))
  const geo = symbolToEaShapes({ ...v.symbol, prims }, { prefix: name + 'g' })
  if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some(s => s.type === 'picture') ||
      !prims.some(p => 'Poly' in p && (p.Poly as { closed: boolean }).closed)) return null
  const graphs: AdsMacroGraphJson[] = []
  for (const [i, point] of records.entries()) {
    const { x, y } = geo.pins[i]
    const label = split?.labels[i] ?? geo.pins[i].label
    const featureDefinition = split?.conflicts[i] ? undefined : devicePointName(point.definition)
    const key = JSON.stringify([label, featureDefinition])
    const count = available.get(key)
    if (!Number.isFinite(x) || x < 0 || x > geo.width) return null
    if (!standalone && !split?.conflicts[i]) {
      if (!count) return null
      available.set(key, count - 1)
    }
    const top = point.orientation === '0' && (measured || y === 0)
    if (!top && !(point.orientation === '2' && (measured || y === geo.height))) return null
    const variant = top ? 'A' : 'C'
    const symbolInfo = { symbolLibraryName: 'SPECIAL', symbolName: 'DCP', variantName: variant, variant }
    graphs.push({
      id: pointId(v.variant_id, i), type: 'symbol', position: [x, y], rotation: 0, symbolInfo,
      fields: { featureDefinition, mainFunction: false },
      attributeRecord: { 3003: label, ...(!split && point.description && { 3004: point.description }) },
    })
    // Preserve visible designations even when the importer rebuilds attributeRecord.
    graphs.push({
      id: name + 't' + i, type: 'text',
      svg: `<text x="${x}" y="${y + (top ? -1 : 2.5)}" font-size="1.6" text-anchor="middle" fill="#000000">${escapeXml(label)}</text>`,
    } as AdsMacroGraphJson)
  }
  const content = { graphs: [...geo.shapes, ...graphs], wires: [], linkInfos: [], defs: [] }
  return { name, type: name, representationType: 'Multi-line', content: JSON.stringify(content) }
}

/** Keep a full A variant and verified partial views from the same source.
 * No material linkage: Kk replaces every feature when it sees macroRefKey. */
export function windowVariants(part: Part, rows: AdsMaterialFeatureItem[], standalone = false): AdsMacroVariant[] | null {
  const variants = (part.variants ?? []).filter(v => v.function_type === 1).sort((a, b) => a.variant_id - b.variant_id)
  const path = variants[0]?.macro_source?.path
  if (!path?.toLowerCase().endsWith('.ema') || variants[0].variant_id !== 0 ||
      rows.length !== part.features.filter(f => f.feature_type === 'function-template').length ||
      new Set(variants.map(v => v.variant_id)).size !== variants.length) return null
  const result = []
  for (const v of variants) {
    if (v.macro_source?.path !== path) return null
    const variant = windowVariant(v, rows, standalone)
    if (!variant) return null
    result.push(variant)
  }
  return result
}
