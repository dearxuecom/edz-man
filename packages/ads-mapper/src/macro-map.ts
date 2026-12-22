/**
 * 功能行 → 宏内系统符号放置计划（Phase 2b）。
 *
 * ## 与 feature-map.ts 的分工
 *
 * `feature-map.ts` 服务**无宏路径**（`ZHe` → `qHe` 按名全树查找，重名即 throw），
 * 因此只收全树唯一名。本模块服务**宏路径**（`QHe` → `IN` → `Kk`，功能定义取自
 * `graph.featureInfo[4]`，由 `CHe`/`IHe` 自动补全，**不经按名查找**），
 * 因此可以用重名叶节点 —— 断路器四个极数节点正是靠这一点才能表达。
 *
 * ## 取证锚点（eleace_index.js，逐字）
 *
 * - `FHe`@2150993 / `CHe`@2156686：`symbolInfo` 必须同时给出
 *   `symbolLibraryName` + `symbolName` + `variant`(或 `variantName`)，
 *   三者缺一即跳过该图元（`Kk` 随后因无 `featureInfo` 丢行）。两侧都 `trim()`。
 * - `EHe`@2154199：`offset` 缺省时取系统变体 `content.offset`。
 *   实测系统 offset **不是**包围盒中心（O 的 bbox 中心 [5,20] 而 offset [0,-20]），
 *   故本模块**不产 offset**，交给平台。
 * - `fHe`@2148557：`param.pins` **逐位覆盖**系统 pins，
 *   `for(u=0;u<系统pins.length;u++)` —— 超出系统 pin 数的部分**静默丢弃**。
 *   故只在 pin 数已实测且完全相等时才覆盖（见 `VERIFIED_PIN_COUNT`）。
 * - `Kk`@121264：只认 `representationType==='Multi-line'`；
 *   过滤 `js`(图形) / `pu`(连接点·线束)；`Wk` 排序后首个图元为主功能。
 * - `sHe`：宏含盒子（DC/SC/PLCC/PAN）且无 DCP/PCP 时 **throw**，
 *   故 `macro-map-data.ts` 已在生成期剔除盒子符号。
 *
 * ## 已知缺口（诚实列出）
 *
 * FA1/FA2/FA3/FA4/KUN/KUB/PHSDL 的系统 pin 数**已在线实测补齐**
 * （`list-variant-content`，快照 `variant-content-batch-2.json`，7/7 命中，
 *  8 个变体逐一核对 pin 数一致）。仍未取证的符号继续保留系统默认代号。
 *
 * 遗留缺口：EDZ 侧带 N/N. 的 4 极/8 极写法（FA1 EDZ=4、FA3 EDZ=8）与系统
 * 2/6 极不等，按规则报 `MACRO_PINS_COUNT_MISMATCH` 且不覆盖，不静默截断。
 */

import type { AdsMaterialFeatureItem } from './types/ads.js'
import { isConnectorDefinition, isDevicePoint, isSourcePoint } from './device-points.js'
import { MACRO_TARGETS, type MacroFeatureTarget, type MacroSymbolRef } from './macro-map-data.js'

/* ------------------------------------------------------------------ *
 * 已实测的系统 pin 数
 *   variant-content-batch.json   → K/S/O/QL3/Q1（5 个）
 *   variant-content-batch-2.json → FA1/FA2/FA3/FA4/KUB/KUN/PHSDL（7 个）
 * 两份都来自平台 `cad/api/symbol/list-variant-content` 真实响应。
 * ------------------------------------------------------------------ */

/**
 * symbolName → 变体 A 的连接点数。
 *
 * 只有列在此处且数量完全相等的行才允许覆盖 `param.pins`；
 * 其余保留系统默认代号（决策 1 方案 C）。
 */
