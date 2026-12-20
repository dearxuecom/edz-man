// Verify a standalone WindowMacro, optionally comparing an ADS produced
// from the same file with the default CLI options. No archive fixtures.
import { compareEmaResources } from './ema-polyline.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { initSync, convert_edz, probe_edz, convert_edz_with_limit } from '../../crates/edz-worker/pkg/edz_worker.js'
import { convertToAdsResult, unpackAds, validateAds } from '../../packages/ads-mapper/dist/index.js'

const [input, cli] = process.argv.slice(2)
assert(input && /\.ema$/i.test(input), 'node scripts/e2e/ema-verify.mjs <file.ema> [file.ads]')
initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })
const data = readFileSync(input), file = basename(input)
assert.throws(() => convert_edz(Buffer.from('<EplanPxfRoot Type="PageMacro"/>'), file))
const probe = JSON.parse(probe_edz(data, file))
assert.equal(probe.container, 'ema')
assert.equal(probe.expandedBytes, data.length)
assert.equal(probe.parts, 1)
const pkg = JSON.parse(convert_edz(data, file))
assert.equal(pkg.metadata.source_format, 'eplan-ema')
const [part] = pkg.parts
assert.deepEqual(part.features, [])
assert(part.variants.length > 0)
const original = pkg.assets.find(a => a.filename === file)
assert(original)
if (original.data) assert.deepEqual(Buffer.from(original.data, 'base64'), data)
else assert(part.diagnostics.some(d => d.code === 'ASSET_SKIPPED'))
const renamed = JSON.parse(convert_edz_with_limit(data, 'renamed.EMA', 512))
assert.equal(renamed.parts[0].part_number, part.part_number)
const { bytes, validation, report } = convertToAdsResult(pkg)
assert.deepEqual(validation.errors, [])
const doc = unpackAds(bytes)
const [m] = doc.materials
assert.match(m.materialNo, /^EMA-[A-F0-9]{16}$/)
const other = JSON.parse(m.otherAttributes)
assert.equal(other.edzImport.standaloneEma.syntheticPartNumber, true)
assert.equal(other.edzImport.standaloneEma.macroName, part.source_data.macroName)
assert.deepEqual(other.features, [])
assert.equal(m.macroRefKey, undefined)
assert.equal(report.summary.coverage.sourceTemplates, 0)
const macro = doc.resources.macros[0]
assert.equal(other.edzImport.windowMacroRefKey, macro?.refKey)
assert.equal(report.summary.coverage.windowViews, macro?.variants.length ?? 0)
for (const view of other.edzImport.emaConnections ?? []) {
  if (!view.windowPins) continue
  const rep = { 1: 'Multi-line', 2: 'Single-line', 4: 'Overview' }[view.functionType]
  const variant = macro.variants.find(v => v.representationType === rep && v.name === String.fromCharCode(65 + view.variantId))
  const { graphs, wires } = JSON.parse(variant.content)
  assert.deepEqual(wires, [])
  for (const link of view.windowPins) {
    assert(graphs.some(g => g.type === 'symbol' && g.id === link.graphId))
    assert.equal(link.featureRowId, undefined)
  }
}
if (cli) {
  const native = unpackAds(readFileSync(cli))
  assert.deepEqual(validateAds(native).errors, [])
  console.log({ maxDeltaMm: compareEmaResources(native.resources, doc.resources) })
  assert.deepEqual(JSON.parse(native.materials[0].otherAttributes), other)
}
console.log({ file, material: m.materialNo, ...report.summary.coverage })
