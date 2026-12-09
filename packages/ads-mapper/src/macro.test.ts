/**
 * Phase 2b 宏路径测试。
 *
 * 断言全部对齐**导入器硬约束**（逐字取证见 macro-map.ts / macro-content.ts 头注释）：
 * - `FHe`：symbolInfo 三字段（库名/符号名/变体名）缺一即跳过 → `Kk` 丢功能行
 * - `nHe`：symbol.position 走 `$p`（×5）⇒ 必须写 mm
 * - `EHe`：offset 缺省取系统 content.offset（实测非包围盒中心）⇒ 不自算
 * - `fHe`：param.pins 逐位覆盖，超出系统 pin 数静默丢弃 ⇒ 只在数量相等时覆盖
 * - `sHe`：宏含盒子且无 DCP/PCP → throw
 * - `Kk`：只认 Multi-line；主功能为排序后首图元
 * - `$de`：dynamicText 只认 EA 码 22001/22002/22003
 */

import { describe, it, expect } from 'vitest'
import { AdsMapper } from './mapper.js'
import { validateAds } from './packager.js'
import {
  planMacro,
  poleCountFromTokens,
  chooseSymbol,
  VERIFIED_PIN_COUNT,
  SYMBOL_WHITELIST,
} from './macro-map.js'
import { MACRO_TARGETS } from './macro-map-data.js'
import { macroVariant, attributeTextGraph } from './macro-content.js'
import { applyNameOverride } from './name-override.js'
import { buildExtension, extractLostFields, reportToText, EXTENSION_KEY } from './report.js'
import { prim2dToEaShapes, MIN_LINE_MM } from './geometry.js'
import type { AdsMacroVariantContent, AdsMaterialFeatureItem } from './types/ads-schema.js'
import type { IntermediatePackage, Part } from './types/intermediate.js'

/* ------------------------------------------------------------------ *
 * 夹具
 * ------------------------------------------------------------------ */

function pkg(parts: Part[]): IntermediatePackage {
  return {
    metadata: {
      source_format: 'eplan-edz',
      source_file: 'test.edz',
      extracted_at: '2026-01-01T00:00:00.000Z',
      diagnostics: [],
      container: '7z',
      file_count: 0,
      expanded_bytes: 0,
      engine: 'test',
    },
    brands: [{ id: 'b1', name: 'Siemens', logo_asset_id: null, source_code: 'SIE', normalized: true }],
    categories: [{ id: 'c1', name: '断路器', path: ['Electrical', 'Protection', 'Breaker'] }],
    parts,
    assets: [],
    series: [],
    feature_definitions: [],
  } as IntermediatePackage
}

function part(over: Partial<Part> = {}): Part {
  return {
    id: 'p1',
    part_number: '5SY6106-7CC',
    order_number: '5SY6106-7CC',
    type_number: '5SY6106-7CC',
    name: '小型断路器，1P，C6A',
    description: '小型断路器，1P，C6A',
    brand_id: 'b1',
    category_id: 'c1',
    category_path: ['Electrical', 'Protection', 'Breaker'],
    attributes: [],
    features: [],
    relationships: [],
    connection_points: [],
    variants: [],
    image_asset_ids: [],
    symbol_asset_ids: [],
    macro_asset_ids: [],
    diagnostics: [],
    accessory: false,
    ...over,
  } as Part
}

/** 一条断路器功能模板（西门子纯数字记法） */
function breakerPart(pins: string[], over: Partial<Part> = {}): Part {
  return part({
    features: [
      {
        feature_type: 'function-template',
        name: 'Generic function',
        properties: { kind: 'Breaker1' },
        pins,
        is_main: true,
      },
    ],
    ...over,
  })
}

function row(over: Partial<AdsMaterialFeatureItem> = {}): AdsMaterialFeatureItem {
  return {
    id: 1,
    featureDefinition: '常开触点,辅助触点',
    linkPointIndex: '13 14',
    isMainFunction: true,
    ...over,
  } as AdsMaterialFeatureItem
}

/** 盒子符号：sHe 遇到会 throw，数据表已剔除 */
const BOX_NAMES = new Set(['DC', 'SC', 'PLCC', 'PAN', 'DC2', 'PLCC3', 'SC2'])

/* ------------------------------------------------------------------ *
 * 极数双记法
 * ------------------------------------------------------------------ */

describe('极数推断（双记法）', () => {
  it('西门子纯数字：去重数 ÷2', () => {
    expect(poleCountFromTokens(['1', '2'])).toBe(1)
    expect(poleCountFromTokens(['1', '2', '3', '4'])).toBe(2)
    expect(poleCountFromTokens(['1', '2', '3', '4', '5', '6'])).toBe(3)
    expect(poleCountFromTokens(['1', '2', '3', '4', '5', '6', '7', '8'])).toBe(4)
  })

  it('ABB 斜杠：token 数即极数', () => {
    expect(poleCountFromTokens(['1/2'])).toBe(1)
    expect(poleCountFromTokens(['1/2', '3/4'])).toBe(2)
    expect(poleCountFromTokens(['1/2', '3/4', '5/6'])).toBe(3)
  })

  it('N / N. 中性线不计', () => {
    expect(poleCountFromTokens(['1', '2', 'N', 'N.'])).toBe(1)
    expect(poleCountFromTokens(['1/2', '3/4', 'N', 'N.'])).toBe(2)
  })

  it('重复代号去重', () => {
    expect(poleCountFromTokens(['1', '2', '1', '2'])).toBe(1)
  })

  it('无数字代号返回 0；上限 4', () => {
    expect(poleCountFromTokens(['A1', 'A2'])).toBe(0)
    expect(poleCountFromTokens([])).toBe(0)
    expect(poleCountFromTokens(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])).toBe(4)
  })
})

/* ------------------------------------------------------------------ *
 * 白名单与数据表一致性（离线不变量）
 * ------------------------------------------------------------------ */