export const VERIFIED_PIN_COUNT: Record<string, number> = {
  K: 2, // sid 325  A1[0,-25] A2[0,25]
  S: 2, // sid 396  13[0,-25] 14[0,25]
  O: 2, // sid 419
  QL3: 6, // sid 524  极间距 40mm
  Q1: 6, // sid 877
  // ---- variant-content-batch-2.json（在线实测，变体 A–H 逐变体 pin 数一致）----
  FA1: 2, // sid 510  offset [-36.815,-20]  idx 1,2
  FA2: 4, // sid 514  offset [-36.815,-20]  idx 1..4  极间距 80mm
  FA3: 6, // sid 522  offset [-36.815,-20]  idx 1..6  极间距 40mm
  FA4: 8, // sid 520  offset [-36.815,-20]  idx 1..8  极间距 40mm
  KUB: 2, // sid 659  offset [-20,-20]      idx 1,2
  KUN: 2, // sid 660  offset [-20,-20]      idx 1,2
  /**
   * PHSDL（并联相间母线定义，sid 191，只有变体 A）**没有连接点**，
   * 实测 `pins=[]`、offset [0,0]。这里记 0 而不是省略：
   * 省略会走 `verified == null` 分支报 SYSTEM_DEFAULT（把「已确认无引脚」
   * 误报成「未取到」）。0 参与比较时判定用 `verified == null` 而非真值判断，
   * 故 0 不会被当成缺测；EDZ 若给了非空代号则正确报 COUNT_MISMATCH。
   */
  PHSDL: 0,
}

/* ------------------------------------------------------------------ *
 * 符号选择白名单（决策 2 方案 C）
 * ------------------------------------------------------------------ */

/**
 * 多符号目标的显式符号选择，覆盖「最短名」启发式。
 *
 * 键为 featureDefinition。列入原因：最短名法在这些目标上会选到
 * 语义偏离的符号（如「开关，四极常开触点」选到 `Q4_1` 而非 `Q4`）。
 * 未列入的多符号目标仍走最短名，并记 `MACRO_SYMBOL_HEURISTIC`。
 */
