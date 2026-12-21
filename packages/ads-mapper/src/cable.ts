import type { Feature, Part } from './types/intermediate.js'
import type { AdsMaterialFeatureItem } from './types/ads.js'
import { sourceTemplates, verifiedTemplate } from './device-points.js'
import { MACRO_TARGETS } from './macro-map-data.js'

/** One cable definition followed by its cores. OpenECraft omits the header
 * and qualifies e.g. BN as "0,75.BN". Check that link, but keep the size
 * and color in the cable columns instead of creating a plug and pin. */
export function cableTemplates(part: Part, features: Feature[]) {
  const source = part.eplan_source
  if (!source) return
  const records = sourceTemplates(part)
  const codes = records.map(t => t.definition.join('/'))
  if (!codes.length || codes.some(c => c !== '400/1/1' && c !== '4/1/4')) return
  const attrs = new Map([...source.part.attributes, ...(source.variant?.attributes ?? [])])
  const count = attrs.get('P_ARTICLE_CABLEWIRECOUNT')?.trim()
  if (codes.length < 2 || codes[0] !== '400/1/1' || records[0].raw.trim() || records[0].plug ||
      count !== String(records.length - 1) || features.length !== records.length - 1) return []

  const size = attrs.get('P_ARTICLE_CABLEWIRECROSSSECTION')?.trim() ?? ''
  const unit = attrs.get('P_ARTICLE_WIRECROSSSECTION_UNIT')?.trim()
  const designation = attrs.get('P_ARTICLE_CABLEDESIGNATION') ?? ''
  // Unit code 1 alone is not a unit string. Confirm the explicit mm² marking
  // and the declared core count and cross-section before exporting a size.
  if (size) {
    const spec = designation.match(/\b(\d+)[Gx](\d+(?:[.,]\d+)?)\s*mm²/i)
    if (unit !== '1' || !spec || spec[1] !== count || spec[2] !== size || !(Number(size.replace(',', '.')) > 0)) return []
  } else if (unit && unit !== '0') return []

  const result = []
  for (const [i, t] of records.entries()) {
    const target = MACRO_TARGETS[i === 0 ? '3764' : '3429']
    if (!t.unique || target?.nameCount !== 1 || target.symbols.length !== 1) return []
    const { symbolName, symbolLibraryName } = target.symbols[0]
    const row: AdsMaterialFeatureItem = {
      id: i + 1, isMainFunction: i === 0 && !t.forbidMain, linkPointIndex: null,
      featureDefinition: target.featureDefinition, symbolName, symbolLibraryName,
    }
    if (t.description) row.featureDesc = t.description
    if (t.desc) row.linkPointDesc = t.desc
    if (i > 0) {
      const color = t.raw.trim()
      const f = features[i - 1]
      if (codes[i] !== '4/1/4' || !/^[A-Za-z0-9]+$/.test(color) || t.plug !== size ||
          f.index !== i - 1 || !verifiedTemplate(f, i, t) || f.pins?.length !== 1 ||
          f.pins[0] !== (size ? size + '.' + color : color)) return []
      row.cableColor = color
      if (size) {
        row.cabDiameter = size
        row.cabUnit = 'mm²'
      }
    }
    result.push({ row, target })
  }
  return result
}
