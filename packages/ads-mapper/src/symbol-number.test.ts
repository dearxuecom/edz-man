import { describe, it, expect } from 'vitest'
import {
  resolveSymbolRef,
  parseEdzSymbolAttr,
  normalizeLibraryName,
  variantLetter,
  symbolById,
  symbolsByName,
  SYMBOL_NUMBER_ENTRIES,
  AMBIGUOUS_NUMBER_KEYS,
} from './symbol-number.js'
import { normalizeVariant } from './symbol-rename.js'

describe('数据表完整性', () => {
  it('762 条符号，id 唯一', () => {
    expect(SYMBOL_NUMBER_ENTRIES).toHaveLength(762)
    expect(new Set(SYMBOL_NUMBER_ENTRIES.map((e) => e.symbolId)).size).toBe(762)
  })

  it('每条都有 name / lib / number / variants', () => {
    for (const e of SYMBOL_NUMBER_ENTRIES) {
      expect(e.symbolName.length).toBeGreaterThan(0)
      expect(e.symbolLibraryName.length).toBeGreaterThan(0)
      expect(Number.isInteger(e.number)).toBe(true)
      expect(e.variants.length).toBeGreaterThan(0)
    }
  })

  it('5 组歧义键，与实测一致', () => {
    expect([...AMBIGUOUS_NUMBER_KEYS].sort()).toEqual([
      'IEC_SYS_Symbol;50',
      'SPECIAL;1',
      'SPECIAL;2',
      'SPECIAL;3',
      'SPECIAL;4',
    ])
  })

  it('符号名已 trim（库内别名带前导空格）', () => {
    for (const e of SYMBOL_NUMBER_ENTRIES) {
      expect(e.symbolName).toBe(e.symbolName.trim())
    }
  })
})

describe('库名归一（指南第 11 行）', () => {
  it('IEC_symbol / IEC_symbole → IEC_SYS_Symbol', () => {
    expect(normalizeLibraryName('IEC_symbol')).toBe('IEC_SYS_Symbol')
    expect(normalizeLibraryName('IEC_symbole')).toBe('IEC_SYS_Symbol')
    expect(normalizeLibraryName('IEC_SYS_Symbol')).toBe('IEC_SYS_Symbol')
  })

  it('大小写与空白无关', () => {
    expect(normalizeLibraryName('  special  ')).toBe('SPECIAL')
    expect(normalizeLibraryName('iec_SYMBOL')).toBe('IEC_SYS_Symbol')
  })

  it('未知库原样返回（由查询报错）', () => {
    expect(normalizeLibraryName('NFPA_symbol')).toBe('NFPA_symbol')
  })
})

describe('变量号 → 字母（指南第 35 行）', () => {
  it('0/1/2 → A/B/C', () => {
    expect(variantLetter(0)).toBe('A')
    expect(variantLetter(1)).toBe('B')
    expect(variantLetter(2)).toBe('C')
    expect(variantLetter(7)).toBe('H')
  })

  it('字符串数字与字母都接受', () => {
    expect(variantLetter('0')).toBe('A')
    expect(variantLetter('c')).toBe('C')
    expect(variantLetter(' A ')).toBe('A')
  })

  it('越界与非法返回 null', () => {
    expect(variantLetter(-1)).toBeNull()
    expect(variantLetter(26)).toBeNull()
    expect(variantLetter(1.5)).toBeNull()
    expect(variantLetter('AB')).toBeNull()
    expect(variantLetter('x1')).toBeNull()
  })
})