export const SYMBOL_WHITELIST: Record<string, string> = {
  // 断路器：极数语义已由目标本身表达，取基础形
  单相断路器: 'FA1',
  两极断路器: 'FA2',
  三极断路器: 'FA3',
  四极断路器: 'FA4',
  // 触点
  '常开触点,辅助触点': 'S',
  '常闭触点,辅助触点': 'O',
  '转换触点,辅助触点': 'W2',
  // 线圈
  '线圈,主回路分断': 'K',
  '线圈,常规': 'KP',
  // 注意：KUN/KUB 属「欠压/过压脱扣」，不是 4 连接点线圈。
  // 4 连接点线圈在库内只有带前导空格的别名（" KAR4" / " KM4"）。
  '线圈,吸合延时和释放延时,4个连接点': 'KAR4',
  '线圈,多功能继电器,4个连接点': 'KM4',
  '欠压脱扣,2 个连接点': 'KUN',
  '过压脱扣,2 个连接点': 'KUB',
  // 开关
  '开关，三极常开触点': 'Q1',
  '电机保护开关,三极': 'QL3',
  '三极安全开关': 'Q_3L',
  // 库内无裸 `Q4`，四极常开只有 Q4_1 / Q4_2 等派生形
  '开关，四极常开触点': 'Q4_1',
  '开关，常开触点': 'BSD',
  '开关，常闭触点': 'BOD',
  // 保护
  '电流型漏电断路器,两极': 'FI_2_01',
  '电流型漏电断路器,四极': 'FI_4_01',
  // 其它
  并联相间母线: 'PHSDL',
  '端子，常规，2个连接点': 'XF',

  /* ---- #35 固化：92 个启发式多符号目标的官方裁定 ----
   *
   * 判据：平台符号快照（system-symbols.json，725 符号）里每个符号带
   * 官方 `featureName` 绑定。启发式选中的符号若其绑定 == 目标功能定义，
   * 即「官方背书」，选择正确，固化进白名单消除启发式不确定性。
   * 取证脚本：.scratch/audit-whitelist-verdict.mjs（可重跑）。
   * 结果：91 条官方背书 + 1 条 SPECIAL 库裁定（PLCCP），0 条无解。
   * 原「34 个可疑长名」全部被官方绑定证明是正确选择（如 X4_B 的官方
   * 绑定就是「端子，常规，带有鞍型跳线，4个连接点」，库内无裸 X4）。
   */
  "按钮，常闭触点": "SOA",
  "按钮，常开触点": "SSA",
  "按钮，转换触点": "SW2A",
  "半导体，2个连接点": "V",
  "保护电路,二极管": "SCHB1",
  "保护电路,RC网络": "RCK2",
  "变频器，可变": "LSW1A",
  "变压器，4个连接点": "TV",
  "变压器，5个连接点 有PE": "T11",
  "变压器，6个连接点": "SPT3ST",
  "变压器，7个连接点 有PE": "T3DRDR",
  "步进电机": "M_STEPP_1",
  "插座，带PE，3个连接点": "XU",
  "插座，带PE，4个连接点": "XU4",
  "常闭触点,主触点": "OL",
  "常开触点,主触点": "SL",
  "单极安全开关": "Q_1L",
  "单极熔断器式隔离开关": "FS",
  "单线圈电机，无PE": "M2G",
  "灯，2个连接点": "EH2",
  "灯，单个": "H",
  "电感，单相": "L1",
  "电机，带PE，可变": "M6",
  "电机保护开关,单极": "KAS",
  "电机保护开关,两极": "QL2",
  "电机保护开关,四极": "QL4_1ML",
  "电容器，单相": "C",
  "电阻，3个连接点": "RP2",
  "电阻，4个连接点": "RM",
  "电阻，单相": "R",
  "端子，常规，4个连接点": "X4_NB",
  "端子，常规，5个连接点": "X5_NB",
  "端子，常规，6个连接点": "X6_NB",
  "端子，常规，7个连接点": "X7_NB",
  "端子，常规，8个连接点": "X8_NB",
  "端子，常规，带有鞍型跳线，2个连接点": "X",
  "端子，常规，带有鞍型跳线，3个连接点": "X3_B",
  "端子，常规，带有鞍型跳线，4个连接点": "X4_B",
  "端子，常规，带有鞍型跳线，5个连接点": "X5_B",
  "端子，常规，带有鞍型跳线，6个连接点": "X6_B",
  "端子，常规，带有鞍型跳线，7个连接点": "X7_B",
  "端子，常规，带有鞍型跳线，8个连接点": "X8_B",
  "端子，可变": "X13_B",
  "阀，单向": "Y1",
  "阀，可变": "Y2",
  "公插针，2个连接点": "XSD",
  "公插针和母插针": "XBS",
  "光栅，常闭触点，带电源": "SOLRX",
  "光栅，常开触点": "SLS",
  "光栅，常开触点，带电源": "SSLR",
  "光栅，发射器": "SLSAC",
  "加热器，2个连接点": "RE",
  "交流电机，带PE": "M2W",
  "接近开关，常闭触点，带电源": "SOUS",
  "接近开关，常闭触点，接触操作": "SONS1",
  "接近开关，常开触点": "SSNS1",
  "接近开关，常开触点，带电源": "SSUS",
  "开关，两极常开触点": "Q2",
  "开关，转换触点": "BWD",
  "两极安全开关": "Q_2L",
  "两极熔断器": "F2",
  "两极熔断器式隔离开关": "FS2",
  "零序继电器/锁定接触器,4个连接点": "KL4S",
  "模拟传感器，2个连接点": "BT",
  "母插针，2个连接点": "XBD",
  "三极熔断器式隔离开关": "FS3",
  "三相电机": "M3",
  "数字传感器，常闭触点，带电源": "SODS",
  "数字传感器，常开触点，带电源": "SSDS",
  "四极安全开关": "Q_4L",
  "线圈,常规,3个连接点": "K_3",
  "线圈,常规,4个连接点": "K_4",
  "线圈,自抑制继电器": "KL2S",
  "限位开关，常闭触点": "SOG",
  "限位开关，常开触点": "SSG",
  "限位开关，转换触点": "SW2G",
  "信号设备，发声，单个": "HP",
  "整流器，4个连接点": "G22",
  "整流器，5个连接点": "G23",
  "整流器，6个连接点": "G33",
  "指示仪表，2个连接点": "PA",
  "转换触点,闭合延时": "W2AV",
  "转换触点,超前": "W2_VES_1",
  "转换触点,断开延时": "W2RV",
  "转换触点,断开延时和闭合延时": "W2ARV",
  "转换触点,过热释放": "W2TA",
  "转换触点,瞬动,向右闭合": "W2_SWR",
  "转换触点,瞬动,向左闭合": "W2_SWL",
  "转换触点,瞬动,左右闭合": "W2_SWB",
  "转换触点,滞后": "W2_NES_1",
  "PE 设备连接点": "ERDE",
  // PLC 连接点：PLCCP 属 SPECIAL 库（平台菜单 graphName，featureId 3487-3495 官方引用）；
  // IEC 快照只覆盖 IEC_SYS_Symbol 故无绑定记录，但平台菜单确证其为官方 PLC 连接点图形。
  "PLC 连接点, 常规": "PLCCP",
}

