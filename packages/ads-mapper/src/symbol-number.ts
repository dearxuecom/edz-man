/**
 * **ADS 平台**「库;符号号;变量号」→「库名 + 符号名 + 变量字母」解析。
 *
 * 依据《符号宏导出ADS.md》：
 * - 第 99 行：「模板上的符号属性。兼容格式 `库;符号号;变量号` 会到符号库里把符号号换成符号名。」
 * - 第 35 行：「变量序号 0、1、2 写成 A、B、C。」
 * - 第 11 行：「`IEC_symbol` / `IEC_symbole` 写成 `IEC_SYS_Symbol`。」
 *
 * ## ★★ 诚实边界：本模块的 `number` 是 ADS 平台序号，**不是** EPLAN 标准符号号
 *
 * 指南第 99 行那句话读起来像「EDZ 模板上的 symbol 属性可以直接喂进来」，
 * **实测证伪**。两条硬证据：
 *
 * **1. EDZ 真实属性是四段，不是三段。** `partxml` dump 原始 XML 实测：
 *
 * | 样本 | `functiontemplate@symbol` | connectionDesignation | category/group/id | 语义 |
 * |---|---|---|---|---|
 * | SIE | `IEC_symbol;1;1;0` | `13` `14` | 201/1/2 | 常开触点,辅助 → ADS **S** |
 * | SIE | `IEC_symbol;1;2;0` | `21` `22` | 202/1/2 | 常闭触点,辅助 → ADS **O** |
 * | ABB | `IEC_symbol;1;1139;0` | `1/2 2/1 N N.` | 504/1/1 | 断路器 |
 *
 * 即 `库;?;号;变量`。**第二段（样本里恒为 `1`）含义未确证**，不猜、不改写。
 *
 * **2. 第三段当 ADS number 查，全部查不到。** 用本模块 762 条表实查：
 *
 * ```
 * IEC;1 → NONE    IEC;2 → NONE    IEC;1139 → NONE
 * ADS 实际号：S=IEC;181(id396)  O=IEC;202(id419)
 *            FA1=IEC;287(id510) FA2=IEC;291(id514)
 * ADS IEC number 值域 32..811（725 条，28 处间隙，最小 32）⇒ 平台自增序号
 * ```
 *
 * ⇒ 两套编号**不同源**。`resolveSymbolRef` 只服务 ADS 侧查询；
 * EDZ 侧属性请用 `parseEdzSymbolAttr()`（只做结构解析，**不产出 ADS 符号**）。
 * 把四段属性喂 `resolveSymbolRef` 会得到 `SYMBOL_REF_EDZ_FOUR_SEGMENT` 明确拒绝，
 * 而不是静默解析成错误符号。
 *
 * **3. SPECIAL 库尤其危险：同号语义逐项冲突。** vendor `ema.rs` 逐字行为
 * 与 ADS 表交叉确证（左 EPLAN / 右 ADS number）：
 *
 * | 号 | EPLAN 语义 | ADS 语义 |
 * |---|---|---|
 * | 13 | PLC 连接点 | DCP2 设备连接点2 (id161) |
 * | 22 | 双端触点 dual | SH 屏蔽电缆定义 (id185) |
 * | 5 | 屏蔽连接点 shield | CRST 4个连接点 (id1547) |
 * | 4 | 电缆定义线 | TLRU/TS 3个连接点 |
 * | 2 | 结构盒 | BP/COST 2个连接点 |
 * | 45 | 连接定义点 | ACBP 2个连接点 (id1991) |
 * | 8 | 中断点 | TLRO 3个连接点 |
 * | 12 | 2D 部件放置 | DCP 设备连接点 (id160) |
 *
 * 若误把 EPLAN 号当 ADS 号，`SPECIAL;13` 会从「PLC 连接点」变成「设备连接点2」——
 * **错得无声**，这正是要显式拒绝的原因。
 *
 * ## 补齐这条链需要什么（三方案权衡，尚无权威数据源）
 *
 * - **A 治本**：从 EPLAN 项目导出取权威号名对照（PXF `O20` 的 `A242` 号 / `A241` 名），
 *   建 EPLAN→ADS 映射表。需用户提供 EPLAN 项目导出。
 * - **B 绕道**：用 `functiondefcategory/group/id` 三元组 → ADS 功能定义 → 符号。
 *   缺表：`feature-map-data.ts` 当前只有 `KEYWORD_TARGETS` / `KIND_TARGETS`，无三元组索引。
 * - **C 保守（现状）**：不解析 symbol 属性，继续走功能定义 + 极数推断，
 *   原值记进 converter report 与 `otherAttributes` 扩展备注（用户裁决 2/4）。
 *
 * ## 为什么需要独立模块（而不是塞进 macro-map）
 *
 * `macro-map-data.ts` 是**功能定义 → 符号**（按 featureId 索引），
 * 本模块是**ADS 符号号 → 符号名**（按 库;号 索引）——两条不同的查表路径。
 *
 * ## ★ 复合键不唯一：5 组冲突（实测，不是推测）
 *
 * | 键 | 候选 |
 * |---|---|
 * | IEC_SYS_Symbol;50 | X2_ST(229) 端子带鞍型跳线 / LPE(2808) 线路连接器 |
 * | SPECIAL;1 | PCP(137) 电位连接点 / SLST(1543) |
 * | SPECIAL;2 | BP(138) / COST(1544) |
 * | SPECIAL;3 | CO(140) / TST(1545) |
 * | SPECIAL;4 | TLRU(141) / TS(1546) |
 *
 * 处理策略（三方案权衡后选定）：
 * - A 静默取第一个 → **否决**：会把 PCP 当 SLST，错得无声。
 * - B 直接 throw → **否决**：一个歧义号让整个部件无宏，代价过大。
 * - C **返回歧义结果 + 全部候选**，允许调用方用 `featureId`/`featureDefinition`
 *   消歧；无法消歧时由调用方决定放弃该行并进 report。← 采用
 *
 * ## 变量越界不钳位
 *
 * 系统真实变量集实测：PLCC 只有 A；DCP/PLCCP 只有 A–D；ERDE 有 A–H。
 * 厂商给越界变量时**报错**，不静默钳到 A —— 钳位会让连接点方向错乱。
 * 需要 E/F/G/H→A/B/C/D 压缩的场合，先过 `symbol-rename.normalizeVariant`。
 */

