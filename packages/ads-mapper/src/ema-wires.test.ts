import { describe, expect, it } from 'vitest'
import type { EplanVariant, EmaTopology } from './types/intermediate.js'
import { SYMBOL_NUMBER_ENTRIES } from './symbol-number-data.js'
import { libraryComponent } from './ema-components.js'
import { deviceModel, targetIds, wireModels, type WindowPort } from './ema-wire-models.js'
import { planWires } from './ema-wires.js'

const pin = (id: number, direction: string, x = 0, y = 0, transfer?: string[]) =>
  ({ id, direction, offset: [x,y], transfer })
function models() {
  return [
    { symbolId: 161, name: 'C', content: { pins: [pin(13,'up',0,-5), pin(8,'down',0,5)] } },
    { symbolId: 140, name: 'D', content: { pins: [pin(26,'down'), pin(27,'right')] } },
    { symbolId: 140, name: 'A', content: { pins: [pin(28,'left'), pin(29,'down')] } },
    { symbolId: 141, name: 'A', content: { pins: [
      pin(61,'right',2,0,['42']), pin(42,'down',0,0,['61','35']), pin(35,'left',0,0,['42']),
    ] } },
  ]
}

// Three downward-facing DCP2 devices with one shared leg. The two corners
// deliberately have different ADS letters from the source orientations.
function fixture() {
  const topology: EmaTopology = {
    junction_links: [[['Down','Right']], [['Down','Right'],['Down','Left']], [['Down','Left']]],
    ports: [], transfer_pins: [], blocked: [],
    candidates: [
      [{ junction: 0 }, { pin: 1 }], [{ junction: 1 }, { pin: 3 }], [{ junction: 2 }, { pin: 5 }],
      [{ junction: 0 }, { junction: 1 }], [{ junction: 1 }, { junction: 2 }],
    ],
    routes: [{ from: 1, to: 3, segments: [0,3,1] }, { from: 3, to: 5, segments: [1,4,2] }],
  }
  const view: EplanVariant = {
    function_type: 1, variant_id: 0, description: '', topology,
    symbol: { key: 'user:ema:power', name: '', library: '', letter: '', func: '', pins: [], prims: [] },
    library_anchors: [], connections: { junctions: [] },
  }
  const links: WindowPort[] = []
  for (const [j, x] of [-8,0,8].entries()) {
    const pos = { x, y: 10 }
    const tee = j === 1
    view.connections!.junctions.push({ pos, kind: tee ? undefined : 'Corner' })
    view.library_anchors!.unshift({
      name: tee ? 'TLRU' : 'CO', applied: true,
      slots: tee ? [[0,0,4],[0,0,8],[2,0,2]] : [[0,0,j ? 8 : 2],[0,0,4]],
      source: { object: '42/' + j, master: ['SPECIAL/70/0','SPECIAL/64/0','SPECIAL/70/3'][j],
        record: 'O42', placement: { ...pos }, plug: '', designations: [], descriptions: [], reason: '' },
    })
    for (const slot of [1,2]) {
      topology.ports.push({ object: '17/' + j, slot, direction: slot === 1 ? 'Down' : 'Up' })
      links.push({ pin: links.length, symbolName: 'DCP2', variant: 'C', graphId: 'Ap' + 2*j })
      view.symbol.pins.push({ pos: { x, y: slot === 1 ? 20 : 14 }, label: '0V' })
    }
  }
  const plan = (rows: unknown[] = models()) => planWires(view, topology, links, wireModels(rows), [8,2])
  return { view, topology, links, plan }
}

