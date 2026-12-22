import type { AdsMacroGraphJson, AdsMacroVariant } from './types/ads.js'
import { EA_MM_TO_PX } from './types/ads.js'
import type { EplanVariant, Model2d, Part, Prim, XY } from './types/intermediate.js'
import { fitSymbol, symbolToEaShapes, type SymbolGeometry } from './geometry.js'
import { IDENTITY_TRANSFORM_PX, prim2dToProductShapes } from './product-shapes.js'
import { macroRepFromEplanFuncType, macroVariantLetter, isSchematicRep } from './representation.js'
import { addEnvelopes, editableDrawing } from './ema-editable.js'
import { groupedPorts } from './ema-connections.js'

// No system master is needed to select an illustration. Convert the entire
// window to product coordinates in px, including text alignment and rotation.
// Use the measured dimensions at 1:1. Reject any lost or renumbered primitives.
function groupArtwork(v: EplanVariant, prims: Prim[], geo: SymbolGeometry, prefix: string) {
  // The window origin includes text outside the frame. Layout fitting normally
  // ignores those labels, which would shift the whole group by half the margin.
  const model = fitSymbol({ ...v.symbol, prims }, geo.width, geo.height, { includeText: true })
  if (!model || model.scale !== 1 || model.prims.length !== prims.length) return
  const children = prim2dToProductShapes(model.prims, { prefix, dashLengthMm: 1 })
  if (children.length < 2 || children.length !== geo.shapes.length ||
      children.some((g, i) => g.id !== geo.shapes[i].id || g.type !== geo.shapes[i].type)) return
  const group: AdsMacroGraphJson = {
    id: prefix + '_group', type: 'group', transform: { ...IDENTITY_TRANSFORM_PX },
    macroInfo: {}, hideType: 0, children: children.map(g => g.id), wires: [],
  }
  // A PLC frame is selectable and carries the declared role even when
  // the library copy is disabled. It has no PLCC placement or contacts.
  const [owner] = v.ema_functions ?? []
  if (v.ema_functions?.length === 1 && owner.special && owner.library === 'SPECIAL' &&
      owner.definition.join('/') === '301/1/1' && ((owner.master === '1' && owner.plc_frame) ||
        (owner.master === '14' && owner.plc_envelope))) {
    const mark = owner.plc_frame?.mark
    group.fields = { featureCategoryName: 'PLC盒子', featureDefinition: 'PLC盒子' }
    if (mark && /^[A-Z]{1,8}$/.test(mark)) group.fields.markLetter = mark
  }
  return { id: group.id, graphs: [...children, group],
    model: { prims: model.prims, width: geo.width, height: geo.height } }
}

// Some EMA descriptions are a table for the whole macro. Never borrow the
// text of a different variant (even if it is the last line of the table).
function referenceTitle(description: string, letter: string, outline: boolean) {
  const lines = description.split(/\r?\n/).map(s => s.trim())
  const table = lines.filter(s => /^[A-Z]\s*-\s+/.test(s))
  const entries = table.filter(s => s[0] === letter)
  const diagram = /\b(?:rack\s*(?:layout|view)|backplane|module? socket)\b/i
  if (!table.length) return lines.find(line => diagram.test(line))
  if (entries.length === 1 && diagram.test(entries[0])) return entries[0].replace(/^[A-Z]\s*-\s+/, '')
  if (!entries.length && outline && table.some(line => diagram.test(line))) return 'PLC outline'
}

// A drawing can coexist with verified electrical variants. It stays in the
// independent window resource, never in a material's feature-producing macro.
// Use the EDZ article's EMA reference, not the existence of a preview symbol.
type Artwork = (source: EplanVariant, prims: Prim[], window: AdsMacroVariant) => boolean

type Tag = Extract<Prim, { Field: unknown }>['Field']

