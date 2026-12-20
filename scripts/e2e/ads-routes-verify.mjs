// Run against local ADS packages produced with extension remarks enabled.
// Reconstruct each walk from its unordered candidate pairs and coordinates.
// This verifier does not import the mapper or use the worker's sweep.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gunzipSync } from 'node:zlib'

const key = e => 'pin' in e ? 'p' + e.pin : 'j' + e.junction
const pair = (a, b) => [a, b].sort().join('/')
function direction(p, q) {
  const x = q.x - p.x, y = q.y - p.y
  const length = Math.max(Math.abs(x), Math.abs(y))
  assert(length >= 0.01 && length <= 400.0001 && Math.min(Math.abs(x), Math.abs(y)) <= 0.0001, 'off-axis or out of reach')
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'Right' : 'Left'
  return y > 0 ? 'Down' : 'Up'
}

function verify(v, rows, totals) {
  const t = v.topology
  const pos = e => 'pin' in e ? v.pins[e.pin].pos : v.connections.junctions[e.junction].pos
  const at = (e, next) => direction(pos(e), pos(next))
  const inactive = new Set()
  for (const { reason, segments } of t.untraced ?? []) {
    assert(['open', 'cycle', 'ambiguous', 'limit'].includes(reason))
    for (const i of segments) {
      assert(t.candidates[i] && !inactive.has(i))
      inactive.add(i)
    }
  }
  const arms = new Map()
  const expected = new Set()
  for (const [i, ends] of t.candidates.entries()) {
    if (inactive.has(i)) continue
    for (const [a, b] of [ends, [ends[1], ends[0]]]) {
      const dir = at(a, b)
      const k = key(a) + dir
      assert(!arms.has(k), 'duplicate arm')
      arms.set(k, i)
      if ('pin' in a) assert.equal(dir, v.pins[a.pin].direction)
      else for (const [d, e] of t.junctionLinks[a.junction]) expected.add(key(a) + pair(d, e))
    }
  }
  for (const [a, b, stops] of t.blocked) {
    assert(stops.length > 0)
    const p = pos(a), q = pos(b)
    for (const i of stops) {
      const marker = v.markers[i]
      assert.equal(marker.kind, 'autoconnect break point')
      for (const axis of ['x', 'y']) {
        const z = marker.position[axis]
        assert(z >= Math.min(p[axis], q[axis]) - 0.0001 && z <= Math.max(p[axis], q[axis]) + 0.0001)
      }
    }
  }
  const seen = new Set(), covered = new Set(), turns = new Set(), pins = new Set()
  for (const { from, to, segments } of t.routes ?? []) {
    assert(from < to && !seen.has(pair(from, to)) && segments.length > 0)
    assert.notEqual(v.pins[from].object, v.pins[to].object)
    seen.add(pair(from, to))
    pins.add(from)
    pins.add(to)
    let current = { pin: from }, previous
    const visited = new Set([key(current)])
    for (const i of segments) {
      assert(!inactive.has(i))
      const [a, b] = t.candidates[i]
      assert(key(current) === key(a) || key(current) === key(b), 'disconnected path')
      const next = key(current) === key(a) ? b : a
      assert(!visited.has(key(next)), 'revisited node')
      visited.add(key(next))
      covered.add(i)
      if (previous) {
        assert('junction' in current, 'path crossed a device')
        const turn = key(current) + pair(at(current, previous), at(current, next))
        assert(expected.has(turn), 'invalid junction turn')
        turns.add(turn)
      }
      previous = current
      current = next
    }
    assert.deepEqual(current, { pin: to })
  }
  assert.deepEqual(turns, expected)
  assert.equal(covered.size + inactive.size, t.candidates.length, 'unaccounted segments')
  for (const [i, pin] of v.pins.entries()) {
    if (pin.featureRowId == null) continue
    assert(pins.has(i) && pin.label && !pin.unnamed)
    const row = rows.get(pin.featureRowId)
    assert(row && (row.linkPointIndex === pin.label || row.linkPointIndex === pin.label + ' ' + pin.label))
    totals.matchedPins++
  }
  totals.routes += seen.size
  totals.segments += covered.size
  totals.untraced += inactive.size
  totals.blocked += t.blocked.length
  totals.turns += turns.size
}