describe('EMA 分支和实测引脚模型', () => {
  it('按方向选择转角，T 形两条路径共用的连接段只写一次', () => {
    const { plan, links } = fixture()
    const result = plan()
    expect(result.issues).toEqual([])
    expect(result.nativeWires[1]).toEqual({ segment: 1, route: 0, routes: [0,1], wireId: 'Aw1' })
    expect(result.graphs).toMatchObject([
      { id: 'Aj0', position: [0,12], symbolInfo: { symbolName: 'CO', variant: 'D' } },
      { id: 'Aj1', position: [8,12], symbolInfo: { symbolName: 'TLRU', variant: 'A' } },
      { id: 'Aj2', position: [16,12], symbolInfo: { symbolName: 'CO', variant: 'A' } },
    ])
    expect(result.wires).toMatchObject([
      { fromSymbol: 'Aj0', fromPin: 26, toSymbol: 'Ap0', toPin: 13 },
      { fromSymbol: 'Aj1', fromPin: 42, toSymbol: 'Ap2', toPin: 13 },
      { fromSymbol: 'Aj2', fromPin: 29, toSymbol: 'Ap4', toPin: 13 },
      { fromSymbol: 'Aj0', fromPin: 27, toSymbol: 'Aj1', toPin: 35 },
      { fromSymbol: 'Aj1', fromPin: 61, toSymbol: 'Aj2', toPin: 28 },
    ])
    expect(links.filter(p => p.adsPinId != null).map(p => p.pin)).toEqual([1,3,5])
  })

  it('无模型时列出所需目标和方向，不泄漏任何临时图元', () => {
    const { plan, links } = fixture()
    const r = plan([])
    expect(r.issues).toHaveLength(4)
    expect(r.issues.join(' ')).toContain('TLRU #141 Down+Left+Right')
    expect(r.wires).toEqual([])
    expect(r.nativeJunctions).toEqual([])
    expect(links.every(p => p.adsPinId == null)).toBe(true)
  })

  it.each(['missing', 'duplicate', 'ambiguous', 'extra-turn', 'wrong-direction', 'unknown-id', 'offset'])(
    '模型错误 %s 使整幅接线回退', fault => {
      const { plan, links } = fixture()
      const rows = models()
      const tee = rows[3].content.pins
      switch (fault) {
        case 'missing': rows.pop(); break
        case 'duplicate': rows.push(rows[2]); break
        case 'ambiguous': rows.push({ ...rows[1], name: 'B' }); break
        case 'extra-turn': tee[0].transfer!.push('35'); break
        case 'unknown-id': tee[2].transfer = ['1']; break
        case 'wrong-direction': tee[2].direction = 'up'; break
        case 'offset': tee[0].offset = [-2,0]; break
      }
      const r = plan(rows)
      expect(r.issues.length).toBeGreaterThan(0)
      expect(r.wires).toEqual([])
      expect(r.graphs).toEqual([])
      expect(r.nativeWires).toEqual([])
      expect(links.every(p => p.adsPinId == null)).toBe(true)
    })

  it.each(['marker','broken','partial','cross','moved','blocked','duplicate','missing-links'])(
    '源转向、断点或路径冲突 %s 不跨接', fault => {
      const { view, topology: t, plan } = fixture()
      switch (fault) {
        case 'marker': view.connection_markers = [
          { kind: 'autoconnect break point', object: '42/111', position: { x: -4, y: 10 }, properties: {} },
        ]; break
        case 'broken': t.routes![0].segments = [0,1,3]; break
        case 'partial': t.routes!.pop(); break
        case 'cross': t.routes!.push({ from: 1, to: 5, segments: [0,3,4,2] }); break
        case 'missing-links': t.junction_links.pop(); break
        case 'moved': view.library_anchors![0].source.placement.x = 7; break
        case 'blocked': t.blocked.push([{ pin: 1 }, { pin: 3 }, [0]]); break
        case 'duplicate': t.routes!.push(t.routes![0]); break
      }
      expect(plan().wires).toEqual([])
    })

  it('多列整流器按方向和列顺序匹配，重复列不猜测', () => {
    const { view, links } = fixture()
    const ports = links.slice(0,5).map(l => ({ ...l, graphId: 'Ap0', symbolName: 'G32' as const, variant: 'A' as const }))
    const pins = [pin(24,'up',16,-8),pin(65,'down',16,8),pin(46,'up',8,-8),pin(29,'up',0,-8),pin(37,'down',0,8)]
    const resolve = () => deviceModel(view, ports, wireModels([{ symbolId: 1209, name: 'A', content: { pins } }]), new Set())
    // Fixture has its downward slot first in each column.
    view.symbol.pins[4].pos.y = 14
    view.topology!.ports[4].direction = 'Up'
    view.symbol.pins[2].pos.x = 8
    const ids = resolve()
    expect(ports.map(l => ids?.get(l.pin))).toEqual([37,29,65,46,24])
    pins[0].offset[0] = 8
    expect(resolve()).toBeUndefined()
  })

  it('网络连接点仅接受无代号单槽和已核对的插头', () => {
    const { view, topology } = fixture()
    const obj = { object: '17/0', master: '236', orientation: '2', special: true,
      plug: 'XPN P1', designation: '', description: '', definition: ['300','4','1'] as [string,string,string] }
    const anchor = { name: 'NWBCP', applied: true, slots: [[0,-4,4] as [number,number,number]], source: {
      object: '17/0', record: 'O17', master: 'SPECIAL/236/2', placement: { x: -8,y: 16 },
      plug: 'XPN P1', designations: [''], descriptions: [''], reason: '',
    } }
    Object.assign(view.symbol.pins[0], { source_object: '17/0', source_slot: 1, unnamed: true, label: '' })
    expect(libraryComponent(view, topology, 0, obj, anchor)).toBe('NWB1CPPOJIC')
    anchor.source.plug = 'XPN P2'
    expect(libraryComponent(view, topology, 0, obj, anchor)).toBeUndefined()
  })

  it('目标 ID、库名及 A 变体与系统目录一致', () => {
    for (const [name,id] of Object.entries({ ...targetIds, SSD: 747, RST2: 1258, ACBP: 1991, NWB1CPPOJIC: 314 })) {
      const entry = SYMBOL_NUMBER_ENTRIES.find(s => s.symbolId === id)!
      expect(entry.symbolName).toBe(name)
      expect(entry.symbolLibraryName).toBe(['CO','TLRU','TOUR','DCP2','DCP','PLCCP','NWB1CPPOJIC','ACBP'].includes(name)
        ? 'SPECIAL' : 'IEC_SYS_Symbol')
      expect(entry.variants).toContain('A')
    }
  })
})