/** 名称含这些片段的符号名不参与启发式（带前导空格的库内别名） */
function isTrimmedAlias(name: string): boolean {
  return name !== name.trim()
}

/* ------------------------------------------------------------------ *
 * 极数推断（双记法）
 * ------------------------------------------------------------------ */

/**
 * 从连接点代号推极数。两种厂商记法必须分开处理：
 *
 * - 西门子 `1 2 3 4 5 6 N N.` —— 纯数字，每极 2 个端子 ⇒ 去重数 ÷ 2
 * - ABB     `1/2 2/1 N N.`   —— 斜杠已表示端子对，每极 1 个 token ⇒ 去重数即极数
 *
 * `N` / `N.`（中性线）不计。返回 0 表示无法判定。
 */
export function poleCountFromTokens(pins: readonly string[]): number {
  const toks = [
    ...new Set(pins.map((s) => String(s ?? '').trim()).filter((s) => /^\d+(\/\d+)?$/.test(s))),
  ]
  if (!toks.length) return 0
  const slash = toks.some((s) => s.includes('/'))
  const n = slash ? toks.length : Math.floor(toks.length / 2)
  return Math.max(0, Math.min(4, n))
}

/** featureDefinition → 极数（仅断路器族） */
const POLE_BY_DEFINITION: Record<string, number> = {
  单相断路器: 1,
  两极断路器: 2,
  三极断路器: 3,
  四极断路器: 4,
}

const DEFINITION_BY_POLE: Record<number, string> = {
  1: '单相断路器',
  2: '两极断路器',
  3: '三极断路器',
  4: '四极断路器',
}

/* ------------------------------------------------------------------ *
 * 名称索引
 * ------------------------------------------------------------------ */

const BY_ID = new Map<string, MacroFeatureTarget>(Object.entries(MACRO_TARGETS))

const BY_NAME = new Map<string, MacroFeatureTarget[]>()
for (const t of Object.values(MACRO_TARGETS)) {
  const list = BY_NAME.get(t.featureDefinition) ?? []
  list.push(t)
  BY_NAME.set(t.featureDefinition, list)
}

/** 按功能定义名查宏目标；重名（>1）返回 null，交由极数细化处理 */
export function macroTargetByName(name: string): MacroFeatureTarget | null {
  const list = BY_NAME.get(name)
  if (!list?.length) return null
  if (list.length === 1) return list[0]
  return null
}

export function macroTargetById(featureId: number | string): MacroFeatureTarget | null {
  return BY_ID.get(String(featureId)) ?? null
}

/* ------------------------------------------------------------------ *
 * 计划
 * ------------------------------------------------------------------ */

/** 符号选择策略（决策 2） */
export type SymbolPolicy = 'shortest' | 'whitelist-only' | 'unique-only'

/** 连接点代号策略（决策 1） */
export type PinPolicy = 'system' | 'override-verified' | 'override-all'

export interface MacroPlanOptions {
  symbolPolicy?: SymbolPolicy
  pinPolicy?: PinPolicy
  /** 部件主功能极数（由调用方从主功能 pins 推断）；用于「断路器」细化 */
  poleCount?: number
}

