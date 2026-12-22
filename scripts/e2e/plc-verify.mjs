// Check the packed ADS independently of the mapper. Each terminal must point
// back to its own O17 and slot in the same representation and variant.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { unpackAds, validateAds } from '../../packages/ads-mapper/dist/index.js'

const files = process.argv.slice(2)
assert(files.length, 'node scripts/e2e/plc-verify.mjs <file.ads> [more.ads ...]')
const representations = { 1: ['Multi-line', 1], 2: ['Single-line', 4], 4: ['Overview', 2] }
const directions = { Up: 'A', Left: 'B', Down: 'C', Right: 'D' }
const masters = {
  13: 'PLCCP', 17: 'DCP', 351: 'PLC_CBOX_CON', 352: 'PLC_CBOX_LEFT',
  236: 'NWB1CPPOJIC', 260: 'NWB1CPPOJIC', 264: 'NWB1CPPOJIC', 265: 'NWB1CPPOJIC',
}

for (const file of files) {
  const doc = unpackAds(readFileSync(file))
  assert.deepEqual(validateAds(doc).errors, [])
  const total = { views: 0, visible: 0, matched: 0, network: 0, hidden: 0, nativeBoxes: 0, adapted: 0, nativeAddresses: 0, addresses: 0, wires: 0 }
  for (const m of doc.materials) {
    const { edzImport: ext, features } = JSON.parse(m.otherAttributes ?? '{}')
    const all = ext?.emaConnections ?? []
    const views = all.filter(v => v.plcKind)
    if (!views.length) continue
    assert.equal(m.macroRefKey, undefined)
    const macro = doc.resources.macros.find(r => r.refKey === ext.windowMacroRefKey)
    const seen = new Set()
    for (const variant of macro.variants) {
      const { graphs, wires, linkInfos, extra } = JSON.parse(variant.content)
      const drawing = extra?.edzGraphic
      if (!drawing) continue
      assert.equal(variant.representationType, representations[drawing.functionType][0])
      assert.equal(variant.type, String.fromCharCode(65 + drawing.variantId))
      assert(graphs.length)
      if (drawing.pinlessGroup) {
        const group = graphs.find(g => g.id === drawing.pinlessGroup)
        assert.equal(group?.type, 'group')
        const members = graphs.filter(g => g !== group)
        assert.deepEqual(group.children, members.map(g => g.id))
        assert(members.every(g => g.transform && !['pin', 'symbol', 'group'].includes(g.type)))
      } else {
        const symbols = graphs.filter(g => g.type === 'symbol')
        assert.equal(symbols.length, drawing.symbols ?? 0)
        assert(graphs.every(g => g.svg || (g.type === 'symbol' && drawing.bindings.some(b => b.graphId === g.id))))
      }
      assert.deepEqual(wires, [])
      assert.deepEqual(linkInfos, [])
      seen.add(variant)
    }
    assert.equal(macro.variants.length, views.length + seen.size)
    assert.equal(new Set(macro.variants.map(v => v.representationType + ':' + v.type)).size, macro.variants.length)
    for (const v of views) {
      const [rep, code] = representations[v.functionType]
      const name = String.fromCharCode(65 + v.variantId)
      const variants = macro.variants.filter(r => r.representationType === rep && r.name === name)
      assert.equal(variants.length, 1)
      assert(!seen.has(variants[0]))
      seen.add(variants[0])
      const { graphs, wires, linkInfos, extra } = JSON.parse(variants[0].content)
      assert.equal(wires.length, v.nativeWires?.length ?? 0)
      total.wires += wires.length
      assert.deepEqual(linkInfos, [])
      assert.equal(new Set(graphs.map(g => g.id)).size, graphs.length)
      const symbols = new Map(graphs.filter(g => g.type === 'symbol').map(g => [g.id, g]))
      const [dx, dy] = v.plcOriginShift
      const translate = p => [p.x + dx, p.y + dy]
      const adaptations = new Map()
      for (const f of v.plcFrames ?? []) {
        if (!f.native) {
          assert(graphs.some(g => g.id === f.graphId && g.type === 'polygon'))
          continue
        }
        const source = v.objects.find(o => o.object === f.object).plc_frame
        const box = symbols.get(f.graphId)
        assert.equal(box.symbolInfo.symbolName, 'PLCC')
        assert.equal(box.symbolInfo.variantName, 'A')
        assert.equal(box.fields.bpDirection, 'In/Out')
        assert.deepEqual(box.position, translate(source))
        assert.deepEqual([box.width, box.height], [source.width, source.height])
        assert(f.members.some(id => symbols.get(id).symbolInfo.symbolName === 'DCP'))
        if (f.adaptedBase) {
          const b = f.adaptedBase
          assert(f.members.includes(b.graphId))
          assert.equal(symbols.get(b.graphId).symbolInfo.symbolName, 'DCP')
          assert.deepEqual(extra.plcBasePoints.find(r => r.boxGraph === f.graphId), { boxGraph: f.graphId, ...b })
          assert(!adaptations.has(b.graphId))
          adaptations.set(b.graphId, b)
          total.adapted++
        }
        for (const id of f.members) assert.equal(symbols.get(id).boxGraph, box.id)
        symbols.delete(box.id)
        total.nativeBoxes++
      }
      assert.equal(extra?.plcBasePoints?.length ?? 0, adaptations.size)
      for (const node of v.nativeJunctions ?? []) assert(symbols.delete(node.graphId))
      assert.equal(extra?.plcPoints?.length ?? 0, v.windowPins.filter(l => l.plc).length)
      assert.equal(v.windowPins.length, v.pins.length - Number(v.hiddenPlcPin != null))
      for (const [i, pin] of v.pins.entries()) {
        const obj = v.objects.find(o => o.object === pin.object)
        assert(obj && pin.slot > 0)
        const slot = pin.slot - 1
        const anchor = v.libraryAnchors?.find(a => a.source.object === obj.object)
        if (anchor) {
          assert(anchor.applied)
          const [x, y] = anchor.slots[slot]
          assert.deepEqual(pin.pos, { x: anchor.source.placement.x + x, y: anchor.source.placement.y - y })
        }
        const link = v.windowPins.find(l => l.pin === i)
        if (v.hiddenPlcPin === i) {
          assert.equal(obj.master, '38')
          assert.equal(obj.designation, '.')
          assert.equal(link, undefined)
          assert.equal(v.markers.length, 2)
          for (const d of [-4, 4]) {
            const marker = v.markers.find(m => m.position.x === pin.pos.x && m.position.y === pin.pos.y + d)
            assert.equal(marker.kind, 'autoconnect break point')
            const [x, y] = translate(marker.position)
            const hit = [...symbols.values()].find(g => g.symbolInfo.symbolName === 'ACBP' &&
              g.position[0] === x && g.position[1] === y)
            assert(hit && symbols.delete(hit.id))
          }
          total.hidden++
          continue
        }
        const g = symbols.get(link.graphId)
        assert(g && symbols.delete(g.id))
        const b = adaptations.get(link.graphId)
        if (b) {
          assert.equal(b.object, obj.object)
          assert.equal(b.slot, pin.slot)
          assert.equal(b.originalSymbol, masters[obj.master])
          assert.equal(link.symbolName, 'DCP')
          assert(!link.plc && !link.adsPinId && !obj.plc?.address && !obj.plc?.channel)
          if (b.role === 'common') {
            assert.match(g.attributeRecord[3004], /^(?:\d*M|GND(?: IN)?)$/i)
            assert(link.qualifiedLabel)
          } else {
            assert.equal(v.functionType, 2)
            assert.equal(obj.master, '236')
            assert(obj.plug && !obj.designation)
          }
        } else assert.equal(link.symbolName, masters[obj.master])
        assert.equal(g.symbolInfo.symbolName, link.symbolName)
        assert.equal(g.symbolInfo.representationType, code)
        assert.equal(link.variant, directions[pin.direction])
        assert.equal(g.symbolInfo.variantName, link.variant)
        assert.deepEqual(g.position, translate(pin.pos))
        assert.equal(g.rotation, 0)
        assert.equal(g.param?.pins, undefined)
        const number = obj.designation === '.' ? undefined : obj.designation.split(';')[slot] || undefined
        const signal = obj.description.split(';')[slot] || undefined
        const alias = all.flatMap(r => r.groupedPorts ?? [])
          .find(p => p.multilineObject === obj.object && p.multilineVariant === v.variantId)
        const plug = obj.plug || alias?.plug
        if (link.plc) {
          const point = extra.plcPoints.find(p => p.graphId === g.id)
          assert.equal(point.materialNo, m.materialNo)
          assert.equal(point.terminal, link.qualifiedLabel)
          assert.equal(point.channel, obj.plc?.channel)
          assert.equal(point.dataType, obj.plc?.dataType)
          assert.equal(point.address, link.plc.address)
          assert.equal(point.nativeCode, link.plc.nativeCode)
          if (point.nativeCode != null) {
            assert(Number.isSafeInteger(point.nativeCode) && point.nativeCode > 0 && point.nativeCode !== 4000)
            assert(point.address)
            assert.equal(g.attributeRecord[point.nativeCode], point.address)
            assert.equal(g.attributeRecord[4000], undefined)
            total.nativeAddresses++
          } else assert.equal(g.attributeRecord[4000], point.address)
          if (point.conflict) assert.equal(point.address, undefined)
          if (point.address) {
            if (obj.plc?.address) assert.equal(point.address, obj.plc.address)
            total.addresses++
          }
        }
        assert.equal(g.attributeRecord[3003], number)
        assert.equal(g.attributeRecord[3004], signal)
        assert.equal(g.attributeRecord[3301], plug)
        assert.equal(g.attributeRecord[3316], plug)
        assert.equal(g.param?.plugLocation, plug)
        const label = number && (plug ? plug + '.' + number : number)
        assert.equal(link.qualifiedLabel, label)
        if (link.featureRowId != null) {
          const matches = features.filter(f => f.linkPointIndex === label)
          assert.equal(matches.length, 1)
          assert.equal(matches[0].id, link.featureRowId)
          assert.equal(b ? b.originalDefinition : g.fields.featureDefinition, matches[0].featureDefinition)
          total.matched++
        } else assert.equal(g.fields.featureDefinition, undefined)
        if (link.symbolName === 'NWB1CPPOJIC') total.network++
        total.visible++
      }
      assert.equal(symbols.size, 0)
      total.views++
    }
    assert.equal(seen.size, macro.variants.length)
  }
  assert(total.views && total.visible, 'no exported PLC endpoints in ' + basename(file))
  console.log(JSON.stringify({ file: basename(file), ...total }))
}