describe('正常解析', () => {
  it('IEC_symbol;32;0 → X 变量 A', () => {
    const r = resolveSymbolRef('IEC_symbol;32;0')
    expect(r.failure).toBeUndefined()
    expect(r.resolved).toMatchObject({
      symbolName: 'X',
      symbolLibraryName: 'IEC_SYS_Symbol',
      variant: 'A',
      symbolId: 194,
    })
  })

  it('变量段缺省取 A', () => {
    const r = resolveSymbolRef('IEC_symbol;32')
    expect(r.resolved?.variant).toBe('A')
  })

  it('变量段空串取 A', () => {
    expect(resolveSymbolRef('IEC_symbol;32;').resolved?.variant).toBe('A')
  })

  it('各段空白容错', () => {
    const r = resolveSymbolRef('  IEC_symbol ; 32 ; 1  ')
    expect(r.resolved?.symbolName).toBe('X')
    expect(r.resolved?.variant).toBe('B')
  })

  it('SPECIAL 库 PHSDL（id=191）可按名查到', () => {
    const hits = symbolsByName('PHSDL', 'SPECIAL')
    expect(hits).toHaveLength(1)
    expect(hits[0].symbolId).toBe(191)
  })

  it('symbolById 直查', () => {
    expect(symbolById(160)?.symbolName).toBe('DCP')
    expect(symbolById(310)?.symbolName).toBe('PLCCP')
    expect(symbolById(99999999)).toBeNull()
  })

  it('symbolsByName 忽略大小写与空白', () => {
    expect(symbolsByName(' dcp ', 'SPECIAL').map((e) => e.symbolId)).toEqual([160])
  })
})

describe('歧义键：必须消歧，绝不静默取第一个', () => {
  it('SPECIAL;1 无 hint → AMBIGUOUS + 两个候选', () => {
    const r = resolveSymbolRef('SPECIAL;1;0')
    expect(r.resolved).toBeNull()
    expect(r.failure?.code).toBe('SYMBOL_NUMBER_AMBIGUOUS')
    expect(r.failure?.candidates?.map((e) => e.symbolName).sort()).toEqual(['PCP', 'SLST'])
  })

  it('IEC_SYS_Symbol;50 无 hint → X2_ST / LPE 两候选', () => {
    const r = resolveSymbolRef('IEC_symbol;50')
    expect(r.failure?.code).toBe('SYMBOL_NUMBER_AMBIGUOUS')
    expect(r.failure?.candidates?.map((e) => e.symbolName).sort()).toEqual(['LPE', 'X2_ST'])
  })

  it('用 featureId 消歧', () => {
    expect(resolveSymbolRef('SPECIAL;1', { featureId: 3382 }).resolved?.symbolName).toBe('PCP')
    expect(resolveSymbolRef('SPECIAL;1', { featureId: 4153 }).resolved?.symbolName).toBe('SLST')
    expect(resolveSymbolRef('IEC_symbol;50', { featureId: 4107 }).resolved?.symbolName).toBe('LPE')
  })

  it('用 symbolName 消歧', () => {
    expect(resolveSymbolRef('SPECIAL;2', { symbolName: 'COST' }).resolved?.symbolName).toBe('COST')
    expect(resolveSymbolRef('SPECIAL;3', { symbolName: 'co' }).resolved?.symbolName).toBe('CO')
  })

  it('用 featureDefinition 消歧（唯一命中才用）', () => {
    const r = resolveSymbolRef('IEC_symbol;50', { featureDefinition: '线路连接器' })
    expect(r.resolved?.symbolName).toBe('LPE')
  })

  it('hint 不匹配任何候选 → 仍报歧义，不回落第一个', () => {
    const r = resolveSymbolRef('SPECIAL;4', { featureId: 999999 })
    expect(r.failure?.code).toBe('SYMBOL_NUMBER_AMBIGUOUS')
  })

  it('消歧优先级：featureId > symbolName', () => {
    const r = resolveSymbolRef('SPECIAL;1', { featureId: 4153, symbolName: 'PCP' })
    expect(r.resolved?.symbolName).toBe('SLST')
  })
})

describe('失败路径', () => {
  it('格式错误', () => {
    // 四段已单独给 SYMBOL_REF_EDZ_FOUR_SEGMENT（见下一 describe），不在此列
    for (const bad of ['', 'X', 'IEC_symbol', ';32', 'IEC_symbol;']) {
      expect(resolveSymbolRef(bad).failure?.code).toBe('SYMBOL_REF_MALFORMED')
    }
  })

  it('号非整数', () => {
    expect(resolveSymbolRef('IEC_symbol;abc').failure?.code).toBe('SYMBOL_REF_MALFORMED')
    expect(resolveSymbolRef('IEC_symbol;-1').failure?.code).toBe('SYMBOL_REF_MALFORMED')
    expect(resolveSymbolRef('IEC_symbol;1.5').failure?.code).toBe('SYMBOL_REF_MALFORMED')
  })

  it('未知库', () => {
    const r = resolveSymbolRef('NFPA_symbol;1;0')
    expect(r.failure?.code).toBe('SYMBOL_LIB_UNKNOWN')
    expect(r.failure?.message).toContain('NFPA_symbol')
  })

  it('号不存在', () => {
    expect(resolveSymbolRef('IEC_symbol;999999').failure?.code).toBe('SYMBOL_NUMBER_NOT_FOUND')
  })

  it('变量号非法', () => {
    expect(resolveSymbolRef('IEC_symbol;32;99').failure?.code).toBe('SYMBOL_VARIANT_INVALID')
    expect(resolveSymbolRef('IEC_symbol;32;zz').failure?.code).toBe('SYMBOL_VARIANT_INVALID')
  })
})

