/**
 * 连接点折叠规则测试（指南 56–60 行）。纯规则，不依赖 EDZ 样本。
 */
import { describe, expect, it } from 'vitest'
import {
  FOLD_TOLERANCE_MM,
  foldConnectionPoints,
  isPaired,
  type FoldCandidate,
} from './connection-fold.js'

const row = (
  id: string,
  symbolName: string,
  variant: string,
  pos: [number, number],
  rep = 'Multi-line',
): FoldCandidate => ({ id, symbolName, variant, representationType: rep, position: pos })

describe('isPaired：变量方向 + 对齐容差', () => {
  it('A 变量：ACBP 在下方且 x 对齐', () => {
    expect(isPaired(row('d', 'PLCCP2', 'A', [10, 10]), row('a', 'ACBP', 'A', [10, 14]))).toBe(true)
  })
  it('A 变量：ACBP 在上方不配对', () => {
    expect(isPaired(row('d', 'PLCCP2', 'A', [10, 10]), row('a', 'ACBP', 'A', [10, 6]))).toBe(false)
  })
  it('C 变量：ACBP 在上方', () => {
    expect(isPaired(row('d', 'DCP2', 'C', [10, 10]), row('a', 'ACBP', 'C', [10, 6]))).toBe(true)
    expect(isPaired(row('d', 'DCP2', 'C', [10, 10]), row('a', 'ACBP', 'C', [10, 14]))).toBe(false)
  })
  it('B 变量：ACBP 在右侧且 y 对齐', () => {
    expect(isPaired(row('d', 'PLCCP2', 'B', [10, 10]), row('a', 'ACBP', 'B', [14, 10]))).toBe(true)
    expect(isPaired(row('d', 'PLCCP2', 'B', [10, 10]), row('a', 'ACBP', 'B', [6, 10]))).toBe(false)
  })
  it('D 变量：ACBP 在左侧', () => {
    expect(isPaired(row('d', 'DCP2', 'D', [10, 10]), row('a', 'ACBP', 'D', [6, 10]))).toBe(true)
  })
  it('容差边界：等于 1.5 算配对，超过不算', () => {
    const d = row('d', 'PLCCP2', 'A', [10, 10])
    expect(isPaired(d, row('a', 'ACBP', 'A', [10 + FOLD_TOLERANCE_MM, 14]))).toBe(true)
    expect(isPaired(d, row('a', 'ACBP', 'A', [10 + FOLD_TOLERANCE_MM + 0.001, 14]))).toBe(false)
  })
  it('未知变量不配对', () => {
    expect(isPaired(row('d', 'PLCCP2', 'E', [10, 10]), row('a', 'ACBP', 'E', [10, 14]))).toBe(false)
  })
  it('变量大小写不敏感', () => {
    expect(isPaired(row('d', 'PLCCP2', 'a', [10, 10]), row('a', 'ACBP', 'a', [10, 14]))).toBe(true)
  })
})

