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

import type { emaConnections } from './ema-connections.js'
import type { EplanSource, EplanVariant, PackageMetadata } from './types/intermediate.js'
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

// The ADS 1.0 symbol alone cannot distinguish these roles. Raw designations
// keep a missing second value distinct from an explicitly empty second slot.
export type EdzFunctionMeaning = {
  code: string
  multiline: { variantId: number; object: string }
} & (
  | { kind: 'devicePoint'; role: 'PE' | 'N' | 'SH'; connectionCount: 2
      designations: [string] | [string, string | null] }
  | { kind: 'voltageSource'; connectionCount: 'variable'; designations: [] }
  | { kind: 'deviceBox'; connectionCount: 'variable'; designations: [] }
  | { kind: 'variableDevicePoint'; connectionCount: 2 | 4; designations: string[] }
  | { kind: 'plcPower'; declaredRole: 'PE'; signal: 'FE'; reviewRequired: true }
)

export type EdzFunctionDetail = EdzFunctionMeaning & { rowId: number; templateIndex: number
  /** Local to the sourced multi-line variant. A folded contact also requires both library pins. */
  geometry?: { graphId: string; symbolRefKey?: string; variant?: string; pins?: number[] }
}

export interface EdzImportExtension {
  /** Qualified source meanings keyed to the existing material-local row and XML index. */
  functionDetails?: EdzFunctionDetail[]
  supplyPairs?: { plug: string; variantId: number; selectedMode?: 'AC' | 'DC'
    points: { rowId: number; templateIndex: number; object: string; ac: string; dc: string }[] }[]
  /** Original part and variant scopes and manifest evidence. */
  eplanSource?: EplanSource
  /** Supplemental image documents. The main photo keeps its own pictureRefKey. */
  documentPictures?: { number: string; refKey: string }[]
  /** Link the ADS row to its exact XML qualifiers, including repeated targets. */
  accessoryRows?: { clientId: string; scope: 'part' | 'variant'; sourceIndex: number; resolved: boolean; targetRefKey?: string }[]
  /** Quantity stays textual. Scope and index select the original component_positions entry. */
  componentRows?: {
    clientId: string; scope?: 'part' | 'variant'; sourceIndex?: number
    resolved: boolean; targetRefKey?: string; partNumber: string; variant?: string; quantity?: string
  }[]
  sourceViews?: Array<NonNullable<EplanVariant['ema_view']> & {
    path?: string; functionType: number; variantId: EplanVariant['variant_id']
  }>
  standaloneEma?: { syntheticPartNumber: true; macroName: string; version?: string; pxfVersion?: string }
  windowMacroRefKey?: string
  emaConnections?: ReturnType<typeof emaConnections>
  approximateRowIds?: number[]
  describedRowIds?: number[]
  signalConflictRowIds?: number[]
  /** Zero-based source indices and material-local ADS feature ids. */
  templateRows?: { templateIndex: number; rowId: number }[]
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
  /** 当前变体使用的源模板数，变体未声明时取父级。 */
  plcBoxCount?: number
  plcNativeBoxCount?: number
  plcAddressCount?: number
  plcAdaptedBaseCount?: number
  plcNativeAddressCount?: number
  plcChannelCount?: number
  plcAddressConflictCount?: number
  plcViewCount?: number
  plcPinCount?: number
  plcMappedRowCount?: number
  plcNetworkPinCount?: number
  plcHiddenPinCount?: number
  sourceAttributeCount?: number
  mappedTemplateCount?: number
  schematicViewCount?: number
  source3DViewCount?: number
  decodedPinCount?: number
  multilinePrimCount?: number
  renderedPrimCount?: number
  graphicOnlyCount?: number
  pinlessGroupCount?: number
  pinlessSymbolCount?: number
  placedSymbolCount?: number
  sourceTemplateCount?: number
  parsedTemplateCount?: number
  deviceBoxTemplateCount?: number
  nativeDeviceBoxCount?: number
  nativeDeviceBoxViewCount?: number
  noteFieldCount?: number
  seriesFromNoteCount?: number
  specificationValueCount?: number
  variantValueCount?: number
  accessoryPositionCount?: number
  externalAccessoryCount?: number
  componentCount?: number
  componentQuantityCount?: number
  unresolvedComponentCount?: number
  nestedPropertyCount?: number
  propertyLabelCount?: number
  descriptionEntryCount?: number
  originalPicture?: boolean
  sourcePreserved?: boolean
  macro: boolean
  macroRowCount: number
  windowMacroVariantCount?: number
  approximateRowCount?: number
  describedRowCount?: number
  signalConflictRowCount?: number
  emaDescriptionCount?: number
  recoveredReferenceCount?: number
  unresolvedReferenceCount?: number
  unnamedAnchorCount?: number
  candidateSegmentCount?: number
  candidateRouteCount?: number
  untracedSegmentCount?: number
  routePinRowCount?: number
  blockedSegmentCount?: number
  addressedTransferCount?: number
  logicRowCount?: number
  dualPointCount?: number
  foldedPointCount?: number
  nativeJunctionCount?: number
  sharedSegmentCount?: number
  wireIssues?: string[]
  nativeWireCount?: number
  windowPinCount?: number
  uniqueWindowRowCount?: number
  peGroupMatchCount?: number
  junctionCount?: number
  groupedPortCount?: number
  bridgeCount?: number
  markerCount?: number
  transferCount?: number
  symbolCount: number
  layoutCount: number
  layoutVariantCount?: number
  referenceLayoutCount?: number
  pictureCount: number
  documentPictureVariantCount?: number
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
    archive?: PackageMetadata['archive']
    parts: number
    withMacro: number
    withoutMacro: number
    coverage?: ReturnType<typeof summarizeCoverage>
    standaloneWindowMacros?: number
    candidateSegments?: number
    candidateRoutes?: number
    untracedSegments?: number
    routePinsWithUniqueRow?: number
    blockedSegments?: number
    addressedTransfers?: number
    logicRows?: number
    dualPoints?: number
    foldedPoints?: number
    sharedSegments?: number
    nativeJunctions?: number
    nativeWires?: number
    windowPins?: number
    windowPinsWithUniqueRow?: number
    peGroupMatches?: number
    recoveredReferences?: number
    unresolvedReferences?: number
    unnamedAnchors?: number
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
  archive?: PackageMetadata['archive']
  producer?: string
  parts: PartReport[]
}

