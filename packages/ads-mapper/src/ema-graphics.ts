import type { AdsMacroVariant } from './types/ads.js'
import type { Part, Prim, XY } from './types/intermediate.js'
import { symbolToEaShapes } from './geometry.js'
import { macroRepFromEplanFuncType, macroVariantLetter, isSchematicRep } from './representation.js'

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
    const prims: Prim[] = [...v.symbol.prims]
    for (const item of v.connections?.interruptions ?? []) {
      const { label, pos } = item as { label?: string; pos?: XY }
      if (!label || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null
      prims.push({ Text: { text: label, pos, size: 2.5, anchor: 'Left' } })
    }
    const geo = symbolToEaShapes({ ...v.symbol, prims }, { prefix: name + 'g', allowFlatDrawing: true })
    if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some(g => g.type === 'picture')) return null
    const content = JSON.stringify({ graphs: geo.shapes, wires: [], linkInfos: [], defs: [] })
    variants.push({ name, type: name, representationType, content })
  }
  return variants.length ? variants : null
}