import {
  SYMBOL_NUMBER_ENTRIES,
  AMBIGUOUS_NUMBER_KEYS,
  type SymbolNumberEntry,
} from './symbol-number-data.js'

export { SYMBOL_NUMBER_ENTRIES, AMBIGUOUS_NUMBER_KEYS }
export type { SymbolNumberEntry }

/** EPLAN 库名别名 → ADS 库名（指南第 11 行） */
const LIB_ALIAS: Readonly<Record<string, string>> = {
  IEC_SYMBOL: 'IEC_SYS_Symbol',
  IEC_SYMBOLE: 'IEC_SYS_Symbol',
  IEC_SYS_SYMBOL: 'IEC_SYS_Symbol',
  SPECIAL: 'SPECIAL',
  GRAPHICS: 'GRAPHICS',
  GB_SYMBOL: 'GB_symbol',
}

/** 归一库名（大小写无关；未知库原样返回，交由查询报「未知库」） */
export function normalizeLibraryName(lib: string): string {
  const s = String(lib ?? '').trim()
  return LIB_ALIAS[s.toUpperCase()] ?? s
}

/** EPLAN 变量序号（0-based）→ 字母；也接受已是字母的输入 */
export function variantLetter(index: number | string): string | null {
  if (typeof index === 'string') {
    const t = index.trim().toUpperCase()
    if (/^[A-Z]$/.test(t)) return t
    const n = Number(t)
    if (!Number.isInteger(n)) return null
    return variantLetter(n)
  }
  if (!Number.isInteger(index) || index < 0 || index > 25) return null
  return String.fromCharCode(65 + index)
}

/** 解析后的符号引用 */
export interface ResolvedSymbol {
  symbolId: number
  symbolName: string
  symbolLibraryName: string
  variant: string
  featureId: number
  featureName: string
}

export interface ResolveFailure {
  code:
    | 'SYMBOL_REF_MALFORMED'
    /**
     * 输入是 EDZ 真实 `functiontemplate@symbol` 四段属性（`库;?;EPLAN号;变量`）。
     * 它的号是 EPLAN 标准号，不是 ADS 平台序号，**不能**用本表解析。
     * 显式拒绝而非静默误判 —— 见文件头「诚实边界」。
     */
    | 'SYMBOL_REF_EDZ_FOUR_SEGMENT'
    | 'SYMBOL_LIB_UNKNOWN'
    | 'SYMBOL_NUMBER_NOT_FOUND'
    | 'SYMBOL_NUMBER_AMBIGUOUS'
    | 'SYMBOL_VARIANT_INVALID'
    | 'SYMBOL_VARIANT_NOT_IN_SYSTEM'
  message: string
  /** 歧义时的全部候选 */
  candidates?: SymbolNumberEntry[]
}

