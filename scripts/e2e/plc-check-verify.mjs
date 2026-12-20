// Offline regression only. Fake pin IDs and codes must never ship in the test extension.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { generate, verify } from '../eleace-plc-check/logic.mjs'

initSync({ module: readFileSync(new URL('../../crates/edz-worker/pkg/edz_worker_bg.wasm', import.meta.url)) })
const fixture = 'EDOX-PLC-QA.ema'
const source = JSON.parse(convert_edz(readFileSync(new URL('../eleace-plc-check/' + fixture, import.meta.url)), fixture))
const attrs = [{ code: 91001, name: 'PLC 地址', sourceObjectName: '设备' }]
const models = [['A', 71, 'up'], ['C', 74, 'down']].map(([name, id, direction]) => ({
  symbolId: 310, name, content: { pins: [{ id, direction, offset: [0, 0] }] },
}))
const key = 'EDOX-QA-0012345678'
assert.throws(() => generate(source, { attrs: [], models }, key), /PLC 地址属性/)
assert.throws(() => generate(source, { attrs, models: [] }, key), /接线/)
const { doc, expected } = generate(source, { attrs, models }, key)
assert.equal(doc.materials[0].materialNo, key)
const rows = doc.resources.macros[0].variants.map(v => JSON.parse(v.content))
for (const row of rows) {
  delete row.extra
  for (const g of row.graphs) {
    g.id = 'saved-' + g.id
    if (g.boxGraph) g.boxGraph = 'saved-' + g.boxGraph
  }
  for (const w of row.wires) {
    w.fromSymbol = 'saved-' + w.fromSymbol
    w.toSymbol = 'saved-' + w.toSymbol
  }
}
const result = verify(rows, expected)
assert.equal(result.boxes, 3)
assert.equal(result.terminals.length, 5)
assert.equal(result.addressCount, 2)
assert.equal(result.wire, 'X1.2 ↔ X2.1')
function reject(change, reason) {
  const copy = structuredClone(rows)
  const multi = copy.find(v => v.wires.length)
  const q = multi.graphs.find(g => g.attributeRecord?.[3004] === 'DQ')
  change(multi, q, copy.find(v => v !== multi))
  assert.throws(() => verify(copy, expected), reason)
}
reject((_, q) => { q.attributeRecord[4000] = '%Q0.3'; delete q.attributeRecord[91001] }, /原生地址/)
reject((_, q) => { q.attributeRecord[91001] = '%Q0.4' }, /原生地址/)
reject((multi, q) => { q.boxGraph = multi.graphs.find(g => g.attributeRecord?.[3004] === 'DI').boxGraph }, /归属/)
reject((multi, q) => { multi.graphs = multi.graphs.filter(g => g.id !== q.boxGraph) }, /盒子/)
reject(multi => { multi.wires[0].toPin += 1 }, /引脚/)
reject(multi => { multi.wires = [] }, /导线/)
reject((_, q, single) => { single.graphs.find(g => g.attributeRecord?.[3301] === 'X3').symbolInfo.symbolName = 'NWB1CPPOJIC' }, /X3/)
console.log('Offline PLC check passed: 3 boxes, 2 native attributes, 1 wire and 9 rejection cases.')