describe('符号白名单与实测数据表一致', () => {
  it('每条白名单都能在其目标的符号列表中找到', () => {
    for (const [def, want] of Object.entries(SYMBOL_WHITELIST)) {
      const hits = Object.values(MACRO_TARGETS).filter((t) => t.featureDefinition === def)
      expect(hits, `功能定义「${def}」应恰好命中 1 个宏目标`).toHaveLength(1)
      const names = hits[0].symbols.map((s) => s.symbolName.trim())
      expect(names, `「${def}」应含符号 ${want}`).toContain(want)
    }
  })

  it('已实测 pin 数的符号都在数据表中出现', () => {
    const all = new Set(
      Object.values(MACRO_TARGETS).flatMap((t) => t.symbols.map((s) => s.symbolName.trim())),
    )
    for (const name of Object.keys(VERIFIED_PIN_COUNT)) {
      expect(all.has(name), `符号 ${name} 应在宏目标中`).toBe(true)
    }
  })

  it('宏目标不含盒子符号（sHe 会 throw）', () => {
    for (const t of Object.values(MACRO_TARGETS)) {
      for (const s of t.symbols) {
        expect(BOX_NAMES.has(s.symbolName.trim()), `${t.featureDefinition} 含盒子 ${s.symbolName}`).toBe(false)
      }
    }
  })
})

/* ------------------------------------------------------------------ *
 * planMacro
 * ------------------------------------------------------------------ */

describe('planMacro', () => {
  it('常开触点 → S（白名单）', () => {
    const p = planMacro([row()])
    expect(p.eligible).toBe(true)
    expect(p.rows[0].symbol.symbolName).toBe('S')
    expect(p.rows[0].symbol.via).toBe('whitelist')
    expect(p.rows[0].symbol.symbolLibraryName).toBe('IEC_SYS_Symbol')
    expect(p.rows[0].symbol.variant).toBe('A')
  })

  it('「断路器」按极数细化到 FA1..FA4', () => {
    for (const [pole, def, sym] of [
      [1, '单相断路器', 'FA1'],
      [2, '两极断路器', 'FA2'],
      [3, '三极断路器', 'FA3'],
      [4, '四极断路器', 'FA4'],
    ] as const) {
      const p = planMacro([row({ featureDefinition: '断路器', linkPointIndex: null })], {
        poleCount: pole,
      })
      expect(p.eligible, `pole=${pole}`).toBe(true)
      expect(p.rows[0].featureDefinition).toBe(def)
      expect(p.rows[0].symbol.symbolName).toBe(sym)
      expect(p.rows[0].notes.some((n) => n.code === 'MACRO_POLE_REFINED')).toBe(true)
    }
  })

  it('「断路器」极数不可判定 → 不产宏', () => {
    const p = planMacro([row({ featureDefinition: '断路器', linkPointIndex: null })])
    expect(p.eligible).toBe(false)
    expect(p.blockers.some((b) => b.code === 'MACRO_POLE_UNKNOWN')).toBe(true)
  })

  it('无功能行 → 不产宏', () => {
    const p = planMacro([])
    expect(p.eligible).toBe(false)
    expect(p.blockers[0].code).toBe('MACRO_NO_FEATURE_ROWS')
  })

  it('任一行不可解析 → 整部件回落（QHe 会完全覆盖 features）', () => {
    const p = planMacro([row(), row({ id: 2, featureDefinition: '不存在的功能定义XYZ' })])
    expect(p.eligible).toBe(false)
    expect(p.blockers.some((b) => b.code === 'MACRO_TARGET_UNRESOLVED')).toBe(true)
  })

  it('主功能排首位（Kk → Wk 首图元为主功能）', () => {
    const p = planMacro([
      row({ id: 1, featureDefinition: '常闭触点,辅助触点', linkPointIndex: '21 22', isMainFunction: false }),
      row({ id: 2, featureDefinition: '常开触点,辅助触点', linkPointIndex: '13 14', isMainFunction: true }),
    ])
    expect(p.eligible).toBe(true)
    expect(p.rows[0].isMain).toBe(true)
    expect(p.rows[0].symbol.symbolName).toBe('S')
  })

  it('无明示主功能时首行为主', () => {
    const p = planMacro([
      row({ id: 1, isMainFunction: false }),
      row({ id: 2, featureDefinition: '常闭触点,辅助触点', linkPointIndex: '21 22', isMainFunction: false }),
    ])
    expect(p.rows[0].isMain).toBe(true)
  })
})

describe('连接点代号策略', () => {
  it('override-verified：数量相等才覆盖（S 系统 2 pin）', () => {
    const p = planMacro([row({ linkPointIndex: '13 14' })], { pinPolicy: 'override-verified' })
    expect(p.rows[0].pins).toEqual(['13', '14'])
  })

  it('override-verified：数量不等不覆盖，记 MISMATCH', () => {
    const p = planMacro([row({ linkPointIndex: '13 14 23' })], { pinPolicy: 'override-verified' })
    expect(p.rows[0].pins).toBeNull()
    expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_COUNT_MISMATCH')).toBe(true)
    // 原值必须保留供扩展备注
    expect(p.rows[0].sourcePins).toEqual(['13', '14', '23'])
  })

  it('override-verified：pin 数未实测的符号（FA2 的兄弟 FA1 已测，用 Q_2LSIG_ST 类未测名）不覆盖', () => {
    // FA1..FA4/KUB/KUN/PHSDL 已在 #36 补齐实测，SYSTEM_DEFAULT 分支改用
    // 一个确实不在 VERIFIED_PIN_COUNT 里的真实符号来验证。
    const unverified = Object.values(MACRO_TARGETS).find(
      (t) =>
        t.leaf &&
        t.symbols.length === 1 &&
        !BOX_NAMES.has(t.symbols[0].symbolName.trim()) &&
        VERIFIED_PIN_COUNT[t.symbols[0].symbolName.trim()] == null,
    )
    expect(unverified, '数据表中应仍存在未实测 pin 数的单符号目标').toBeTruthy()
    const name = unverified!.symbols[0].symbolName.trim()
    const p = planMacro(
      [row({ featureDefinition: unverified!.featureDefinition, linkPointIndex: '13 14' })],
      { pinPolicy: 'override-verified' },
    )
    expect(p.rows[0].symbol.symbolName).toBe(name)
    expect(p.rows[0].pins).toBeNull()
    expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_SYSTEM_DEFAULT')).toBe(true)
  })

  it('system：一律不覆盖', () => {
    const p = planMacro([row()], { pinPolicy: 'system' })
    expect(p.rows[0].pins).toBeNull()
  })

  it('override-all：超长会记 TRUNCATED（fHe 静默丢弃）', () => {
    const p = planMacro([row({ linkPointIndex: '13 14 23' })], { pinPolicy: 'override-all' })
    expect(p.rows[0].pins).toEqual(['13', '14', '23'])
    expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_TRUNCATED')).toBe(true)
  })

  it('¶ 分隔符也能解析（平台 fHe 用 ¶ join）', () => {
    const p = planMacro([row({ linkPointIndex: '13¶14' })])
    expect(p.rows[0].sourcePins).toEqual(['13', '14'])
    expect(p.rows[0].pins).toEqual(['13', '14'])
  })
})

