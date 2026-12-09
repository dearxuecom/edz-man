import { describe, it, expect } from 'vitest'
import {
  EPLAN_FUNC_TYPE,
  ADS_REP_CODE,
  SCHEMATIC_MACRO_REPS,
  macroRepFromEplanFuncType,
  repCodeFromMacroRep,
  repCodeFromEplanFuncType,
  macroRepZh,
  isSchematicRep,
  macroVariantLetter,
  macroVariantKey,
} from './representation.js'
import { isSchematicMacroSource } from './macro-category.js'
import { ADS_MACRO_REPRESENTATION_TYPES } from './types/ads-schema.js'

describe('EPLAN ft → ADS 宏级表达类型（2/4 对调，不可混）', () => {
  it('ft1 多线 → Multi-line', () => {
    expect(macroRepFromEplanFuncType(1)).toBe('Multi-line')
  })

  it('ft2 单线 → Single-line（不是 Overview）', () => {
    expect(macroRepFromEplanFuncType(2)).toBe('Single-line')
  })

  it('ft4 总览 → Overview（不是 Single-line）', () => {
    expect(macroRepFromEplanFuncType(4)).toBe('Overview')
  })

  it('ft6 安装板布局 → D2_layout', () => {
    expect(macroRepFromEplanFuncType(6)).toBe('D2_layout')
  })

  it('ft10 是 3D，不是 2D —— 返回 null', () => {
    expect(macroRepFromEplanFuncType(10)).toBeNull()
  })

  it('其余 ft 与未知值一律 null（不回落到 Multi-line）', () => {
    for (const ft of [0, 3, 5, 7, 8, 9, 11, 12, 99, -1]) {
      expect(macroRepFromEplanFuncType(ft)).toBeNull()
    }
    expect(macroRepFromEplanFuncType(null)).toBeNull()
    expect(macroRepFromEplanFuncType(undefined)).toBeNull()
  })

  it('全部输出都在平台合法集内', () => {
    for (const ft of [1, 2, 4, 6]) {
      const rep = macroRepFromEplanFuncType(ft)!
      expect(ADS_MACRO_REPRESENTATION_TYPES).toContain(rep)
    }
  })
})

describe('ADS 宏级 → 符号级码（官方字典）', () => {
  it('Multi-line→1 / Overview→2 / Single-line→4 / D2_layout→10', () => {
    expect(repCodeFromMacroRep('Multi-line')).toBe(1)
    expect(repCodeFromMacroRep('Overview')).toBe(2)
    expect(repCodeFromMacroRep('Single-line')).toBe(4)
    expect(repCodeFromMacroRep('D2_layout')).toBe(10)
  })

  it('EPLAN ft 一步到符号码：2→4、4→2（对调落地）', () => {
    expect(repCodeFromEplanFuncType(1)).toBe(1)
    expect(repCodeFromEplanFuncType(2)).toBe(4)
    expect(repCodeFromEplanFuncType(4)).toBe(2)
    expect(repCodeFromEplanFuncType(6)).toBe(10)
    expect(repCodeFromEplanFuncType(10)).toBeNull()
  })

  it('常量表与官方字典逐项一致', () => {
    expect(ADS_REP_CODE.MULTI_LINE).toBe(1)
    expect(ADS_REP_CODE.OVERVIEW).toBe(2)
    expect(ADS_REP_CODE.PAIR_CROSS_REFERENCE).toBe(3)
    expect(ADS_REP_CODE.SINGLE_LINE).toBe(4)
    expect(ADS_REP_CODE.GRAPHIC).toBe(9)
    expect(ADS_REP_CODE.D2_LAYOUT).toBe(10)
    expect(ADS_REP_CODE.PICTURE).toBe(11)
  })

  it('EPLAN 常量与官方 API #23007 逐项一致', () => {
    expect(EPLAN_FUNC_TYPE.MULTI_LINE).toBe(1)
    expect(EPLAN_FUNC_TYPE.SINGLE_LINE).toBe(2)
    expect(EPLAN_FUNC_TYPE.OVERVIEW).toBe(4)
    expect(EPLAN_FUNC_TYPE.GRAPHIC).toBe(5)
    expect(EPLAN_FUNC_TYPE.PANEL_LAYOUT).toBe(6)
    expect(EPLAN_FUNC_TYPE.MOUNTING_3D).toBe(10)
  })
})

describe('原理图判定', () => {
  it('三种原理图表达', () => {
    expect([...SCHEMATIC_MACRO_REPS]).toEqual(['Multi-line', 'Single-line', 'Overview'])
    for (const r of SCHEMATIC_MACRO_REPS) expect(isSchematicRep(r)).toBe(true)
  })

  it('D2_layout 不是原理图（走 layouts）', () => {
    expect(isSchematicRep('D2_layout')).toBe(false)
  })

  it('与 macro-category.isSchematicMacroSource 判定一致（ft1/2/4）', () => {
    for (const ft of [1, 2, 4, 6, 10, 3, 5]) {
      const rep = macroRepFromEplanFuncType(ft)
      const byRep = rep ? isSchematicRep(rep) : false
      expect(byRep).toBe(isSchematicMacroSource(ft))
    }
  })
})

describe('中文名（AICmd sR 映射）', () => {
  it('多线 / 总览 / 单线 / 2D布局', () => {
    expect(macroRepZh('Multi-line')).toBe('多线')
    expect(macroRepZh('Overview')).toBe('总览')
    expect(macroRepZh('Single-line')).toBe('单线')
    expect(macroRepZh('D2_layout')).toBe('2D布局')
  })
})

describe('宏变量序号 → 字母（指南 35 行）', () => {
  it('0/1/2 → A/B/C', () => {
    expect(macroVariantLetter(0)).toBe('A')
    expect(macroVariantLetter(1)).toBe('B')
    expect(macroVariantLetter(2)).toBe('C')
  })

  it('EPLAN 每表达类型最多 26 变量：25 → Z', () => {
    expect(macroVariantLetter(25)).toBe('Z')
  })

  it('越界与非法返回 null，不钳位', () => {
    expect(macroVariantLetter(26)).toBeNull()
    expect(macroVariantLetter(-1)).toBeNull()
    expect(macroVariantLetter(1.5)).toBeNull()
    expect(macroVariantLetter(null)).toBeNull()
    expect(macroVariantLetter(undefined)).toBeNull()
  })
})

describe('变体唯一键（指南 64 行：同表达类型+变量合成一个 variant）', () => {
  it('表达类型不同即不同键', () => {
    expect(macroVariantKey('Multi-line', 'A')).not.toBe(macroVariantKey('Overview', 'A'))
  })

  it('变量不同即不同键', () => {
    expect(macroVariantKey('Multi-line', 'A')).not.toBe(macroVariantKey('Multi-line', 'B'))
  })

  it('变量大小写归一', () => {
    expect(macroVariantKey('Multi-line', 'a')).toBe(macroVariantKey('Multi-line', 'A'))
  })

  it('同 ft 同 variant_id 必同键（去重依据）', () => {
    const k = (ft: number, vid: number) =>
      macroVariantKey(macroRepFromEplanFuncType(ft)!, macroVariantLetter(vid)!)
    expect(k(1, 0)).toBe(k(1, 0))
    expect(k(1, 0)).not.toBe(k(2, 0))
    expect(k(1, 0)).not.toBe(k(1, 1))
  })
})