/**
 * ★★ EDZ 真实 `symbol` 属性是四段、号属 EPLAN 编号空间。
 * 这组用例把「不得直接喂 resolveSymbolRef」钉死，防以后有人照指南第 99 行
 * 字面意思接线，把 SPECIAL;13 从 PLC 连接点错成 DCP2。
 */
describe('EDZ 四段属性：EPLAN 号 ≠ ADS 号（实测反证）', () => {
  const SIE_NO = 'IEC_symbol;1;1;0' // 13/14 常开辅助 → ADS S
  const SIE_NC = 'IEC_symbol;1;2;0' // 21/22 常闭辅助 → ADS O
  const ABB_BRK = 'IEC_symbol;1;1139;0' // 断路器

  it('三个真实样本都是四段', () => {
    for (const s of [SIE_NO, SIE_NC, ABB_BRK]) {
      expect(s.split(';')).toHaveLength(4)
    }
  })

  it('第三段当 ADS number 查，全部查不到（IEC;1 / IEC;2 / IEC;1139）', () => {
    for (const n of [1, 2, 1139]) {
      expect(resolveSymbolRef(`IEC_symbol;${n}`).failure?.code).toBe('SYMBOL_NUMBER_NOT_FOUND')
    }
  })

  it('ADS 实际号：S=181 / O=202，与 EDZ 的 1 / 2 完全不同源', () => {
    expect(symbolsByName('S', 'IEC_SYS_Symbol')[0]).toMatchObject({ number: 181, symbolId: 396 })
    expect(symbolsByName('O', 'IEC_SYS_Symbol')[0]).toMatchObject({ number: 202, symbolId: 419 })
  })

  it('ADS IEC number 最小值 32、值域上界 811 ⇒ 平台自增序号，不容得下 1/2', () => {
    const nums = SYMBOL_NUMBER_ENTRIES.filter((e) => e.symbolLibraryName === 'IEC_SYS_Symbol').map(
      (e) => e.number,
    )
    expect(Math.min(...nums)).toBe(32)
    expect(Math.max(...nums)).toBe(811)
    expect(nums).toHaveLength(725)
  })

  it('四段喂 resolveSymbolRef → 专用错误码，不是笼统 MALFORMED', () => {
    for (const s of [SIE_NO, SIE_NC, ABB_BRK]) {
      const r = resolveSymbolRef(s)
      expect(r.resolved).toBeNull()
      expect(r.failure?.code).toBe('SYMBOL_REF_EDZ_FOUR_SEGMENT')
      expect(r.failure?.message).toContain('parseEdzSymbolAttr')
    }
  })

  it('★ SPECIAL 同号语义冲突：EPLAN 13=PLC连接点，ADS 13=DCP2', () => {
    // ADS 侧 SPECIAL;13 确实存在且是 DCP2 —— 正因为存在，误解析才会「错得无声」
    const ads13 = resolveSymbolRef('SPECIAL;13')
    expect(ads13.resolved?.symbolName).toBe('DCP2')
    expect(ads13.resolved?.symbolId).toBe(161)
    // 而 EPLAN 的 SPECIAL;13 是 PLC 连接点（vendor ema.rs 行为）。
    // 四段形式必须被拒，避免这条错路。
    expect(resolveSymbolRef('SPECIAL;1;13;0').failure?.code).toBe('SYMBOL_REF_EDZ_FOUR_SEGMENT')
  })

  it('parseEdzSymbolAttr：只拆结构，不产出任何 ADS 字段', () => {
    const a = parseEdzSymbolAttr(ABB_BRK)!
    expect(a).toMatchObject({
      raw: ABB_BRK,
      libraryRaw: 'IEC_symbol',
      libraryNormalized: 'IEC_SYS_Symbol',
      segment2: '1',
      eplanNumber: 1139,
      variantRaw: '0',
      variantLetter: 'A',
      segmentCount: 4,
      wellFormed: true,
    })
    // 刻意不含 ADS 解析结果
    expect(a).not.toHaveProperty('symbolId')
    expect(a).not.toHaveProperty('symbolName')
    expect(a).not.toHaveProperty('featureId')
  })

  it('parseEdzSymbolAttr：第二段原样保留，不解释含义', () => {
    expect(parseEdzSymbolAttr(SIE_NO)!.segment2).toBe('1')
    expect(parseEdzSymbolAttr('IEC_symbol;7;1;3')!.segment2).toBe('7')
  })

  it('parseEdzSymbolAttr：空白容错 + 空值返回 null', () => {
    expect(parseEdzSymbolAttr('  IEC_symbol ; 1 ; 1139 ; 0  ')!.eplanNumber).toBe(1139)
    expect(parseEdzSymbolAttr('')).toBeNull()
    expect(parseEdzSymbolAttr(null)).toBeNull()
    expect(parseEdzSymbolAttr(undefined)).toBeNull()
  })

  it('parseEdzSymbolAttr：段数不符/号非法 → wellFormed=false 但保留原值', () => {
    const three = parseEdzSymbolAttr('IEC_symbol;32;0')!
    expect(three.segmentCount).toBe(3)
    expect(three.wellFormed).toBe(false)
    expect(three.raw).toBe('IEC_symbol;32;0')
    const bad = parseEdzSymbolAttr('IEC_symbol;1;abc;0')!
    expect(bad.eplanNumber).toBeNull()
    expect(bad.wellFormed).toBe(false)
  })

  it('全 762 条 ADS 表里没有一条 IEC 号等于 EDZ 实测的 1/2/1139', () => {
    const iec = SYMBOL_NUMBER_ENTRIES.filter((e) => e.symbolLibraryName === 'IEC_SYS_Symbol')
    for (const n of [1, 2, 1139]) {
      expect(iec.some((e) => e.number === n)).toBe(false)
    }
  })
})