// A physical symbol can own two EMA slots. Verify geometry in the source
// coordinate frame, and compare wire endpoints to the exported model IDs.
function verifyWindow(v, macro, totals) {
  assert.equal(macro?.category, 'WINDOW_MACRO')
  const variant = macro.variants.find(variant => variant.name === String.fromCharCode(65 + v.variantId) && variant.representationType === 'Multi-line')
  const { graphs, wires } = JSON.parse(variant.content)
  const byId = new Map(graphs.filter(g => g.type === 'symbol').map(g => [g.id, g]))
  const links = new Map(v.windowPins.map(l => [l.pin, l]))
  assert.equal(links.size, v.windowPins.length)
  const [dx, dy] = v.windowOriginShift
  const ids = new Set()
  if (v.plcKind) {
    for (const g of byId.values()) {
      if (['PLCC','ACBP'].includes(g.symbolInfo.symbolName)) ids.add(g.id)
    }
    for (const [i,l] of links) {
      const graph = byId.get(l.graphId)
      const p = v.pins[i].pos
      assert.deepEqual(graph.position, [p.x + dx, p.y + dy])
      assert.equal(graph.symbolInfo.symbolName, l.symbolName)
      assert(!ids.has(l.graphId))
      ids.add(l.graphId)
    }
  } else {
    const occupied = new Set(links.keys())
    const markerIds = new Set()
    for (const { graphId, pin, marker } of v.foldedPins) {
      const p = v.pins[pin], stop = v.markers.find(m => m.object === marker)
      assert(!occupied.has(pin) && !markerIds.has(marker))
      assert.equal(p.slot, 2)
      assert.equal(links.get(pin - 1).graphId, graphId)
      assert.equal(links.get(pin - 1).symbolName, 'DCP')
      assert.equal(stop.kind, 'autoconnect break point')
      assert.equal(stop.position.x, p.pos.x)
      assert(!v.topology.candidates.some(edge => edge.some(e => e.pin === pin)))
      markerIds.add(marker)
      occupied.add(pin)
      totals.folds++
    }
    assert.equal(occupied.size, v.pins.length)
    for (const { graphId, pin, marker } of v.isolatedBreaks ?? []) {
      const g = byId.get(graphId), stop = v.markers.find(m => m.object === marker)
      assert(!markerIds.has(marker) && v.pins[pin].unnamed)
      assert.equal(g.symbolInfo.symbolName, 'ACBP')
      assert.equal(stop.kind, 'autoconnect break point')
      assert.equal(v.pins[pin].pos.x, stop.position.x)
      assert(Math.abs(v.pins[pin].pos.y - stop.position.y) <= 2)
      assert(!v.topology.candidates.some(edge => edge.some(e => e.pin === pin)))
      assert.deepEqual(g.position, [stop.position.x + dx, stop.position.y + dy])
      markerIds.add(marker)
      ids.add(graphId)
    }
    assert.equal(markerIds.size, v.markers?.length ?? 0)
    for (const [i, link] of links) {
      const p = v.pins[i], graph = byId.get(link.graphId)
      assert.equal(graph.symbolInfo.symbolName, link.symbolName)
      assert.equal(graph.symbolInfo.variantName, link.variant)
      assert.equal(graph.param?.pins, undefined)
      if (p.slot > 1) {
        assert.equal(links.get(i - 1).graphId, link.graphId)
        assert.equal(p.object, v.pins[i - 1].object)
        assert.equal(v.pins[i - 1].slot, p.slot - 1)
        continue
      }
      assert.equal(p.slot, 1)
      assert(!ids.has(graph.id))
      ids.add(graph.id)
      const obj = v.objects.find(f => f.object === p.object)
      const anchor = v.libraryAnchors?.find(a => a.source.object === p.object)
      const name = graph.symbolInfo.symbolName
      const single = name === 'DCP'
      if (!single && name !== 'NWB1CPPOJIC') assert.equal(links.get(i + 1).graphId, graph.id)
      if (obj.special) {
        assert.equal(graph.symbolInfo.symbolLibraryName, 'SPECIAL')
        if (obj.plug) {
          assert.equal(graph.attributeRecord?.[3003], undefined)
          assert(graphs.some(g => g.type === 'text' && g.svg.includes('>' + obj.plug + '</text>')))
          if (name === 'NWB1CPPOJIC') assert.equal(anchor.name, 'NWBCP')
        } else assert.equal(graph.attributeRecord[3003], single ? p.label : obj.designation.replace(';', '¶'))
        assert.equal(graph.symbolInfo.variant, p.direction === 'Up' ? 'A' : 'C')
      } else {
        assert.equal(graph.symbolInfo.symbolLibraryName, 'IEC_SYS_Symbol')
        assert.equal(name, anchor.name)
        assert(p.unnamed && v.pins[i + 1].unnamed)
      }
      const pos = single ? p.pos : anchor?.source.placement ??
        { x: p.pos.x, y: p.pos.y + (p.direction === 'Up' ? 4 : -4) }
      assert.deepEqual(graph.position, [pos.x + dx, pos.y + dy])
      if (name === 'DCP2') totals.dual++
    }
  }
  const nodes = new Map()
  for (const n of v.nativeJunctions ?? []) {
    const pos = v.connections.junctions[n.junction].pos
    const source = v.libraryAnchors.find(a => a.source.object === n.object)
    const graph = byId.get(n.graphId)
    assert.equal(source.source.record, 'O42')
    assert.deepEqual(source.source.placement, pos)
    assert.equal(source.name, graph.symbolInfo.symbolName)
    assert.equal(n.symbolName, source.name)
    assert.equal(graph.symbolInfo.symbolLibraryName, 'SPECIAL')
    assert.equal(graph.symbolInfo.variantName, n.variant)
    assert.deepEqual(graph.position, [pos.x + dx, pos.y + dy])
    const arms = new Set(v.topology.junctionLinks[n.junction].flat())
    assert.deepEqual(new Set(n.pins.map(p => p.direction)), arms)
    assert.equal(new Set(n.pins.map(p => p.adsPinId)).size, arms.size)
    assert(!nodes.has(n.junction) && !ids.has(n.graphId))
    nodes.set(n.junction, n)
    ids.add(n.graphId)
    totals.nodes++
    if (models && n.pins.length === 3) {
      const pins = modelPins(graph), turns = new Set()
      for (const p of pins) for (const id of p.transfer) {
        const q = pins.find(q => String(q.id) === String(id))
        turns.add(pair(p.direction, q.direction))
      }
      assert.deepEqual(turns, new Set(v.topology.junctionLinks[n.junction].map(
        ([a,b]) => pair(a.toLowerCase(), b.toLowerCase()))))
    }
  }
  assert.equal(ids.size, byId.size)
  totals.windowSlots += links.size
  assert.equal(wires.length, v.nativeWires.length)
  if (!wires.length) {
    assert(!nodes.size && !v.windowPins.some(l => l.adsPinId != null))
    return
  }
  assert.equal(wires.length, v.topology.candidates.length)
  assert.equal(nodes.size, v.topology.junctionLinks.length)
  assert(!v.wireIssues?.length)
  const pos = e => 'pin' in e ? v.pins[e.pin].pos : v.connections.junctions[e.junction].pos
  const wireIds = new Set(), segments = new Set(), used = new Set()
  const routes = v.topology.routes
  for (const entry of v.nativeWires) {
    const { route, wireId } = entry
    const wire = wires.find(w => w.id === wireId)
    assert(wire && !wireIds.has(wireId))
    wireIds.add(wireId)
    const i = entry.segment ?? routes[route].segments[0]
    assert(!segments.has(i))
    segments.add(i)
    const paths = routes.flatMap((r, j) => r.segments.includes(i) ? [j] : [])
    assert.deepEqual(entry.routes ?? [route], paths)
    if (paths.length > 1) totals.shared++
    let [a,b] = v.topology.candidates[i]
    if (entry.segment == null && a.pin !== routes[route].from) [a,b] = [b,a]
    for (const [side, end, next] of [['from', a, b], ['to', b, a]]) {
      const dir = direction(pos(end), pos(next))
      const j = nodes.get(end.junction)
      const link = 'pin' in end ? links.get(end.pin) : j.pins.find(p => p.direction === dir)
      const graphId = j?.graphId ?? link.graphId
      assert.equal(wire[side + 'Symbol'], graphId)
      assert.equal(wire[side + 'Pin'], link.adsPinId)
      assert(Number.isSafeInteger(link.adsPinId) && link.adsPinId > 0)
      const key = graphId + '/' + link.adsPinId
      assert(!used.has(key), 'wire endpoint reused')
      used.add(key)
      if (models) {
        const pins = modelPins(byId.get(graphId))
        const facing = pins.filter(p => p.direction === dir.toLowerCase()).sort((p,q) => p.offset[0] - q.offset[0])
        const rank = j ? 0 : v.pins.filter(p => p.object === v.pins[end.pin].object &&
          p.direction === dir && p.pos.x < pos(end).x).length
        assert.equal(facing[rank]?.id, link.adsPinId, 'target model pin mismatch')
        totals.checkedPins++
      }
    }
    totals.wires++
  }
}

