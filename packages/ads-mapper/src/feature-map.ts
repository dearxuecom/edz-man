/**
 * OpenECraft `FnKind` → eleace 系统功能定义 / 系统符号。
 *
 * ## 为什么必须有这张表（硬约束）
 *
 * 导入器 `resolveEaFeatures`（`ZHe`）对每条功能行：
 * 1. 有 `symbolLibraryName` + `symbolName` → `list-symbol-by-library`
 *    （`symbolLibraryType: 'SYSTEM'`）补 `symbolId/symbolLibraryId/featureId`；
 *    `Fvt` 传 `{skipMissingSymbols: true}`，查不到只 warn 跳过该行，**不 throw**。
 * 2. 只有其中一个 → warn 跳过。
 * 3. 都没有 → 用 `featureDefinition` 走 `qHe`：
 *    - `qde` **递归遍历全树（含非叶节点）**按 `name` 精确相等收集；
 *    - 0 命中 → **throw**「功能定义在系统功能树中不存在」
 *    - >1 命中 → **throw**「功能定义在系统功能树中不唯一」
 *
 * 实测系统功能树 1419 节点中有 **200 个重名节点**。所以**任何重名名都不能写进包**。
 *
 * ## 数据来源与生成方式
 *
 * `feature-map-data.json` / `system-catalog.json` 由脚本从实测快照生成：
 * - 功能树：`cad/api/feature/list-feature-tree`（1419 节点，4 根：电气工程/流体/机械/特殊符号）
 * - 符号库：`cad/api/symbol/list-symbol-brief`，`IEC_SYS_Symbol`(id 18, 725 符号)
 *
 * **`featurePath` 直接取自实测树，不手写**（`Dhe`/`_he` 按名称逐层大小写不敏感匹配，
 * 路径写错会导致符号定位失败或误建功能定义）。
 *
 * `featureId` / `symbolId` 仅作离线校验与诊断，**不写入 ADS 包**
 * （schema 约定：包内按名称 + 路径关联）。
 *
 * ## 语义近似
 *
 * 部分 `FnKind` 在 eleace 无精确对应（如 `SoftStarter` 无软起动器、`CurrentTransformer`
 * 无电流互感器），取语义最近的唯一名功能定义并标 `approximate: true`，
 * mapper 会记 `FEATURE_APPROX` 诊断，由用户在导入前确认。
 *
 * `Brake` 在功能树中无任何可用对应 → 不产出功能行，只记诊断。
 */

import { KIND_TARGETS, KEYWORD_TARGETS, type RawFeatureTarget } from './feature-map-data.js'
import { pinSemantics, type ContactKind } from './pin-codes.js'

/** 系统符号库名（平台 `symbol-library` 清单，取证逐字） */
export const SYSTEM_SYMBOL_LIBRARIES = {
  IEC: 'IEC_SYS_Symbol',
  SPECIAL: 'SPECIAL',
  GRAPHICS: 'GRAPHICS',
  PNE: 'PNE1_ACE',
} as const

export interface FeatureTarget {
  /** 系统功能定义名（全树唯一，含非叶节点） */
  featureDefinition: string
  /** 系统功能树路径（自根到叶，取自实测树） */
  featurePath: string[]
  /** 系统符号名；空串表示该功能定义在 IEC 库无符号，只写 featureDefinition */
  symbolName: string
  symbolLibraryName: string
  /** 是否为叶节点（非叶=分类节点，仍可被 qHe 命中） */
  leaf: boolean
  /** 语义近似，需用户确认 */
  approximate?: boolean
  /** 离线校验用，不写入包 */
  featureId: number
  symbolId: number
}

/** `FnKind`（58 项，56 项有映射）→ 系统功能定义 */
export const FN_KIND_TARGETS: Record<string, FeatureTarget> = KIND_TARGETS

export interface KeywordRule {
  id: string
  /** 命中任一关键词即适用 */
  keywords: string[]
  /** 按连接点数选择目标 */
  byPoleCount?: Record<number, FeatureTarget>
  default: FeatureTarget
}

export const KEYWORD_RULES: KeywordRule[] = KEYWORD_TARGETS.map((r) => ({
  id: r.id,
  keywords: r.keywords,
  byPoleCount: Object.fromEntries(
    Object.entries(r.byPoleCount).map(([p, t]) => [Number(p), t]),
  ) as Record<number, FeatureTarget>,
  default: r.default,
}))

/** 无功能定义可映射时的兜底策略 */
export type FallbackPolicy = 'none' | 'generic'

/**
 * 「黑盒」在功能树中出现 3 次（`qHe` 必 throw），**不可用作兜底**。
 * 无法确定时默认不产出功能行（`none`）—— 宁可少一行，不可让整包导入失败。
 */
