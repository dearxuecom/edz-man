// Generate two mutually exclusive test cases for each supplied dual-rated EDZ.
// Usage: node scripts/e2e/edz-supply-verify.mjs .scratch/profiles path/to/HIR.GRS*.edz
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, parse } from 'node:path'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { convertToAdsResult, unpackAds, validateAds } from '../../packages/ads-mapper/dist/index.js'

const [dir, ...files] = process.argv.slice(2)
assert(files.length, 'Expected a new output directory and dual-rated EDZ files')
console.log = console.error
initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })
for (const file of files) {
  const input = readFileSync(file)
  const source = JSON.parse(convert_edz(input, basename(file)))
  const convert = dualSupplyModes => convertToAdsResult(source, {
    emitMacros: true, emitExtensionRemark: true, nameOverride: 'name-wins', dualSupplyModes,
  })
  const baseline = unpackAds(convert([]).bytes)
  const original = baseline.materials.map(m => JSON.parse(m.otherAttributes))
  const choices = original.flatMap((o, i) => (o.edzImport?.supplyPairs ?? []).map(p =>
    ({ materialNo: baseline.materials[i].materialNo, plug: p.plug })))
  assert(choices.length, 'No verified pairs in ' + basename(file))
  for (const mode of ['AC', 'DC']) {
    const { bytes } = convert(choices.map(c => ({ ...c, mode })))
    const ads = unpackAds(bytes)
    assert.deepEqual(validateAds(ads).errors, [])
    for (const key of ['layouts', 'symbols', 'pictures']) assert.deepEqual(ads.resources[key], baseline.resources[key])
    assert.equal(ads.materials.length, original.length)
    const contacts = []
    for (const [i, material] of ads.materials.entries()) {
      const { features, edzImport: ext } = JSON.parse(material.otherAttributes)
      const prior = original[i]
      const untouched = structuredClone(features)
      for (const pair of ext.supplyPairs ?? []) {
        assert.equal(pair.selectedMode, mode)
        assert.equal(pair.points.length, 2)
        const macro = ads.resources.macros.find(m => m.refKey === ext.windowMacroRefKey)
        const v = macro.variants.find(v => v.representationType === 'Multi-line' &&
          v.type === String.fromCharCode(65 + pair.variantId))
        const { graphs, extra } = JSON.parse(v.content)
        for (const [j, point] of pair.points.entries()) {
          const { rowId, object } = point
          const row = features[rowId - 1]
          const signal = ['L/+', 'N/-'][j]
          const target = `PLC 连接点, PLC卡电源(${(mode === 'AC' ? 'LN' : '+-')[j]})`
          assert.equal(row.linkPointIndex, pair.plug + '.' + (j + 1))
          assert.equal(row.linkPointDesc, signal)
          assert.equal(row.featureDefinition, target)
          assert(row.featureDesc.includes(mode))
          assert(prior.edzImport.approximateRowIds.includes(rowId) && !ext.approximateRowIds?.includes(rowId))
          const hits = extra.edzGraphic.bindings.filter(b => b.object === object && b.role === 'contact')
          assert.equal(hits.length, 1)
          const g = graphs.find(g => g.id === hits[0].graphId)
          assert.equal(g.symbolInfo.symbolName, 'PLCCP')
          assert.equal(g.fields.featureDefinition, target)
          assert.equal(g.attributeRecord[3004], signal)
          assert.equal(g.attributeRecord[3007], row.featureDesc)
          assert.equal(g.param.plugLocationAuto + '.' + g.attributeRecord[3003], row.linkPointIndex)
          const before = prior.features[rowId - 1]
          Object.assign(untouched[rowId - 1], { featureDefinition: before.featureDefinition, featureDesc: before.featureDesc })
          contacts.push({ material: material.materialNo, pin: row.linkPointIndex, signal, target, graph: g.id })
        }
      }
      assert.deepEqual(untouched, prior.features)
    }
    assert.equal(contacts.length, choices.length * 2)
    mkdirSync(join(dir, mode), { recursive: true })
    writeFileSync(join(dir, mode, parse(file).name + '.ads'), bytes, { flag: 'wx' })
    process.stdout.write(JSON.stringify({ file: basename(file), mode, contacts,
      ads_sha256: createHash('sha256').update(bytes).digest('hex') }) + '\n')
  }
}
