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
// Check the native values independently of the edzImport extension.
const plain = convertToAdsResult(source, {
  emitMacros: true, nameOverride: 'name-wins', emitExtensionRemark: false,
})
assert.deepEqual(plain.validation.errors, [])
const withoutRemarks = unpackAds(plain.bytes)
assert.deepEqual(withoutRemarks.resources.brands, resources.brands)
assert.deepEqual(withoutRemarks.resources.macros, resources.macros)
assert.equal(withoutRemarks.materials.length, materials.length)
for (const [i, m] of withoutRemarks.materials.entries()) {
  assert.equal(JSON.parse(m.otherAttributes).edzImport, undefined)
  for (const key of ['materialNo', 'seriesRefKey', 'seriesName', 'specification']) {
    assert.equal(m[key], materials[i][key])
  }
}
// Independent inventory of the original 7z. Shared photos account for 21
// material links, not 21 physical image files.
assert.equal(source.metadata.file_count, 49)
assert.equal(source.metadata.expanded_bytes, 3893341)
assert.deepEqual(source.metadata.archive, {
  xml_files: 23, ema_files: 19, image_files: 7, other_files: 0, attachment_references: 40,
  manifest: { packages: 21, items: 101, unresolved: 0 },
})
assert.deepEqual(report.summary.archive, source.metadata.archive)
const coverage = report.summary.coverage
assert.equal(coverage.sourceAttributes, 1674)
assert.equal(coverage.preservedAttributes, 1674)
assert.equal(coverage.sourceTemplates, 817)
assert.equal(coverage.parsedTemplates, 817)
assert.equal(coverage.deviceBoxTemplates, 19)
assert.equal(coverage.nativeDeviceBoxes, 19)
assert.equal(coverage.nativeDeviceBoxViews, 57)
assert.equal(coverage.mappedTemplates, 798)
assert.equal(coverage.noteFields, 114)
assert.equal(coverage.seriesFromNotes, 19)
// The counter excludes the variant prefix. The original 95 ratings and
// the 82 additional catalog values are both checked against XML below.
assert.equal(coverage.specificationValues, 95 + 82)
let ratingsChecked = 0, catalogChecked = 0
const abb = resources.brands.find(b => b.name === 'ABB')
assert.deepEqual(abb.series, [{ refKey: 'series::brand::ABB::ACS510', name: 'ACS510' }])
const photos = new Map(resources.pictures.map(p => [p.refKey, p]))
const photoFiles = new Set()
let dimensionsChecked = 0
assert.deepEqual(resources.deviceModels, [])
assert.deepEqual(resources.folderTrees.deviceModel, [])
const detached = unpackAds(convertToAdsResult(source, {
  emitMacros: true, linkDeviceMacros: false, nameOverride: 'name-wins',
}).bytes)
assert.equal(detached.materials.filter(m => m.macroRefKey).length, 0)
assert.equal(detached.resources.macros.length, 19)
const macros = new Map(resources.macros.map(m => [m.refKey, m]))
const layouts = new Map(resources.layouts.map(l => [l.refKey, l]))
const graphics = { dashed: 0, rotated: 0, extraLines: 0, panels: 0 }
const parts = new Map(source.parts.map(p => [p.part_number, p]))
const counts = { materials: materials.length, macros: macros.size, variants: 0, rows: 0, signals: 0, points: 0, breaks: 0, uniqueRows: 0, repeatedPE: 0 }