// Keep denominators separate. A repeated part view counts per material.
// Primitive coverage measures the multiline symbol output only. Windows
// may replace several primitives with one device and must not be added.
function summarizeCoverage(parts: PartReport[]) {
  const counts = {
    sourceAttributes: 0, preservedAttributes: 0, sourceTemplates: 0, parsedTemplates: 0,
    deviceBoxTemplates: 0, nativeDeviceBoxes: 0, nativeDeviceBoxViews: 0,
    noteFields: 0, seriesFromNotes: 0, specificationValues: 0, variantValues: 0,
    components: 0, componentQuantities: 0, unresolvedComponents: 0,
    nestedProperties: 0, propertyLabels: 0, descriptionEntries: 0,
    accessoryPositions: 0, externalAccessories: 0, originalPictures: 0, declaredPictures: 0,
    mappedTemplates: 0, approximateTemplates: 0, describedTemplates: 0, signalConflicts: 0,
    schematicViews: 0, windowViews: 0, graphicOnlyViews: 0, pinlessSymbols: 0, placedSymbols: 0,
    pinlessGroups: 0, documentPictureVariants: 0,
    multilinePrimitives: 0, renderedPrimitives: 0, decodedPins: 0, windowPins: 0,
    source3DViews: 0, layouts: 0, layoutVariants: 0, referenceLayouts: 0, pictures: 0,
    plcBoxes: 0,
    plcNativeBoxes: 0,
    plcAddresses: 0, plcNativeAddresses: 0, plcAdaptedBases: 0,
    plcChannels: 0,
    plcAddressConflicts: 0,
    plcViews: 0, plcPins: 0, plcPinsWithUniqueRow: 0, plcNetworkPins: 0, plcHiddenPins: 0,
  }
  for (const { facts: f } of parts) {
    counts.sourceAttributes += f.sourceAttributeCount ?? 0
    counts.deviceBoxTemplates += f.deviceBoxTemplateCount ?? 0
    counts.nativeDeviceBoxes += f.nativeDeviceBoxCount ?? 0
    counts.nativeDeviceBoxViews += f.nativeDeviceBoxViewCount ?? 0
    counts.noteFields += f.noteFieldCount ?? 0
    counts.seriesFromNotes += f.seriesFromNoteCount ?? 0
    counts.specificationValues += f.specificationValueCount ?? 0
    counts.variantValues += f.variantValueCount ?? 0
    counts.accessoryPositions += f.accessoryPositionCount ?? 0
    counts.externalAccessories += f.externalAccessoryCount ?? 0
    counts.components += f.componentCount ?? 0
    counts.componentQuantities += f.componentQuantityCount ?? 0
    counts.unresolvedComponents += f.unresolvedComponentCount ?? 0
    counts.nestedProperties += f.nestedPropertyCount ?? 0
    counts.propertyLabels += f.propertyLabelCount ?? 0
    counts.descriptionEntries += f.descriptionEntryCount ?? 0
    if (f.originalPicture != null) counts.declaredPictures++
    if (f.originalPicture) counts.originalPictures++
    if (f.sourcePreserved) counts.preservedAttributes += f.sourceAttributeCount ?? 0
    if (f.sourceTemplateCount) {
      counts.sourceTemplates += f.sourceTemplateCount
      counts.parsedTemplates += f.parsedTemplateCount ?? 0
      counts.mappedTemplates += f.mappedTemplateCount ?? 0
      counts.approximateTemplates += f.approximateRowCount ?? 0
      counts.describedTemplates += f.describedRowCount ?? 0
      counts.signalConflicts += f.signalConflictRowCount ?? 0
    }
    counts.schematicViews += f.schematicViewCount ?? 0
    counts.windowViews += f.windowMacroVariantCount ?? 0
    counts.graphicOnlyViews += f.graphicOnlyCount ?? 0
    counts.pinlessGroups += f.pinlessGroupCount ?? 0
    counts.documentPictureVariants += f.documentPictureVariantCount ?? 0
    counts.pinlessSymbols += f.pinlessSymbolCount ?? 0
    counts.placedSymbols += f.placedSymbolCount ?? 0
    counts.multilinePrimitives += f.multilinePrimCount ?? 0
    counts.renderedPrimitives += f.renderedPrimCount ?? 0
    counts.decodedPins += f.decodedPinCount ?? 0
    counts.windowPins += f.windowPinCount ?? 0
    counts.plcBoxes += f.plcBoxCount ?? 0
    counts.plcNativeBoxes += f.plcNativeBoxCount ?? 0
    counts.plcNativeAddresses += f.plcNativeAddressCount ?? 0
    counts.plcAdaptedBases += f.plcAdaptedBaseCount ?? 0
    counts.plcAddresses += f.plcAddressCount ?? 0
    counts.plcChannels += f.plcChannelCount ?? 0
    counts.plcAddressConflicts += f.plcAddressConflictCount ?? 0
    counts.plcViews += f.plcViewCount ?? 0
    counts.plcPins += f.plcPinCount ?? 0
    counts.plcPinsWithUniqueRow += f.plcMappedRowCount ?? 0
    counts.plcNetworkPins += f.plcNetworkPinCount ?? 0
    counts.plcHiddenPins += f.plcHiddenPinCount ?? 0
    counts.source3DViews += f.source3DViewCount ?? 0
    counts.layouts += f.layoutCount
    counts.layoutVariants += f.layoutVariantCount ?? f.layoutCount
    counts.referenceLayouts += f.referenceLayoutCount ?? 0
    counts.pictures += f.pictureCount
  }
  return counts
}

