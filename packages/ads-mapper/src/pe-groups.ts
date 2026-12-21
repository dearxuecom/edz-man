import type { AdsMacroGraphJson, AdsMaterialFeatureItem } from './types/ads.js'
import type { Part } from './types/intermediate.js'
import { devicePointName, templateTargets } from './device-points.js'

const pe = devicePointName(['1302', '1', '2'])
const ordinary = devicePointName(['1302', '1', '1'])
const label = (g: AdsMacroGraphJson) => g.attributeRecord?.[3003]
const near = (a: number, b: number) => Math.abs(a - b) <= 0.001

// Match the material sequence to the actual DCPs along a box edge. Neither
// document order nor "top means input" can distinguish repeated PE labels.
export function pePairs(rows: AdsMaterialFeatureItem[], graphs: AdsMacroGraphJson[]) {
  const grounds = rows.filter(r => r.linkPointIndex === 'PE')
  if (grounds.length !== 2 || new Set(rows.map(r => r.id)).size !== rows.length) return
  const contacts = graphs.filter(g => g?.symbolInfo?.symbolName === 'DCP')
  const pins = contacts.filter(g => label(g) === 'PE')
  if (pins.length !== 2 || new Set(pins.map(g => g.id)).size !== 2 ||
      new Set(pins.map(g => g.symbolInfo?.variantName)).size !== 2) return
  const boxes = graphs.filter(g => g?.symbolInfo?.symbolName === 'DC')
  if (boxes.length !== 1) return
  const pairs = []
  for (const row of grounds) {
    const index = rows.indexOf(row)
    if (index < 3 || !row.id || row.featureDefinition !== pe || row.linkPointDesc) return
    const suffix = /^U([12])$/.exec(rows[index - 3].linkPointIndex ?? '')?.[1]
    if (!suffix) return
    const phases = ['U' + suffix, 'V' + suffix, 'W' + suffix]
    if (!phases.every((name, i) => {
      const phase = rows[index - 3 + i]
      return phase.linkPointIndex === name && phase.featureDefinition === ordinary &&
        rows.filter(r => r.linkPointIndex === name).length === 1 &&
        contacts.filter(g => label(g) === name).length === 1
    })) return
    const u = contacts.find(g => label(g) === phases[0])!
    const side = u.symbolInfo?.variantName
    if (side !== 'A' && side !== 'C') return
    const y = Number(u.position?.[1])
    const edge = contacts.filter(g => near(Number(g.position?.[1]), y))
      .sort((a, b) => Number(a.position?.[0]) - Number(b.position?.[0]))
    const start = edge.indexOf(u)
    if (start < 0 || start + 3 >= edge.length) return
    const group = edge.slice(start, start + 4)
    const x = Number(u.position?.[0]), pitch = Number(group[1].position?.[0]) - x
    if (pitch <= 0.001 || !group.every((g, i) =>
      g.boxGraph === boxes[0].id && g.symbolInfo?.variantName === side &&
      g.symbolInfo.symbolLibraryName === 'SPECIAL' && near(Number(g.position?.[0]), x + i * pitch) &&
      label(g) === (phases[i] ?? 'PE') && g.fields?.featureDefinition === (i === 3 ? pe : ordinary))) return
    const ground = group[3]
    if (ground.attributeRecord?.[3004]) return
    pairs.push({ graphId: ground.id, featureRowId: row.id, phases, side, index })
  }
  if (pairs[0].graphId === pairs[1].graphId) return
  return pairs
}

export type PeMatch = { featureRowId: number; sourcePosition: string; phases: string[] }

// A partial drawing is an independent check of the grouping in A. A view
// without PE provides no evidence. A conflicting view vetoes both matches.
export function resolvePeGroups(part: Part, rows: AdsMaterialFeatureItem[],
  views: { graphs: AdsMacroGraphJson[] }[]) {
  const source = part.eplan_source
  if (!source || views.length < 2 || rows.filter(r => r.linkPointIndex === 'PE').length !== 2) return
  const primary = pePairs(rows, views[0].graphs)
  if (!primary) return
  const templates = source.variant?.function_templates.length ? source.variant.function_templates : source.part.function_templates
  const positions = templates.map(t => t.find(([k]) => k.toLowerCase() === 'pos')?.[1].trim())
  const targets = templateTargets(part)
  const features = part.features.filter(f => f.feature_type === 'function-template')
  const result = new Map<string, PeMatch>()
  for (const { index, graphId, phases, featureRowId } of primary) {
    const props = features[index]?.properties
    const pos = props?.sourcePosition
    if (!pos || !Number.isSafeInteger(Number(pos)) || Number(pos) < 4) return
    for (let j = 0; j < 4; j++) {
      const f = features[index - 3 + j]
      const t = targets.get(f)
      const slot = String(Number(pos) - 3 + j)
      const xmlIndex = Number(props.sourceTemplateIndex) - 3 + j
      if (!t || t.approximate || t.definition !== (j === 3 ? '1302/1/2' : '1302/1/1') ||
          f.pins?.length !== 1 || f.pins[0] !== (phases[j] ?? 'PE') ||
          f.properties.sourceDefinition !== t.definition || f.properties.sourcePosition !== slot ||
          f.properties.sourceTemplateIndex !== String(xmlIndex) || positions[xmlIndex] !== slot ||
          positions.filter(p => p === slot).length !== 1) return
    }
    result.set(graphId, { featureRowId, sourcePosition: pos, phases })
  }
  for (const view of views.slice(1)) {
    if (!view.graphs.some(g => label(g) === 'PE')) continue
    const pairs = pePairs(rows, view.graphs)
    if (!pairs) return
    for (const pair of pairs) {
      const base = primary.find(p => p.featureRowId === pair.featureRowId)
      if (!base || base.side !== pair.side) return
      result.set(pair.graphId, result.get(base.graphId)!)
    }
  }
  return result.size > 2 ? result : undefined
}
