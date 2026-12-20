import assert from 'node:assert/strict'

// Native and WASM trigonometry can differ by a few f32 units when sampling
// arcs. Compare only polyline coordinates to 1 µm. Every other field,
// including contact positions, styling, point counts and order, stays exact.
export function compareEmaResources(actual, expected) {
  let maxDeltaMm = 0
  function coords(a, b, scale) {
    assert.equal(a.length, b.length)
    for (const [i, x] of a.entries()) {
      const delta = Math.abs(x - b[i]) / scale
      assert(delta <= 0.001, 'polyline coordinate mismatch')
      maxDeltaMm = Math.max(maxDeltaMm, delta)
    }
  }
  function svg(s, ref) {
    const re = /<polyline points="([^"]+)"/g
    const matches = [...ref.matchAll(re)]
    const numbers = str => str.trim().split(/[ ,]+/).map(Number)
    let i = 0
    return s.replace(re, (_, points) => {
      const target = matches[i++]
      assert(target)
      coords(numbers(points), numbers(target[1]), 1)
      return target[0]
    })
  }
  const normalized = structuredClone(actual)
  for (const kind of ['layouts', 'symbols', 'macros']) {
    for (const [i, item] of normalized[kind].entries()) {
      for (const [j, variant] of item.variants.entries()) {
        const ref = expected[kind][i].variants[j]
        for (const key of ['content', 'shapes']) {
          if (variant[key] === ref[key]) continue
          const a = JSON.parse(variant[key]), b = JSON.parse(ref[key])
          if (a.symbol) a.symbol = svg(a.symbol, b.symbol)
          const other = b.graphs ?? b.shapes
          for (const [k, g] of (a.graphs ?? a.shapes ?? []).entries()) {
            if (g.type !== 'polyline') continue
            const target = other[k]
            if (g.svg) g.svg = svg(g.svg, target.svg)
            if (kind === 'layouts' && g.points) {
              assert.equal(g.points.length, target.points.length)
              g.points.forEach((xy, n) => coords(xy, target.points[n], 5)) // 5 px/mm
              g.points = target.points
            }
          }
          assert.deepEqual(a, b)
          variant[key] = ref[key]
        }
      }
    }
  }
  assert.deepEqual(normalized, expected)
  return maxDeltaMm
}