/* ------------------------------------------------------------------ *
 * #36 在线实测补齐的 7 个符号（variant-content-batch-2.json）
 * ------------------------------------------------------------------ */

describe('#36 实测 pin 数（FA1/FA2/FA3/FA4/KUB/KUN/PHSDL）', () => {
  it('实测值与平台快照逐项一致', () => {
    expect(VERIFIED_PIN_COUNT.FA1).toBe(2) // sid 510
    expect(VERIFIED_PIN_COUNT.FA2).toBe(4) // sid 514
    expect(VERIFIED_PIN_COUNT.FA3).toBe(6) // sid 522
    expect(VERIFIED_PIN_COUNT.FA4).toBe(8) // sid 520
    expect(VERIFIED_PIN_COUNT.KUB).toBe(2) // sid 659
    expect(VERIFIED_PIN_COUNT.KUN).toBe(2) // sid 660
    expect(VERIFIED_PIN_COUNT.PHSDL).toBe(0) // sid 191，无连接点
  })

  it('FA1..FA4：EDZ 代号数等于系统极数×2 时真正覆盖', () => {
    for (const [pole, sym, idx] of [
      [1, 'FA1', '1 2'],
      [2, 'FA2', '1 2 3 4'],
      [3, 'FA3', '1 2 3 4 5 6'],
      [4, 'FA4', '1 2 3 4 5 6 7 8'],
    ] as const) {
      const p = planMacro([row({ featureDefinition: '断路器', linkPointIndex: idx })], {
        poleCount: pole,
        pinPolicy: 'override-verified',
      })
      expect(p.eligible, `pole=${pole}`).toBe(true)
      expect(p.rows[0].symbol.symbolName).toBe(sym)
      expect(p.rows[0].pins, `${sym} 应写上 param.pins`).toEqual(idx.split(' '))
      expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_SYSTEM_DEFAULT')).toBe(false)
      expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_COUNT_MISMATCH')).toBe(false)
    }
  })

  it('带 N/N. 的写法数量不等 → MISMATCH 且不覆盖（不静默截断）', () => {
    // FA1 系统 2 pin，EDZ 给 1 2 N N. = 4
    const a = planMacro([row({ featureDefinition: '断路器', linkPointIndex: '1 2 N N.' })], {
      poleCount: 1,
      pinPolicy: 'override-verified',
    })
    expect(a.rows[0].symbol.symbolName).toBe('FA1')
    expect(a.rows[0].pins).toBeNull()
    expect(a.rows[0].notes.some((n) => n.code === 'MACRO_PINS_COUNT_MISMATCH')).toBe(true)
    expect(a.rows[0].sourcePins).toEqual(['1', '2', 'N', 'N.'])

    // FA3 系统 6 pin，EDZ 给 1..6 N N. = 8
    const b = planMacro(
      [row({ featureDefinition: '断路器', linkPointIndex: '1 2 3 4 5 6 N N.' })],
      { poleCount: 3, pinPolicy: 'override-verified' },
    )
    expect(b.rows[0].symbol.symbolName).toBe('FA3')
    expect(b.rows[0].pins).toBeNull()
    expect(b.rows[0].notes.some((n) => n.code === 'MACRO_PINS_COUNT_MISMATCH')).toBe(true)
  })

  it('KUB/KUN 两个连接点覆盖成功', () => {
    for (const [def, sym] of [
      ['过压脱扣,2 个连接点', 'KUB'],
      ['欠压脱扣,2 个连接点', 'KUN'],
    ] as const) {
      const p = planMacro([row({ featureDefinition: def, linkPointIndex: '1 2' })], {
        pinPolicy: 'override-verified',
      })
      expect(p.eligible, def).toBe(true)
      expect(p.rows[0].symbol.symbolName).toBe(sym)
      expect(p.rows[0].pins).toEqual(['1', '2'])
    }
  })

  it('PHSDL 系统 0 pin：无代号时不报 SYSTEM_DEFAULT（0 不等于「未取到」）', () => {
    const p = planMacro([row({ featureDefinition: '并联相间母线', linkPointIndex: null })], {
      pinPolicy: 'override-verified',
    })
    expect(p.eligible).toBe(true)
    expect(p.rows[0].symbol.symbolName).toBe('PHSDL')
    expect(p.rows[0].symbol.symbolLibraryName).toBe('SPECIAL')
    expect(p.rows[0].pins).toBeNull()
    const codes = p.rows[0].notes.map((n) => n.code)
    expect(codes).not.toContain('MACRO_PINS_SYSTEM_DEFAULT')
    expect(codes).not.toContain('MACRO_PINS_COUNT_MISMATCH')
  })

  it('PHSDL 若 EDZ 给了代号 → 0 vs n 报 MISMATCH（0 参与比较，不被当 falsy 跳过）', () => {
    const p = planMacro([row({ featureDefinition: '并联相间母线', linkPointIndex: '1 2' })], {
      pinPolicy: 'override-verified',
    })
    expect(p.rows[0].pins).toBeNull()
    const mm = p.rows[0].notes.find((n) => n.code === 'MACRO_PINS_COUNT_MISMATCH')
    expect(mm, 'PHSDL 应报数量不等').toBeTruthy()
    expect((mm!.detail as { system: number }).system).toBe(0)
  })

  it('override-all 对 PHSDL 会记 TRUNCATED（系统 0，任何代号都被丢弃）', () => {
    const p = planMacro([row({ featureDefinition: '并联相间母线', linkPointIndex: '1' })], {
      pinPolicy: 'override-all',
    })
    expect(p.rows[0].notes.some((n) => n.code === 'MACRO_PINS_TRUNCATED')).toBe(true)
  })

  it('7 个符号的 symbolId 与数据表一致（防手抄错）', () => {
    const want: Record<string, number> = {
      FA1: 510, FA2: 514, FA3: 522, FA4: 520, KUB: 659, KUN: 660, PHSDL: 191,
    }
    for (const [name, sid] of Object.entries(want)) {
      const hits = Object.values(MACRO_TARGETS)
        .flatMap((t) => t.symbols)
        .filter((s) => s.symbolName.trim() === name)
      expect(hits.length, `${name} 应在数据表中`).toBeGreaterThan(0)
      expect(hits.every((s) => s.symbolId === sid), `${name} symbolId 应为 ${sid}`).toBe(true)
    }
  })
})