export interface MacroSymbolChoice {
  symbolName: string
  symbolLibraryName: string
  variant: string
  /** 'whitelist' | 'shortest' | 'unique' */
  via: 'whitelist' | 'shortest' | 'unique'
}

/** 计划期发现的问题（进 converter report，不进 diagnostics） */
export interface MacroNote {
  code: string
  message: string
  detail?: Record<string, unknown>
}

export interface MacroRowPlan {
  /** 平台功能定义名（写入 fields.featureDefinition，离线校验用） */
  featureDefinition: string
  featurePath: string[]
  /** 宏目标 featureId（离线校验用，**不写入包**） */
  featureId: number
  symbol: MacroSymbolChoice
  /**
   * 覆盖用的连接点代号；`null` 表示保留系统默认。
   * 非 null 时长度必等于系统 pin 数（除 `override-all` 策略）。
   */
  pins: string[] | null
  /** 原 EDZ 代号（无论是否覆盖都保留，供扩展备注） */
  sourcePins: string[]
  isMain: boolean
  /** 原功能定义名（细化前），用于 report */
  originalDefinition: string
  notes: MacroNote[]
}

export interface MacroPlan {
  /** 全部行都可解析时为 true —— 才产宏 */
  eligible: boolean
  rows: MacroRowPlan[]
  /** 不可产宏的原因（逐条，进 report） */
  blockers: MacroNote[]
}

/** 从功能行的 linkPointIndex 还原代号数组（mapper 用空格分隔） */
function tokensOf(row: AdsMaterialFeatureItem): string[] {
  const s = row.linkPointIndex
  if (!s) return []
  return String(s).split(/[\s¶]+/).map((x) => x.trim()).filter(Boolean)
}

/**
 * 选符号。
 *
 * 1. 白名单命中且该目标确有此符号 → `whitelist`
 * 2. `unique-only`：目标只有一个符号才用
 * 3. `whitelist-only`：白名单未命中即放弃
 * 4. 否则最短名（先剔除带前导空格的库内别名，再按长度、字典序）
 */
export function chooseSymbol(
  target: MacroFeatureTarget,
  policy: SymbolPolicy,
): { choice: MacroSymbolChoice | null; note?: MacroNote } {
  const usable = target.symbols.filter((s) => s.symbolName.trim().length > 0)
  if (!usable.length) {
    return {
      choice: null,
      note: {
        code: 'MACRO_NO_SYMBOL',
        message: `功能「${target.featureDefinition}」在系统库中无可用符号`,
      },
    }
  }

  const want = SYMBOL_WHITELIST[target.featureDefinition]
  if (want) {
    const hit = usable.find((s) => s.symbolName.trim() === want)
    if (hit) return { choice: toChoice(hit, 'whitelist') }
    // 白名单写了但库里没有 —— 数据表与索引不一致，必须暴露
    return {
      choice: null,
      note: {
        code: 'MACRO_WHITELIST_MISS',
        message: `功能「${target.featureDefinition}」白名单符号 ${want} 不在该目标的符号列表中`,
        detail: { available: usable.map((s) => s.symbolName) },
      },
    }
  }

  if (policy === 'whitelist-only') {
    return {
      choice: null,
      note: {
        code: 'MACRO_SYMBOL_NOT_WHITELISTED',
        message: `功能「${target.featureDefinition}」未列入符号白名单（策略 whitelist-only）`,
      },
    }
  }
  if (usable.length === 1) return { choice: toChoice(usable[0], 'unique') }
  if (policy === 'unique-only') {
    return {
      choice: null,
      note: {
        code: 'MACRO_SYMBOL_AMBIGUOUS',
        message: `功能「${target.featureDefinition}」有 ${usable.length} 个候选符号（策略 unique-only）`,
        detail: { candidates: usable.map((s) => s.symbolName) },
      },
    }
  }

  const clean = usable.filter((s) => !isTrimmedAlias(s.symbolName))
  const pool = clean.length ? clean : usable
  const sorted = [...pool].sort(
    (a, b) => a.symbolName.length - b.symbolName.length || a.symbolName.localeCompare(b.symbolName),
  )
  const pick = sorted[0]
  return {
    choice: toChoice(pick, 'shortest'),
    note: {
      code: 'MACRO_SYMBOL_HEURISTIC',
      message: `功能「${target.featureDefinition}」有 ${usable.length} 个候选符号，按最短名选 ${pick.symbolName}，导入前请确认`,
      detail: { picked: pick.symbolName, candidates: usable.map((s) => s.symbolName) },
    },
  }
}