describe('foldConnectionPoints：改名与删除', () => {
  it('PLCCP2 + ACBP → PLCCP，删 ACBP，打已替换标记', () => {
    const r = foldConnectionPoints([
      row('d', 'PLCCP2', 'A', [10, 10]),
      row('a', 'ACBP', 'A', [10, 14]),
    ])
    expect(r.kept).toHaveLength(1)
    expect(r.kept[0].symbolName).toBe('PLCCP')
    expect(r.decisions).toEqual([
      { renameId: 'd', from: 'PLCCP2', to: 'PLCCP', removeId: 'a', replaced: true },
    ])
  })

  it('DCP2 + ACBP → DCP，删 ACBP', () => {
    const r = foldConnectionPoints([
      row('d', 'DCP2', 'A', [0, 0]),
      row('a', 'ACBP', 'A', [0, 4]),
    ])
    expect(r.kept.map((x) => x.symbolName)).toEqual(['DCP'])
    expect(r.decisions[0].to).toBe('DCP')
  })

  it('无配对 ACBP → 原样保留，不改名', () => {
    const r = foldConnectionPoints([row('d', 'PLCCP2', 'A', [10, 10])])
    expect(r.kept[0].symbolName).toBe('PLCCP2')
    expect(r.decisions).toHaveLength(0)
  })

  it('ACBP 方位不符 → 不折叠', () => {
    const r = foldConnectionPoints([
      row('d', 'PLCCP2', 'A', [10, 10]),
      row('a', 'ACBP', 'A', [10, 6]), // A 应在下方
    ])
    expect(r.kept).toHaveLength(2)
    expect(r.decisions).toHaveLength(0)
  })

  it('按变量分组：不同变量不互相配对', () => {
    const r = foldConnectionPoints([
      row('d', 'PLCCP2', 'A', [10, 10]),
      row('a', 'ACBP', 'C', [10, 14]),
    ])
    expect(r.decisions).toHaveLength(0)
    expect(r.kept).toHaveLength(2)
  })

  it('按表达类型分组：Multi-line 与 Single-line 不互配', () => {
    const r = foldConnectionPoints([
      row('d', 'PLCCP2', 'A', [10, 10], 'Multi-line'),
      row('a', 'ACBP', 'A', [10, 14], 'Single-line'),
    ])
    expect(r.decisions).toHaveLength(0)
  })

  it('一个 ACBP 只被吸收一次', () => {
    const r = foldConnectionPoints([
      row('d1', 'PLCCP2', 'A', [10, 10]),
      row('d2', 'PLCCP2', 'A', [10, 10.5]),
      row('a', 'ACBP', 'A', [10, 14]),
    ])
    expect(r.decisions).toHaveLength(1)
    expect(r.kept).toHaveLength(2) // 一个改名 + 一个未配对保留
    expect(r.kept.filter((x) => x.symbolName === 'PLCCP')).toHaveLength(1)
    expect(r.kept.filter((x) => x.symbolName === 'PLCCP2')).toHaveLength(1)
  })

  it('多个双符号就近配对', () => {
    const r = foldConnectionPoints([
      row('d1', 'PLCCP2', 'A', [0, 0]),
      row('d2', 'PLCCP2', 'A', [0, 20]),
      row('a1', 'ACBP', 'A', [0, 2]),
      row('a2', 'ACBP', 'A', [0, 22]),
    ])
    expect(r.decisions).toHaveLength(2)
    expect(r.decisions.find((d) => d.renameId === 'd1')?.removeId).toBe('a1')
    expect(r.decisions.find((d) => d.renameId === 'd2')?.removeId).toBe('a2')
    expect(r.kept.map((x) => x.symbolName)).toEqual(['PLCCP', 'PLCCP'])
  })

  it('非折叠符号不受影响', () => {
    const r = foldConnectionPoints([
      row('s', 'FA2', 'A', [5, 5]),
      row('d', 'PLCCP2', 'A', [10, 10]),
      row('a', 'ACBP', 'A', [10, 14]),
    ])
    expect(r.kept.map((x) => x.symbolName).sort()).toEqual(['FA2', 'PLCCP'])
  })

  it('孤立 ACBP 保留（无可吸收对象）', () => {
    const r = foldConnectionPoints([row('a', 'ACBP', 'A', [10, 14])])
    expect(r.kept).toHaveLength(1)
    expect(r.kept[0].symbolName).toBe('ACBP')
  })

  it('不修改输入', () => {
    const input = [row('d', 'PLCCP2', 'A', [10, 10]), row('a', 'ACBP', 'A', [10, 14])]
    const snapshot = JSON.stringify(input)
    foldConnectionPoints(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('空输入', () => {
    const r = foldConnectionPoints([])
    expect(r.kept).toEqual([])
    expect(r.decisions).toEqual([])
  })
})