describe('符号选择策略', () => {
  // #35 后全部 111 个多符号目标都有白名单（91 官方背书 + PLCCP + 原 19），
  // 真实数据里不再有「无白名单的多符号目标」。策略分支用合成目标测。
  const syntheticMulti = {
    featureDefinition: '__合成多候选__',
    featurePath: ['电气工程', '__合成__'],
    featureId: 999999,
    leaf: true,
    nameCount: 1,
    symbols: [
      { symbolName: 'ZZ_LONG_NAME', symbolLibraryName: 'IEC_SYS_Symbol', symbolId: 999991, variant: 'A' },
      { symbolName: 'ZZ', symbolLibraryName: 'IEC_SYS_Symbol', symbolId: 999992, variant: 'A' },
    ],
  }

  it('unique-only：多候选目标无白名单时放弃', () => {
    const r = chooseSymbol(syntheticMulti as never, 'unique-only')
    expect(r.choice).toBeNull()
    expect(r.note?.code).toBe('MACRO_SYMBOL_AMBIGUOUS')
  })

  it('shortest：多候选记 HEURISTIC 但仍产宏', () => {
    const r = chooseSymbol(syntheticMulti as never, 'shortest')
    expect(r.choice?.symbolName).toBe('ZZ')
    expect(r.choice?.via).toBe('shortest')
    expect(r.note?.code).toBe('MACRO_SYMBOL_HEURISTIC')
  })

  it('whitelist-only：未列入白名单即放弃', () => {
    const r = chooseSymbol(syntheticMulti as never, 'whitelist-only')
    expect(r.choice).toBeNull()
    expect(r.note?.code).toBe('MACRO_SYMBOL_NOT_WHITELISTED')
  })

  it('#35 验收：全部多符号目标均有白名单（启发式清零）', () => {
    const uncovered = Object.values(MACRO_TARGETS).filter(
      (t) => t.symbols.length > 1 && !SYMBOL_WHITELIST[t.featureDefinition],
    )
    expect(uncovered).toEqual([])
  })

  it('#35 验收：白名单符号都在对应目标的候选池内（无 WHITELIST_MISS）', () => {
    for (const [feat, want] of Object.entries(SYMBOL_WHITELIST)) {
      const targets = Object.values(MACRO_TARGETS).filter((t) => t.featureDefinition === feat)
      expect(targets.length, `白名单功能 ${feat} 不在 MACRO_TARGETS`).toBeGreaterThan(0)
      for (const t of targets) {
        const hit = t.symbols.some((s) => s.symbolName.trim() === want)
        expect(hit, `${feat} 白名单 ${want} 不在候选池`).toBe(true)
      }
    }
  })

  it('选出的符号名已 trim（库内别名带前导空格）', () => {
    const p = planMacro([row({ featureDefinition: '线圈,多功能继电器,4个连接点', linkPointIndex: null })])
    expect(p.eligible).toBe(true)
    expect(p.rows[0].symbol.symbolName).toBe('KM4')
    expect(p.rows[0].symbol.symbolName).toBe(p.rows[0].symbol.symbolName.trim())
  })
})

/* ------------------------------------------------------------------ *
 * macroVariant 内容
 * ------------------------------------------------------------------ */