// OpenECraft's Field has no owner. Join by measured coordinates in both
// directions, never by occurrence order (one overview can have two boxes).
function tagLabels(v: EplanVariant, fields: Tag[], prims: Prim[], prefix: string) {
  const same = (a: XY, b: XY) => Math.abs(a.x - b.x) <= 0.001 && Math.abs(a.y - b.y) <= 0.001
  const functions = v.ema_functions ?? []
  return fields.flatMap((field, index) => {
    const { pos, size, anchor } = field
    if (!pos || !Number.isFinite(size) || size <= 0 || anchor !== 'Left' || field.angle ||
        fields.filter(t => t.pos && same(pos, t.pos)).length !== 1) return []
    const owners = functions.filter(f => f.tag_default?.pos && same(pos, f.tag_default.pos))
    if (owners.length !== 1) return []
    const f = owners[0]
    const { mark, counter } = f.tag_default!
    if (!f.object || functions.filter(r => r.object === f.object).length !== 1 ||
        !f.special || f.library !== 'SPECIAL' || f.master !== '1' || f.orientation !== '0' ||
        f.definition.join('/') !== '301/1/1' || f.plc_frame?.mark !== mark ||
        typeof mark !== 'string' || !/^\??[A-Z]{1,8}$/.test(mark) ||
        typeof counter !== 'string' || !/^\d{0,9}$/.test(counter)) return []
    // Append, keeping the IDs of the existing terminals and outlines stable.
    prims.push({ Text: { text: mark + counter, pos, size, anchor } })
    return [{ index, object: f.object, graphId: prefix + prims.length, mark, counter }]
  })
}

export function edzGraphicViews(part: Part, native: AdsMacroVariant[], groups = groupedPorts(part), artwork?: Artwork) {
  const variants: AdsMacroVariant[] = []
  const references: { model: Model2d; description: string; path: string }[] = []
  const sources = (part.variants ?? []).filter(v => {
    const rep = macroRepFromEplanFuncType(v.function_type)
    return rep && isSchematicRep(rep)
  })
  const path = sources[0]?.macro_source?.path
  const views: { functionType: number; variantId: number; omittedFields: number; unresolved: number
    symbols: number; resolved: string[]; pinless: boolean; grouped: boolean; renderedTags: number }[] = []
  if (!path?.toLowerCase().endsWith('.ema') || sources.some(v => v.macro_source?.path !== path)) {
    return { variants, views, references }
  }
  const keys = new Map<string, EplanVariant | null>()
  for (const v of sources) {
    const key = v.function_type + ':' + v.variant_id
    keys.set(key, keys.has(key) ? null : v)
  }
  for (const v of keys.values()) {
    if (!v?.macro_source?.attr || !v.symbol?.key?.startsWith('user:ema:')) continue
    const representationType = macroRepFromEplanFuncType(v.function_type)!
    const name = macroVariantLetter(v.variant_id)
    if (!name || native.some(n => n.representationType === representationType && n.type === name)) continue
    // ADS macro dynamicText only accepts product fields. Keep the binding
    // separately from the editable text of a confirmed source default.
    // Blank text records have no visible glyphs and do not count as fields.
    const visible = v.symbol.prims.filter(p => !('Text' in p && !(p.Text as { text: string }).text?.trim()))
    const tagFields: Tag[] = []
    const prims = visible.filter(p => {
      if (!('Field' in p && (p.Field as { kind?: string })?.kind === 'Tag')) return true
      tagFields.push(p.Field as Tag)
      return false
    })
    addEnvelopes(v, prims)
    const prefix = 'g' + v.function_type + name
    const labels = tagLabels(v, tagFields, prims, prefix)
    const omittedFields = tagFields.length - labels.length
    const geo = drawing(v, prims, prefix)
    if (!geo) continue
    const { graphs, bindings, symbols, resolved } = editableDrawing(v, prims, geo, prefix, groups.get(v) ?? [])
    const unresolved = (v.unresolved?.length ?? 0) - resolved.length
    // A definition without contacts cannot be placed as a PLCC or DC.
    // Keep the group independent of optional standalone symbol export.
    const pinless = !symbols && !unresolved && !v.symbol.pins?.length &&
      !v.connection_markers?.length && !v.devices?.length &&
      (v.ema_functions ?? []).every(r => bindings.some(b => b.object === r.object && b.role === 'outline'))
    const group = pinless ? groupArtwork(v, prims, geo, prefix) : undefined
    const view = { functionType: v.function_type, variantId: v.variant_id,
      omittedFields, renderedTags: labels.length, symbols, resolved, unresolved, pinless: false, grouped: !!group }
    // Local EMA coordinates in mm. Keep the shift alongside these records
    // so they stay usable when the optional material extension is disabled.
    // A hidden contact must not create visible ink, a wire or a physical pin.
    const anchors = (v.symbol.pins ?? []).flatMap(p => p.source_object && p.source_slot
      ? [{ object: p.source_object, slot: p.source_slot, pos: p.pos, label: p.label,
          unnamed: p.unnamed, description: p.description }] : [])
    // OpenECraft already subtracts ReferencePoint. In the all-product
    // group the former origin follows the same shift and scale as the ink.
    // It may be outside the drawing. Do not clamp it to the bounding box.
    const reference = v.ema_view?.reference_point?.split('/')
    const designPointPosition = group && reference && reference.length >= 2 &&
      reference.slice(0, 2).every(s => s.trim() && Number.isFinite(Number(s)))
      ? geo.originShift.map(mm => Number((mm * EA_MM_TO_PX).toFixed(6))) : undefined
    const extra = { designPointPosition, edzGraphic: { functionType: v.function_type, variantId: v.variant_id,
      omittedFields, symbols, resolved, unresolved, originShift: geo.originShift, bindings,
      ...(group && { pinlessGroup: group.id, selectionArea: v.ema_view?.selection_area,
        referencePoint: designPointPosition && v.ema_view?.reference_point }),
      ...(labels.length && { tagLabels: labels }),
      ...(tagFields.length && { tagFields }), ...(anchors.length && { anchors }) } }
    const content = JSON.stringify({ graphs: group?.graphs ?? graphs, wires: [], linkInfos: [], defs: [], extra })
    const window = { name, type: name, representationType, content,
      ...(group && v.description && { description: v.description }) }
    view.pinless = pinless && !!artwork?.(v, prims, window)
    if (group && designPointPosition && !omittedFields && !unresolved && v.description) {
      const title = referenceTitle(v.description, name, !!group.graphs.at(-1)?.fields)
      if (title) references.push({ model: group.model, path,
        description: `EDZ reference · ${representationType} ${name} · ${title} · Diagram only` })
    }
    variants.push(window)
    views.push(view)
  }
  return { variants, views, references }
}

