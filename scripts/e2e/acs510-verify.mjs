// Run from the repository root with the original ACS510 EDZ. No network,
// external runtime or sample copy required. Missing input must fail loudly.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { convertToAdsResult, unpackAds } from '../../packages/ads-mapper/dist/index.js'

const input = process.argv[2]
assert(input, '用法 node scripts/e2e/acs510-verify.mjs <ACS510.edz>')
initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })
const source = JSON.parse(convert_edz(readFileSync(input), basename(input)))
const { bytes, validation, report } = convertToAdsResult(source, { emitMacros: true, nameOverride: 'name-wins' })
assert.deepEqual(validation.errors, [])
const { materials, resources } = unpackAds(bytes)
const macros = new Map(resources.macros.map(m => [m.refKey, m]))
const layouts = new Map(resources.layouts.map(l => [l.refKey, l]))
const graphics = { dashed: 0, rotated: 0, extraLines: 0, panels: 0 }
const parts = new Map(source.parts.map(p => [p.part_number, p]))
const counts = { materials: materials.length, macros: macros.size, variants: 0, rows: 0, signals: 0, points: 0, breaks: 0, uniqueRows: 0, repeatedPE: 0 }

for (const material of materials) {
  const { edzImport: ext, features } = JSON.parse(material.otherAttributes)
  const part = parts.get(material.materialNo)
  assert.deepEqual(ext.eplanSource, part.eplan_source)
  const raw = ext.eplanSource.variant.function_templates.map(attrs => Object.fromEntries(attrs))
  assert.deepEqual(features.map(row => row.linkPointIndex), raw.map(t => t.connectionDesignation).filter(Boolean))
  if (!features.length) continue
  counts.rows += features.length
  assert.equal(features.filter(r => r.linkPointIndex === 'PE').length, 2)
  assert.equal(material.macroRefKey, undefined)
  // The EMA reader already converted Y. Positive scale must preserve
  // vertical ordering when panel geometry is centred and converted to px.
  const panel = part.variants.find(v => v.function_type === 6)
  const layout = layouts.get(material.layoutRefKey)
  const { shapes } = JSON.parse(layout.variants[0].shapes)
  let checked = 0
  for (const shape of shapes) {
    const i = Number(shape.id.match(/g(\d+)$/)[1]) - 1
    const prim = panel.symbol.prims[i]
    const src = prim.Path?.pts ?? prim.Poly?.pts
    if (!src) continue
    assert.equal(shape.points.length, src.length)
    for (const [j, q] of src.entries()) {
      const dy = q.y - src[0].y
      if (Math.abs(dy) <= 0.01) continue
      assert.equal(Math.sign(shape.points[j][1] - shape.points[0][1]), Math.sign(dy))
      checked++
    }
  }
  assert(checked > 0)
  graphics.panels++
  const macro = macros.get(ext.windowMacroRefKey)
  assert.equal(macro.category, 'WINDOW_MACRO')
  assert.deepEqual(macro.variants.map(v => v.name), ['A', 'B', 'C'])
  for (const [i, variant] of macro.variants.entries()) {
    const view = part.variants.find(v => v.function_type === 1 && v.variant_id === i)
    const { graphs, wires } = JSON.parse(variant.content)
    assert.deepEqual(wires, [])
    assert.equal(new Set(graphs.map(g => g.id)).size, graphs.length)
    const ink = graphs.filter(g => g.svg)
    const lines = ink.filter(g => g.type === 'text')
    for (const g of ink) {
      const dash = g.svg.match(/stroke-dasharray=/g) ?? []
      assert(dash.length <= 1)
      if (g.svg.includes('stroke-dasharray="1,1"')) graphics.dashed++
    }
    graphics.extraLines += lines.filter(g => g.id.includes('_line')).length
    graphics.rotated += lines.filter(g => g.svg.includes('transform="rotate(-90 ')).length
    const sourceText = view.symbol.prims.flatMap(p => p.Text?.text.split(/\r\n?|\n/).map(t => t.trim()).filter(Boolean) ?? [])
    const printed = lines.filter(g => g.id.startsWith(variant.name + 'g')).map(g => g.svg.split('>')[1].split('<')[0])
    assert.deepEqual(printed, sourceText)
    const contacts = graphs.filter(g => g.type === 'symbol')
    const functions = view.ema_functions.filter(o => o.designation)
    assert.equal(contacts.length, [42, 10, 32][i])
    assert.equal(contacts.length, functions.length)
    assert.equal(contacts.length, view.symbol.pins.length)
    for (const [j, g] of contacts.entries()) {
      const { pos, label } = view.symbol.pins[j]
      const record = functions[j]
      assert.deepEqual(g.position, [pos.x, pos.y])
      assert.equal(g.symbolInfo.symbolName, 'DCP')
      assert.equal(g.symbolInfo.variant, record.orientation === '0' ? 'A' : 'C')
      assert.equal(g.attributeRecord[3003], label)
      assert.equal(record.designation, label)
      assert.equal(g.attributeRecord[3004] ?? '', record.description)
      assert.equal(g.param?.pins, undefined)
      if (i === 0 && record.description) {
        const matches = features.filter(f => f.linkPointIndex === label)
        assert.equal(matches.length, 1)
        assert.equal(matches[0].linkPointDesc, record.description)
        counts.signals++
      }
    }
    const evidence = ext.emaConnections.find(v => v.functionType === 1 && v.variantId === i)
    assert.deepEqual(evidence.markers, view.connection_markers)
    assert.deepEqual(evidence.topology.candidates, [])
    assert.deepEqual(evidence.topology.blocked, [])
    const primary = ext.emaConnections.find(v => v.functionType === 1 && v.variantId === 0)
    assert.equal(evidence.windowPins.length, contacts.length)
    const primaryIndices = new Set()
    for (const [j, link] of evidence.windowPins.entries()) {
      assert.equal(link.pin, j)
      assert.equal(link.graphId, contacts[j].id)
      const pin = evidence.pins[j]
      assert.equal(pin.slot, 1)
      assert.equal(pin.object, functions[j].object)
      assert.equal(pin.direction, functions[j].orientation === '0' ? 'Up' : 'Down')
      const ref = primary.pins[link.primaryPin]
      assert.equal(ref.label, pin.label)
      assert.equal(ref.direction, pin.direction)
      primaryIndices.add(link.primaryPin)
      if (pin.label === 'PE') {
        assert.equal(link.matchingRowCount, 2)
        assert.equal(link.featureRowId, undefined)
        counts.repeatedPE++
      } else {
        assert.equal(link.matchingRowCount, 1)
        const row = features.find(f => f.id === link.featureRowId)
        assert.equal(row.linkPointIndex, pin.label)
        assert.equal(row.featureDefinition, contacts[j].fields.featureDefinition)
        counts.uniqueRows++
      }
    }
    assert.equal(primaryIndices.size, contacts.length)
    counts.breaks += (evidence.markers ?? []).filter(m => m.kind === 'autoconnect break point').length
    counts.points += contacts.length
    counts.variants++
  }
}
assert.equal(report.summary.standaloneWindowMacros, macros.size)
assert.equal(report.summary.windowPins, counts.points)
assert.equal(report.summary.windowPinsWithUniqueRow, counts.uniqueRows)
assert.deepEqual(counts, { materials: 21, macros: 19, variants: 57, rows: 798, signals: 608, points: 1596, breaks: 75, uniqueRows: 1520, repeatedPE: 76 })
assert.deepEqual(graphics, { dashed: 1482, rotated: 38, extraLines: 114, panels: 19 })
console.log(counts, graphics)