describe('macroVariant', () => {
  const plan = planMacro([
    row({ id: 1, featureDefinition: '常开触点,辅助触点', linkPointIndex: '13 14', isMainFunction: true }),
    row({ id: 2, featureDefinition: '常闭触点,辅助触点', linkPointIndex: '21 22', isMainFunction: false }),
  ])
  const v = macroVariant(plan.rows, { idPrefix: 't_' })!
  const content = JSON.parse(v.content!) as AdsMacroVariantContent

  it('representationType 为 Multi-line（Kk 只认这个）', () => {
    expect(v.representationType).toBe('Multi-line')
    expect(v.name).toBe('A')
  })

  it('content 结构完整（graphs/wires/linkInfos/defs）', () => {
    expect(Array.isArray(content.graphs)).toBe(true)
    expect(content.wires).toEqual([])
    expect(content.linkInfos).toEqual([])
    // defs 由 CHe 重建，写空
    expect(content.defs).toEqual([])
  })

  it('symbolInfo 三字段齐全（FHe 缺一即跳过）', () => {
    for (const g of content.graphs) {
      expect(g.type).toBe('symbol')
      const si = g.symbolInfo as Record<string, unknown>
      expect(String(si.symbolLibraryName ?? '').trim()).not.toBe('')
      expect(String(si.symbolName ?? '').trim()).not.toBe('')
      expect(String(si.variant ?? si.variantName ?? '').trim()).not.toBe('')
    }
  })

  it('position 写 mm 且可数值化（nHe 走 $p ×5）', () => {
    for (const g of content.graphs) {
      const p = g.position as number[]
      expect(Array.isArray(p)).toBe(true)
      expect(Number.isFinite(Number(p[0]))).toBe(true)
      expect(Number.isFinite(Number(p[1]))).toBe(true)
      // mm 量级：远小于 A3 px 画布 [2100,1485]
      expect(Number(p[0])).toBeLessThan(500)
    }
  })

  it('不写 offset（EHe 取系统 content.offset，实测非包围盒中心）', () => {
    for (const g of content.graphs) expect(g.offset).toBeUndefined()
  })

  it('不自带 param.symbol / featureInfo（EHe 重建）', () => {
    for (const g of content.graphs) {
      expect(g.param?.symbol).toBeUndefined()
      expect(g.featureInfo).toBeUndefined()
    }
  })

  it('图元 id 包内唯一且带前缀', () => {
    const ids = content.graphs.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id.startsWith('t_')).toBe(true)
  })

  it('主功能图元排第一', () => {
    expect((content.graphs[0].fields as Record<string, unknown>).mainFunction).toBe(true)
  })

  it('多行纵向堆叠，间距 40mm', () => {
    const ys = content.graphs.map((g) => Number((g.position as number[])[1]))
    expect(ys[1] - ys[0]).toBe(40)
  })

  it('空 rows 返回 null', () => {
    expect(macroVariant([])).toBeNull()
  })

  it('dynamicText 用 EA 码（$de 白名单）', () => {
    const g = attributeTextGraph('dt1', 22002, [10, 20])
    expect(g.type).toBe('dynamicText')
    expect((g.binding as { code: number }).code).toBe(22002)
    expect((g.binding as { name: string }).name).toBe('型号[1]')
  })
})

/* ------------------------------------------------------------------ *
 * 名称覆盖（裁决 4）
 * ------------------------------------------------------------------ */

describe('名称覆盖厂商模板', () => {
  const tpl = (): AdsMaterialFeatureItem[] => [
    row({ id: 1, featureDefinition: '常开触点,辅助触点', symbolName: 'S', symbolLibraryName: 'IEC_SYS_Symbol', linkPointIndex: '13 14', isMainFunction: true }),
    row({ id: 2, featureDefinition: '常闭触点,辅助触点', symbolName: 'O', symbolLibraryName: 'IEC_SYS_Symbol', linkPointIndex: '21 22', isMainFunction: false }),
  ]

  it('off 策略不动任何行', () => {
    const p = part({ name: '辅助触点(AS)，2NC' })
    const r = applyNameOverride(p, tpl(), 'off')
    expect(r.records).toHaveLength(0)
    expect(r.rows[0].featureDefinition).toBe('常开触点,辅助触点')
  })

  it('2NC 名称覆盖 1NO+1NC 模板', () => {
    const p = part({ part_number: '5ST3 012-0CC', name: '辅助触点(AS)，2NC' })
    const r = applyNameOverride(p, tpl(), 'name-wins')
    expect(r.rows[0].featureDefinition).toBe('常闭触点,辅助触点')
    expect(r.rows[1].featureDefinition).toBe('常闭触点,辅助触点')
    expect(r.rows[0].symbolName).toBe('O')
    expect(r.rows[0].linkPointIndex).toBe('21 22')
    expect(r.rows[1].linkPointIndex).toBe('31 32')
    expect(r.records.length).toBeGreaterThan(0)
  })

  it('2NO 名称覆盖：第二行 NC → NO', () => {
    const p = part({ part_number: '5ST3 011-0CC', name: '辅助触点(AS)，2NO' })
    const r = applyNameOverride(p, tpl(), 'name-wins')
    expect(r.rows[1].featureDefinition).toBe('常开触点,辅助触点')
    expect(r.rows[1].symbolName).toBe('S')
    expect(r.rows[1].linkPointIndex).toBe('23 24')
  })

  it('名称与模板一致时不产覆盖记录', () => {
    const p = part({ name: '辅助触点(AS)，1NO+1NC' })
    const r = applyNameOverride(p, tpl(), 'name-wins')
    expect(r.records).toHaveLength(0)
  })

  it('数量不等（模板缺行）不覆盖 —— 交给 synthesizeFeatures', () => {
    const p = part({ name: '辅助触点(AS)，4NO' })
    const r = applyNameOverride(p, tpl(), 'name-wins')
    expect(r.records).toHaveLength(0)
  })

  it('含非辅助触点行（线圈/主回路）时不覆盖', () => {
    const rows = [
      row({ id: 1, featureDefinition: '线圈,常规', linkPointIndex: 'A1 A2' }),
      row({ id: 2, featureDefinition: '常开触点,辅助触点', linkPointIndex: '13 14' }),
    ]
    const p = part({ name: '继电器，2NO' })
    const r = applyNameOverride(p, rows, 'name-wins')
    expect(r.records).toHaveLength(0)
  })

  it('name 与 description 重复声明不累加', () => {
    const p = part({ name: '辅助触点(AS)，2NC', description: '辅助触点(AS)，2NC' })
    const r = applyNameOverride(p, tpl(), 'name-wins')
    // 若累加成 4NC 则数量不等 → 不覆盖；这里必须有覆盖
    expect(r.records.length).toBeGreaterThan(0)
    expect(r.rows).toHaveLength(2)
  })

  it('缺 symbolName 的行也补符号（库名成对）', () => {
    const rows = [
      row({ id: 1, featureDefinition: '常开触点,辅助触点', linkPointIndex: '13 14' }),
      row({ id: 2, featureDefinition: '常闭触点,辅助触点', linkPointIndex: '21 22' }),
    ]
    const p = part({ name: '辅助触点(AS)，2NC' })
    const r = applyNameOverride(p, rows, 'name-wins')
    expect(r.rows[0].symbolName).toBe('O')
    expect(r.rows[0].symbolLibraryName).toBe('IEC_SYS_Symbol')
  })
})

