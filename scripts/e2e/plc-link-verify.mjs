// Controlled source and synthetic model IDs. This fixture tests the full
// EMA -> WASM -> mapper -> packed ADS chain without a target CAD session.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { convertToAdsResult, unpackAds } from '../../packages/ads-mapper/dist/index.js'

initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })
const input = JSON.parse(convert_edz(readFileSync('scripts/e2e/fixtures/plc-link.ema'), 'plc-link.ema'))
const a = { symbolId: 310, name: 'A', content: { pins: [{ id: 71, direction: 'up', offset: [0,0] }] } }
const c = { symbolId: 310, name: 'C', content: { pins: [{ id: 74, direction: 'down', offset: [0,0] }] } }
// A synthetic property code only exercises dictionary lookup and graph writes.
const attribute = { code: 91001, name: 'PLC 地址', sourceObjectName: '设备' }
function convert(pkg, wireModels, expected, plcAttributes) {
  const { validation, bytes, report } = convertToAdsResult(pkg, { wireModels, plcAttributes })
  assert.deepEqual(validation.errors, [])
  const ads = unpackAds(bytes)
  const { graphs, wires, extra } = JSON.parse(ads.resources.macros[0].variants[0].content)
  const view = JSON.parse(ads.materials[0].otherAttributes).edzImport.emaConnections[0]
  assert.deepEqual(graphs.filter(g => g.symbolInfo?.symbolName === 'PLCC').map(g => g.position), [[0,0], [0,24]])
  assert.deepEqual(extra.plcPoints.map(p => [p.source,p.channel,p.address]),
    [['P20400','3','%Q0.3'], ['P20400','0','%I4.0']])
  assert.equal(report.summary.coverage.plcNativeBoxes, 2)
  assert.equal(report.summary.coverage.plcAddresses, 2)
  assert.equal(report.summary.coverage.plcNativeAddresses, plcAttributes ? 2 : 0)
  for (const point of extra.plcPoints) {
    const record = graphs.find(g => g.id === point.graphId).attributeRecord
    assert.equal(point.nativeCode, plcAttributes ? attribute.code : undefined)
    assert.equal(record[attribute.code], plcAttributes ? point.address : undefined)
    assert.equal(record[4000], plcAttributes ? undefined : point.address)
  }
  assert.equal(view.nativeWires.length, wires.length)
  if (expected) {
    assert.deepEqual(wires, [{ id: 'Aw0', fromSymbol: 'Ap1', fromPin: 74, toSymbol: 'Ap2', toPin: 71 }])
    assert.deepEqual(view.windowPins.map(l => l.adsPinId), [undefined,74,71,undefined])
  } else {
    assert.deepEqual(wires, [])
    assert(view.wireIssues.length)
    assert(!view.windowPins.some(l => l.adsPinId != null))
  }
}
convert(input, [a,c], true)
convert(input, [a,c], true, [attribute])
convert(input, [{ ...a, content: JSON.stringify(a.content) }, c], true)
for (const models of [[], [a], [a,c,c], [a,{ ...c, symbolId: 160 }]]) convert(input, models, false)
for (const delta of [{ id: 0 }, { direction: 'right' }, { offset: [0,1] }]) {
  const bad = structuredClone(c)
  Object.assign(bad.content.pins[0], delta)
  convert(input, [a, bad], false)
}
const incomplete = structuredClone(input)
incomplete.parts[0].variants[0].topology.routes = []
convert(incomplete, [a,c], false)
console.log('Verified two PLCC boxes, two addresses with and without a target dictionary, one wire and eight fail-closed cases.')