function toChoice(s: MacroSymbolRef, via: MacroSymbolChoice['via']): MacroSymbolChoice {
  return {
    // 库内别名带前导空格；客户端两侧都 trim，写 trim 后的名更稳
    symbolName: s.symbolName.trim(),
    symbolLibraryName: s.symbolLibraryName,
    variant: s.variant,
    via,
  }
}

/**
 * 功能行数组 → 宏放置计划。
 *
 * **全有或全无**：任一行不可解析则整部件回落无宏路径。
 * 理由：`QHe` 用 `Kk` 的结果**完全覆盖** features，
 * 部分成功会静默丢掉其余功能行，比不产宏更糟。
 */
export function planMacro(
  featureRows: readonly AdsMaterialFeatureItem[],
  options: MacroPlanOptions = {},
): MacroPlan {
  const symbolPolicy = options.symbolPolicy ?? 'shortest'
  const pinPolicy = options.pinPolicy ?? 'override-verified'
  const blockers: MacroNote[] = []
  const rows: MacroRowPlan[] = []

  if (!featureRows.length) {
    return {
      eligible: false,
      rows: [],
      blockers: [{ code: 'MACRO_NO_FEATURE_ROWS', message: '部件无功能行，无法产宏' }],
    }
  }

  // A synthetic macro would replace the entire feature list on import.
  // Keep the exact designations until we can place device points faithfully.
  if (featureRows.some(row => isDevicePoint(row.featureDefinition) ||
      (row.symbolLibraryName === 'SPECIAL' && row.symbolName === 'DCP2'))) {
    return {
      eligible: false,
      rows: [],
      blockers: [{ code: 'MACRO_DEVICE_POINTS', message: '保留设备连接点代号，跳过会覆盖功能行的合成宏' }],
    }
  }

  // Macro-derived features omit the cable color, cross-section and unit.
  if (featureRows.some(row => row.symbolLibraryName === 'SPECIAL' && row.symbolName === 'CDP' && row.cableColor)) {
    return {
      eligible: false,
      rows: [],
      blockers: [{ code: 'MACRO_SOURCE_POINTS', message: '保留电缆芯线颜色、截面积和单位，跳过会覆盖功能行的合成宏' }],
    }
  }

  if (featureRows.some(row => isConnectorDefinition(row.featureDefinition))) {
    return {
      eligible: false,
      rows: [],
      blockers: [{ code: 'MACRO_SOURCE_POINTS', message: '保留插头定义和插针代号，跳过会覆盖功能行的合成宏' }],
    }
  }

  if (featureRows.some(row => (!row.symbolName && isSourcePoint(row.featureDefinition)) ||
      (row.symbolLibraryName === 'IEC_SYS_Symbol' && row.symbolName === 'ANT'))) {
    return {
      eligible: false,
      rows: [],
      blockers: [{ code: 'MACRO_SOURCE_POINTS', message: '保留 PLC 或特殊触点代号及描述，跳过可能覆盖功能行的合成宏' }],
    }
  }

  featureRows.forEach((row, i) => {
    const original = String(row.featureDefinition ?? '').trim()
    if (!original) {
      blockers.push({
        code: 'MACRO_ROW_NO_DEFINITION',
        message: `第 ${i + 1} 行功能无功能定义名`,
      })
      return
    }

    const sourcePins = tokensOf(row)
    const notes: MacroNote[] = []

    // ---- 解析宏目标（含「断路器」极数细化）----
    let target = macroTargetByName(original)
    let refined = false
    if (!target && original === '断路器') {
      const pole = options.poleCount || poleCountFromTokens(sourcePins)
      const nm = DEFINITION_BY_POLE[pole]
      target = nm ? macroTargetByName(nm) : null
      if (target) {
        refined = true
        notes.push({
          code: 'MACRO_POLE_REFINED',
          message: `功能「断路器」按 ${pole} 极细化为「${nm}」`,
          detail: { poleCount: pole, from: original, to: nm },
        })
      } else {
        blockers.push({
          code: 'MACRO_POLE_UNKNOWN',
          message: `功能「断路器」无法判定极数（pole=${pole}），不产宏`,
          detail: { pins: sourcePins },
        })
        return
      }
    }
    if (!target) {
      blockers.push({
        code: 'MACRO_TARGET_UNRESOLVED',
        message: `功能「${original}」无对应宏目标（重名或不在系统功能树）`,
      })
      return
    }

    // ---- 选符号 ----
    const { choice, note } = chooseSymbol(target, symbolPolicy)
    if (note) {
      if (!choice) blockers.push(note)
      else notes.push(note)
    }
    if (!choice) return

    // ---- 连接点代号 ----
    let pins: string[] | null = null
    const verified = VERIFIED_PIN_COUNT[choice.symbolName]
    if (pinPolicy !== 'system' && sourcePins.length) {
      if (pinPolicy === 'override-all') {
        pins = sourcePins
        if (verified != null && sourcePins.length > verified) {
          notes.push({
            code: 'MACRO_PINS_TRUNCATED',
            message: `符号 ${choice.symbolName} 系统仅 ${verified} 个连接点，EDZ 给出 ${sourcePins.length} 个，超出部分被平台静默丢弃`,
            detail: { system: verified, source: sourcePins.length },
          })
        }
      } else if (verified == null) {
        notes.push({
          code: 'MACRO_PINS_SYSTEM_DEFAULT',
          message: `符号 ${choice.symbolName} 的系统连接点数离线未取到，保留系统默认代号（EDZ 原值记入扩展备注）`,
          detail: { sourcePins },
        })
      } else if (sourcePins.length !== verified) {
        notes.push({
          code: 'MACRO_PINS_COUNT_MISMATCH',
          message: `符号 ${choice.symbolName} 系统 ${verified} 个连接点，EDZ 给出 ${sourcePins.length} 个，数量不等故不覆盖`,
          detail: { system: verified, sourcePins },
        })
      } else {
        pins = sourcePins
      }
    } else if (sourcePins.length && pinPolicy === 'system') {
      notes.push({
        code: 'MACRO_PINS_SYSTEM_DEFAULT',
        message: `按策略保留符号 ${choice.symbolName} 的系统默认连接点代号（EDZ 原值记入扩展备注）`,
        detail: { sourcePins },
      })
    }

    rows.push({
      featureDefinition: target.featureDefinition,
      featurePath: target.featurePath,
      featureId: Number(
        Object.entries(MACRO_TARGETS).find(([, t]) => t === target)?.[0] ?? 0,
      ),
      symbol: choice,
      pins,
      sourcePins,
      isMain: row.isMainFunction === true || (i === 0 && !featureRows.some((r) => r.isMainFunction)),
      originalDefinition: refined ? original : target.featureDefinition,
      notes,
    })
  })

  if (blockers.length) return { eligible: false, rows, blockers }

  // 主功能必须排第一（`Wk` 排序后首图元为主功能）
  const mainIdx = rows.findIndex((r) => r.isMain)
  if (mainIdx > 0) {
    const [m] = rows.splice(mainIdx, 1)
    rows.unshift(m)
  } else if (mainIdx < 0 && rows.length) {
    rows[0].isMain = true
  }

  return { eligible: true, rows, blockers: [] }
}

/** 极数 → 功能定义名（供调用方做名称细化） */
export function breakerDefinition(pole: number): string | null {
  return DEFINITION_BY_POLE[pole] ?? null
}

/** 功能定义名 → 极数（非断路器族返回 0） */
export function poleOfDefinition(name: string): number {
  return POLE_BY_DEFINITION[name] ?? 0
}