/* ------------------------------------------------------------------ *
 * 扩展备注与报告（裁决 2）
 * ------------------------------------------------------------------ */

describe('扩展备注', () => {
  it('产宏时记 lost 字段与 macroSymbol', () => {
    const rows = [row({ isMainFunction: true, featureDesc: '厂商描述', terminalLevel: '2' })]
    const plan = planMacro(rows)
    const ext = buildExtension({ featureRows: rows, plan })
    expect(ext.macro).toBe(true)
    expect(ext.features![0].lost).toMatchObject({ isMainFunction: true, featureDesc: '厂商描述', terminalLevel: '2' })
    expect(ext.features![0].macroSymbol?.name).toBe('S')
    expect(ext.features![0].linkPointIndex).toBe('13 14')
  })

  it('不产宏时记 blockers 且不记 lost（字段会正常导入）', () => {
    const rows = [row({ featureDefinition: '不存在的XYZ' })]
    const plan = planMacro(rows)
    const ext = buildExtension({ featureRows: rows, plan })
    expect(ext.macro).toBe(false)
    expect(ext.macroBlockers).toContain('MACRO_TARGET_UNRESOLVED')
    expect(ext.features![0].lost).toBeUndefined()
  })

  it('isMainFunction:false 不算损失（避免逐行噪声）', () => {
    expect(extractLostFields(row({ isMainFunction: false }))).toEqual({})
    expect(extractLostFields(row({ isMainFunction: true }))).toEqual({ isMainFunction: true })
  })

  it('空值字段不记', () => {
    expect(extractLostFields(row({ featureDesc: '', terminalLevel: undefined }))).toEqual({ isMainFunction: true })
  })

  it('覆盖记录进扩展备注', () => {
    const rows = [row()]
    const plan = planMacro(rows)
    const ext = buildExtension({
      featureRows: rows,
      plan,
      overrides: [{ field: 'features[0].featureDefinition', from: 'A', to: 'B', reason: '名称为准' }],
    })
    expect(ext.overrides).toHaveLength(1)
  })
})

/* ------------------------------------------------------------------ *
 * 退化几何守卫
 * ------------------------------------------------------------------ */

describe('退化线段守卫', () => {
  it('零长线被剔除', () => {
    const out = prim2dToEaShapes([{ type: 'line', a: [5, 5], b: [5, 5] }])
    expect(out).toHaveLength(0)
  })

  it('短于 0.1mm 的线被剔除（平台 l9=0.5px / Fx=5）', () => {
    const out = prim2dToEaShapes([{ type: 'line', a: [0, 0], b: [MIN_LINE_MM / 2, 0] }])
    expect(out).toHaveLength(0)
  })

  it('正常线保留', () => {
    const out = prim2dToEaShapes([{ type: 'line', a: [0, 0], b: [10, 0] }])
    expect(out).toHaveLength(1)
    expect(out[0].svg).toContain('<line')
  })

  it('阈值边界：恰好 0.1mm 也剔除（严格大于）', () => {
    expect(prim2dToEaShapes([{ type: 'line', a: [0, 0], b: [MIN_LINE_MM, 0] }])).toHaveLength(0)
    expect(prim2dToEaShapes([{ type: 'line', a: [0, 0], b: [MIN_LINE_MM * 1.01, 0] }])).toHaveLength(1)
  })
})

/* ------------------------------------------------------------------ *
 * mapper 端到端接线
 * ------------------------------------------------------------------ */