export interface ResolveResult {
  resolved: ResolvedSymbol | null
  failure?: ResolveFailure
}

/** 索引：库名;号 → 条目数组（构建一次） */
const BY_KEY: ReadonlyMap<string, readonly SymbolNumberEntry[]> = (() => {
  const m = new Map<string, SymbolNumberEntry[]>()
  for (const e of SYMBOL_NUMBER_ENTRIES) {
    const k = `${e.symbolLibraryName};${e.number}`
    const list = m.get(k) ?? []
    list.push(e)
    m.set(k, list)
  }
  return m
})()

/** 已知库名集合 */
const KNOWN_LIBS: ReadonlySet<string> = new Set(
  SYMBOL_NUMBER_ENTRIES.map((e) => e.symbolLibraryName),
)

/** 消歧线索 */
export interface DisambiguationHint {
  /** 厂商功能定义 id（最可靠） */
  featureId?: number
  /** 厂商功能定义名（与 featureName 比对） */
  featureDefinition?: string
  /** 期望符号名（厂商宏里若同时给了名） */
  symbolName?: string
}

/**
 * 解析 `库;符号号;变量号`。
 *
 * `ref` 允许前后空白与各段空白。变量段可缺省（取 A）。
 * 歧义时用 `hint` 消歧；仍无法确定则返回 `SYMBOL_NUMBER_AMBIGUOUS` + 候选。
 */
export function resolveSymbolRef(
  ref: string,
  hint: DisambiguationHint = {},
): ResolveResult {
  const raw = String(ref ?? '').trim()
  const parts = raw.split(';').map((x) => x.trim())
  // 四段 = EDZ 真实属性，号属 EPLAN 编号空间，本表查不了。先于通用格式检查拒绝，
  // 让调用方拿到可区分的原因（而不是笼统的 MALFORMED）。
  if (parts.length === 4) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_REF_EDZ_FOUR_SEGMENT',
        message:
          `「${raw}」是 EDZ functiontemplate@symbol 四段属性（库;?;EPLAN标准号;变量），` +
          `其号不是 ADS 平台序号，本表无法解析。请改用 parseEdzSymbolAttr() 取原值，` +
          `并走功能定义 + 极数推断（见 symbol-number.ts 头部三方案权衡）`,
      },
    }
  }
  if (parts.length < 2 || parts.length > 3 || !parts[0] || !parts[1]) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_REF_MALFORMED',
        message: `符号引用「${raw}」不是「库;符号号;变量号」格式`,
      },
    }
  }
  const lib = normalizeLibraryName(parts[0])
  if (!KNOWN_LIBS.has(lib)) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_LIB_UNKNOWN',
        message: `符号库「${parts[0]}」不在 ADS 系统库中（已知：${[...KNOWN_LIBS].join(', ')}）`,
      },
    }
  }
  const num = Number(parts[1])
  if (!Number.isInteger(num) || num < 0) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_REF_MALFORMED',
        message: `符号号「${parts[1]}」不是非负整数`,
      },
    }
  }
  const variant = parts.length === 3 && parts[2] !== '' ? variantLetter(parts[2]) : 'A'
  if (!variant) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_VARIANT_INVALID',
        message: `变量号「${parts[2]}」无法转成字母（须 0–25 或 A–Z）`,
      },
    }
  }

  const list = BY_KEY.get(`${lib};${num}`) ?? []
  if (!list.length) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_NUMBER_NOT_FOUND',
        message: `库 ${lib} 中无符号号 ${num}`,
      },
    }
  }

  let entry: SymbolNumberEntry | undefined
  if (list.length === 1) {
    entry = list[0]
  } else {
    // 消歧顺序：featureId → 符号名 → 功能定义名
    if (hint.featureId != null) {
      entry = list.find((e) => e.featureId === hint.featureId)
    }
    if (!entry && hint.symbolName) {
      const want = hint.symbolName.trim().toUpperCase()
      entry = list.find((e) => e.symbolName.toUpperCase() === want)
    }
    if (!entry && hint.featureDefinition) {
      const want = hint.featureDefinition.trim()
      const hits = list.filter((e) => e.featureName.trim() === want)
      if (hits.length === 1) entry = hits[0]
    }
    if (!entry) {
      return {
        resolved: null,
        failure: {
          code: 'SYMBOL_NUMBER_AMBIGUOUS',
          message: `库 ${lib} 符号号 ${num} 有 ${list.length} 个候选（${list.map((e) => e.symbolName).join(' / ')}），需功能定义或符号名消歧`,
          candidates: [...list],
        },
      }
    }
  }

  if (!entry.variants.includes(variant)) {
    return {
      resolved: null,
      failure: {
        code: 'SYMBOL_VARIANT_NOT_IN_SYSTEM',
        message: `符号 ${entry.symbolName} 无变量 ${variant}（系统只有 ${entry.variants.join('/')}）`,
        candidates: [entry],
      },
    }
  }

  return {
    resolved: {
      symbolId: entry.symbolId,
      symbolName: entry.symbolName,
      symbolLibraryName: entry.symbolLibraryName,
      variant,
      featureId: entry.featureId,
      featureName: entry.featureName,
    },
  }
}

