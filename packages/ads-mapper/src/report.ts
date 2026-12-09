/**
 * 转换报告（converter report）+ ADS 扩展备注。
 *
 * ## 为什么需要它
 *
 * 走宏路径时，平台 `QHe` 用 `Kk(macroVariants)` 的结果**完全覆盖**
 * `otherAttributes.features`。`Kk`@121264 只输出 18 个字段，因此下列信息
 * **必然在导入后消失**（离线逐字确证，不是猜测）：
 *
 * | 丢失项 | 原因 |
 * |--------|------|
 * | `isMainFunction` | `Kk` 不输出该字段（主功能靠图元排序表达） |
 * | `featureDesc` | `Kk` 硬写 `""` |
 * | `featureSafety` (4015) | 只有无宏路径 `ZHe` 才补 |
 * | `intrinsicallySafety` (4008) | 同上 |
 * | `terminalLevel` (3107) | `YHe` camelCase→码映射只在 `ZHe` 尾部执行 |
 * | `channelCode` (3308) | 同上 |
 * | `cableColor` (3205) | 同上 |
 * | `cabDiameter` (3206) | 同上 |
 * | `cabUnit` (3207) | 同上 |
 * | `shieldedFrom` / `potentialType` | ADS 侧**无任何映射**，两条路径都丢 |
 * | `linkPointIndex` 分隔符 | `fHe` 用 `join("¶")`，空格变 `¶`（平台修正，非损失） |
 *
 * 用户裁决：**这些 meta 收进转换报告，并尽可能保留在扩展备注里**。
 *
 * ## 扩展备注为什么能活到服务器（全链逐字确证）
 *
 * ```
 * PHe(otherAttributes)  // 只改 attributes 内 17 个键（wHe 6101–6118）+ 6104 补算
 * zHe(e,t) = {...n, attributes:{...r,...t}}       // 顶层其余键原样保留
 * QHe(e,t,n) = {...r, features:t}                 // 只换 features
 * bvt(...)                                        // 只动 features 内 featureId/symbolId
 * Fvt: de = {...qo(q,[...排除清单...]), otherAttributes:Q}
 * O_e → POST /pdm/api/material/create-material
 * ```
 * ⇒ `otherAttributes` **顶层自定义键**不在任何排除清单里，可存活。
 * 故本模块用 `edzImport` 一个顶层键承载全部保留信息。
 *
 * ## 报告范式（参考 OpenECraft `report.rs`，只读 baseline）
 *
 * OpenECraft 把「得到了什么」（`Item` / facts）与「读不到什么」
 * （`Problem` / problems）分开，缺失误化显示，有问题的部件排前。
 * 本模块沿用该分离：`PartReport{facts, losses, notes}`。
 *
 * **与 diagnostics 的分工**：diagnostics 面向 UI 即时告警（已有渲染），
 * report 面向可下载的结构化审计（逐部件、可 diff、可回归断言）。
 */

import type { AdsMaterialFeatureItem } from './types/ads.js'
import type { MacroNote, MacroPlan } from './macro-map.js'

/** 扩展备注在 otherAttributes 里的顶层键 */
export const EXTENSION_KEY = 'edzImport'

/** 扩展备注 schema 版本（便于后续演进） */
export const EXTENSION_VERSION = 1

/* ------------------------------------------------------------------ *
 * ADS 侧已知损失（静态清单，供报告与文档共用）
 * ------------------------------------------------------------------ */

export interface AdsLossSpec {
  /** 功能行字段名（camelCase） */
  field: string
  /** 平台属性码（无映射时为 null） */
  code: string | null
  /** 'macro-only' 仅宏路径丢；'both' 两条路径都丢 */
  scope: 'macro-only' | 'both'
  reason: string
}

/**
 * 宏路径必然丢失的功能行字段。
 * `both` 表示 ADS 侧根本没有映射，与是否产宏无关。
 */
export const MACRO_FEATURE_LOSSES: readonly AdsLossSpec[] = [
  { field: 'isMainFunction', code: '4004', scope: 'macro-only', reason: 'Kk 不输出；主功能改由图元排序表达' },
  { field: 'featureDesc', code: '4003', scope: 'macro-only', reason: 'Kk 硬写空串' },
  { field: 'featureSafety', code: '4015', scope: 'macro-only', reason: '仅 ZHe（无宏路径）补 4015' },
  { field: 'intrinsicallySafety', code: '4008', scope: 'macro-only', reason: '仅 ZHe 补 4008' },
  { field: 'terminalLevel', code: '3107', scope: 'macro-only', reason: 'YHe camelCase→码映射仅在 ZHe 尾部' },
  { field: 'channelCode', code: '3308', scope: 'macro-only', reason: '同上' },
  { field: 'cableColor', code: '3205', scope: 'macro-only', reason: '同上' },
  { field: 'cabDiameter', code: '3206', scope: 'macro-only', reason: '同上' },
  { field: 'cabUnit', code: '3207', scope: 'macro-only', reason: '同上' },
  { field: 'plugLocationAuto', code: '3316', scope: 'macro-only', reason: 'Kk 从 attributeRecord 取，功能行上的值不生效' },
  { field: 'shieldedFrom', code: null, scope: 'both', reason: 'ADS 无映射' },
  { field: 'potentialType', code: null, scope: 'both', reason: 'ADS 无映射' },
]