const paths = process.argv.slice(2)
const models = paths[0] === '--wire-models' ? JSON.parse(readFileSync(paths.splice(0, 2)[1], 'utf8')) : null
const targets = { PLCCP: 310, DCP: 160, DCP2: 161, S: 396, O: 419, CO: 140, TLRU: 141, TOUR: 212, F1: 367, W3: 459, G32: 1209, VTHY3: 92586 }
function modelPins(g) {
  const { symbolName, variantName } = g.symbolInfo
  const matches = models.filter(m => m.symbolId === targets[symbolName] && m.name === variantName)
  assert.equal(matches.length, 1, 'missing or duplicate ' + symbolName + ' ' + variantName)
  const content = matches[0].content
  const { pins } = typeof content === 'string' ? JSON.parse(content) : content
  assert.equal(new Set(pins.map(p => p.id)).size, pins.length)
  return pins
}
assert(paths.length, 'node scripts/e2e/ads-routes-verify.mjs [--wire-models pins.json] <file.ads> [another.ads ...]')
for (const path of paths) {
  const pkg = JSON.parse(gunzipSync(readFileSync(path)).toString('utf8'))
  assert.equal(pkg.format, 'ea-part-ads')
  const totals = { file: basename(path), segments: 0, routes: 0, turns: 0, matchedPins: 0, blocked: 0, untraced: 0, dual: 0, folds: 0, windowSlots: 0, wires: 0, nodes: 0, shared: 0, checkedPins: 0 }
  const macros = new Map(pkg.resources.macros.map(m => [m.refKey, m]))
  for (const m of pkg.materials) {
    const other = JSON.parse(m.otherAttributes || '{}')
    const rows = new Map((other.features ?? []).map(row => [row.id, row]))
    for (const v of other.edzImport?.emaConnections ?? []) {
      if (v.topology) verify(v, rows, totals)
      if (v.windowOriginShift) {
        assert.equal(m.macroRefKey, undefined)
        verifyWindow(v, macros.get(other.edzImport.windowMacroRefKey), totals)
      }
    }
  }
  if (models) assert(totals.checkedPins > 0, 'no exported wire endpoints to check')
  console.log(JSON.stringify(totals))
}