/**
 * EDZ `functiontemplate@symbol` 属性的**结构**解析结果。
 *
 * 刻意**不含** `symbolId` / `symbolName` / `featureId` —— 那些需要
 * EPLAN→ADS 权威映射，当前没有数据源。任何字段都不得被当成 ADS 值使用。
 */
export interface EdzSymbolAttr {
  /** 原值（trim 后），供 report 与扩展备注留证 */
  raw: string
  /** 第 1 段：EPLAN 库名原文（未归一，保留取证原貌） */
  libraryRaw: string
  /** 第 1 段归一到 ADS 库名写法（仅库名别名是已确证的，号不同源） */
  libraryNormalized: string
  /**
   * 第 2 段：**含义未确证**。双样本恒为 `1`。
   * 原样保留字符串，不解释成表达类型/变量/版本任何一种。
   */
  segment2: string
  /** 第 3 段：EPLAN 标准符号号（≠ ADS number） */
  eplanNumber: number | null
  /** 第 4 段：变量序号原文 */
  variantRaw: string
  /** 第 4 段按 0→A 规则转字母；仅作 EPLAN 侧记号，不代表 ADS 变量存在 */
  variantLetter: string | null
  /** 段数（实测 4；非 4 时结构不符，调用方应记 warning） */
  segmentCount: number
  /** 结构是否合预期（4 段且号为非负整数） */
  wellFormed: boolean
}

/**
 * 解析 EDZ 真实 `symbol` 属性（四段 `库;?;号;变量`）。
 *
 * **只做结构拆解与留证，不做 ADS 解析。** 这是刻意的：
 * 号属 EPLAN 编号空间，硬查 ADS 表要么查不到、要么撞出语义完全不同的符号
 * （`SPECIAL;13` EPLAN=PLC连接点 vs ADS=DCP2）。
 *
 * 空值返回 null（属性不存在，不是错误）。
 */
export function parseEdzSymbolAttr(value: string | null | undefined): EdzSymbolAttr | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  const parts = raw.split(';').map((x) => x.trim())
  const num = Number(parts[2])
  const eplanNumber = parts[2] !== '' && Number.isInteger(num) && num >= 0 ? num : null
  return {
    raw,
    libraryRaw: parts[0] ?? '',
    libraryNormalized: normalizeLibraryName(parts[0] ?? ''),
    segment2: parts[1] ?? '',
    eplanNumber,
    variantRaw: parts[3] ?? '',
    variantLetter: parts[3] != null && parts[3] !== '' ? variantLetter(parts[3]) : null,
    segmentCount: parts.length,
    wellFormed: parts.length === 4 && !!parts[0] && eplanNumber != null,
  }
}

/** 按 ADS symbolId 直查（宏内已是 id 时用） */
export function symbolById(symbolId: number): SymbolNumberEntry | null {
  return SYMBOL_NUMBER_ENTRIES.find((e) => e.symbolId === symbolId) ?? null
}

/** 按 ADS 符号名查（库内重名时返回全部，调用方需消歧） */
export function symbolsByName(
  symbolName: string,
  symbolLibraryName?: string,
): SymbolNumberEntry[] {
  const want = String(symbolName ?? '').trim().toUpperCase()
  const lib = symbolLibraryName ? normalizeLibraryName(symbolLibraryName) : null
  return SYMBOL_NUMBER_ENTRIES.filter(
    (e) =>
      e.symbolName.toUpperCase() === want && (lib == null || e.symbolLibraryName === lib),
  )
}