describe('mapper 宏接线', () => {
  it('默认不产宏（保持 Phase 1 行为）', () => {
    const mapper = new AdsMapper()
    const ads = mapper.mapToAds(pkg([breakerPart(['1', '2'])]))
    expect(ads.resources.macros).toHaveLength(0)
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(ads.resources.folderTrees.macro).toEqual([])
  })

  it('emitMacros 产宏并挂 macroRefKey + folderTrees.macro', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    const ads = mapper.mapToAds(pkg([breakerPart(['1', '2', '3', '4'])]))
    expect(ads.resources.macros).toHaveLength(1)
    const m = ads.materials[0]
    expect(m.macroRefKey).toBeTruthy()
    expect(ads.resources.macros[0].refKey).toBe(m.macroRefKey)
    expect(ads.resources.folderTrees.macro.length).toBeGreaterThan(0)
    expect(ads.resources.macros[0].category).toBe('SYMBOL_MACRO')
    expect(validateAds(ads).valid).toBe(true)
  })

  it('宏 refKey 末段为正整数（Fvt 建 id 映射依赖）', () => {
    const ads = new AdsMapper({ emitMacros: true }).mapToAds(pkg([breakerPart(['1', '2'])]))
    const tail = Number(ads.resources.macros[0].refKey.split('::').at(-1))
    expect(Number.isFinite(tail) && tail > 0).toBe(true)
  })

  it('扩展备注挂在 otherAttributes 顶层自定义键', () => {
    const ads = new AdsMapper({ emitMacros: true }).mapToAds(pkg([breakerPart(['1', '2'])]))
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other[EXTENSION_KEY]).toBeTruthy()
    expect(other[EXTENSION_KEY].macro).toBe(true)
    // 不能污染 attributes / features
    expect(other.attributes).toBeTruthy()
    expect(Array.isArray(other.features)).toBe(true)
  })

  it('不可解析部件回落无宏并记 MACRO_FALLBACK', () => {
    const p = part({
      part_number: '5ST3 802',
      name: '系统附件',
      features: [
        { feature_type: 'function-template', name: 'x', properties: {}, pins: [], is_main: true },
      ],
    })
    const mapper = new AdsMapper({ emitMacros: true })
    const ads = mapper.mapToAds(pkg([p]))
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    const codes = mapper.getDiagnostics().map((d) => d.code)
    expect(codes.some((c) => c === 'MACRO_FALLBACK' || c === 'NO_FEATURE_TEMPLATE' || c === 'FEATURE_UNMAPPED')).toBe(true)
  })

  it('报告：facts/losses 分离，有宏部件记字段损失', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([breakerPart(['1', '2'])]))
    const rep = mapper.getReport()!
    expect(rep.summary.parts).toBe(1)
    expect(rep.summary.withMacro).toBe(1)
    const pr = rep.parts[0]
    expect(pr.facts.macro).toBe(true)
    expect(pr.facts.macroSymbols).toContain('FA1')
    expect(pr.losses.some((l) => l.kind === 'feature-field' && l.field === 'isMainFunction')).toBe(true)
    // #36 后 FA1 系统 pin 数已实测=2，EDZ 给 ['1','2'] 数量相等 → 真正覆盖，
    // 不再有 pin 损失。这条从「必须有损失」翻成「必须无损失」是收益，不是回归。
    expect(pr.losses.some((l) => l.kind === 'pin')).toBe(false)
    expect(rep.adsCaveats.length).toBeGreaterThan(0)
  })

  it('报告：EDZ 代号数与系统不等时仍记 pin 损失（FA1 给 1 2 N N.）', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([breakerPart(['1', '2', 'N', 'N.'])]))
    const pr = mapper.getReport()!.parts[0]
    expect(pr.facts.macroSymbols).toContain('FA1')
    const pinLoss = pr.losses.find((l) => l.kind === 'pin')
    expect(pinLoss, '数量不等应记 pin 损失').toBeTruthy()
    expect(pinLoss!.value).toEqual(['1', '2', 'N', 'N.'])
  })

  it('reportToText 可读且含汇总', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([breakerPart(['1', '2'])]))
    const txt = reportToText(mapper.getReport()!)
    expect(txt).toContain('转换报告')
    expect(txt).toContain('有宏 1')
    expect(txt).toContain('isMainFunction')
  })

  it('nameOverride=name-wins 时 5ST3 2NC 被纠正且记 NAME_OVERRIDE', () => {
    const p = part({
      part_number: '5ST3 012-0CC',
      name: '辅助触点(AS)，2NC',
      description: '辅助触点(AS)，2NC',
      features: [
        { feature_type: 'function-template', name: 'Generic function', properties: {}, pins: ['13', '14'], is_main: true },
        { feature_type: 'function-template', name: 'Generic function', properties: {}, pins: ['21', '22'], is_main: false },
      ],
    })
    const mapper = new AdsMapper({ emitMacros: true, nameOverride: 'name-wins' })
    const ads = mapper.mapToAds(pkg([p]))
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.features[0].featureDefinition).toBe('常闭触点,辅助触点')
    expect(other.features[1].featureDefinition).toBe('常闭触点,辅助触点')
    const rep = mapper.getReport()!
    expect(rep.parts[0].notes.some((n) => n.code === 'NAME_OVERRIDE')).toBe(true)
    expect(other[EXTENSION_KEY].overrides?.length).toBeGreaterThan(0)
  })

  it('确定性：同输入两次映射宏内容一致', () => {
    const p = pkg([breakerPart(['1', '2', '3', '4'])])
    const a = new AdsMapper({ emitMacros: true }).mapToAds(p)
    const b = new AdsMapper({ emitMacros: true }).mapToAds(p)
    expect(a.resources.macros[0].variants[0].content).toBe(b.resources.macros[0].variants[0].content)
    expect(a.resources.macros[0].refKey).toBe(b.resources.macros[0].refKey)
  })
})

/* ------------------------------------------------------------------ *
 * packager 宏校验（硬约束）
 * ------------------------------------------------------------------ */

describe('packager 宏校验', () => {
  const base = () =>
    new AdsMapper({ emitMacros: true }).mapToAds(pkg([breakerPart(['1', '2'])]))

  it('symbolInfo 缺变体名 → error（FHe 会跳过）', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    delete c.graphs[0].symbolInfo.variant
    delete c.graphs[0].symbolInfo.variantName
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    const v = validateAds(ads)
    expect(v.valid).toBe(false)
    expect(v.errors.some((e) => e.includes('symbolInfo 不完整'))).toBe(true)
  })

  it('symbol.position 非法 → error', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs[0].position = ['abc', 0]
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).errors.some((e) => e.includes('symbol.position'))).toBe(true)
  })

  it('盒子符号无 DCP → error（sHe throw）', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs[0].symbolInfo.symbolName = 'DC'
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).errors.some((e) => e.includes('盒子'))).toBe(true)
  })

  it('基元既无 svg 也无 transform → error（nHe throw）', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs.push({ id: 'bad1', type: 'line', startPoint: [0, 0], endPoint: [10, 0] })
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).errors.some((e) => e.includes('不是 EA 精简格式'))).toBe(true)
  })

  it('EA svg 基元合法（rHe 先于 cHe，可直写 mm）', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs.push({ id: 'ok1', type: 'line', svg: '<line x1="0" y1="0" x2="10" y2="0"/>' })
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).valid).toBe(true)
  })

  it('dynamicText 非白名单码 → error（$de 返回 null 丢图元）', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs.push({ id: 'dt', type: 'dynamicText', position: [0, 0], binding: { code: 3406, name: '型号[1]' } })
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).errors.some((e) => e.includes('宏白名单'))).toBe(true)
  })

  it('dynamicText EA 码合法', () => {
    const ads = base()
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    c.graphs.push(attributeTextGraph('dt', 22001, [10, 10]))
    ads.resources.macros[0].variants[0].content = JSON.stringify(c)
    expect(validateAds(ads).valid).toBe(true)
  })

  it('宏变体表达类型异构不报错（cvt 首变体定宏 rep）', () => {
    const ads = base()
    const first = ads.resources.macros[0].variants[0]
    ads.resources.macros[0].variants.push({
      ...first,
      name: 'B',
      type: 'B',
      representationType: 'Single-line',
    })
    const v = validateAds(ads)
    expect(v.errors.some((e) => e.includes('混表达'))).toBe(false)
  })

  it('无 Multi-line 变体 → warning（Kk 不产功能行）', () => {
    const ads = base()
    ads.resources.macros[0].variants[0].representationType = 'Overview'
    const v = validateAds(ads)
    expect(v.warnings.some((w) => w.includes('无 Multi-line 变体'))).toBe(true)
  })

  it('宏 representationType 非法 → error', () => {
    const ads = base()
    ads.resources.macros[0].variants[0].representationType = '1' as never
    expect(validateAds(ads).errors.some((e) => e.includes('representationType 非法'))).toBe(true)
  })

  it('材料 macroRefKey 悬空 → error（GHe throw）', () => {
    const ads = base()
    ads.materials[0].macroRefKey = 'macro::nonexistent::99'
    expect(validateAds(ads).errors.some((e) => e.includes('macroRefKey 解析不到名称'))).toBe(true)
  })
})
/* ------------------------------------------------------------------ *
 * #45 厂商 functiontemplate@symbol 四段属性：留证但不解析
 * ------------------------------------------------------------------ */

