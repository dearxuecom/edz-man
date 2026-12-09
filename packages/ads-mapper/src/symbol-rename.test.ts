import { describe, it, expect } from 'vitest'
import {
  normalizeVariant,
  normalizeSymbolRows,
  hasNearbyBreak,
  variantSide,
  BREAK_NEAR_MM,
  LIB_SPECIAL,
  LIB_IEC,
  type RenameCandidate,
} from './symbol-rename.js'
import { foldConnectionPoints } from './connection-fold.js'

function row(
  id: string,
  symbolName: string,
  variant: string,
  position?: [number, number],
  extra: Partial<RenameCandidate> = {},
): RenameCandidate {
  return {
    id,
    symbolName,
    variant,
    symbolLibraryName: LIB_SPECIAL,
    position,
    ...extra,
  }
}

describe('变量规范化（指南 80–81 行）', () => {
  it('PLCC 变量恒 A（系统只有变体 A）', () => {
    for (const v of ['A', 'B', 'C', 'D', 'E', 'H']) {
      const r = normalizeVariant(row('x', 'PLCC', v))
      expect(r.variant).toBe('A')
    }
    expect(normalizeVariant(row('x', 'PLCC', 'A')).decision).toBeUndefined()
    expect(normalizeVariant(row('x', 'PLCC', 'C')).decision?.to).toBe('A')
  })

  it('PLCCP 的 E/F/G/H → A/B/C/D', () => {
    const map = { E: 'A', F: 'B', G: 'C', H: 'D' } as const
    for (const [from, to] of Object.entries(map)) {
      expect(normalizeVariant(row('x', 'PLCCP', from)).variant).toBe(to)
    }
  })

  it('DCP2 的 E/F/G/H → A/B/C/D', () => {
    expect(normalizeVariant(row('x', 'DCP2', 'E')).variant).toBe('A')
    expect(normalizeVariant(row('x', 'DCP2', 'H')).variant).toBe('D')
  })

  it('DCP2 的 A–D 原样保留', () => {
    for (const v of ['A', 'B', 'C', 'D']) {
      const r = normalizeVariant(row('x', 'DCP2', v))
      expect(r.variant).toBe(v)
      expect(r.decision).toBeUndefined()
    }
  })

  it('ERDE 的 E–H 不被压缩（系统真有 A–H 八个变体）', () => {
    for (const v of ['E', 'F', 'G', 'H']) {
      const r = normalizeVariant(row('x', 'ERDE', v, undefined, { symbolLibraryName: LIB_IEC }))
      expect(r.variant).toBe(v)
      expect(r.decision).toBeUndefined()
    }
  })

  it('按功能定义识别 PLC 连接点族（名不在表内也压缩）', () => {
    const r = normalizeVariant(
      row('x', 'PLC_CBOX_LEFT_PLUG', 'F', undefined, {
        symbolLibraryName: LIB_IEC,
        featureDefinition: 'PLC 连接点, 常规',
      }),
    )
    expect(r.variant).toBe('B')
  })

  it('小写变量与空变量：小写归一，空取 A', () => {
    expect(normalizeVariant(row('x', 'DCP2', 'e')).variant).toBe('A')
    expect(normalizeVariant(row('x', 'DCP2', '')).variant).toBe('A')
  })

  it('无关符号变量原样', () => {
    expect(normalizeVariant(row('x', 'K', 'C')).variant).toBe('C')
  })
})