function drawing(v: EplanVariant, prims: Prim[], prefix: string) {
  for (const item of v.connections?.interruptions ?? []) {
    const { label, pos } = item as { label?: string; pos?: XY }
    if (!label || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null
    prims.push({ Text: { text: label, pos, size: 2.5, anchor: 'Left' } })
  }
  const geo = symbolToEaShapes({ ...v.symbol, prims }, { prefix, allowFlatDrawing: true })
  if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some(g => g.type === 'picture')) return null
  return geo
}

// Interruption labels can be displayed without inferring their electrical
// direction. Original interruption objects remain in emaConnections.
export function graphicWindows(part: Part): AdsMacroVariant[] | null {
  const variants: AdsMacroVariant[] = []
  for (const v of part.variants ?? []) {
    const representationType = macroRepFromEplanFuncType(v.function_type)
    if (!representationType || !isSchematicRep(representationType)) continue
    const name = macroVariantLetter(v.variant_id)
    if (!name || v.symbol.pins?.length || v.ema_functions?.length || v.unresolved?.length ||
        v.devices?.length || v.connection_markers?.length || v.transfers?.length ||
        Object.keys(v.connections ?? {}).some(k => k !== 'interruptions')) return null
    const geo = drawing(v, [...v.symbol.prims], name + 'g')
    if (!geo) return null
    const content = JSON.stringify({ graphs: geo.shapes, wires: [], linkInfos: [], defs: [] })
    variants.push({ name, type: name, representationType, content })
  }
  return variants.length ? variants : null
}