/** 走宏时会被丢弃的字段名集合 */
const MACRO_LOST_FIELDS = new Set(
  MACRO_FEATURE_LOSSES.filter((l) => l.scope === 'macro-only').map((l) => l.field),
)

/* ------------------------------------------------------------------ *
 * 扩展备注结构
 * ------------------------------------------------------------------ */

export interface EdzImportFeatureRemark {
  /** 原功能行序号（1 起） */
  id: number
  /** EDZ 侧原功能定义名（极数细化前） */
  featureDefinition?: string
  /** EDZ 原连接点代号（空格分隔，非平台 ¶） */
  linkPointIndex?: string
  linkPointDesc?: string
  /** 宏路径丢失的字段原值 */
  lost?: Record<string, unknown>
  /** 宏内实际使用的系统符号 */
  macroSymbol?: { name: string; library: string; variant: string }
  /** 宏内实际生效的连接点代号；null 表示用系统默认 */
  macroPins?: string[] | null
}

export interface EdzImportExtension {
  version: number
  /** 产出该包的工具标识 */
  producer: string
  /** 是否走宏路径 */
  macro: boolean
  /** 未产宏的原因码（macro=false 时） */
  macroBlockers?: string[]
  /** 功能行原始 meta（逐行） */
  features?: EdzImportFeatureRemark[]
  /** 名称覆盖厂商模板的记录（裁决 4） */
  overrides?: Array<{ field: string; from: unknown; to: unknown; reason: string }>
  /** 其它需要保留的说明 */
  notes?: Array<{ code: string; message: string }>
}

/**
 * 从功能行提取「走宏会丢」的字段原值。
 * 只收非空值，避免备注膨胀。
 */
export function extractLostFields(row: AdsMaterialFeatureItem): Record<string, unknown> {
  const lost: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (!MACRO_LOST_FIELDS.has(k)) continue
    if (v == null || v === '') continue
    // `isMainFunction: false` 不是信息损失 —— 平台默认就是非主功能。
    // 只有 true（明示主功能）丢失才值得记，否则每个非主行都产一条噪声。
    if (k === 'isMainFunction' && v === false) continue
    lost[k] = v
  }
  return lost
}

export interface BuildExtensionInput {
  producer?: string
  featureRows: readonly AdsMaterialFeatureItem[]
  plan: MacroPlan
  /** 名称覆盖记录（裁决 4） */
  overrides?: EdzImportExtension['overrides']
  /** 额外说明 */
  notes?: MacroNote[]
}

/**
 * 构造扩展备注。
 *
 * 无论是否产宏都产出 —— 不产宏时也要记原因，便于用户判断为何没有宏。
 * `features[].lost` 只在**产宏**时填充（不产宏这些字段会正常导入，无需备注）。
 */
export function buildExtension(input: BuildExtensionInput): EdzImportExtension {
  const { featureRows, plan } = input
  const ext: EdzImportExtension = {
    version: EXTENSION_VERSION,
    producer: input.producer ?? 'openecraft-edz→ads',
    macro: plan.eligible,
  }
  if (!plan.eligible) {
    ext.macroBlockers = plan.blockers.map((b) => b.code)
  }

  const remarks: EdzImportFeatureRemark[] = featureRows.map((row, i) => {
    const r: EdzImportFeatureRemark = { id: Number(row.id ?? i + 1) }
    if (row.featureDefinition) r.featureDefinition = String(row.featureDefinition)
    if (row.linkPointIndex) r.linkPointIndex = String(row.linkPointIndex)
    if (row.linkPointDesc) r.linkPointDesc = String(row.linkPointDesc)
    if (plan.eligible) {
      const lost = extractLostFields(row)
      if (Object.keys(lost).length) r.lost = lost
      // plan.rows 已把主功能移到首位，按原 id 对齐而非下标
      const p = plan.rows.find(
        (x) => x.originalDefinition === String(row.featureDefinition ?? '') &&
          x.sourcePins.join(' ') === String(row.linkPointIndex ?? ''),
      ) ?? plan.rows[i]
      if (p) {
        r.macroSymbol = {
          name: p.symbol.symbolName,
          library: p.symbol.symbolLibraryName,
          variant: p.symbol.variant,
        }
        r.macroPins = p.pins
      }
    }
    return r
  })
  if (remarks.length) ext.features = remarks
  if (input.overrides?.length) ext.overrides = input.overrides
  const notes = [...(input.notes ?? []), ...plan.blockers, ...plan.rows.flatMap((r) => r.notes)]
  if (notes.length) {
    ext.notes = notes.map((n) => ({ code: n.code, message: n.message }))
  }
  return ext
}

