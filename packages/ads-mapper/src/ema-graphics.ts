import type { AdsMacroGraphJson, AdsMacroVariant } from './types/ads.js'
import type { EplanVariant, Part, Prim, XY } from './types/intermediate.js'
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
  return { id: group.id, graphs: [...children, group] }
}

// A drawing can coexist with verified electrical variants. It stays in the
// independent window resource, never in a material's feature-producing macro.
// Use the EDZ article's EMA reference, not the existence of a preview symbol.
type Artwork = (source: EplanVariant, prims: Prim[], window: AdsMacroVariant) => boolean

export function edzGraphicViews(part: Part, native: AdsMacroVariant[], groups = groupedPorts(part), artwork?: Artwork) {
  const variants: AdsMacroVariant[] = []
  const sources = (part.variants ?? []).filter(v => {
    const rep = macroRepFromEplanFuncType(v.function_type)
    return rep && isSchematicRep(rep)
  })
  const path = sources[0]?.macro_source?.path
  const views: { functionType: number; variantId: number; omittedFields: number; unresolved: number
    symbols: number; resolved: string[]; pinless: boolean; grouped: boolean }[] = []
  if (!path?.toLowerCase().endsWith('.ema') || sources.some(v => v.macro_source?.path !== path)) {
    return { variants, views }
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
    // Field(Tag) is a dynamic placeholder. No project tag is available in
    // a parts library. Preserve literal graphics without inventing a tag.
    // Blank text records have no visible glyphs and do not count as fields.
    const visible = v.symbol.prims.filter(p => !('Text' in p && !(p.Text as { text: string }).text?.trim()))
    const tagFields: unknown[] = []
    const prims = visible.filter(p => {
      if (!('Field' in p && (p.Field as { kind?: string })?.kind === 'Tag')) return true
      tagFields.push(p.Field)
      return false
    })
    const omittedFields = tagFields.length
    addEnvelopes(v, prims)
    const prefix = 'g' + v.function_type + name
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
      omittedFields, symbols, resolved, unresolved, pinless: false, grouped: !!group }
    // Local EMA coordinates in mm. Keep the shift alongside these records
    // so they stay usable when the optional material extension is disabled.
    // A hidden contact must not create visible ink, a wire or a physical pin.
    const anchors = (v.symbol.pins ?? []).flatMap(p => p.source_object && p.source_slot
      ? [{ object: p.source_object, slot: p.source_slot, pos: p.pos, label: p.label,
          unnamed: p.unnamed, description: p.description }] : [])
    const extra = { edzGraphic: { functionType: v.function_type, variantId: v.variant_id,
      omittedFields, symbols, resolved, unresolved, originShift: geo.originShift, bindings,
      ...(group && { pinlessGroup: group.id }),
      ...(tagFields.length && { tagFields }), ...(anchors.length && { anchors }) } }
    const content = JSON.stringify({ graphs: group?.graphs ?? graphs, wires: [], linkInfos: [], defs: [], extra })
    const window = { name, type: name, representationType, content }
    view.pinless = pinless && !!artwork?.(v, prims, window)
    variants.push(window)
    views.push(view)
  }
  return { variants, views }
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