for (const material of materials) {
  const { edzImport: ext, features, attributes } = JSON.parse(material.otherAttributes)
  const part = parts.get(material.materialNo)
  assert.deepEqual(ext.eplanSource, part.eplan_source)
  assert.equal(ext.eplanSource.length_unit, 'mm')
  assert.equal(ext.eplanSource.weight_unit, 'kg')
  const article = Object.fromEntries(ext.eplanSource.part.attributes)
  const variant = Object.fromEntries(ext.eplanSource.variant.attributes)
  const ratings = (ext.eplanSource.note_fields ?? []).slice(1).map(([key, value]) => key + ': ' + value)
  const fields = ['EPLAN part type: ' + article.P_ARTICLE_PARTTYPE,
    'Electrical trade flag: ' + article.P_ARTICLE_CRAFT_ELECTRICAL,
    'Pack quantity: ' + article.P_ARTICLE_PACKAGINGQUANTITY]
  if (article.P_ARTICLE_SUPPLIER) fields.push('Supplier: ' + article.P_ARTICLE_SUPPLIER)
  assert.equal(material.specification, [...ratings, 'Variant: ' + variant.P_ARTICLE_VARIANT, ...fields].join(' · '))
  ratingsChecked += ratings.length
  catalogChecked += fields.length
  assert.equal(article.P_ARTICLE_PARTNR, material.brandName + '.' + material.materialNo)
  assert.equal(article.P_ARTICLE_ORDERNR, material.orderNo)
  assert.equal(article.P_ARTICLE_TYPENR, material.model)
  for (const key of ['width', 'height', 'depth', 'weight', 'spaceRequirement']) {
    const sourceKey = key === 'spaceRequirement' ? 'MOUNTINGSPACE' : key.toUpperCase()
    const value = Number(article['P_ARTICLE_' + sourceKey])
    if (value > 0) {
      assert.equal(attributes[key], value)
      dimensionsChecked++
    }
  }
  const items = ext.eplanSource.manifest_items
  assert.equal(items.length, features.length ? 5 : 3)
  assert(items.every(i => i.resolved))
  const file = items.find(i => i.role === 'picturefile').locator.split(/[\\/]/).pop()
  const original = source.assets.find(a => part.image_asset_ids.includes(a.id) && a.filename === file)
  assert(original?.data && original.metadata.role === 'picture')
  const content = JSON.parse(photos.get(material.pictureRefKey).variants[0].content)
  assert(content.symbol.includes('data:image/jpeg;base64,' + original.data + '"'))
  photoFiles.add(file)
  const raw = ext.eplanSource.variant.function_templates.map(attrs => Object.fromEntries(attrs))
  assert.deepEqual(features.map(row => row.linkPointIndex), raw.map(t => t.connectionDesignation).filter(Boolean))
  if (!features.length) {
    assert.equal(material.seriesRefKey, undefined)
    assert.equal(ratings.length, 0)
    continue
  }
  assert(!part.features[0].is_main, 'U1 should not replace the device box as the main function')
  assert.deepEqual(ext.eplanSource.device_boxes, [
    { template_index: 0, position: '1', definition: ['1303', '1', '1'] },
  ])
  assert.deepEqual(ext.eplanSource.note_fields.map(([label]) => label),
    ['产品系列', '输入电压', '额定容量', '输出电流', '相位', '防护等级'])
  assert.equal(material.seriesName, ext.eplanSource.note_fields[0][1])
  assert.equal(material.seriesRefKey, abb.series[0].refKey)
  for (const [key, value] of ext.eplanSource.note_fields) {
    assert(article.P_ARTICLE_NOTE.includes(key) && article.P_ARTICLE_NOTE.includes(value))
  }
  assert.deepEqual(part.features.filter(f => f.pins[0] === 'PE').map(f => f.properties.sourcePosition), ['5', '9'])
  for (const [i, feature] of part.features.entries()) {
    const props = feature.properties
    assert.equal(props.sourceTemplateIndex, String(i + 1))
    assert.equal(props.sourcePosition, raw[i + 1].pos)
    assert.equal(props.sourceDefinition, '1302/1/' + raw[i + 1].functiondefid)
  }
  assert.equal(ext.sourceViews.length, 4)
  assert(ext.sourceViews.every(v => v.reference_point && v.selection_area))
  const panelView = ext.sourceViews.find(v => v.functionType === 6)
  assert.equal(panelView.layout_objects.length, 1)
  assert.deepEqual(panelView.layout_objects[0].definition, ['8', '1', '1'])
  counts.rows += features.length
  assert.equal(features.filter(r => r.linkPointIndex === 'PE').length, 2)
  assert.equal(material.macroRefKey, ext.windowMacroRefKey)
  assert.equal(ext.macro, true)
  assert.equal(withoutRemarks.materials.find(m => m.refKey === material.refKey).macroRefKey, material.macroRefKey)
  assert.deepEqual(JSON.parse(detached.materials.find(m => m.refKey === material.refKey).otherAttributes).features, features)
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
    const { graphs, wires, extra } = JSON.parse(variant.content)
    const logos = graphs.filter(g => g.type === 'picture')
    assert.equal(logos.length, 1)
    assert.match(logos[0].svg, /data:image\/gif;base64,R0lGODlh/)
    assert.deepEqual(logos[0].position.map(Math.round), [[162,21],[28,21],[120,21]][i])
    const peLinks = extra?.peRowLinks ?? []
    assert.equal(peLinks.length, i === 2 ? 0 : 2)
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
    const devices = graphs.filter(g => g.symbolInfo?.symbolName === 'DC')
    assert.equal(devices.length, 1)
    const dc = devices[0]
    assert.equal(dc.symbolInfo.symbolLibraryName, 'SPECIAL')
    assert.equal(dc.symbolInfo.variantName, 'A')
    assert.equal(dc.fields.markLetter, 'U')
    assert.equal(dc.fields.identifierCounter, i === 0 ? 1 : 2)
    assert.equal(dc.attributeRecord[3001], i === 0 ? '-U1' : '-U2')
    assert.equal(dc.fields.mainFunction, true)
    assert.equal(dc.fields.featureDefinition, undefined)
    assert.deepEqual(dc.position, [0, 0])
    assert.equal(dc.width, [352, 84, 268][i])
    assert.equal(dc.height, 60)
    // A and C each contain nine unrelated closed paths inside the frame.
    const polygons = graphs.filter(g => g.type === 'polygon')
    assert.equal(polygons.length, [9, 0, 9][i])
    const outline = 'points="0,60 ' + dc.width + ',60 ' + dc.width + ',0 0,0"'
    assert(!polygons.some(g => g.svg.includes(outline)), 'The device outline must not be drawn twice')
    const contacts = graphs.filter(g => g.type === 'symbol' && g !== dc)
    const functions = view.ema_functions.filter(o => o.designation)
    assert.equal(contacts.length, [42, 10, 32][i])
    assert.equal(contacts.length, functions.length)
    assert.equal(contacts.length, view.symbol.pins.length)
    for (const [j, g] of contacts.entries()) {
      const { pos, label } = view.symbol.pins[j]
      const record = functions[j]
      assert.deepEqual(g.position, [pos.x, pos.y])
      assert.equal(g.symbolInfo.symbolName, 'DCP')
      assert.equal(g.boxGraph, dc.id)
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
    const box = evidence.objects.find(o => o.definition.join('/') === '1303/1/1')
    assert.equal(box.device_frame.width, dc.width)
    assert.equal(box.device_frame.height, dc.height)
    assert.match(box.part_reference, /^ABB\.ACS550-/)
    assert.match(material.materialNo, /^ACS510-/)
    assert.deepEqual(evidence.markers, view.connection_markers)
    assert.deepEqual(evidence.topology.candidates, [])
    assert.deepEqual(evidence.topology.blocked, [])
    const primary = ext.emaConnections.find(v => v.functionType === 1 && v.variantId === 0)
    assert.equal(evidence.windowPins.length, contacts.length)
    const primaryIndices = new Set()
    const rowIds = new Set()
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
      assert.equal(link.matchingRowCount, 1)
      const row = features.find(f => f.id === link.featureRowId)
      assert.equal(row.linkPointIndex, pin.label)
      if (i === 0) {
        const remark = ext.features.find(f => f.id === row.id)
        assert.deepEqual(remark.macroPins, [pin.label])
        assert.deepEqual(remark.macroSymbol, {library: 'SPECIAL', name: 'DCP', variant: contacts[j].symbolInfo.variantName})
      }
      assert.equal(row.featureDefinition, contacts[j].fields.featureDefinition)
      assert.equal(primary.windowPins[link.primaryPin].featureRowId, row.id)
      rowIds.add(row.id)
      counts.uniqueRows++
      if (pin.label === 'PE') {
        const input = pin.direction === 'Up'
        const phases = input ? ['U1', 'V1', 'W1'] : ['U2', 'V2', 'W2']
        const slot = input ? '5' : '9'
        assert.equal(row.id, input ? 4 : 8)
        assert.deepEqual(link.peGroup, { sourcePosition: slot, phases })
        assert.deepEqual(raw.slice(Number(slot) - 4, Number(slot)).map(t => t.connectionDesignation), [...phases, 'PE'])
        assert.deepEqual(peLinks.find(l => l.graphId === link.graphId), {
          graphId: link.graphId, materialRefKey: material.refKey, featureRowId: row.id,
        })
        counts.repeatedPE++
      } else assert.equal(link.peGroup, undefined)
    }
    assert.equal(primaryIndices.size, contacts.length)
    assert.equal(rowIds.size, contacts.length)
    counts.breaks += (evidence.markers ?? []).filter(m => m.kind === 'autoconnect break point').length
    counts.points += contacts.length
    counts.variants++
  }
}
assert.equal(ratingsChecked, 95)
assert.equal(catalogChecked, 82)
assert.equal(report.summary.withMacro, 19)
assert.equal(report.summary.standaloneWindowMacros, 0)
assert.equal(new Set(materials.map(m => m.macroRefKey).filter(Boolean)).size, macros.size)
assert.equal(report.summary.windowPins, counts.points)
assert.equal(report.summary.windowPinsWithUniqueRow, counts.uniqueRows)
assert.equal(report.summary.peGroupMatches, counts.repeatedPE)
assert.equal(photoFiles.size, 7)
assert.equal(dimensionsChecked, 82)
assert.equal(photos.size, 21)
console.log('Source: 49 files, 101 manifest references, 798 designated templates + 19 boxes, 114 note fields, 21 original photos placed.')
console.log('ADS: 19 series links, 95 ratings, 82 catalog values, 21 variants, 19 native SPECIAL/DC boxes across 57 views.')
assert.deepEqual(counts, { materials: 21, macros: 19, variants: 57, rows: 798, signals: 608, points: 1596, breaks: 75, uniqueRows: 1596, repeatedPE: 76 })
assert.deepEqual(graphics, { dashed: 0, rotated: 38, extraLines: 114, panels: 19 })
console.log(counts, graphics)