describe('#45 EDZ symbol 属性：报告 + 扩展备注两处留证（裁决 2）', () => {
  /** 带 symbol 属性的功能模板（Rust 侧 #44 起透传 properties.symbol） */
  function withSymbolAttr(raw: string, pins: string[] = ['1', '2']): Part {
    const p = breakerPart(pins)
    p.features[0].properties = { ...p.features[0].properties, symbol: raw }
    return p
  }

  it('ABB 真实值 IEC_symbol;1;1139;0 → 报告记 SYMBOL_ATTR_UNRESOLVED', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([withSymbolAttr('IEC_symbol;1;1139;0')]))
    const pr = mapper.getReport()!.parts[0]
    const n = pr.notes.find((x) => x.code === 'SYMBOL_ATTR_UNRESOLVED')
    expect(n).toBeTruthy()
    expect(n!.message).toContain('IEC_symbol;1;1139;0')
    expect(n!.message).toContain('非 ADS 平台序号')
    expect((n!.detail as { eplanNumbers: number[] }).eplanNumbers).toEqual([1139])
    expect((n!.detail as { segment2: string[] }).segment2).toEqual(['1'])
  })

  it('同一原值也进 otherAttributes.edzImport.notes（不只报告）', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    const ads = mapper.mapToAds(pkg([withSymbolAttr('IEC_symbol;1;1139;0')]))
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    const ext = other[EXTENSION_KEY]
    expect(ext.notes.some((x: { code: string }) => x.code === 'SYMBOL_ATTR_UNRESOLVED')).toBe(true)
  })

  it('SIE 两个不同值去重后都列出，不重复刷屏', () => {
    const p = part({
      features: [
        { feature_type: 'function-template', name: 'NO', properties: { kind: 'No', symbol: 'IEC_symbol;1;1;0' }, pins: ['13', '14'], is_main: true },
        { feature_type: 'function-template', name: 'NC', properties: { kind: 'Nc', symbol: 'IEC_symbol;1;2;0' }, pins: ['21', '22'] },
        { feature_type: 'function-template', name: 'NO2', properties: { kind: 'No', symbol: 'IEC_symbol;1;1;0' }, pins: ['33', '34'] },
      ] as Part['features'],
    })
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([p]))
    const n = mapper.getReport()!.parts[0].notes.find((x) => x.code === 'SYMBOL_ATTR_UNRESOLVED')!
    expect((n.detail as { raws: string[] }).raws).toEqual(['IEC_symbol;1;1;0', 'IEC_symbol;1;2;0'])
    expect((n.detail as { eplanNumbers: number[] }).eplanNumbers).toEqual([1, 2])
  })

  it('无 symbol 属性 → 不产噪声 note', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    mapper.mapToAds(pkg([breakerPart(['1', '2'])]))
    expect(mapper.getReport()!.parts[0].notes.some((x) => x.code === 'SYMBOL_ATTR_UNRESOLVED')).toBe(false)
  })

  it('★ 不影响符号选择：仍走功能定义 + 极数，不被 EPLAN 号带偏', () => {
    const withAttr = new AdsMapper({ emitMacros: true })
    const a = withAttr.mapToAds(pkg([withSymbolAttr('IEC_symbol;1;1139;0')]))
    const without = new AdsMapper({ emitMacros: true })
    const b = without.mapToAds(pkg([breakerPart(['1', '2'])]))
    // content 物理形态是 JSON 字符串（AdsMacroVariantContent），先解析再取 symbolInfo
    const sym = (x: typeof a) =>
      (x.resources.macros ?? [])
        .flatMap((m) => m.variants)
        .map((v) => {
          const c = v.content ? (JSON.parse(v.content) as { graphs?: Array<{ symbolInfo?: unknown }> }) : null
          return JSON.stringify((c?.graphs ?? []).map((g) => g.symbolInfo ?? null))
        })
    expect(sym(a)).toEqual(sym(b))
  })

  it('不产宏时也记（与宏路径无关，避免只在有宏时才留证）', () => {
    const mapper = new AdsMapper({ emitMacros: false })
    mapper.mapToAds(pkg([withSymbolAttr('IEC_symbol;1;1;0')]))
    expect(mapper.getReport()!.parts[0].notes.some((x) => x.code === 'SYMBOL_ATTR_UNRESOLVED')).toBe(true)
  })
})