export const BLACK_BOX_UNAVAILABLE = true

export interface InferContext {
  /** 部件名 + 描述 + 型号，用于关键词匹配 */
  text: string
  /** 去重后的连接点代号数（极数近似） */
  poleCount: number
  /** OpenECraft FnKind 名 */
  kind?: string
  /**
   * 连接点代号原始列表。用于 IEC 语义判定（NO/NC/CO/线圈），
   * 优先级高于名称关键词 —— 关键词只能判类别，代号能判常开常闭。
   */
  pins?: string[]
}

export interface InferResult {
  target: FeatureTarget | null
  /** `kind` 直接命中 / `pin` 代号语义 / `keyword` 关键词推断 / `none` 放弃 */
  via: 'kind' | 'pin' | 'keyword' | 'none'
  /** 近似映射（语义不完全等价），需用户确认 */
  approximate: boolean
}

/**
 * 连接点语义 → 功能定义名（全部取自实测树、全树唯一）。
 *
 * 只覆盖「触点 / 线圈」这几类代号有强语义的场景；
 * 主回路（`main`）与中性线 / PE 交给类别关键词，不在此判定。
 */
const PIN_KIND_NAMES: Partial<Record<ContactKind, string>> = {
  no: '常开触点,辅助触点',
  nc: '常闭触点,辅助触点',
  co: '转换触点,辅助触点',
  coil: '线圈,常规',
  overloadNc: '常闭触点,辅助触点',
  overloadNo: '常开触点,辅助触点',
}

const PIN_TARGETS: Partial<Record<ContactKind, FeatureTarget>> = (() => {
  const byName = new Map<string, FeatureTarget>()
  for (const t of Object.values(KIND_TARGETS)) byName.set(t.featureDefinition, t)
  for (const r of KEYWORD_TARGETS) {
    byName.set(r.default.featureDefinition, r.default)
    for (const t of Object.values(r.byPoleCount)) byName.set(t.featureDefinition, t)
  }
  const out: Partial<Record<ContactKind, FeatureTarget>> = {}
  for (const [k, name] of Object.entries(PIN_KIND_NAMES) as Array<[ContactKind, string]>) {
    const t = byName.get(name)
    if (t) out[k] = t
  }
  return out
})()

/**
 * 推断功能定义。
 *
 * 顺序：FnKind 直表（非 Generic）→ **连接点代号语义** → 名称关键词 → 放弃。
 *
 * 代号优先于关键词的原因：西门子 238 条功能模板全落 `Generic`，
 * 名称只写「辅助触点(AS)，1NO+1NC」，关键词会把 NO 与 NC 两组
 * 都判成「常开触点,辅助触点」。代号 `13 14` / `21 22` 才是判据。
 */
export function inferFeature(ctx: InferContext): InferResult {
  const kind = ctx.kind ?? ''
  if (kind && kind !== 'Generic' && FN_KIND_TARGETS[kind]) {
    const target = FN_KIND_TARGETS[kind]
    return { target, via: 'kind', approximate: target.approximate === true }
  }
  if (ctx.pins?.length) {
    const sem = pinSemantics(ctx.pins)
    const t = sem ? PIN_TARGETS[sem.kind] : undefined
    if (t) return { target: t, via: 'pin', approximate: t.approximate === true }
  }
  const text = ctx.text.toLowerCase()
  for (const rule of KEYWORD_RULES) {
    if (!rule.keywords.some((k) => text.includes(k.toLowerCase()))) continue
    const target = rule.byPoleCount?.[ctx.poleCount] ?? rule.default
    return { target, via: 'keyword', approximate: target.approximate === true }
  }
  return { target: null, via: 'none', approximate: false }
}

/**
 * 由连接点代号推极数。
 *
 * EPLAN 断路器代号形如 `1,2`（1P）、`1,2,3,4`（2P）、`1..6`（3P）、`1..8`（4P）；
 * `N` / `N.` 为中性线，不计入极数但 1P+N 归 1P。
 */
export function poleCountFromPins(pins: string[]): number {
  const numeric = pins.filter((p) => /^\d+$/.test(p.trim()))
  if (numeric.length >= 2) return Math.max(1, Math.min(4, Math.floor(numeric.length / 2)))
  const hasN = pins.some((p) => /^N\.?$/i.test(p.trim()))
  return hasN ? 1 : Math.max(1, Math.min(4, pins.length))
}

/**
 * 离线校验：确认 target 的名称在给定功能树快照中唯一。
 * 供测试与 CI 使用，运行时不调用（导入器自己会校验）。
 */
export function isNameUnique(name: string, allNames: string[]): boolean {
  return allNames.filter((n) => n === name).length === 1
}