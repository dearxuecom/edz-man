/**
 * 宏 category 分流测试（对齐《符号宏导出ADS.md》第 10 行）。
 */
import { describe, expect, it } from 'vitest'
import {
  MACRO_CATEGORIES,
  categoryFromMacroPath,
  isSchematicMacroSource,
  macroExtension,
} from './macro-category.js'

describe('macroExtension', () => {
  it('取小写扩展名', () => {
    expect(macroExtension('5ST3010_2D.ema')).toBe('ema')
    expect(macroExtension('SX-ARC1_V1.EMA')).toBe('ema')
    expect(macroExtension('a/b/c.ems')).toBe('ems')
  })
  it('无扩展名返回空串', () => {
    expect(macroExtension('noext')).toBe('')
    expect(macroExtension('')).toBe('')
  })
})

describe('categoryFromMacroPath：指南规格', () => {
  it('.ema → WINDOW_MACRO', () => {
    const d = categoryFromMacroPath('5ST3010_2D.ema')
    expect(d.category).toBe('WINDOW_MACRO')
    expect(d.basis).toBe('vendor-ema')
    expect(d.sourcePath).toBe('5ST3010_2D.ema')
  })

  it('.ems → SYMBOL_MACRO', () => {
    const d = categoryFromMacroPath('IEC_symbol.ems')
    expect(d.category).toBe('SYMBOL_MACRO')
    expect(d.basis).toBe('vendor-ems')
  })

  it('.emp → PAGE_MACRO', () => {
    expect(categoryFromMacroPath('page.emp').category).toBe('PAGE_MACRO')
  })

  it('无来源 → 合成宏 SYMBOL_MACRO', () => {
    for (const v of [null, undefined, '', '   ']) {
      const d = categoryFromMacroPath(v)
      expect(d.category).toBe('SYMBOL_MACRO')
      expect(d.basis).toBe('synthesized')
    }
  })

  it('未知扩展名保守回落 SYMBOL_MACRO', () => {
    const d = categoryFromMacroPath('x.xyz')
    expect(d.category).toBe('SYMBOL_MACRO')
    expect(d.basis).toBe('vendor-other')
  })

  it('产出的 category 全在平台合法集内', () => {
    for (const p of ['a.ema', 'a.ems', 'a.emp', 'a.xyz', '']) {
      expect(MACRO_CATEGORIES).toContain(categoryFromMacroPath(p).category)
    }
  })
})

describe('isSchematicMacroSource', () => {
  it('ft1/2/4 是原理图宏', () => {
    expect(isSchematicMacroSource(1)).toBe(true)
    expect(isSchematicMacroSource(2)).toBe(true)
    expect(isSchematicMacroSource(4)).toBe(true)
  })
  it('ft6（2D 面板）不是原理图宏', () => {
    expect(isSchematicMacroSource(6)).toBe(false)
  })
  it('其它/缺失不算', () => {
    expect(isSchematicMacroSource(10)).toBe(false)
    expect(isSchematicMacroSource(undefined)).toBe(false)
  })
})
