import type { AdsMacroVariant } from './types/ads.js'
import type { EplanVariant, Part, Prim, XY } from './types/intermediate.js'
import { symbolToEaShapes } from './geometry.js'
import { macroRepFromEplanFuncType, macroVariantLetter, isSchematicRep } from './representation.js'

// A drawing can coexist with verified electrical variants. It stays in the
// independent window resource, never in a material's feature-producing macro.
// Use the EDZ article's EMA reference, not the existence of a preview symbol.
export function edzGraphicViews(part: Part, native: AdsMacroVariant[]) {
  const variants: AdsMacroVariant[] = []
  const sources = (part.variants ?? []).filter(v => {
    const rep = macroRepFromEplanFuncType(v.function_type)
    return rep && isSchematicRep(rep)
  })
  const path = sources[0]?.macro_source?.path
  const views: { functionType: number; variantId: number; omittedFields: number; unresolved: number }[] = []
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
    const geo = drawing(v, prims, 'g' + v.function_type + name)
    if (!geo) continue
    const view = { functionType: v.function_type, variantId: v.variant_id,
      omittedFields, unresolved: v.unresolved?.length ?? 0 }
    // Local EMA coordinates in mm. Keep the shift alongside these records
    // so they stay usable when the optional material extension is disabled.
    // A hidden contact must not create visible ink, a wire or a physical pin.
    const anchors = (v.symbol.pins ?? []).flatMap(p => p.source_object && p.source_slot
      ? [{ object: p.source_object, slot: p.source_slot, pos: p.pos, label: p.label,
          unnamed: p.unnamed, description: p.description }] : [])
    const extra = { edzGraphic: { ...view, originShift: geo.originShift,
      ...(tagFields.length && { tagFields }), ...(anchors.length && { anchors }) } }
    const content = JSON.stringify({ graphs: geo.shapes, wires: [], linkInfos: [], defs: [], extra })
    variants.push({ name, type: name, representationType, content })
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