export function coverageLines(summary: ConvertReport['summary']): string[] {
  const c = summary.coverage
  if (!c) return []
  const ratio = (n: number, total: number) => total ? `${n}/${total}（${(100 * n / total).toFixed(1)}%）` : '—'
  return [
    `原始属性留存 ${ratio(c.preservedAttributes, c.sourceAttributes)}｜功能模板解析 ${ratio(c.parsedTemplates, c.sourceTemplates)}`,
    ...(c.noteFields || c.variantValues ? [`变体规格 ${c.variantValues} 项｜备注共 ${c.noteFields} 项｜写入系列 ${c.seriesFromNotes} 项｜写入规格文本 ${c.specificationValues} 项`] : []),
    ...(c.declaredPictures ? [`清单原图 ${ratio(c.originalPictures, c.declaredPictures)}`] : []),
    ...(c.accessoryPositions ? [`保留附件引用 ${c.accessoryPositions} 条｜其中无唯一包内目标 ${c.externalAccessories} 条`] : []),
    ...(c.components ? [`子件引用 ${c.components} 条｜明确数量 ${c.componentQuantities} 条｜无唯一包内目标 ${c.unresolvedComponents} 条`] : []),
    ...(c.nestedProperties ? [`嵌套属性写入规格 ${ratio(c.propertyLabels, c.nestedProperties)}`] : []),
    ...(c.descriptionEntries ? [`解析描述和备注语言条目 ${c.descriptionEntries} 条（含中性文本）`] : []),
    ...(c.deviceBoxTemplates ? [`主视图原生设备盒 ${c.nativeDeviceBoxes}/${c.deviceBoxTemplates}｜含原生设备盒的视图 ${c.nativeDeviceBoxViews} 个（不新增端子）`] : []),
    `模板映射到功能行 ${ratio(c.mappedTemplates, c.sourceTemplates)}，其中近似 ${c.approximateTemplates} 行，符号加说明 ${c.describedTemplates} 行，功能与信号冲突 ${c.signalConflicts} 行`,
    `多线符号图元绘制 ${ratio(c.renderedPrimitives, c.multilinePrimitives)}｜窗口宏视图 ${ratio(c.windowViews, c.schematicViews)}，其中无系统符号 ${c.graphicOnlyViews} 个`,
    `补充放置系统符号 ${c.placedSymbols} 个｜无端子视图关联独立符号 ${c.pinlessSymbols} 个`,
    `无端子视图原生编组 ${c.pinlessGroups} 个｜主图资源内的附图变体 ${c.documentPictureVariants} 个`,
    `窗口宏端点 / 已解码原理图端点 ${ratio(c.windowPins, c.decodedPins)}｜布局 ${c.layouts} 个资源 / ${c.layoutVariants} 个变体（含非安装参考图 ${c.referenceLayouts}）｜主图 ${c.pictures}｜源 3D 视图 ${c.source3DViews}`,
    ...(c.plcViews ? [`PLC 原生盒子 ${c.plcNativeBoxes}/${c.plcBoxes}｜转为 DCP 的端点 ${c.plcAdaptedBases}｜带通道号的端点 ${c.plcChannels}｜原生属性 / 已写入地址 ${c.plcNativeAddresses}/${c.plcAddresses}｜地址冲突 ${c.plcAddressConflicts}`] : []),
    ...(c.plcViews ? [`PLC 窗口视图 ${c.plcViews}｜可见端点 ${c.plcPins}｜唯一匹配功能行 ${c.plcPinsWithUniqueRow}｜网络端点近似 ${c.plcNetworkPins}｜隐藏端点 ${c.plcHiddenPins}`] : []),
  ]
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
      ...(input.archive && { archive: input.archive }),
      coverage: summarizeCoverage(input.parts),
      parts: input.parts.length,
      withMacro,
      withoutMacro: input.parts.length - withMacro,
      candidateSegments: input.parts.reduce((n, p) => n + (p.facts.candidateSegmentCount ?? 0), 0),
      candidateRoutes: input.parts.reduce((n, p) => n + (p.facts.candidateRouteCount ?? 0), 0),
      untracedSegments: input.parts.reduce((n, p) => n + (p.facts.untracedSegmentCount ?? 0), 0),
      routePinsWithUniqueRow: input.parts.reduce((n, p) => n + (p.facts.routePinRowCount ?? 0), 0),
      blockedSegments: input.parts.reduce((n, p) => n + (p.facts.blockedSegmentCount ?? 0), 0),
      addressedTransfers: input.parts.reduce((n, p) => n + (p.facts.addressedTransferCount ?? 0), 0),
      logicRows: input.parts.reduce((n, p) => n + (p.facts.logicRowCount ?? 0), 0),
      dualPoints: input.parts.reduce((n, p) => n + (p.facts.dualPointCount ?? 0), 0),
      foldedPoints: input.parts.reduce((n, p) => n + (p.facts.foldedPointCount ?? 0), 0),
      sharedSegments: input.parts.reduce((n, p) => n + (p.facts.sharedSegmentCount ?? 0), 0),
      nativeJunctions: input.parts.reduce((n, p) => n + (p.facts.nativeJunctionCount ?? 0), 0),
      nativeWires: input.parts.reduce((n, p) => n + (p.facts.nativeWireCount ?? 0), 0),
      windowPins: input.parts.reduce((n, p) => n + (p.facts.windowPinCount ?? 0), 0),
      windowPinsWithUniqueRow: input.parts.reduce((n, p) => n + (p.facts.uniqueWindowRowCount ?? 0), 0),
      peGroupMatches: input.parts.reduce((n, p) => n + (p.facts.peGroupMatchCount ?? 0), 0),
      recoveredReferences: input.parts.reduce((n, p) => n + (p.facts.recoveredReferenceCount ?? 0), 0),
      unresolvedReferences: input.parts.reduce((n, p) => n + (p.facts.unresolvedReferenceCount ?? 0), 0),
      unnamedAnchors: input.parts.reduce((n, p) => n + (p.facts.unnamedAnchorCount ?? 0), 0),
      standaloneWindowMacros: input.parts.filter(p => p.facts.windowMacroVariantCount && !p.facts.macro).length,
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
  const windows = s.standaloneWindowMacros ?? 0
  L.push(`部件 ${s.parts}｜材料有宏 ${s.withMacro}｜材料无宏 ${s.withoutMacro}｜独立窗口宏 ${windows}｜功能行 ${s.featureRows}`)
  L.push(...coverageLines(s))
  if (s.recoveredReferences || s.unresolvedReferences) {
    L.push(`符号库引用已定位 ${s.recoveredReferences ?? 0}｜待解析 ${s.unresolvedReferences ?? 0}｜无代号端点 ${s.unnamedAnchors ?? 0}`)
  }
  if (s.dualPoints || s.foldedPoints) {
    L.push(`DCP2 ${s.dualPoints ?? 0}｜按断点折叠为 DCP ${s.foldedPoints ?? 0}｜实验性导线 ${s.nativeWires ?? 0}｜ADS 转向节点 ${s.nativeJunctions ?? 0}`)
  }
  if (s.windowPins) {
    L.push(`窗口宏端点 ${s.windowPins}｜唯一匹配材料行 ${s.windowPinsWithUniqueRow ?? 0}`)
    if (s.peGroupMatches) L.push(`其中 ${s.peGroupMatches} 个 PE 端点按连续模板位置和多个视图中的三相端子组匹配`)
  }
  if (s.logicRows || s.addressedTransfers || s.candidateSegments || s.blockedSegments) {
    L.push(`端子逻辑行 ${s.logicRows ?? 0}｜已定位传递记录 ${s.addressedTransfers ?? 0}｜候选连接段 ${s.candidateSegments ?? 0}｜断点阻止 ${s.blockedSegments ?? 0}${s.nativeWires ? '' : '（未生成导线）'}`)
  }
  if (s.candidateRoutes || s.untracedSegments) {
    L.push(`候选路径 ${s.candidateRoutes ?? 0}｜匹配材料行的路径端点 ${s.routePinsWithUniqueRow ?? 0}｜共用段 ${s.sharedSegments ?? 0}｜未成路径的候选段 ${s.untracedSegments ?? 0}`)
  }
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