describe('无条件改名（指南 78–79 行）', () => {
  it('SPECIAL 的 DCPNG → DCP', () => {
    const r = normalizeSymbolRows([row('a', 'DCPNG', 'A', [0, 0])])
    expect(r.rows[0].symbolName).toBe('DCP')
    expect(r.decisions).toEqual([
      expect.objectContaining({ id: 'a', field: 'name', from: 'DCPNG', to: 'DCP' }),
    ])
  })

  it('SPECIAL 的 PLCCPOV → PLCCP', () => {
    const r = normalizeSymbolRows([row('a', 'PLCCPOV', 'C', [0, 0])])
    expect(r.rows[0].symbolName).toBe('PLCCP')
  })

  it('非 SPECIAL 库不改名（指南限定 SPECIAL）', () => {
    const r = normalizeSymbolRows([
      row('a', 'DCPNG', 'A', [0, 0], { symbolLibraryName: LIB_IEC }),
    ])
    expect(r.rows[0].symbolName).toBe('DCPNG')
    expect(r.decisions).toHaveLength(0)
  })

  it('改名与变量压缩同时发生，变量决定在前', () => {
    const r = normalizeSymbolRows([row('a', 'PLCCPOV', 'G', [0, 0])])
    expect(r.rows[0].symbolName).toBe('PLCCP')
    expect(r.rows[0].variant).toBe('C')
    expect(r.decisions.map((d) => d.field)).toEqual(['variant', 'name'])
  })

  it('不修改输入', () => {
    const input = [row('a', 'DCPNG', 'E', [1, 2])]
    const snapshot = JSON.stringify(input)
    normalizeSymbolRows(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('行数与顺序不变（删行是折叠的职责）', () => {
    const input = [
      row('a', 'DCPNG', 'A', [0, 0]),
      row('b', 'ACBP', 'A', [0, 4]),
      row('c', 'K', 'A', [0, 40]),
    ]
    const r = normalizeSymbolRows(input)
    expect(r.rows.map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('变量方向', () => {
  it('A 下 / B 右 / C 上 / D 左', () => {
    expect(variantSide('A')).toBe('below')
    expect(variantSide('B')).toBe('right')
    expect(variantSide('C')).toBe('above')
    expect(variantSide('D')).toBe('left')
    expect(variantSide('E')).toBeNull()
    expect(variantSide('')).toBeNull()
  })
})

describe('DCP2 近邻断开 → DCP（指南 82 行）', () => {
  it('A 变量：ACBP 在下方 20mm 内 → 改 DCP', () => {
    const r = normalizeSymbolRows([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, 10]),
    ])
    expect(r.rows[0].symbolName).toBe('DCP')
    expect(r.rows[1].symbolName).toBe('ACBP') // 本步不删行
  })

  it('距离边界：恰好 20mm 命中，超出即不命中', () => {
    const at = (dy: number) =>
      normalizeSymbolRows([
        row('d', 'DCP2', 'A', [0, 0]),
        row('a', 'ACBP', 'A', [0, dy]),
      ]).rows[0].symbolName
    expect(at(BREAK_NEAR_MM)).toBe('DCP')
    expect(at(BREAK_NEAR_MM + 0.001)).toBe('DCP2')
  })

  it('方位不符不命中（A 变量但 ACBP 在上方）', () => {
    const r = normalizeSymbolRows([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, -10]),
    ])
    expect(r.rows[0].symbolName).toBe('DCP2')
  })

  it('C 变量看上方、B 看右、D 看左', () => {
    const cases: Array<[string, [number, number]]> = [
      ['C', [0, -10]],
      ['B', [10, 0]],
      ['D', [-10, 0]],
    ]
    for (const [v, pos] of cases) {
      const r = normalizeSymbolRows([
        row('d', 'DCP2', v, [0, 0]),
        row('a', 'ACBP', v, pos),
      ])
      expect(r.rows[0].symbolName).toBe('DCP')
    }
  })

  it('E 变量先压成 A 再判方向（顺序不可颠倒）', () => {
    const r = normalizeSymbolRows([
      row('d', 'DCP2', 'E', [0, 0]),
      row('a', 'ACBP', 'E', [0, 10]),
    ])
    expect(r.rows[0].variant).toBe('A')
    expect(r.rows[0].symbolName).toBe('DCP')
  })

  it('DCBR / CBRK / BRK 也算断开符号（ADS 无此名，只作判据）', () => {
    for (const nm of ['DCBR', 'CBRK', 'BRK']) {
      const r = normalizeSymbolRows([
        row('d', 'DCP2', 'A', [0, 0]),
        row('a', nm, 'A', [0, 5]),
      ])
      expect(r.rows[0].symbolName).toBe('DCP')
    }
  })

  it('功能定义含「断开」也算（名不在表内）', () => {
    const r = normalizeSymbolRows([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ZZ_UNKNOWN', 'A', [0, 5], { featureDefinition: '断开点, 常规' }),
    ])
    expect(r.rows[0].symbolName).toBe('DCP')
  })

  it('不要求垂直维严格对齐（与折叠的 1.5mm 配对不同）', () => {
    const r = normalizeSymbolRows([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [8, 8]), // dx=8 > 1.5，但同侧且距离 11.3 < 20
    ])
    expect(r.rows[0].symbolName).toBe('DCP')
  })

  it('无 position 时不判（保守，不猜坐标）', () => {
    const r = normalizeSymbolRows([row('d', 'DCP2', 'A'), row('a', 'ACBP', 'A')])
    expect(r.rows[0].symbolName).toBe('DCP2')
  })

  it('普通符号不受影响', () => {
    const r = normalizeSymbolRows([
      row('k', 'K', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, 5]),
    ])
    expect(r.rows[0].symbolName).toBe('K')
  })

  it('hasNearbyBreak 取最近的一个', () => {
    const d = row('d', 'DCP2', 'A', [0, 0])
    const near = row('n', 'ACBP', 'A', [0, 3])
    const far = row('f', 'ACBP', 'A', [0, 15])
    expect(hasNearbyBreak(d, [far, near])?.id).toBe('n')
  })

  it('hasNearbyBreak 忽略自身', () => {
    const d = row('d', 'ACBP', 'A', [0, 0])
    expect(hasNearbyBreak(d, [d])).toBeNull()
  })
})

describe('与连接点折叠串联（第 1–3 步 → 第 4 步）', () => {
  it('PLCCP2 + ACBP：规范化不改名，折叠才改名并删 ACBP', () => {
    const input = [
      row('d', 'PLCCP2', 'A', [10, 10]),
      row('a', 'ACBP', 'A', [10, 14]),
    ]
    const s3 = normalizeSymbolRows(input)
    expect(s3.rows[0].symbolName).toBe('PLCCP2') // 20mm 规则只针对 DCP2
    const s4 = foldConnectionPoints(
      s3.rows.map((r) => ({
        id: r.id,
        symbolName: r.symbolName,
        variant: r.variant,
        representationType: 'Multi-line',
        position: r.position as [number, number],
      })),
    )
    expect(s4.kept.map((r) => r.symbolName)).toEqual(['PLCCP'])
    expect(s4.decisions).toEqual([
      { renameId: 'd', from: 'PLCCP2', to: 'PLCCP', removeId: 'a', replaced: true },
    ])
  })

  it('DCP2 + 近邻 ACBP：第 3 步已改 DCP，第 4 步不再重复折叠', () => {
    const s3 = normalizeSymbolRows([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, 4]),
    ])
    expect(s3.rows[0].symbolName).toBe('DCP')
    const s4 = foldConnectionPoints(
      s3.rows.map((r) => ({
        id: r.id,
        symbolName: r.symbolName,
        variant: r.variant,
        representationType: 'Multi-line',
        position: r.position as [number, number],
      })),
    )
    // DCP 不在折叠表内 ⇒ ACBP 保留（指南两条规则判据不同，如实暴露）
    expect(s4.decisions).toHaveLength(0)
    expect(s4.kept.map((r) => r.symbolName)).toEqual(['DCP', 'ACBP'])
  })

  it('DCPNG 改名后不被折叠误伤', () => {
    const s3 = normalizeSymbolRows([
      row('d', 'DCPNG', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, 4]),
    ])
    const s4 = foldConnectionPoints(
      s3.rows.map((r) => ({
        id: r.id,
        symbolName: r.symbolName,
        variant: r.variant,
        representationType: 'Multi-line',
        position: r.position as [number, number],
      })),
    )
    expect(s4.kept.map((r) => r.symbolName)).toEqual(['DCP', 'ACBP'])
    expect(s4.decisions).toHaveLength(0)
  })
})