describe('变量越界不钳位（系统真实变量集）', () => {
  it('PLCC 只有 A：变量 B 报错而非钳到 A', () => {
    const plcc = symbolsByName('PLCC', 'SPECIAL')[0]
    expect(plcc.variants).toEqual(['A'])
    const r = resolveSymbolRef(`SPECIAL;${plcc.number};1`)
    expect(r.resolved).toBeNull()
    expect(r.failure?.code).toBe('SYMBOL_VARIANT_NOT_IN_SYSTEM')
    expect(r.failure?.message).toContain('只有 A')
  })

  it('DCP 只有 A–D：变量 E 报错', () => {
    const dcp = symbolsByName('DCP', 'SPECIAL')[0]
    expect(dcp.variants).toEqual(['A', 'B', 'C', 'D'])
    const r = resolveSymbolRef(`SPECIAL;${dcp.number};4`)
    expect(r.failure?.code).toBe('SYMBOL_VARIANT_NOT_IN_SYSTEM')
  })

  it('ERDE 有 A–H：变量 H 合法（不可被压缩规则误伤）', () => {
    const erde = symbolsByName('ERDE')[0]
    expect(erde.variants).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    const r = resolveSymbolRef(`IEC_symbol;${erde.number};7`)
    expect(r.resolved?.variant).toBe('H')
  })

  it('与 symbol-rename 串联：先压缩 E→A 再查 DCP 才成功', () => {
    const dcp = symbolsByName('DCP', 'SPECIAL')[0]
    // 直接查 E 失败
    expect(resolveSymbolRef(`SPECIAL;${dcp.number};E`).failure?.code).toBe(
      'SYMBOL_VARIANT_NOT_IN_SYSTEM',
    )
    // 规范化后查 A 成功
    const v = normalizeVariant({
      id: 'x',
      symbolName: 'DCP',
      variant: 'E',
      symbolLibraryName: 'SPECIAL',
    }).variant
    expect(v).toBe('A')
    expect(resolveSymbolRef(`SPECIAL;${dcp.number};${v}`).resolved?.variant).toBe('A')
  })
})