/* ------------------------------------------------------------------ *
 * 报告结构（facts / losses / notes 分离）
 * ------------------------------------------------------------------ */

/** 得到了什么 */
export interface PartFacts {
  macro: boolean
  macroRowCount: number
  symbolCount: number
  layoutCount: number
  pictureCount: number
  featureRowCount: number
  /** 宏内使用的系统符号名（去重） */
  macroSymbols: string[]
}

/** 丢了什么 */
export interface PartLoss {
  /** 'feature-field' 功能行字段；'resource' 整类资源；'geometry' 几何 */
  kind: 'feature-field' | 'resource' | 'geometry' | 'pin'
  field?: string
  code?: string | null
  message: string
  /** 原值（可回溯） */
  value?: unknown
}

export interface PartReport {
  materialNo: string
  name?: string
  facts: PartFacts
  losses: PartLoss[]
  notes: MacroNote[]
}

export interface ConvertReport {
  version: number
  producer: string
  generatedAt: string
  /** 汇总计数 */
  summary: {
    parts: number
    withMacro: number
    withoutMacro: number
    featureRows: number
    /** 按 code 聚合的问题数 */
    issuesByCode: Record<string, number>
  }
  /** ADS 侧已知缺陷（静态，供用户阅读） */
  adsCaveats: readonly AdsLossSpec[]
  /** 逐部件；有问题的排前（OpenECraft 范式） */
  parts: PartReport[]
}

export interface BuildReportInput {
  producer?: string
  parts: PartReport[]
}

export function buildReport(input: BuildReportInput): ConvertReport {
  const issuesByCode: Record<string, number> = {}
  let featureRows = 0
  let withMacro = 0
  for (const p of input.parts) {
    if (p.facts.macro) withMacro++
    featureRows += p.facts.featureRowCount
    for (const n of p.notes) issuesByCode[n.code] = (issuesByCode[n.code] ?? 0) + 1
    for (const l of p.losses) {
      const code = `LOSS_${l.kind.toUpperCase()}`
      issuesByCode[code] = (issuesByCode[code] ?? 0) + 1
    }
  }
  // 有问题的排前，其余按部件号
  const parts = [...input.parts].sort((a, b) => {
    const wa = a.losses.length + a.notes.length
    const wb = b.losses.length + b.notes.length
    if (wa !== wb) return wb - wa
    return a.materialNo.localeCompare(b.materialNo)
  })
  return {
    version: 1,
    producer: input.producer ?? 'openecraft-edz→ads',
    generatedAt: new Date().toISOString(),
    summary: {
      parts: input.parts.length,
      withMacro,
      withoutMacro: input.parts.length - withMacro,
      featureRows,
      issuesByCode,
    },
    adsCaveats: MACRO_FEATURE_LOSSES,
    parts,
  }
}

/**
 * 报告 → 可读文本（供 UI / CLI）。
 * 只列有问题的部件与汇总，避免几百行噪声。
 */
export function reportToText(report: ConvertReport, maxParts = 20): string {
  const L: string[] = []
  const s = report.summary
  L.push(`转换报告  ${report.producer}  ${report.generatedAt}`)
  L.push(`部件 ${s.parts}｜有宏 ${s.withMacro}｜无宏 ${s.withoutMacro}｜功能行 ${s.featureRows}`)
  const issues = Object.entries(s.issuesByCode).sort((a, b) => b[1] - a[1])
  if (issues.length) {
    L.push('')
    L.push('问题汇总：')
    for (const [code, n] of issues) L.push(`  ${code}  ×${n}`)
  }
  const flagged = report.parts.filter((p) => p.losses.length || p.notes.length)
  if (flagged.length) {
    L.push('')
    L.push(`需关注的部件（${flagged.length}，列前 ${Math.min(maxParts, flagged.length)}）：`)
    for (const p of flagged.slice(0, maxParts)) {
      L.push(`  ${p.materialNo}${p.name ? ' — ' + p.name : ''}`)
      for (const n of p.notes) L.push(`    [${n.code}] ${n.message}`)
      for (const l of p.losses) L.push(`    [丢失·${l.kind}] ${l.message}`)
    }
  }
  L.push('')
  L.push('ADS 侧已知损失（宏路径）：')
  for (const c of report.adsCaveats) {
    L.push(`  ${c.field}${c.code ? '(' + c.code + ')' : ''} — ${c.reason}${c.scope === 'both' ? '［两条路径都丢］' : ''}`)
  }
  return L.join('\n')
}