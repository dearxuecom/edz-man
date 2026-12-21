// Phase 5 multi-panel fixtures F17 and F18. Compare every line endpoint and
// polygon vertex to the decoded ft6 coordinates, independently of fitSymbol.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename, join, parse } from 'node:path'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { unpackAds } from '../../packages/ads-mapper/dist/index.js'

const [dir, ...files] = process.argv.slice(2)
assert(files.length, 'Expected an ADS directory and the multi-panel EDZ fixtures')
initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })

function checkPanel(part, source, variant) {
  assert.equal(variant.representationType, '10')
  const { shapes } = JSON.parse(variant.shapes)
  const { prims } = source.symbol
  assert.equal(shapes.length, prims.length)
  const pairs = []
  for (const [i, p] of prims.entries()) {
    const g = shapes[i]
    if (p.Line) {
      assert.equal(g.type, 'line')
      pairs.push([p.Line.a, g.startPoint], [p.Line.b, g.endPoint])
    } else if (p.Poly) {
      assert.equal(g.type, p.Poly.closed ? 'polygon' : 'polyline')
      assert.equal(g.points.length, p.Poly.pts.length)
      p.Poly.pts.forEach((pt, n) => pairs.push([pt, g.points[n]]))
    } else {
      assert(p.Text, 'Unexpected primitive in a line and polygon fixture')
      assert.equal(g.type, 'text')
      assert.equal(g.text, p.Text.text)
    }
  }
  const bounds = axis => {
    const values = pairs.map(([p]) => p[axis])
    const min = Math.min(...values), max = Math.max(...values)
    assert(max > min)
    return { center: (min + max) / 2, size: max - min }
  }
  const x = bounds('x'), y = bounds('y')
  const mm = key => Number(part.attributes.find(row => row.key === key && row.unit === 'mm')?.value)
  const scale = Math.min(mm('width') / x.size, mm('height') / y.size)
  assert(Number.isFinite(scale) && scale > 0)
  // Product shapes use five pixels per mm on a 420 by 297 mm canvas.
  for (const [p, [left, top]] of pairs) {
    assert(Math.abs(left / 5 - 210 - (p.x - x.center) * scale) < 0.00001, 'panel X mismatch')
    assert(Math.abs(top / 5 - 148.5 - (p.y - y.center) * scale) < 0.00001, 'panel Y mismatch')
  }
  return pairs.length
}

for (const file of files) {
  const { parts } = JSON.parse(convert_edz(readFileSync(file), basename(file)))
  const ads = unpackAds(readFileSync(join(dir, parse(file).name + '.ads')))
  assert.equal(parts.length, 1)
  const [part] = parts
  const material = ads.materials.find(m => m.materialNo === part.part_number)
  const layout = ads.resources.layouts.find(r => r.refKey === material.layoutRefKey)
  assert.deepEqual(layout.variants.map(v => v.type), ['A', 'B'])
  const panels = part.variants.filter(v => v.function_type === 6)
  assert.equal(panels.length, 2)
  const points = layout.variants.map((v, index) =>
    checkPanel(part, panels.find(p => p.variant_id === index), v))
  assert.notEqual(layout.variants[0].content, layout.variants[1].content)
  console.log(JSON.stringify({ file: basename(file), points }))
}
