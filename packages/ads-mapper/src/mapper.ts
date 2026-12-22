/**
 * 中间模型（OpenECraft EDZ 解析结果）→ ADS 包。
 *
 * ## 设计要点（全部来自导入器取证，不是猜测）
 *
 * 1. **坐标全程 mm**。导入器 `iX`/`aX`/`Vde` 原生接受 EA 精简图元
 *    （`{id,type,svg:"<line x1=…/>"}`）并自动 ×5 换算 px。
 *    mapper 不做任何 px 换算，避免双重缩放。
 * 2. **refKey 确定性**。材料 `mat::{materialNo}`（平台 `d6("mat", materialNo||id)`，
 *    无随机段）；资源末段为包内序号（落库层用 `Number(refKey.split("::").at(-1))`）。
 * 3. **系列只嵌套在 `brands[].series`**（`sKe` 会把根下平铺 series 合并进品牌）。
 * 4. **表达类型决定落点**：`'1'`→symbols、`'10'`→layouts、`'11'`→pictures。
 *    同一资源内不可混表达类型（`LHe` 只允许 10/11 互补拆分）。
 * 5. **功能定义名必须全树唯一**（`qHe` 对不存在/重名直接 throw）。
 *    映射表由实测功能树生成，见 `feature-map.ts`。
 * 6. **otherAttributes.attributes 用 camelCase**（`PHe` 按 `wHe` 映射为属性码）。
 * 7. **功能行不写 featureId/symbolId/symbolLibraryId**（schema 明令）。
 * 8. **材料无宏时 features 才生效**；有宏则 `QHe` 用 `Kk` 从宏变体完全覆盖。
 *    Phase 1 不产宏（EPLAN 窗口宏 → ADS 宏需 O5/O144 定义解析，留待后续），
 *    故 features 必须精确。
 *
 * ## 资源产出策略（Phase 1）
 *
 * | 中间模型来源 | ADS 落点 | representationType |
 * |--------------|----------|--------------------|
 * | `thumbnail_asset_id` / `image_asset_ids` 首个位图 | `pictures` | `11` |
 * | `variants[function_type=6]`（安装面）拟合到物理尺寸 | `layouts` | `10` |
 * | `model_2d`（若有） | `layouts` | `10` |
 * | `variants[function_type=1]`（多线） | `symbols` | `1` |
 *
 * ft2/4（单线/总览）与 ft10（3D）不产 ADS 符号资源：
 * 前者 ADS 无对应表达类型，后者 `ema.rs` 不 walk 图元（prims 恒 0）。
 */

import type {
  Asset,
  Attribute,
  Brand,
  Category,
  Diagnostic,
  EplanVariant,
  Feature,
  IntermediatePackage,
  Part,
  Series,
  XmlRecord,
} from './types/intermediate.js'
import type {
  AdsBrand,
  AdsFeature,
  AdsLayout,
  AdsMaterial,
  AdsMaterialAttributes,
  AdsMaterialFeatureItem,
  AdsMaterialOtherAttributes,
  AdsPackage,
  AdsPictureVariant,
  AdsResources,
  AdsSeries,
  AdsSymbol,
  AdsTreeNode,
} from './types/ads.js'
import { ADS_FORMAT, ADS_CURRENT_VERSION, ADS_MATERIAL_SOURCE_ID } from './types/ads.js'
import {
  SeqAllocator,
  brandKey,
  extOfMime,
  featureKey,
  macroKey,
  materialKey,
  sanitizeResourceName,
  seriesKey,
  symbolKey,
  withExt,
} from './refkeys.js'
import {
  assetBytes,
  layoutVariantFromModel,
  pictureVariant,
  symbolVariant,
  toDataUrl,
} from './content.js'
import { connectorTemplates, markPowerContact, selectSupply, sourceTemplates, supplyPairs, type SupplySelection,
  switchPort, templateTargets, typedDevicePoint, typedVariable, unnumberedTemplates } from './device-points.js'
import { emaPinData } from './ema-pin-data.js'
import { fitSymbol, symbolBounds } from './geometry.js'
import { macroVariantLetter } from './representation.js'
import { inferFeature, poleCountFromPins, type FeatureTarget } from './feature-map.js'
import { auxPinGroups, declaredContacts } from './pin-codes.js'
import {
  planMacro,
  poleCountFromTokens,
  type MacroPlan,
  type PinPolicy,
  type SymbolPolicy,
} from './macro-map.js'
import { cableTemplates } from './cable.js'
import { applyEmaDescriptions, emaConnections, groupedPorts } from './ema-connections.js'
import { dualWindow } from './ema-dual.js'
import { wireModels } from './ema-wire-models.js'
import { resolvePlcAttribute } from './ema-plc-attribute.js'
import { plcAddressMap } from './ema-plc-address.js'
import { plcWindows } from './ema-plc.js'
import { edzGraphicViews, graphicWindows } from './ema-graphics.js'
import { windowVariants } from './ema-window.js'
import { macroVariant } from './macro-content.js'
import { categoryFromMacroPath, isSchematicMacroSource } from './macro-category.js'
import {
  EXTENSION_KEY,
  buildExtension,
  buildReport,
  extractLostFields,
  type ConvertReport,
  type EdzImportExtension,
  type PartReport,
} from './report.js'
import { applyNameOverride, type OverridePolicy } from './name-override.js'
import { parseEdzSymbolAttr } from './symbol-number.js'
import type { AdsMacro } from './types/ads-schema.js'

/** 诊断严重度（与中间模型一致） */
export type Severity = 'info' | 'warning' | 'error'

export interface MapDiagnostic {
  severity: Severity
  code: string
  message: string
  context?: Record<string, unknown>
}

export interface MapOptions {
  /** Explicit installation choices for verified L/+ and N/- pairs. Defaults to dual-rated. */
  dualSupplyModes?: SupplySelection[]
  /**
   * 资源根文件夹名。EDZ 无文件夹概念，统一挂在按源文件命名的根下，
   * 避免与用户既有资源同目录同名冲突（导入按 folderPath+name 去重）。
   */
  rootFolder?: string
  /** 是否产出原理图符号资源（ft1）。默认 true */
  emitSymbols?: boolean
  /** 是否产出布局资源（ft6 / model_2d）。默认 true */
  emitLayouts?: boolean
  /** 是否产出主图资源（位图）。默认 true */
  emitPictures?: boolean
  /** 无法确定功能定义时是否仍产功能行。默认 false（宁可少一行） */
  allowUnmappedFeatures?: boolean
  /**
   * 是否产出 2D 宏资源。桌面、CLI、扩展和网页默认开启。直接调用库处理普通 EDZ 时须显式传 true。
   *
   * 开启后可生成 `SYMBOL_MACRO` 或 `WINDOW_MACRO`。完整匹配的
   * 材料挂 `macroRefKey`。**注意**：一旦挂宏，平台 `QHe` 会用宏内容
   * 完全覆盖 features，部分功能行字段必然丢失（见 `report.ts`）。
   * 丢失的原值会写进 `otherAttributes.edzImport` 扩展备注。
   */
  emitMacros?: boolean
  /** Only bind verified DC/DCP window macros. Disable to import the original rows directly. */
  linkDeviceMacros?: boolean
  /** Optional local ADS list-variant-content rows. No models means no wires. */
  wireModels?: unknown[]
  /** Explicit project addresses keyed by materialNo + full terminal. */
  plcAddresses?: unknown[]
  /** Eleace list-attribute-info response or PLCCP list-variant-content. */
  plcAttributes?: unknown
  /** Keep original point symbols even if only a graphical frame can be exported. */
  keepPlcSymbols?: boolean
  /** 宏内符号选择策略。默认 'shortest'（白名单优先 + 最短名兜底） */
  macroSymbolPolicy?: SymbolPolicy
  /** 宏内连接点代号策略。默认 'override-verified'（仅对已实测 pin 数的符号覆盖） */
  macroPinPolicy?: PinPolicy
  /**
   * 名称覆盖厂商功能模板。默认 'off'。
   * 设 'name-wins' 时，名称声明的 nNO/mNC 与模板类型错配会被纠正（裁决 4）。
   */
  nameOverride?: OverridePolicy
  /** 是否产出扩展备注 `otherAttributes.edzImport`。默认 true */
  emitExtensionRemark?: boolean
}

const DEFAULT_ROOT = 'EDZ 导入'

/** `buildPartResources` 的出参（含宏计划，供 buildMaterial 写扩展备注） */
interface BuiltRefs {
  symbolCount?: number
  approximateRowIds?: number[]
  describedRowIds?: number[]
  functionDetails?: EdzImportExtension['functionDetails']
  deviceRoles?: FeatureTarget[]
  supplyPairs?: EdzImportExtension['supplyPairs']
  signalConflictRowIds?: number[]
  templateRows?: EdzImportExtension['templateRows']
  additionalTemplates?: number
  ema?: ReturnType<typeof emaConnections>
  emaDescriptionCount?: number
  pictureRefKey?: string
  originalPicture?: boolean
  documentPictures?: EdzImportExtension['documentPictures']
  accessoryRows?: EdzImportExtension['accessoryRows']
  componentRows?: EdzImportExtension['componentRows']
  layoutRefKey?: string
  layoutVariantCount?: number
  referenceLayoutCount?: number
  macroRefKey?: string
  windowMacro?: { refKey: string; count: number; graphicCount: number; graphics?: ReturnType<typeof edzGraphicViews>['views'] }
  deviceBox?: { primary: boolean; views: number }
  deviceRows?: NonNullable<ReturnType<typeof windowVariants>>['deviceRows']
  renderedPrimCount?: number
  featureRows?: AdsMaterialFeatureItem[]
  overrides?: EdzImportExtension['overrides']
  macroPlan?: MacroPlan
}

// ADS 1.0 has a brand-scoped series and a single specification string.
// Promote explicit catalog labels only. Preserve the manufacturer's units,
// language and ordering, and keep unrelated notes out of the product fields.
const SERIES_LABELS = new Set(['产品系列', '系列', 'product series', 'series'])
const RATING_LABELS = new Set([
  '输入电压', '额定容量', '输出电流', '相位', '防护等级',
  'input voltage', 'rated power', 'rated capacity', 'output current', 'phases', 'phase', 'ip rating',
])

// Keep decimal commas, units and line breaks. For multilingual values use
// OpenECraft's selected text. Raw values and all languages stay in XML scope.
const VARIANT_FIELDS = new Map([
  ['P_ARTICLE_VOLTAGE', 'Voltage'],
  ['P_ARTICLE_VOLTAGETYPE', 'Voltage type'],
  ['P_ARTICLE_ELECTRICALCURRENT', 'Current'],
  ['P_ARTICLE_POWERDISSIPATION', 'Power dissipation'],
  ['P_ARTICLE_CONNECTIONCROSSSECTION', 'Connection cross-section'],
  ['P_ARTICLE_CHARACTERISTICS', 'Characteristics'],
  ['P_ARTICLE_PLCTYPE', 'PLC type'],
  ['P_ARTICLE_PLCOBJECT_DESCRIPTION', 'PLC object description'],
  ['P_ARTICLE_PLCSTATIONTYPE', 'PLC station type'],
  ['P_ARTICLE_PLCISCPU', 'PLC CPU flag'],
  ['P_ARTICLE_PLCISBUSCOUPLER', 'PLC bus coupler flag'],
  ['P_ARTICLE_PLCISBUSDISTRIBUTOR', 'PLC bus distributor flag'],
  ['P_ARTICLE_PLCISPOWERSUPPLY', 'PLC power supply flag'],
  ['P_ARTICLE_PINCOUNT', 'Pin count'],
  ['P_ARTICLE_CONTACTTYPE', 'Contact type'],
  ['P_ARTICLE_CONNECTIONMETHOD', 'Connection method'],
  ['P_ARTICLE_DESIGN', 'Design'],
  ['P_ARTICLE_CABLEDESIGNATION', 'Cable designation'],
  ['P_ARTICLE_CABLETYPE', 'Cable type'],
  ['P_ARTICLE_CABLELENGTH', 'Cable length'],
  ['P_ARTICLE_CABLEWIRECOUNT', 'Core count'],
  ['P_ARTICLE_CABLEWIRECROSSSECTION', 'Core cross-section'],
  ['P_ARTICLE_WIRECROSSSECTION_UNIT', 'Cross-section unit code'],
  ['P_ARTICLE_WIRECROSSSECTION_AND_DIAMETER', 'Cross-section and diameter'],
  ['P_ARTICLE_BENDINGRADIUS', 'Bending radius'],
  ['P_ARTICLE_OUTERDIAMETER', 'Outer diameter'],
  ['P_ARTICLE_TRIGGERCURRENT', 'Trigger current'],
  ['P_ARTICLE_SYMBOLFILE', 'Symbol file'],
  ['P_ARTICLE_SYMBOLNUMBER', 'Symbol number'],
])

// ADS has no typed columns for these supplier and installation fields.
// Use distinct labels and never translate EPLAN IDs into Eleace IDs.
const PART_FIELDS = new Map([
  ['P_ARTICLE_PARTTYPE', 'EPLAN part type'],
  ['P_ARTICLE_CRAFT_ELECTRICAL', 'Electrical trade flag'],
  ['P_ARTICLE_DOES_NOT_NEED_DRILL', 'No drilling required flag'],
  ['P_ARTICLE_DISASSEMBLE_SELECTIONLEVEL', 'Disassembly selection level'],
  ['P_ARTICLE_PACKAGINGQUANTITY', 'Pack quantity'],
  ['P_ARTICLE_SUPPLIER', 'Supplier'],
  ['P_ARTICLE_IDENTTYPE', 'Identifier type'],
  ['P_ARTICLE_IDENTCODE', 'Identifier'],
  ['P_ARTICLE_CERTIFICATE_CE', 'CE flag'],
  ['P_ARTICLE_CERTIFICATE_UL', 'UL certificate'],
  ['P_ARTICLE_MOUNTINGSITE', 'Mounting site code'],
  ['P_ARTICLE_CODELETTER', 'Code letter'],
  ['P_ARTICLE_REF_TERMINAL_NAME', 'Terminal pattern'],
  ['P_ARTICLE_REF_CONSTRUCTION_NAME', 'Construction pattern'],
  ['P_ARTICLE_FUNCTIONGROUP', 'Function group'],
])

function variantId(part: Part) {
  return part.eplan_source?.variant?.attributes.find(([k]) => k === 'P_ARTICLE_VARIANT')?.[1].trim()
}

// A document property starts with a locator followed by optional translated
// captions. Keep safe project-relative paths and web references as plain text.
// Do not dereference them, export absolute workstation paths or guess filenames.
function documentRefs(part: Part) {
  const source = part.eplan_source
  const fields = new Map([...(source?.part.attributes ?? []), ...(source?.variant?.attributes ?? [])])
  const refs: { number: string; locator: string; label: string }[] = []
  for (const [key, raw] of fields) {
    const number = /^P_ARTICLE_EXTERNAL_DOCUMENT_(\d+)$/.exec(key)?.[1]
    if (!number) continue
    const locator = raw.split(/[\r\n]/, 1)[0].trim()
    if (/^\$\(MD_DOCUMENTS\)[\\/]/i.test(locator)) {
      if (locator.split(/[\\/]/).includes('..')) continue
    } else if (!/^https?:\/\/[^/@\s?#]+(?:[/?#]|$)/i.test(locator)) continue
    refs.push({ number, locator, label: 'Document ' + number + ': ' + locator })
  }
  return refs
}

// Each property is a position, not a dictionary key. Values can be "0",
// and the manufacturer's unit field may contain a classification version.
function propertyLabel(row: XmlRecord): string | undefined {
  const attr = (key: string) => row.attributes.find(([k]) => k.toUpperCase() === key)?.[1].trim()
  const field = (suffix: string) => {
    const key = 'P_ARTICLE_FREE_DATA_' + suffix
    return row.localized?.find(f => f.field.toUpperCase() === key)?.preferred ?? attr(key)
  }
  const pos = attr('POS')
  if (row.kind.toLowerCase() === 'attributeposition') {
    const key = 'P_ARTICLE_ATTRIBUTE_VALUE'
    const text = row.localized?.find(f => f.field.toUpperCase() === key)?.preferred ?? attr(key)
    return pos && text ? 'Attribute ' + pos + ': ' + text : undefined
  }
  const display = row.definition?.localized.find(f => f.field === 'P_DMUSERPROPDEFTABLEENTRY_DISPLAYNAME')?.preferred
  const id = field('IDENTNAME')
  const label = (id && display ? display + ' [' + id + ']' : id) || field('DESCRIPTION') ||
    (pos && (row.kind.toLowerCase() === 'freeproperty' ? 'Free property ' : 'User property ') + pos)
  const value = field('NEWVALUE') ?? field('VALUE') ?? row.text?.trim()
  if (!label || !value) return
  const unit = field('UNIT')
  return label + (unit ? ' (' + unit + ')' : '') + ': ' + value
}

function catalogFields(part: Part, hasBrand: boolean) {
  const series = new Set<string>()
  const ratings: string[] = []
  for (const [label, value] of part.eplan_source?.note_fields ?? []) {
    const key = label.trim().toLowerCase()
    if (!value.trim()) continue
    if (SERIES_LABELS.has(key)) series.add(value.trim())
    if (RATING_LABELS.has(key)) ratings.push(label + ': ' + value)
  }
  const [name] = series
  const seriesName = hasBrand && series.size === 1 && !name.includes('::') ? name : undefined
  const source = part.eplan_source
  const values = source?.variant?.attributes ?? []
  const localized = new Map(source?.variant?.localized?.map(f => [f.field, f.preferred]))
  const variantRatings: string[] = []
  for (const [key, raw] of values) {
    const label = VARIANT_FIELDS.get(key)
    const value = localized.get(key) ?? raw.trim()
    if (label && value && (value !== '0' || key === 'P_ARTICLE_SYMBOLNUMBER')) variantRatings.push(label + ': ' + value)
  }
  const partRatings: string[] = []
  const fields = new Map(source?.part.attributes)
  const number = fields.get('P_ARTICLE_PARTNR')?.trim()
  const brand = fields.get('P_ARTICLE_MANUFACTURER')?.trim()
  if (number && number !== part.part_number &&
      (brand ? number !== brand + '.' + part.part_number : !number.endsWith('.' + part.part_number))) {
    partRatings.push('Source part number: ' + number)
  }
  for (const [key, label] of PART_FIELDS) {
    const value = fields.get(key)?.trim()
    if (value && value !== '0') partRatings.push(label + ': ' + value)
  }
  const scopes = [source?.part, source?.variant]
  const properties = scopes.flatMap(s => s?.properties ?? [])
  const propertyLabels = properties.map(propertyLabel).filter((s): s is string => !!s)
  const descriptions = scopes.flatMap(s => s?.localized ?? [])
  const preferred = new Map(descriptions.filter(f => f.preferred).map(f => [f.field.toUpperCase(), f.preferred]))
  const descriptionEntries = descriptions.reduce((sum, f) => sum + f.entries.length, 0)
  // The reader normally copies DESCR1 into both name and description. In
  // that case use the second field for prose. Structured notes are handled
  // by the explicit series and rating rules above.
  const note = !source?.note_fields?.length && preferred.get('P_ARTICLE_NOTE')
  const description = note && (!part.description || part.description === part.name) ? note : part.description
  const documents = documentRefs(part).map(d => d.label)
  return { seriesName, hasSeriesLabel: series.size > 0, ratings, variantRatings, partRatings,
    description: [description, ...documents].filter(Boolean).join('\n'), unit: preferred.get('P_ARTICLE_QUANTITYUNIT'),
    propertyLabels, propertyCount: properties.length, descriptionEntries,
    name2: preferred.get('P_ARTICLE_DESCR2'), name3: preferred.get('P_ARTICLE_DESCR3') }
}

// The native accessory grid has no variant or required flag. Keep its row
// numbers stable, including repeated targets. Do not turn a shared variant
// into a default for rows that have no explicit qualifier.
function accessoryLabels(part: Part, refs: BuiltRefs, count: number) {
  const positions = (refs.accessoryRows ?? []).map(r => {
    const position = part.eplan_source?.[r.scope]?.accessory_positions?.[r.sourceIndex]
    const fields = new Map(position)
    return { row: r.clientId.slice('accessory'.length), number: fields.get('partnr')?.trim(),
      variant: fields.get('variant')?.trim(), required: fields.get('necessary')?.trim() === '1' }
  })
  const labels: string[] = []
  const shared = positions[0]?.variant
  const all = shared && positions.length === count && positions.every(r => r.variant === shared)
  if (all) labels.push('Accessory variant (all): ' + shared)
  for (const p of positions) {
    if (!all && p.variant) labels.push('Accessory ' + p.row + ' variant: ' + p.variant)
    if (p.required && p.number) labels.push('Required accessory ' + p.row + ': ' + p.number)
  }
  return labels
}

/** camelCase 属性白名单（`wHe` 17 项，无 6114） */
const ATTR_KEYS = new Set([
  'width', 'depth', 'height', 'spaceRequirement', 'weight', 'externalPlacement',
  'clipOnHeight', 'mountingDepth', 'centerOffset', 'mountingSurface', 'texture',
  'leftClearanceWidth', 'rightClearanceWidth', 'topClearanceHeight',
  'bottomClearanceHeight', 'rearClearanceDepth', 'frontClearanceDepth',
])

/** 数值型属性（其余按字符串透传） */
const NUMERIC_ATTRS = new Set([
  'width', 'depth', 'height', 'spaceRequirement', 'weight', 'clipOnHeight',
  'mountingDepth', 'centerOffset', 'leftClearanceWidth', 'rightClearanceWidth',
  'topClearanceHeight', 'bottomClearanceHeight', 'rearClearanceDepth', 'frontClearanceDepth',
])

/** 功能行 camelCase 列（`VHe` 5 项）+ schema 允许的其余列 */
const FEATURE_PASSTHROUGH = new Set([
  'terminalLevel', 'channelCode', 'cableColor', 'cabDiameter', 'cabUnit',
  'shieldedFrom', 'potentialType', 'plugLocationAuto',
])

export class AdsMapper {
  private diagnostics: MapDiagnostic[] = []
  private seq = new SeqAllocator()
  private opts: Required<Omit<MapOptions, 'wireModels' | 'plcAttributes'>>
  private standalone = false
  private readonly macroOption?: boolean
  private requestedWires: boolean
  private readonly plcCode?: number
  private plcTable = plcAddressMap([])
  private models: ReturnType<typeof wireModels>
  private root: string

  private brandById = new Map<string, Brand>()
  private categoryById = new Map<string, Category>()
  private assetById = new Map<string, Asset>()
  private partsById = new Map<string, Part[]>()
  private siblingVariants = new Map<Part, string>()
  private seriesByBrand = new Map<string, Series[]>()

  /** 功能摘要去重：featurePath+name → AdsFeature */
  private features = new Map<string, AdsFeature>()
  /** 已解析的功能定义名 → 是否唯一（离线校验用） */
  private featureTargets = new Map<string, FeatureTarget>()
  /** 逐部件报告（facts / losses / notes 分离） */
  private partReports: PartReport[] = []
  /** 最近一次 mapToAds 的报告 */
  private report: ConvertReport | null = null

  constructor(options: MapOptions = {}) {
    this.macroOption = options.emitMacros
    this.opts = {
      dualSupplyModes: options.dualSupplyModes ?? [],
      plcAddresses: options.plcAddresses ?? [],
      keepPlcSymbols: options.keepPlcSymbols ?? false,
      rootFolder: options.rootFolder ?? DEFAULT_ROOT,
      emitSymbols: options.emitSymbols ?? true,
      emitLayouts: options.emitLayouts ?? true,
      emitPictures: options.emitPictures ?? true,
      allowUnmappedFeatures: options.allowUnmappedFeatures ?? false,
      emitMacros: options.emitMacros ?? false,
      linkDeviceMacros: options.linkDeviceMacros ?? true,
      macroSymbolPolicy: options.macroSymbolPolicy ?? 'shortest',
      macroPinPolicy: options.macroPinPolicy ?? 'override-verified',
      nameOverride: options.nameOverride ?? 'off',
      emitExtensionRemark: options.emitExtensionRemark ?? true,
    }
    const supplied = Array.isArray(options.wireModels) ? options.wireModels : []
    this.requestedWires = supplied.length > 0
    this.models = wireModels(supplied)
    this.plcCode = resolvePlcAttribute(options.plcAttributes, supplied)?.code
    this.root = this.opts.rootFolder
  }

  mapToAds(pkg: IntermediatePackage): AdsPackage {
    this.standalone = pkg.metadata.source_format === 'eplan-ema'
    this.opts.emitMacros = this.macroOption ?? (this.standalone || this.opts.plcAddresses.length > 0 || this.plcCode != null)
    this.plcTable = plcAddressMap(this.opts.plcAddresses)
    this.diagnostics = []
    this.seq = new SeqAllocator()
    this.features.clear()
    this.featureTargets.clear()
    this.partReports = []
    this.report = null

    this.brandById = new Map(pkg.brands.map((b) => [b.id, b]))
    this.categoryById = new Map(pkg.categories.map((c) => [c.id, c]))
    this.assetById = new Map(pkg.assets.map((a) => [a.id, a]))
    this.partsById.clear()
    this.siblingVariants.clear()
    for (const p of pkg.parts) {
      const siblings = this.partsById.get(p.id) ?? []
      siblings.push(p)
      this.partsById.set(p.id, siblings)
    }
    for (const siblings of this.partsById.values()) {
      if (siblings.length < 2) continue
      const ids = siblings.map(variantId)
      if (ids.every(Boolean) && new Set(ids).size === ids.length) {
        siblings.forEach((p, i) => this.siblingVariants.set(p, ids[i]!))
      }
    }
    this.seriesByBrand = new Map()
    for (const s of pkg.series ?? []) {
      const list = this.seriesByBrand.get(s.brand_id) ?? []
      list.push(s)
      this.seriesByBrand.set(s.brand_id, list)
    }

    // 透传引擎诊断（不重复加工，**保留原 code**）。
    //
    // 曾加 `ENGINE_` 前缀区分来源，但 UI 会同时渲染中间模型诊断与映射诊断，
    // 前缀让同一条消息逃过 (severity, code, message) 去重，成对出现两遍
    // （如 GENERIC_FUNCTION 与 ENGINE_GENERIC_FUNCTION）。来源信息放 context。
    for (const d of pkg.metadata.diagnostics ?? []) {
      this.push(d.severity, d.code, d.message, { ...(d.context ?? {}), source: 'engine' })
    }

    const symbols: AdsSymbol[] = []
    const layouts: AdsLayout[] = []
    const pictures: AdsSymbol[] = []
    const macros: AdsMacro[] = []

    const artwork: (() => void)[] = []
    const deviceRoles = new Set<FeatureTarget>()
    const materials: AdsMaterial[] = []
    for (const choice of this.opts.dualSupplyModes) {
      if (!choice.materialNo || !choice.plug || !['AC', 'DC'].includes(choice.mode) ||
          pkg.parts.filter(p => p.part_number === choice.materialNo).length !== 1 ||
          this.opts.dualSupplyModes.filter(c => c.materialNo === choice.materialNo && c.plug === choice.plug).length !== 1) {
        throw new Error(`Invalid or ambiguous dual supply selection: ${choice.materialNo} / ${choice.plug}`)
      }
    }
    for (const part of pkg.parts) {
      const built = this.buildPartResources(part, symbols, layouts, pictures, macros, artwork)
      for (const role of built.deviceRoles ?? []) deviceRoles.add(role)
      materials.push(this.buildMaterial(part, built))
    }

    // Supplemental symbols and typed device roles must not renumber other
    // materials' pictures, layouts, macros or embedded symbols.
    for (const finish of artwork) finish()
    for (const role of deviceRoles) this.registerFeature(role)

    const unused = [...this.plcTable.values()].filter(r => !r.used)
    if (unused.length) this.push('warning', 'PLC_MAP_UNUSED',
      `PLC 地址表中 ${unused.length} 条记录未匹配到已导出的 I/O 端子`,
      { terminals: unused.slice(0, 20).map(r => r.materialNo + ' / ' + r.terminal) })

    const resources: AdsResources = {
      categoryTree: this.buildTree(pkg.categories.map((c) => c.path)),
      folderTrees: {
        macro: this.buildTree(macros.map((m) => m.folderPath)),
        mainImage: this.buildTree(pictures.map((p) => p.folderPath)),
        layout: this.buildTree(layouts.map((l) => l.folderPath)),
        deviceModel: [],
      },
      brands: this.buildBrands(pkg.brands, materials),
      macros,
      pictures,
      layouts,
      deviceModels: [],
      features: [...this.features.values()],
      symbols,
    }

    const out: AdsPackage = {
      format: ADS_FORMAT,
      version: ADS_CURRENT_VERSION,
      exportedAt: new Date().toISOString(),
      materials,
      resources,
    }
    this.validateReferences(out)
    this.report = buildReport({
      parts: this.partReports, archive: pkg.metadata.archive,
      producer: this.standalone ? 'openecraft-ema→ads' : undefined,
    })
    return out
  }

  getDiagnostics(): MapDiagnostic[] {
    return this.diagnostics
  }

  /** 最近一次 `mapToAds` 的转换报告（facts / losses / notes） */
  getReport(): ConvertReport | null {
    return this.report
  }

  /* ---------------------------------------------------------------- *
   * 品牌 / 系列 / 分类树
   * ---------------------------------------------------------------- */

  private buildBrands(brands: Brand[], materials: AdsMaterial[]): AdsBrand[] {
    const result = brands.map((b) => {
      const refKey = brandKey(b.name)
      const series: AdsSeries[] = (this.seriesByBrand.get(b.id) ?? []).map((s) => ({
        refKey: seriesKey(refKey, s.name),
        name: s.name,
      }))
      return {
        refKey,
        name: b.name,
        abbreviation: b.source_code || null,
        fullName: null,
        series,
      }
    })
    // Register explicit series after resolving parts. A series read from one
    // material must never become a substring heuristic for another material.
    const byKey = new Map(result.map(b => [b.refKey, b]))
    const registered = new Set(result.flatMap(b => b.series.map(s => s.refKey)))
    for (const m of materials) {
      const b = m.brandRefKey && byKey.get(m.brandRefKey)
      if (b && m.seriesRefKey && m.seriesName && !registered.has(m.seriesRefKey)) {
        b.series.push({ refKey: m.seriesRefKey, name: m.seriesName })
        registered.add(m.seriesRefKey)
      }
    }
    return result
  }

  /** 名称路径数组 → 树（同层同名合并，保序） */
  private buildTree(paths: string[][]): AdsTreeNode[] {
    const root: AdsTreeNode[] = []
    for (const path of paths) {
      let level = root
      for (const raw of path) {
        const name = String(raw ?? '').trim()
        if (!name) continue
        let node = level.find((n) => n.name === name)
        if (!node) {
          node = { name, children: [] }
          level.push(node)
        }
        node.children ??= []
        level = node.children
      }
    }
    // 叶子的空 children 去掉（schema 允许省略）
    const prune = (nodes: AdsTreeNode[]) => {
      for (const n of nodes) {
        if (n.children?.length) prune(n.children)
        else delete n.children
      }
    }
    prune(root)
    return root
  }

  /* ---------------------------------------------------------------- *
   * 资源
   * ---------------------------------------------------------------- */

  private partFolder(part: Part): string[] {
    const cat = part.category_path?.length
      ? part.category_path
      : (part.category_id ? this.categoryById.get(part.category_id)?.path : undefined)
    return [this.root, ...(cat ?? [])]
  }

  private buildPartResources(
    part: Part,
    symbols: AdsSymbol[],
    layouts: AdsLayout[],
    pictures: AdsSymbol[],
    macros: AdsMacro[],
    artwork: (() => void)[],
  ): BuiltRefs {
    const folder = this.partFolder(part)
    const sibling = this.siblingVariants.get(part)
    const baseName = sanitizeResourceName((part.part_number || part.name || part.id) +
      (sibling ? '_V' + sibling : ''), 'part')
    const out: BuiltRefs = {}

    // ---- 主图（位图）----
    if (this.opts.emitPictures) {
      const documents = documentRefs(part).filter(d => /^\$\(MD_DOCUMENTS\)[\\/].*\.(?:png|jpe?g)$/i.test(d.locator))
      const supplemental = new Set<string>()
      const diagrams: { number: string; variant: AdsPictureVariant }[] = []
      for (const doc of documents) {
        const path = doc.locator.replace(/\\/g, '/').split('/').slice(1).join('/').toLowerCase()
        const bindings = part.picture_files?.filter(([name]) => name.toLowerCase() === path.split('/').pop())
        const matches = part.eplan_source?.manifest_items?.filter(i =>
          i.kind.toLowerCase() === 'document' && i.role.toLowerCase() === 'externaldocument' + doc.number)
        for (const [, id] of bindings ?? []) supplemental.add(id)
        const id = bindings?.length === 1 ? bindings[0][1] : undefined
        const image = id && part.image_asset_ids.includes(id) ? this.assetById.get(id) : undefined
        if (!image || !image.data.length || !['image/jpeg', 'image/png'].includes(image.mime_type ?? '') ||
            matches?.length !== 1 || !matches[0].resolved || matches[0].locator.replace(/\\/g, '/').toLowerCase() !== path) {
          this.push('warning', 'DOCUMENT_IMAGE_SKIPPED', '无法唯一匹配附件图像 ' + doc.number)
          continue
        }
        const name = withExt(baseName + '_doc' + doc.number, extOfMime(image.mime_type))
        const refKey = symbolKey(folder, name, this.seq.alloc('picture', folder, name))
        const variant = pictureVariant(toDataUrl(image.data, image.mime_type!))
        // Preserve standalone documents for readers that only display the first photo.
        pictures.push({ refKey, name, description: doc.label, representationType: '11', type: 1,
          folderPath: folder, variants: [variant] })
        diagrams.push({ number: doc.number, variant: { ...variant, description: doc.label } })
        ;(out.documentPictures ??= []).push({ number: doc.number, refKey })
      }
      const original = this.originalPicture(part)
      const asset = original ?? this.fallbackPicture(part, supplemental)
      if (part.eplan_source?.manifest_items?.some(i => i.role.toLowerCase() === 'picturefile')) {
        const transcoded = original?.metadata.sourceMime === 'image/tiff'
        out.originalPicture = !!original && !transcoded
        if (transcoded) this.push('info', 'PICTURE_TRANSCODED',
          `部件 ${part.part_number} 的 TIFF 原图已无损转为 PNG，保留原始分辨率`)
        if (!original) this.push('warning', 'PICTURE_FALLBACK', `部件 ${part.part_number} 无法唯一匹配内联原图，请核对清单和资产预算`)
      }
      if (asset) {
        const ext = extOfMime(asset.mime_type)
        const name = withExt(baseName, ext)
        const seq = this.seq.alloc('picture', folder, name)
        const refKey = symbolKey(folder, name, seq)
        // Only the material's own pictureRefKey is native. Keep A untouched,
        // then bind the verified diagrams in source document number order.
        const variants = [pictureVariant(toDataUrl(asset.data, asset.mime_type || 'image/png'))]
        for (const doc of diagrams.sort((a, b) => Number(a.number) - Number(b.number))) {
          const letter = pictureLetter(variants.length)
          variants.push({ ...doc.variant, name: letter, type: letter })
        }
        pictures.push({
          refKey,
          name,
          description: part.description || undefined,
          representationType: '11',
          type: 1,
          folderPath: folder,
          variants,
        })
        out.pictureRefKey = refKey
      } else {
        this.push('info', 'NO_PICTURE', `部件 ${part.part_number} 无内联位图，未产主图`)
      }
    }

    // ---- 布局（ft6 安装面 / model_2d）----
    if (this.opts.emitLayouts) {
      const variants = this.buildLayoutVariants(part, baseName)
      if (variants.length) {
        const name = `${baseName}_布局`
        const seq = this.seq.alloc('layout', folder, name)
        const refKey = symbolKey(folder, name, seq)
        layouts.push({
          refKey,
          name,
          description: part.description || undefined,
          representationType: '10',
          type: 1,
          folderPath: folder,
          variants,
        })
        out.layoutRefKey = refKey
        out.layoutVariantCount = variants.length
      }
    }

    // ---- 原理图符号（ft1 多线）----
    const symbolByView = new Map<EplanVariant, { refKey: string; resource: AdsPictureVariant; prefix: string }>()
    if (this.opts.emitSymbols) {
      const ft1 = (part.variants ?? []).filter((v) => v.function_type === 1 && v.symbol?.prims?.length)
      if (ft1.length) {
        const pinTemplates = this.standalone ? [] : sourceTemplates(part)
        const name = `${baseName}_符号`
        const seq = this.seq.alloc('symbol', folder, name)
        const refKey = symbolKey(folder, name, seq)
        const variants = ft1
          .map((v, i) => {
            const prefix = `s${seq}_${i}_`
            const result = symbolVariant(v, variantName(i), '1', prefix, { pinData: emaPinData(v, pinTemplates) })
            if (result) symbolByView.set(v, { refKey, resource: result.variant, prefix })
            return result
          })
          .filter((r): r is NonNullable<typeof r> => r != null)
        if (variants.length) {
          const target = this.standalone ? null : this.resolvePartFeature(part)
          out.renderedPrimCount = variants.reduce((n, v) => n + (v.renderedPrimCount ?? 0), 0)
          out.symbolCount = 1
          symbols.push({
            refKey,
            name,
            description: part.description || undefined,
            representationType: '1',
            type: 1,
            folderPath: folder,
            featurePath: target?.featurePath,
            symbolLibraryName: undefined,
            variants: variants.map((r) => r.variant),
          })
          if (target) this.registerFeature(target)
        }
      }
    }

    // ---- 2D 宏（Phase 2b，默认关闭）----
    //
    // Share the verified XML indices with the row builder, including contact
    // templates whose leaf is selected by the normal feature inference.
    const indices = new Map<Feature, number>()
    const points = templateTargets(part, indices)
    const unnumbered = this.standalone ? [] : unnumberedTemplates(part, points)
    const pending = unnumbered.filter(p => p.target !== switchPort)
    const ports = unnumbered.filter(p => p.target === switchPort)
    const featureRows = pending.length && !ports.length && !part.features.some(f => f.feature_type === 'function-template')
      ? [] : this.buildFeatures(part, out, points, indices, ports)
    out.emaDescriptionCount = applyEmaDescriptions(part, featureRows)
    const override = applyNameOverride(part, featureRows, this.standalone ? 'off' : this.opts.nameOverride)
    const rows = override.rows
    out.featureRows = rows
    out.overrides = override.records

    const plan = planMacro(rows, {
      symbolPolicy: this.opts.macroSymbolPolicy,
      pinPolicy: this.opts.macroPinPolicy,
      poleCount: this.partPoleCount(part),
    })
    if (plan.eligible && pending.length) {
      plan.eligible = false
      plan.rows = []
      plan.blockers.push({ code: 'MACRO_SOURCE_POINTS', message: '保留无编号的功能模板，避免绑定宏覆盖材料行' })
    }
    out.macroPlan = plan

    const dual = this.opts.emitMacros && plan.blockers.some(b =>
      b.code === 'MACRO_DEVICE_POINTS' || b.code === 'MACRO_NO_FEATURE_ROWS')
      ? dualWindow(part, rows, this.models) : undefined
    const groups = groupedPorts(part)
    const plc = this.opts.emitMacros && !dual && !plan.eligible ? plcWindows(part, rows, groups, this.models, this.plcTable, this.opts.keepPlcSymbols, this.plcCode) : undefined
    const device = this.opts.emitMacros && !dual && !plc && (this.standalone || plan.blockers.some(b =>
      b.code === 'MACRO_DEVICE_POINTS')) ? windowVariants(part, rows, this.standalone, sibling) : undefined
    if (this.opts.emitMacros) {
      const native = dual ? [dual.variant] : plc ? Array.from(plc.values(), p => p.variant) : device?.variants
      out.deviceBox = device?.deviceBox
      const fallback = !this.standalone && !plan.eligible ? edzGraphicViews(part, native ?? [], groups,
        (v, prims, window) => {
          if (!this.opts.emitSymbols) return false
          const existing = symbolByView.get(v)
          const letter = window.name
          const name = baseName + '_' + window.representationType + '_' + letter
          // Use precisely the window primitives for both copies. The earlier
          // multi-line pass did not have the resolved P20010 text yet.
          const windowData = JSON.parse(window.content!)
          const shape = symbolVariant({ ...v, symbol: { ...v.symbol, prims } },
            existing?.resource.name ?? letter, '1', existing?.prefix ?? `a${artwork.length + 1}_`,
            { useEmaOrigin: !!windowData.extra.designPointPosition })
          if (!shape || shape.pinCount || shape.renderedPrimCount !== prims.length) return false
          if (!existing) out.symbolCount = (out.symbolCount ?? 0) + 1
          const frames = v.ema_functions ?? []
          const owner = frames[0]
          if (frames.length === 1 && owner.special && ((owner.plc_frame && owner.master === '1') ||
              (owner.plc_envelope && owner.master === '14')) &&
              owner.definition.join('/') === '301/1/1') {
            // Classify the standalone artwork only. A PLCC placement in a
            // window without a connection base would fail on import.
            const data = JSON.parse(shape.variant.content!)
            data.featureCategoryName = 'PLC盒子'
            const mark = owner.plc_frame?.mark
            data.markLetter = mark && /^[A-Z]{1,8}$/.test(mark) ? mark : undefined
            shape.variant.content = JSON.stringify(data)
          } else if (frames.length === 0) {
            // A graphic without a function must not inherit a default "A".
            const data = JSON.parse(shape.variant.content!)
            delete data.markLetter
            shape.variant.content = JSON.stringify(data)
          }
          if (existing) Object.assign(existing.resource, shape.variant)
          artwork.push(() => {
            // The standalone symbol has code 1. Its original representation
            // and letter stay on the window, including sparse overviews.
            const refKey = existing?.refKey ?? symbolKey(folder, name, this.seq.alloc('symbol', folder, name))
            if (!existing) symbols.push({ refKey, name, folderPath: folder, representationType: '1', type: 1,
              description: part.description || undefined, variants: [shape.variant] })
            windowData.extra.edzGraphic.artwork = { refKey, variant: shape.variant.name }
            window.content = JSON.stringify(windowData)
          })
          return true
        }) : undefined
      const graphics = fallback?.variants ?? (this.standalone && !native ? graphicWindows(part) : null) ?? []
      const windows = [...(native ?? []), ...graphics]
      if (windows.length) {
        if (fallback?.variants.length) {
          const order = ['Multi-line', 'Single-line', 'Overview']
          windows.sort((a, b) => order.indexOf(a.representationType ?? '') - order.indexOf(b.representationType ?? '')
            || a.name.charCodeAt(0) - b.name.charCodeAt(0))
        }
        const name = `${baseName}_窗口宏`
        const refKey = macroKey(folder, name, this.seq.alloc('macro', folder, name))
        macros.push({ refKey, name, description: part.description || undefined,
          category: 'WINDOW_MACRO', folderPath: folder, variants: windows })
        // Eleace rebuilds features for linked materials. Keep partial/graphic-only
        // views independent, and retain all source rows in otherAttributes.
        if (this.opts.linkDeviceMacros && device?.deviceRows && windows.length === device.variants.length) {
          out.macroRefKey = refKey
          out.deviceRows = device.deviceRows
        }
        out.windowMacro = { refKey, count: windows.length, graphicCount: fallback
          ? fallback.views.filter(v => !v.symbols).length : graphics.length,
          ...(fallback?.views.length && { graphics: fallback.views }) }
        if (out.layoutRefKey && fallback?.references.length) {
          const layout = layouts.find(l => l.refKey === out.layoutRefKey)!
          this.appendReferenceLayouts(part, layout, baseName, fallback.references)
          out.referenceLayoutCount = layout.variants.length - out.layoutVariantCount!
          out.layoutVariantCount = layout.variants.length
        }
      } else if (plan.eligible) {
        const name = `${baseName}_宏`
        const seq = this.seq.alloc('macro', folder, name)
        const refKey = macroKey(folder, name, seq)
        const variant = macroVariant(plan.rows, { idPrefix: `m${seq}_` })
        if (variant) {
          // category 按来源分流（指南：.ema→WINDOW_MACRO / .ems→SYMBOL_MACRO）。
          // 只认**原理图**宏来源（ft1/2/4）；ft6 是 2D 面板宏，走布局资源，
          // 不能拿它的 .ema 去把合成宏标成窗口宏。
          const src = (part.variants ?? []).find(
            (v) => isSchematicMacroSource(v.function_type) && v.macro_source,
          )
          const srcPath = src?.macro_source?.path
          const decision = categoryFromMacroPath(srcPath)
          macros.push({
            refKey,
            name,
            description: part.description || undefined,
            category: decision.category,
            folderPath: folder,
            variants: [variant],
          })
          out.macroRefKey = refKey
          if (decision.basis === 'synthesized') {
            this.push(
              'info',
              'MACRO_SYNTHESIZED',
              `部件 ${part.part_number} 无厂商原理图宏，宏由功能行合成（category=SYMBOL_MACRO）`,
              { partNumber: part.part_number },
            )
          }
        }
      } else {
        // 回落无宏路径：features 正常导入，但要让用户知道为什么没有宏
        const codes = plan.blockers.map((b) => b.code)
        this.push(
          'info',
          'MACRO_FALLBACK',
          `部件 ${part.part_number} 未产宏（${codes.join(', ')}），走无宏功能行路径`,
          { partNumber: part.part_number, blockers: plan.blockers },
        )
      }
      for (const n of plan.rows.flatMap((r) => r.notes)) {
        this.push('info', n.code, `部件 ${part.part_number}：${n.message}`, {
          partNumber: part.part_number,
          ...(n.detail ?? {}),
        })
      }
    }

    out.ema = emaConnections(part, rows, device?.linkWindow, dual, plc, groups, out.windowMacro?.graphics)
    // Match electrical geometry against numbered rows first. Inserting
    // anonymous functions earlier would shift row ids or create false pins.
    out.additionalTemplates = (out.additionalTemplates ?? 0) + unnumbered.filter(p => !p.parsed).length
    const nativePlc = out.ema.some(v => v.plcFrames?.some(f => f.native))
    const drawn = new Set<string>()
    if (out.deviceBox?.views) drawn.add('DC')
    if (nativePlc) drawn.add('PLCC')
    for (const { row, index, target, detail } of pending) {
      if (detail && row.isMainFunction && rows.some(r => r.isMainFunction)) continue
      if (!detail && row.symbolName && drawn.delete(row.symbolName)) continue
      if (target) this.registerFeature(target)
      if (row.isMainFunction && rows.some(r => r.isMainFunction)) row.isMainFunction = false
      row.id = rows.length + 1
      rows.push(row)
      const link = { templateIndex: index, rowId: row.id }
      ;(out.templateRows ??= []).push(link)
      if (detail) (out.functionDetails ??= []).push({ ...link, ...detail })
    }
    if (out.approximateRowIds?.length && out.templateRows) {
      const pairs = supplyPairs(part, rows, out.templateRows, out.approximateRowIds)
      if (pairs.length) out.supplyPairs = pairs
    }
    const windows = out.windowMacro &&
      macros.find(m => m.refKey === out.windowMacro!.refKey)?.variants
    for (const choice of this.opts.dualSupplyModes.filter(c => c.materialNo === part.part_number)) {
      const pair = out.supplyPairs?.find(p => p.plug === choice.plug)
      if (!pair) throw new Error(`No verified dual supply pair: ${choice.materialNo} / ${choice.plug}`)
      const roles = selectSupply(pair, choice.mode, rows, out.approximateRowIds!)
      ;(out.deviceRoles ??= []).push(...roles)
    }
    for (const pair of out.supplyPairs ?? []) {
      if (!windows) continue
      for (const point of pair.points) {
        const placed = markPowerContact(windows, rows[point.rowId - 1], pair.variantId, point.object)
        if (!placed && pair.selectedMode) throw new Error(`Unverified dual supply placement: ${part.part_number} / ${pair.plug}`)
      }
    }
    // Resolve contacts before their enclosing frame regardless of XML order.
    const details = out.functionDetails ?? []
    const panels = details.some(d => d.kind === 'deviceBox') ?
      layouts.find(l => l.refKey === out.layoutRefKey)?.variants ?? [] : []
    for (const detail of [...details].sort((a, b) => Number(a.kind === 'deviceBox') - Number(b.kind === 'deviceBox'))) {
      const row = rows[detail.rowId - 1]
      const role = windows && (detail.kind === 'devicePoint'
        ? typedDevicePoint(detail, row, windows, dual, dual && symbolByView.get(dual.view))
        : typedVariable(detail, row, windows, symbolByView, { part, rows, details, panels }))
      if (role) {
        ;(out.deviceRoles ??= []).push(role)
        continue
      }
      if (detail.kind === 'plcPower') {
        ;(out.signalConflictRowIds ??= []).push(detail.rowId)
        if (windows) markPowerContact(windows, row, detail.multiline.variantId, detail.multiline.object)
      } else (out.describedRowIds ??= []).push(detail.rowId)
    }
    // Keep the actual signal in linkPointDesc. A bus code is neither a
    // terminal number nor an ADS dictionary ID. Never displace review notes.
    const src = part.eplan_source
    const templates = src?.variant?.function_templates.length ? src.variant.function_templates : src?.part.function_templates
    for (const { templateIndex, rowId } of out.templateRows ?? []) {
      const row = rows[rowId - 1]
      if (row?.id !== rowId || row.featureDesc) continue
      const fields = new Map(templates?.[templateIndex])
      if (fields.get('functiondefcategory') !== '300' || fields.get('functiondefgroup') !== '4') continue
      const code = fields.get('plcbussystem')?.trim()
      const port = fields.get('plcbusinterface')?.trim()
      const labels: string[] = []
      if (code && code !== '0') labels.push('EPLAN bus system: ' + code)
      if (port) labels.push('Bus interface: ' + port)
      if (labels.length) row.featureDesc = labels.join(' · ')
    }
    return out
  }

  /**
   * 部件主功能极数。用于「断路器」→ 单相/两极/三极/四极 的细化。
   *
   * 双记法：西门子 `1 2 3 4` 纯数字 ÷2；ABB `1/2 2/1` 斜杠计数。
   */
  private partPoleCount(part: Part): number {
    const main =
      part.features.find((f) => f.feature_type === 'function-template' && f.is_main) ??
      part.features.find((f) => f.feature_type === 'function-template')
    if (!main) return 0
    const pins = main.pins?.length ? main.pins : this.pinsFromProperties(main)
    return poleCountFromTokens(pins)
  }

  /** Prefer the manifest's one unambiguous, in-budget product photo. */
  private originalPicture(part: Part): Asset | null {
    const photos = part.eplan_source?.manifest_items?.filter(item =>
      item.kind.toLowerCase() === 'picture' && item.role.toLowerCase() === 'picturefile')
    if (photos?.length === 1 && photos[0].resolved) {
      const filename = photos[0].locator.split(/[\\/]/).pop()?.toLowerCase()
      // The shared asset may carry a different owner's filename. Prefer
      // this part's byte-verified bindings and reject ambiguous basenames.
      const bindings = part.picture_files?.filter(([name]) => name.toLowerCase() === filename)
      if (bindings && bindings.length !== 1) return null
      const originals = [...new Set(part.image_asset_ids)].map(id => this.assetById.get(id))
        .filter((a): a is Asset => !!a && ['image/jpeg', 'image/png'].includes(a.mime_type ?? '') &&
          (bindings ? a.id === bindings[0][1] : a.metadata.role === 'picture' && a.filename.toLowerCase() === filename))
      if (originals.length === 1 && originals[0].data.length) return originals[0]
    }
    return null
  }

  private fallbackPicture(part: Part, supplemental: Set<string>): Asset | null {
    const ids = [part.thumbnail_asset_id, ...part.image_asset_ids].filter(Boolean) as string[]
    for (const id of ids) {
      if (supplemental.has(id)) continue
      const a = this.assetById.get(id)
      if (a && a.mime_type !== 'image/tiff' && assetBytes(a.data).length &&
          String(a.mime_type ?? '').startsWith('image/')) return a
    }
    return null
  }

  private buildLayoutVariants(part: Part, baseName: string): AdsLayout['variants'] {
    const variants: AdsLayout['variants'] = []
    if (part.model_2d?.prims?.length) {
      const r = layoutVariantFromModel(part.model_2d, 'A', `l_${baseName}_`)
      if (r) variants.push(r.variant)
    }
    // One layout resource per material. Keep each panel's original letter,
    // even when the preceding view is empty or its geometry cannot be fitted.
    const panels = (part.variants ?? []).filter(v => v.function_type === 6 && v.symbol?.prims?.length)
      .sort((a, b) => a.variant_id - b.variant_id)
    for (const panel of panels) {
      const name = macroVariantLetter(panel.variant_id)
      if (!name || variants.some(v => v.type === name)) {
        if (!name || name !== 'A' || !part.model_2d) {
          this.push('warning', 'LAYOUT_VARIANT_CONFLICT', `部件 ${part.part_number} 面板变体编号重复或越界，跳过 ${panel.variant_id}`)
        }
        continue
      }
      const variant = this.fitPanel(part, panel, baseName, name)
      if (variant) variants.push(variant)
    }
    return variants
  }

  // Keep the user's mounting default and reserve every source letter, even
  // for empty panels. Diagram dimensions must never feed back into the part.
  private appendReferenceLayouts(part: Part, layout: AdsLayout, baseName: string,
    drawings: ReturnType<typeof edzGraphicViews>['references']) {
    const panels = (part.variants ?? []).filter(v => v.function_type === 6)
    if (layout.variants[0]?.type !== 'A' || !panels.some(p => p.variant_id === 0 && p.symbol?.prims?.length) ||
        panels.some(p => !macroVariantLetter(p.variant_id) || p.macro_source?.path !== drawings[0].path)) return
    let next = Math.max(...panels.map(p => p.variant_id)) + 1
    for (const { model, description } of drawings) {
      const name = macroVariantLetter(next++)
      if (!name) break
      const ref = layoutVariantFromModel(model, name, `l_${baseName}_ref_${name}_`, description)
      if (ref) layout.variants.push(ref.variant)
    }
  }

  private fitPanel(part: Part, ft6: EplanVariant, baseName: string, name: string) {
    // 同一 EMA 可能兼有 ft1 和 ft6，布局仅取 ft6 变体。
    const srcPath = ft6.macro_source?.path
    if (srcPath) {
      this.push(
        'info',
        'MACRO_2D_PANEL',
        `部件 ${part.part_number} 厂商宏 ${srcPath} 的 2D 面板变体（ft6）用于布局图形`,
        { partNumber: part.part_number, macroPath: srcPath },
      )
    }
    const dims = this.dims(part)
    if (this.standalone) {
      // Draw in the original millimetres. The graphic envelope is not
      // evidence of the product's physical dimensions.
      const b = symbolBounds(ft6.symbol.prims)
      if (!b) return null
      dims.width = b.maxX - b.minX
      dims.height = b.maxY - b.minY
    }
    if (!(dims.width > 0) || !(dims.height > 0)) {
      this.push('info', 'LAYOUT_NO_DIMS', `部件 ${part.part_number} 缺宽高，未产布局`)
      return null
    }
    const fit = fitSymbol(ft6.symbol, dims.width, dims.height)
    if (!fit) return null
    const r = layoutVariantFromModel(
      { width: fit.contentWidth, height: fit.contentHeight, prims: fit.prims },
      name,
      name === 'A' ? `l_${baseName}_` : `l_${baseName}_${name}_`,
    )
    return r?.variant ?? null
  }

  private dims(part: Part): { width: number; height: number; depth: number } {
    const get = (k: string) => {
      const a = part.attributes.find((x) => x.key === k)
      const v = a ? Number.parseFloat(a.value) : NaN
      return Number.isFinite(v) ? v : 0
    }
    return { width: get('width'), height: get('height'), depth: get('depth') }
  }

  /* ---------------------------------------------------------------- *
   * 材料
   * ---------------------------------------------------------------- */

  private buildMaterial(part: Part, refs: BuiltRefs): AdsMaterial {
    const brand = this.brandById.get(part.brand_id)
    const categoryPath = part.category_path?.length
      ? part.category_path
      : (part.category_id ? this.categoryById.get(part.category_id)?.path ?? [] : [])

    if (!categoryPath.length) {
      this.push('warning', 'NO_CATEGORY', `部件 ${part.part_number} 无分类路径，导入会 throw「部件分组路径为空」`)
    }

    // 功能行已在 buildPartResources 算过（含名称覆盖），复用避免重复诊断
    const featureRows = refs.featureRows ?? this.buildFeatures(part)
    const other: AdsMaterialOtherAttributes = {
      attributes: this.buildAttributes(part),
      features: featureRows,
    }
    const accessories = this.buildRelatedItems(part, 'accessory', refs)
    const external = refs.accessoryRows?.filter(r => !r.resolved).length ?? 0
    if (external) this.push('info', 'ACCESSORY_EXTERNAL',
      `部件 ${part.part_number} 的 ${external} 条附件引用无唯一包内目标，已按原部件号保留`)
    const components = this.buildRelatedItems(part, 'component', refs)
    const unresolved = refs.componentRows?.filter(r => !r.resolved).length
    if (unresolved) this.push('info', 'COMPONENT_UNRESOLVED',
      `部件 ${part.part_number} 的 ${unresolved} 条子件引用无唯一包内目标，已按原部件号保留`)
    if (accessories.length) other.accessoryItems = accessories
    if (components.length) other.componentGroupItems = components

    // ---- 扩展备注（裁决 2）----
    //
    // `otherAttributes` 顶层自定义键可活到服务器：PHe 只改 attributes 内 17 键，
    // zHe/QHe 只换 attributes/features，Fvt 的排除清单不含顶层未知键。
    const plan = refs.macroPlan
    const provenance = this.macroProvenanceNotes(part, !!refs.macroRefKey)
    if (refs.approximateRowIds?.length) {
      provenance.push({ code: 'FEATURE_APPROX', message: `近似映射功能行 ${refs.approximateRowIds.join(', ')}，请按原模板确认` })
    }
    if (refs.describedRowIds?.length) {
      const message = `功能行 ${refs.describedRowIds.join(', ')} 用原生符号和功能说明保留类型，ADS 无对应的唯一功能定义`
      provenance.push({ code: 'FEATURE_DESCRIBED', message })
      this.push('info', 'FEATURE_DESCRIBED', message, { partNumber: part.part_number })
    }
    if (refs.signalConflictRowIds?.length) {
      const message = `功能行 ${refs.signalConflictRowIds.join(', ')} 的源功能定义为 PE，连接点说明为 FE。两者均保留，请核对接地用途`
      provenance.push({ code: 'FEATURE_SIGNAL_CONFLICT', message })
      this.push('warning', 'FEATURE_SIGNAL_CONFLICT', message, { partNumber: part.part_number })
    }
    const pending = refs.ema?.flatMap(v => v.unresolved ?? []) ?? []
    if (pending.length) {
      const message = `仍有 ${pending.length} 条库引用未确定端点关系，未生成对应的接线`
      provenance.push({ code: 'EMA_UNRESOLVED', message })
      this.push('warning', 'EMA_UNRESOLVED', message, { partNumber: part.part_number })
    }
    const applied = refs.ema?.flatMap(v => v.libraryAnchors?.filter(a => a.applied) ?? []) ?? []
    if (applied.length) {
      const message = `按库定义定位 ${applied.length} 条引用，未从无代号端点推断端子编号`
      provenance.push({ code: 'EMA_ANCHORS', message })
      this.push('info', 'EMA_ANCHORS', message, { partNumber: part.part_number })
    }
    if (refs.emaDescriptionCount) {
      provenance.push({ code: 'EMA_SIGNALS', message: `从同一 EMA 主变体的 A186 补充了 ${refs.emaDescriptionCount} 个连接点说明` })
    }
    if (refs.ema?.some(v => v.markers?.length || v.transfers?.length || v.connections || v.invalidBridgeCount || v.bridges.length || v.devices?.length)) {
      provenance.push({ code: 'EMA_TOPOLOGY', message: '保留电位传递和连接标记供核对，未将电位桥转换为导线' })
    }
    const candidates = refs.ema?.reduce((n, v) => n + (v.topology?.candidates.length ?? 0), 0) ?? 0
    if (candidates) {
      const count = refs.ema!.reduce((n, v) => n + (v.topology?.routes?.length ?? 0), 0)
      const wires = refs.ema!.reduce((n, v) => n + (v.nativeWires?.length ?? 0), 0)
      const status = wires ? `已按本地引脚模型写入 ${wires} 条实验性导线，请在目标平台核对` :
        this.requestedWires ? '路径或引脚模型未通过完整核对，未生成导线' : '仅供复核，未生成导线'
      const message = `发现 ${candidates} 段同轴相向的候选连接，追踪到 ${count} 条端点间路径，${status}`
      this.push('info', 'EMA_CANDIDATES', message, { partNumber: part.part_number })
      provenance.push({ code: 'EMA_CANDIDATES', message })
    }
    if (this.opts.emitMacros && !refs.windowMacro && part.variants?.some(v => v.function_type === 1 &&
        v.ema_functions?.some(f => f.special && f.master === '22'))) {
      const message = '双端设备宏的对象、槽位或几何未能完整匹配，已跳过独立窗口宏'
      provenance.push({ code: 'EMA_DUAL_INCOMPLETE', message })
      this.push('info', 'EMA_DUAL_INCOMPLETE', message, { partNumber: part.part_number })
    }
    const networkContacts = refs.ema?.flatMap(v =>
      v.windowPins?.filter(l => l.symbolName === 'NWB1CPPOJIC') ?? []) ?? []
    if (networkContacts.length) {
      const numbered = networkContacts.filter(l => l.qualifiedLabel).length
      const message = `${networkContacts.length} 个网络端点按功能近似使用 NWB1CPPOJIC，其中 ${numbered} 个保留源端子代号。未指定系统引脚 ID。`
      provenance.push({ code: 'EMA_NETWORK_APPROX', message })
      this.push('warning', 'EMA_NETWORK_APPROX', message, { partNumber: part.part_number })
    }
    const wireIssues = refs.ema?.flatMap(v => v.wireIssues ?? []) ?? []
    if (wireIssues.length) {
      const message = '窗口宏接线未启用或未通过核对。' + wireIssues.join('、')
      provenance.push({ code: 'EMA_WIRE_MODELS', message })
      this.push(this.requestedWires ? 'warning' : 'info', 'EMA_WIRE_MODELS', message, { partNumber: part.part_number })
    }
    if (this.standalone) {
      provenance.push({ code: 'STANDALONE_EMA', message: '独立 EMA 使用内容生成的占位编号，无物料模板。' })
      if (part.variants?.some(v => v.function_type === 10)) {
        provenance.push({ code: 'EMA_3D', message: '3D 表示未转为可编辑模型，预览图仅供参考。' })
      }
    }
    const conflicts = refs.ema?.flatMap(v => v.windowPins?.filter(p => p.definitionConflict) ?? []) ?? []
    if (conflicts.length) {
      const message = `${conflicts.map(p => p.qualifiedLabel).join('、')} 在 EMA 中为 PE，部件模板为常规连接点。仅保留代号与位置，未指定接地功能或关联功能行。`
      provenance.push({ code: 'EMA_POINT_CONFLICT', message })
      this.push('warning', 'EMA_POINT_CONFLICT', message, { partNumber: part.part_number })
    }
    const strips = refs.ema?.filter(v => v.plcKind === 'strip') ?? []
    if (strips.length) {
      const message = `已生成 ${strips.length} 个 PLC 插头视图，保留端点描述，未推断针号或关联物料行。`
      this.push('info', 'EMA_PLC_STRIP', message, { partNumber: part.part_number })
      provenance.push({ code: 'EMA_PLC_STRIP', message })
    }
    const boxes = refs.ema?.filter(v => v.plcKind === 'box') ?? []
    if (boxes.length) {
      const native = boxes.flatMap(v => v.plcFrames ?? []).filter(f => f.native).length
      const fallback = boxes.reduce((n, v) => n + (v.plcBoxCount ?? 0), 0) - native
      const adapted = boxes.flatMap(v => v.plcFrames?.flatMap(f => f.adaptedBase ?? []) ?? [])
      const message = `已生成 ${native} 个原生 PLC 盒子，${fallback} 个保留源图轮廓。`
      if (adapted.length) {
        const common = adapted.filter(p => p.role === 'common').length
        const detail = `为满足盒子基准点要求，${common} 个公共端、${adapted.length - common} 个网络插口改用 DCP，原坐标与端子属性保留。`
        this.push('warning', 'EMA_PLC_BASE', detail, { partNumber: part.part_number })
        provenance.push({ code: 'EMA_PLC_BASE', message: detail })
      }
      this.push('info', 'EMA_PLC_BOX', message, { partNumber: part.part_number })
      provenance.push({ code: 'EMA_PLC_BOX', message })
    }
    const points = refs.ema?.flatMap(v => v.windowPins?.flatMap(l => l.plc ? [l.plc] : []) ?? []) ?? []
    if (points.length) {
      const mapped = points.filter(p => p.address).length
      const conflicts = points.filter(p => p.conflict).length
      const native = points.filter(p => p.nativeCode != null).length
      const note = native ? `使用目标平台 PLC 地址属性 ${this.plcCode}。` :
        mapped ? '未提供目标属性定义，地址仅写入功能文本与扩展数据。' : '未从通道号推算项目地址。'
      const message = `PLC 输入输出共 ${points.length} 个视图端点，已写入地址 ${mapped} 个，原生属性 ${native} 个，冲突 ${conflicts} 个。${note}`
      this.push(conflicts || native < mapped ? 'warning' : 'info', 'EMA_PLC_ADDRESS', message, { partNumber: part.part_number })
      provenance.push({ code: 'EMA_PLC_ADDRESS', message })
    }
    if (boxes.some(v => v.hiddenPlcPin != null)) {
      const message = '隐藏插头的点号只作占位，保留源位置和两侧断点，未生成可见端子。'
      this.push('warning', 'EMA_PLC_HIDDEN', message, { partNumber: part.part_number })
      provenance.push({ code: 'EMA_PLC_HIDDEN', message })
    }
    const skipped = this.opts.emitMacros && refs.ema?.filter(v => !v.plcKind &&
      !refs.windowMacro?.graphics?.some(g => g.functionType === v.functionType && g.variantId === v.variantId) &&
      v.objects?.some(o => o.special ? o.master === '1' && o.definition.join('/') === '301/1/1' :
        o.master === '352' && o.definition[0] === '300'))
    if (skipped && skipped.length) {
      const message = `${skipped.length} 个 PLC 视图缺少可逐点核对的端子或完整几何，未生成对应窗口视图。`
      const views = skipped.map(v => [v.functionType, v.variantId])
      provenance.push({ code: 'EMA_PLC_SKIPPED', message, detail: { views } })
      this.push('warning', 'EMA_PLC_SKIPPED', message, { partNumber: part.part_number, views })
    }
    if (refs.deviceBox && refs.windowMacro && refs.deviceBox.views < refs.windowMacro.count - (refs.windowMacro.graphics?.length ?? 0)) {
      const message = '设备盒边框与原始几何或端点未能唯一匹配，相关视图保留绘制轮廓。'
      provenance.push({ code: 'DEVICE_BOX_OUTLINE', message, detail: refs.deviceBox })
      this.push('warning', 'DEVICE_BOX_OUTLINE', message, { partNumber: part.part_number, ...refs.deviceBox })
    }
    const drawings = refs.windowMacro?.graphics ?? []
    const placements = drawings.reduce((n, v) => n + v.symbols, 0)
    const pinless = drawings.filter(v => v.pinless).length
    const tags = drawings.reduce((n, v) => n + v.omittedFields, 0)
    if (placements || pinless) {
      const message = `按源位置生成 ${placements} 个系统符号，另有 ${pinless} 个无端子视图关联独立符号资源。请核对网络插口、双端触点与外框的显示。`
      provenance.push({ code: 'EMA_EDITABLE', message })
      this.push('info', 'EMA_EDITABLE', message, { partNumber: part.part_number })
    }
    const defaults = drawings.reduce((n, v) => n + v.renderedTags, 0)
    if (tags || defaults) {
      const message = `${defaults} 个设备标识按源宏默认值写入可编辑文字，不随项目自动编号。${tags} 个缺少唯一默认值，仅保留位置。`
      provenance.push({ code: 'EMA_DYNAMIC_TAG', message })
      this.push(tags ? 'warning' : 'info', 'EMA_DYNAMIC_TAG', message, { partNumber: part.part_number })
    }
    if (refs.windowMacro && refs.windowMacro.graphicCount > pinless) {
      const message = `${refs.windowMacro.graphicCount - pinless} 个视图仅保留图形与文字，未创建电气端点或导线。请核对未解析的库符号和动态字段。`
      provenance.push({ code: 'EMA_GRAPHIC_ONLY', message, detail: refs.windowMacro })
      this.push('warning', 'EMA_GRAPHIC_ONLY', message, { partNumber: part.part_number })
    }
    if (refs.windowMacro && refs.windowMacro.count > refs.windowMacro.graphicCount) {
      const message = refs.macroRefKey ? '材料已绑定原始 EMA 窗口宏。Eleace 按宏重建功能行，原始行保留在 ADS 的 otherAttributes.features。' :
        this.standalone ? '独立窗口宏保留设备连接点，未生成物料功能行。' :
        '已生成独立窗口宏，未绑定材料以保留功能行。放置后请核对连接点代号和方向。'
      provenance.push({ code: 'EMA_WINDOW_MACRO', message, detail: refs.windowMacro })
      this.push('info', 'EMA_WINDOW_MACRO', message, { partNumber: part.part_number, ...refs.windowMacro })
    }
    for (const note of provenance) {
      if (note.code === 'MACRO_SERIES_MISMATCH') {
        this.push('warning', note.code, note.message, { partNumber: part.part_number, ...note.detail })
      }
    }
    if (this.opts.emitExtensionRemark && plan) {
      const ext = buildExtension({
        featureRows,
        plan: refs.windowMacro && refs.macroRefKey
          ? { ...plan, eligible: true, blockers: [], rows: [] }
          : refs.macroRefKey ? plan : { ...plan, eligible: false },
        overrides: refs.overrides,
        // 宏来源诚实性同样进扩展备注（裁决 2：报告 + 备注两处都要）
        notes: [
          ...provenance,
          ...this.edzSymbolAttrNotes(part),
        ],
      })
      if (refs.approximateRowIds?.length) ext.approximateRowIds = refs.approximateRowIds
      if (refs.functionDetails?.length) ext.functionDetails = refs.functionDetails
      if (refs.supplyPairs?.length) ext.supplyPairs = refs.supplyPairs
      if (refs.describedRowIds?.length) ext.describedRowIds = refs.describedRowIds
      if (refs.signalConflictRowIds?.length) ext.signalConflictRowIds = refs.signalConflictRowIds
      if (refs.templateRows?.length) ext.templateRows = refs.templateRows
      if (refs.accessoryRows?.length) ext.accessoryRows = refs.accessoryRows
      if (refs.documentPictures?.length) ext.documentPictures = refs.documentPictures
      if (refs.componentRows?.length) ext.componentRows = refs.componentRows
      if (refs.ema?.length) ext.emaConnections = refs.ema
      if (refs.windowMacro) ext.windowMacroRefKey = refs.windowMacro.refKey
      if (refs.deviceRows) {
        for (const row of ext.features ?? []) {
          const pin = refs.deviceRows.get(row.id)
          if (!pin) continue
          row.macroSymbol = { library: 'SPECIAL', name: 'DCP', variant: pin.variant }
          row.macroPins = [pin.label]
        }
      }
      if (this.standalone) {
        const src = part.source_data
        ext.standaloneEma = {
          syntheticPartNumber: true, macroName: part.name,
          version: typeof src?.version === 'string' ? src.version : undefined,
          pxfVersion: typeof src?.pxfVersion === 'string' ? src.pxfVersion : undefined,
        }
      }
      if (part.eplan_source) ext.eplanSource = part.eplan_source
      const sourceViews = part.variants?.flatMap(v => v.ema_view ? [{
        path: v.macro_source?.path, functionType: v.function_type, variantId: v.variant_id, ...v.ema_view,
      }] : [])
      if (sourceViews?.length) ext.sourceViews = sourceViews
      ;(other as Record<string, unknown>)[EXTENSION_KEY] = ext
    }

    // ---- 逐部件报告（裁决 2+4）----
    const catalog = catalogFields(part, !!brand?.name.trim())
    this.partReports.push(this.buildPartReport(part, refs, featureRows, provenance, catalog))

    const spec = [...catalog.ratings]
    const variant = variantId(part)
    if (variant) spec.push('Variant: ' + variant)
    spec.push(...catalog.variantRatings, ...catalog.propertyLabels, ...catalog.partRatings)
    spec.push(...accessoryLabels(part, refs, accessories.length))
    // ADS 1.0 only defines a number and a client ID on a component item.
    // Expose the exact quantity in readable text even without extension remarks.
    for (const row of refs.componentRows ?? []) {
      const variant = row.variant ? ' [variant ' + row.variant + ']' : ''
      const quantity = row.quantity ? ' × ' + row.quantity : ''
      spec.push('Component ' + row.partNumber + variant + quantity)
    }
    const material: AdsMaterial = {
      refKey: this.materialRef(part),
      materialNo: part.part_number || undefined,
      name: part.name || undefined,
      orderNo: part.order_number || undefined,
      model: part.type_number || undefined,
      description: catalog.description || undefined,
      unit: catalog.unit,
      name2: catalog.name2,
      name3: catalog.name3,
      specification: spec.join(' · ') || undefined,
      categoryPath,
      materialSourceId: ADS_MATERIAL_SOURCE_ID,
      otherAttributes: JSON.stringify(other),
    }
    if (brand) {
      material.brandName = brand.name
      material.brandRefKey = brandKey(brand.name)
      if (brand.source_code) material.brandAbbreviation = brand.source_code
    } else if (part.brand_id) {
      // 悬空 brand_id：不能静默丢品牌（导入后材料无品牌，用户难以察觉）
      this.push(
        'error',
        'INVALID_BRAND_REF',
        `材料 ${part.part_number} 的 brand_id=${part.brand_id} 在包内 brands 中不存在，已省略品牌`,
        { partNumber: part.part_number, brandId: part.brand_id },
      )
    }
    const seriesName = catalog.hasSeriesLabel ? catalog.seriesName : this.seriesForPart(part)?.name
    if (brand && seriesName) {
      material.seriesName = seriesName
      material.seriesRefKey = seriesKey(brandKey(brand.name), seriesName)
    }
    if (refs.pictureRefKey) material.pictureRefKey = refs.pictureRefKey
    if (refs.layoutRefKey) material.layoutRefKey = refs.layoutRefKey
    if (refs.macroRefKey) material.macroRefKey = refs.macroRefKey
    if (part.accessory) material.accessory = true
    if (components.length) material.componentGroup = true
    return material
  }

  /**
   * 逐部件报告：facts（得到了什么）/ losses（丢了什么）/ notes（需注意什么）。
   * 范式取自 OpenECraft `report.rs` 的 `PartFacts{items,problems}` 分离。
   */
  /**
   * 宏来源说明（report 与扩展备注共用，避免两处判定漂移）。
   *
   * - `MACRO_SYNTHESIZED`：产了宏但无厂商原理图宏（ft1/2/4）⇒ 宏是合成的，
   *   不是厂商原始放置组合，用户需知道这点。
   * - `MACRO_2D_PANEL`：仅描述 ft6 变体，不能据此排除同文件的原理图变体。
   */
  private macroProvenanceNotes(part: Part, hasMacro: boolean): PartReport['notes'] {
    const out: PartReport['notes'] = []
    if (hasMacro) {
      const src = (part.variants ?? []).find(
        (v) => isSchematicMacroSource(v.function_type) && v.macro_source,
      )
      const srcPath = src?.macro_source?.path
      const decision = categoryFromMacroPath(srcPath)
      if (decision.basis === 'synthesized') {
        out.push({
          code: 'MACRO_SYNTHESIZED',
          message: '无厂商原理图宏（ft1/2/4），宏由功能行合成，非厂商原始放置组合',
          detail: { category: decision.category },
        })
      }
    }
    const ft6 = (part.variants ?? []).find((v) => v.function_type === 6 && v.symbol?.prims?.length)
    const panelPath = ft6?.macro_source?.path
    if (panelPath) {
      out.push({
        code: 'MACRO_2D_PANEL',
        message: `厂商宏 ${panelPath} 的 2D 面板变体（ft6）仅用于布局图形`,
        detail: { macroPath: panelPath, functionType: 6 },
      })
    }
    // Compare like-for-like family prefixes (ACS510 vs ACS550). A vendor may
    // intentionally share drawings, so keep the declared reference unchanged.
    const model = part.type_number?.match(/^([a-z]+)(\d+)(?:[-_.]|$)/i)
    if (model) {
      const paths = new Set(part.variants?.map(v => v.macro_source?.path))
      for (const path of paths) {
        const family = path?.split(/[\\/]/).pop()?.match(/^([a-z]+)(\d+)(?:[-_.]|$)/i)
        if (family && family[1].toUpperCase() === model[1].toUpperCase() && family[2] !== model[2]) {
          out.push({
            code: 'MACRO_SERIES_MISMATCH',
            message: `型号 ${part.type_number} 引用不同系列的宏 ${path}，已保留厂商引用，请核对适用性`,
            detail: { model: part.type_number, macroPath: path },
          })
        }
      }
    }
    return out
  }

  /**
   * 厂商 `functiontemplate@symbol` 属性的诚实性说明（裁决 2：报告 + 扩展备注两处）。
   *
   * 这条链**尚未打通**：属性是四段 `库;?;EPLAN标准号;变量`，第三段不是 ADS 号
   * （实测 `IEC_symbol;1;1;0` 是 13/14 常开辅助 = ADS S(IEC;181)，而 IEC;1 在
   * ADS 762 条表里不存在）。当前仍走功能定义 + 极数推断，原值在此留证。
   * 详见 `symbol-number.ts` 头部三方案权衡。
   */
  private edzSymbolAttrNotes(part: Part): PartReport['notes'] {
    const raws = [
      ...new Set(
        (part.features ?? [])
          .map((f) => String(f.properties?.symbol ?? '').trim())
          .filter((s) => s !== ''),
      ),
    ]
    if (!raws.length) return []
    const parsed = raws.map((r) => parseEdzSymbolAttr(r)!).filter(Boolean)
    return [
      {
        code: 'SYMBOL_ATTR_UNRESOLVED',
        message:
          `厂商模板给了 ${raws.length} 个 symbol 属性（${raws.join(' / ')}），` +
          `格式为四段 库;?;EPLAN标准号;变量，其号非 ADS 平台序号，无权威映射可用；` +
          `符号仍由功能定义 + 极数推断，原值已留证`,
        detail: {
          raws,
          // 第二段含义未确证，原样带出不解释
          segment2: [...new Set(parsed.map((p) => p.segment2))],
          eplanNumbers: parsed.map((p) => p.eplanNumber),
          wellFormed: parsed.every((p) => p.wellFormed),
        },
      },
    ]
  }

  private buildPartReport(
    part: Part,
    refs: BuiltRefs,
    featureRows: readonly AdsMaterialFeatureItem[],
    provenance: PartReport['notes'],
    catalog: ReturnType<typeof catalogFields>,
  ): PartReport {
    const plan = refs.macroPlan
    const hasMacro = !!refs.macroRefKey
    const losses: PartReport['losses'] = []
    const notes: PartReport['notes'] = []

    if (hasMacro && plan) {
      // 宏路径必然丢失的功能行字段（逐行逐字段，带原值可回溯）
      for (const row of featureRows) {
        const lost = extractLostFields(row)
        for (const [field, value] of Object.entries(lost)) {
          losses.push({
            kind: 'feature-field',
            field,
            message: `功能行 ${row.id} 的 ${field} 在宏路径下不导入（原值已存扩展备注）`,
            value,
          })
        }
      }
      for (const r of plan.rows) {
        if (r.pins == null && r.sourcePins.length) {
          losses.push({
            kind: 'pin',
            field: 'linkPointIndex',
            message: `功能「${r.featureDefinition}」用符号 ${r.symbol.symbolName} 的系统默认代号，EDZ 原值不生效`,
            value: r.sourcePins,
          })
        }
      }
      notes.push(...plan.rows.flatMap((r) => r.notes))
    } else if (plan && !plan.eligible) {
      notes.push(...plan.blockers)
    }
    for (const o of refs.overrides ?? []) {
      notes.push({
        code: 'NAME_OVERRIDE',
        message: `${o.field}: ${JSON.stringify(o.from)} → ${JSON.stringify(o.to)}（${o.reason}）`,
        detail: { ...o },
      })
    }

    // 宏来源诚实性（用户裁决：收进转换报告 + 扩展备注）
    notes.push(...provenance)
    // 厂商 symbol 属性未解析的诚实说明（与宏是否产出无关，两处都记）
    notes.push(...this.edzSymbolAttrNotes(part))

    const schematic = (part.variants ?? []).filter(v => isSchematicMacroSource(v.function_type))
    const source = part.eplan_source
    const plcViews = refs.ema?.filter(v => v.plcKind) ?? []
    const plcPins = plcViews.flatMap(v => v.windowPins ?? [])
    const sourceAttributes = (source?.part.attributes.length ?? 0) + (source?.variant?.attributes.length ?? 0)
    return {
      materialNo: part.part_number || part.id,
      name: part.name || undefined,
      facts: {
        macro: hasMacro,
        sourceAttributeCount: sourceAttributes,
        ...(plcViews.length && {
          plcViewCount: plcViews.length,
          plcBoxCount: plcViews.reduce((n,v) => n + (v.plcBoxCount ?? 0), 0),
          plcNativeBoxCount: plcViews.flatMap(v => v.plcFrames ?? []).filter(f => f.native).length,
          plcChannelCount: plcPins.filter(l => l.plc?.channel != null).length,
          plcAdaptedBaseCount: plcViews.flatMap(v => v.plcFrames ?? []).filter(f => f.adaptedBase).length,
          plcNativeAddressCount: plcPins.filter(l => l.plc?.nativeCode != null).length,
          plcAddressCount: plcPins.filter(l => l.plc?.address).length,
          plcAddressConflictCount: plcPins.filter(l => l.plc?.conflict).length,
          plcPinCount: plcPins.length,
          plcMappedRowCount: plcPins.filter(l => l.featureRowId != null).length,
          plcNetworkPinCount: plcPins.filter(l => l.symbolName === 'NWB1CPPOJIC').length,
          plcHiddenPinCount: plcViews.filter(v => v.hiddenPlcPin != null).length,
        }),
        schematicViewCount: schematic.length,
        source3DViewCount: part.variants?.filter(v => v.function_type === 10).length ?? 0,
        decodedPinCount: schematic.reduce((n, v) => n + (v.symbol?.pins?.length ?? 0), 0),
        multilinePrimCount: schematic.reduce((n, v) => n + (v.function_type === 1 ? v.symbol?.prims?.length ?? 0 : 0), 0),
        renderedPrimCount: refs.renderedPrimCount ?? 0,
        graphicOnlyCount: refs.windowMacro?.graphicCount ?? 0,
        pinlessGroupCount: refs.windowMacro?.graphics?.filter(v => v.grouped).length ?? 0,
        pinlessSymbolCount: refs.windowMacro?.graphics?.filter(v => v.pinless).length ?? 0,
        placedSymbolCount: refs.windowMacro?.graphics?.reduce((n, v) => n + v.symbols, 0) ?? 0,
        ...(refs.approximateRowIds?.length && { approximateRowCount: refs.approximateRowIds.length }),
        ...(refs.describedRowIds?.length && { describedRowCount: refs.describedRowIds.length }),
        ...(refs.signalConflictRowIds?.length && { signalConflictRowCount: refs.signalConflictRowIds.length }),
        ...(refs.ema?.length && {
          emaDescriptionCount: refs.emaDescriptionCount,
          recoveredReferenceCount: refs.ema.reduce((n, v) => n + (v.libraryAnchors?.filter(a => a.applied).length ?? 0)
            + (v.resolvedReferences?.length ?? 0), 0),
          unresolvedReferenceCount: refs.ema.reduce((n, v) => n + (v.unresolved?.length ?? 0), 0),
          unnamedAnchorCount: refs.ema.reduce((n, v) => n + v.pins.filter(p => p.unnamed).length, 0),
          groupedPortCount: refs.ema.reduce((n, v) => n + (v.groupedPorts?.length ?? 0), 0),
          candidateSegmentCount: refs.ema.reduce((n, v) => n + (v.topology?.candidates.length ?? 0), 0),
          candidateRouteCount: refs.ema.reduce((n, v) => n + (v.topology?.routes?.length ?? 0), 0),
          untracedSegmentCount: refs.ema.reduce((n, v) =>
            n + (v.topology?.untraced?.reduce((m, group) => m + group.segments.length, 0) ?? 0), 0),
          routePinRowCount: refs.ema.reduce((n, v) => n + v.pins.filter(p => p.featureRowId != null).length, 0),
          blockedSegmentCount: refs.ema.reduce((n, v) => n + (v.topology?.blocked.length ?? 0), 0),
          addressedTransferCount: refs.ema.reduce((n, v) => n + (v.topology?.transferPins.length ?? 0), 0),
          logicRowCount: refs.ema.reduce((n, v) =>
            n + (v.objects?.reduce((m, o) => m + (o.logic?.rows.length ?? 0), 0) ?? 0), 0),
          dualPointCount: refs.ema.reduce((n, v) => n + (v.windowPins?.filter(p =>
            p.symbolName === 'DCP2' && v.pins[p.pin].slot === 1).length ?? 0), 0),
          foldedPointCount: refs.ema.reduce((n, v) => n + (v.foldedPins?.length ?? 0), 0),
          wireIssues: refs.ema.flatMap(v => v.wireIssues ?? []),
          nativeJunctionCount: refs.ema.reduce((n, v) => n + (v.nativeJunctions?.length ?? 0), 0),
          sharedSegmentCount: refs.ema.reduce((n, v) => {
            const seen = new Set<number>(), shared = new Set<number>()
            for (const r of v.topology?.routes ?? []) for (const i of r.segments) {
              if (seen.has(i)) shared.add(i)
              seen.add(i)
            }
            return n + shared.size
          }, 0),
          nativeWireCount: refs.ema.reduce((n, v) => n + (v.nativeWires?.length ?? 0), 0),
          windowPinCount: refs.ema.reduce((n, v) => n + (v.windowPins?.length ?? 0), 0),
          uniqueWindowRowCount: refs.ema.reduce((n, v) =>
            n + (v.windowPins?.filter(p => p.featureRowId !== undefined).length ?? 0), 0),
          peGroupMatchCount: refs.ema.reduce((n, v) => n + (v.windowPins?.filter(p => p.peGroup).length ?? 0), 0),
          junctionCount: refs.ema.reduce((n, v) => n + (v.connections?.junctions?.length ?? 0), 0),
          bridgeCount: refs.ema.reduce((n, v) =>
            n + v.bridges.length + (v.devices?.reduce((m, d) => m + d.bridges.length, 0) ?? 0), 0),
          markerCount: refs.ema.reduce((n, v) => n + (v.markers?.length ?? 0), 0),
          transferCount: refs.ema.reduce((n, v) => n + (v.transfers?.length ?? 0), 0),
        }),
        ...(refs.windowMacro && { windowMacroVariantCount: refs.windowMacro.count }),
        macroRowCount: hasMacro ? (refs.windowMacro ? featureRows.length : plan?.rows.length ?? 0) : 0,
        symbolCount: refs.symbolCount ?? 0,
        layoutCount: refs.layoutRefKey ? 1 : 0,
        layoutVariantCount: refs.layoutVariantCount ?? 0,
        referenceLayoutCount: refs.referenceLayoutCount ?? 0,
        pictureCount: refs.pictureRefKey ? 1 : 0,
        documentPictureVariantCount: refs.pictureRefKey ? refs.documentPictures?.length ?? 0 : 0,
        featureRowCount: featureRows.length,
        componentCount: refs.componentRows?.length ?? 0,
        componentQuantityCount: refs.componentRows?.filter(r => r.quantity).length ?? 0,
        unresolvedComponentCount: refs.componentRows?.filter(r => !r.resolved).length ?? 0,
        ...(part.eplan_source && {
          nestedPropertyCount: catalog.propertyCount,
          propertyLabelCount: catalog.propertyLabels.length,
          descriptionEntryCount: catalog.descriptionEntries,
          sourceTemplateCount: part.eplan_source.variant?.function_templates.length ||
            part.eplan_source.part.function_templates.length,
          mappedTemplateCount: (refs.templateRows?.length || part.features.some(f => f.feature_type === 'function-template'))
            ? featureRows.filter(row => row.featureDefinition || (row.symbolName && row.symbolLibraryName)).length : 0,
          parsedTemplateCount: part.features.filter(f => f.feature_type === 'function-template' || f.feature_type === 'terminal').length
            + (source?.device_boxes?.length ?? 0) + (refs.additionalTemplates ?? 0),
          deviceBoxTemplateCount: source?.device_boxes?.length ?? 0,
          nativeDeviceBoxCount: refs.deviceBox?.primary ? 1 : 0,
          nativeDeviceBoxViewCount: refs.deviceBox?.views ?? 0,
          noteFieldCount: source?.note_fields?.length ?? 0,
          seriesFromNoteCount: catalog.seriesName ? 1 : 0,
          specificationValueCount: catalog.ratings.length + catalog.variantRatings.length +
            catalog.propertyLabels.length + catalog.partRatings.length,
          variantValueCount: catalog.variantRatings.length,
          originalPicture: refs.originalPicture,
          accessoryPositionCount: refs.accessoryRows?.length ?? 0,
          externalAccessoryCount: refs.accessoryRows?.filter(r => !r.resolved).length ?? 0,
          sourcePreserved: this.opts.emitExtensionRemark && !!plan,
        }),
        macroSymbols: hasMacro && refs.windowMacro ? ['DC', 'DCP'] : hasMacro
          ? [...new Set((plan?.rows ?? []).map((r) => r.symbol.symbolName))]
          : [],
      },
      losses,
      notes,
    }
  }

  /** 没有明确的系列标签时，沿用引擎给出的品牌系列与部件号匹配。 */
  private seriesForPart(part: Part): Series | null {
    const list = this.seriesByBrand.get(part.brand_id) ?? []
    if (!list.length) return null
    const no = (part.part_number || '').toUpperCase()
    return list.find((s) => no.includes(s.name.toUpperCase())) ?? null
  }

  private buildAttributes(part: Part): AdsMaterialAttributes {
    const attrs: AdsMaterialAttributes = {}
    for (const a of part.attributes) {
      if (!ATTR_KEYS.has(a.key)) continue
      this.applyAttr(attrs, a)
    }
    // Prefer the manufacturer's declared area over the reader's f32
    // width × height calculation. ADS 6104 uses square millimetres.
    const source = part.eplan_source
    if (source?.length_unit === 'mm') {
      const key = 'P_ARTICLE_MOUNTINGSPACE'
      const raw = (new Map(source.variant?.attributes).get(key) ?? new Map(source.part.attributes).get(key))?.trim()
      if (raw && /^\d+(?:[.,]\d+)?$/.test(raw)) {
        const area = Number(raw.replace(',', '.'))
        if (Number.isFinite(area) && area > 0) attrs.spaceRequirement = area
      }
    }
    // 6104 需占面积：缺失时按宽×高补（与 DHe 一致）
    if (attrs.spaceRequirement == null) {
      const w = attrs.width
      const h = attrs.height
      if (typeof w === 'number' && typeof h === 'number') attrs.spaceRequirement = w * h
    }
    return attrs
  }

  private applyAttr(attrs: AdsMaterialAttributes, a: Attribute): void {
    const raw = String(a.value ?? '').trim()
    if (!raw) return
    if (a.key === 'externalPlacement') {
      attrs.externalPlacement = /^(true|1|是|yes)$/i.test(raw)
      return
    }
    if (NUMERIC_ATTRS.has(a.key)) {
      const v = Number.parseFloat(raw)
      if (Number.isFinite(v)) (attrs as Record<string, unknown>)[a.key] = v
      else this.push('info', 'ATTR_NOT_NUMERIC', `属性 ${a.key}="${raw}" 非数值，已跳过`)
      return
    }
    ;(attrs as Record<string, unknown>)[a.key] = raw
  }

  /**
   * 功能行。
   *
   * 每个 `function-template` 功能产一行；`connection-point` 功能**不单独产行**
   * （它们是同一功能模板下的物理连接点，代号汇总进 `linkPointIndex`）。
   *
   * `linkPointIndex` 用 pins 串（空格分隔），对齐网格「连接点代号」列。
   */
  private buildFeatures(part: Part, refs: BuiltRefs = {}, points = templateTargets(part),
    indices?: Map<Feature, number>, ports: ReturnType<typeof unnumberedTemplates> = []): AdsMaterialFeatureItem[] {
    if (this.standalone) return []
    const templates = part.features.filter((f) => f.feature_type === 'function-template')
    const rows: AdsMaterialFeatureItem[] = []
    const text = [part.name, part.description, part.type_number, part.part_number]
      .filter(Boolean)
      .join(' ')

    const cable = cableTemplates(part, templates)
    const group = cable ?? (!templates.length && !ports.length ? connectorTemplates(part) : undefined)
    if (group) {
      if (!group.length) {
        const kind = cable ? '电缆定义和芯线' : '插头定义和插针'
        this.push('warning', 'FEATURE_UNMAPPED',
          `部件 ${part.part_number} 的${kind}模板缺失或不一致，未推断功能行`,
          { partNumber: part.part_number, variant: variantId(part) })
        return []
      }
      refs.additionalTemplates = group.length - templates.length
      refs.templateRows = group.map((_, templateIndex) => ({ templateIndex, rowId: templateIndex + 1 }))
      for (const { row, target } of group) {
        if (target) this.registerFeature(target)
        rows.push(row)
      }
      return rows
    }
    if (!templates.length && !ports.length) {
      // An explicitly empty sibling (e.g. NFD) shares the product name
      // with populated variants. That name is not a source of templates.
      const source = part.eplan_source
      if (this.siblingVariants.has(part) && source?.variant && !source.variant.function_templates.length &&
          !source.part.function_templates.length && this.partsById.get(part.id)?.some(p => connectorTemplates(p)?.length)) return []
      // EDZ 里附件（信号触点 / 脱扣器 / 母排 / 机械件）常无功能模板。
      // 名称里的 `nNO+mNC` 是厂商明示构成，据此补功能行；否则只记诊断。
      const synthesized = this.synthesizeFeatures(part, text)
      if (synthesized.length) {
        this.push(
          'info',
          'FEATURE_SYNTHESIZED',
          `部件 ${part.part_number} 无功能模板，按名称声明补 ${synthesized.length} 条功能行`,
          { partNumber: part.part_number, rows: synthesized.length },
        )
        return synthesized
      }
      this.push('info', 'NO_FEATURE_TEMPLATE', `部件 ${part.part_number} 无功能模板且名称无触点声明，未产功能行`)
      return rows
    }

    // Optical and USB sockets may omit the designation between numbered
    // ports. Insert them in XML order before assigning row IDs and links.
    let nextPort = 0
    const insertPortsBefore = (index: number) => {
      while (nextPort < ports.length && ports[nextPort].index < index) {
        const port = ports[nextPort++]
        this.registerFeature(switchPort)
        const rowId = rows.length + 1
        rows.push({ ...port.row, id: rowId })
        ;(refs.templateRows ??= []).push({ templateIndex: port.index, rowId })
      }
    }
    templates.forEach((f, i) => {
      const templateIndex = indices?.get(f)
      if (templateIndex != null) insertPortsBefore(templateIndex)
      const point = points.get(f)
      if (point?.placeholder) return
      const pins = point?.labels ??
        (f.pins?.length ? f.pins : this.pinsFromProperties(f)).flatMap(pin => pin.split('¶')).filter(Boolean)
      const kind = f.properties?.kind || undefined
      const inferred = point ? { ...point, via: 'eplan' } : inferFeature({
        text: `${text} ${f.name}`,
        poleCount: poleCountFromPins(pins),
        kind,
        pins,
      })
      if (!inferred.target) {
        if (!this.opts.allowUnmappedFeatures) {
          this.push(
            'warning',
            'FEATURE_UNMAPPED',
            `部件 ${part.part_number} 功能「${f.name}」(kind=${kind ?? '-'}) 无唯一名系统功能定义，已跳过该功能行`,
            { partNumber: part.part_number, kind, pins },
          )
          return
        }
      }
      const target = inferred.target
      if (target && !point?.symbolOnly) {
        this.featureTargets.set(target.featureDefinition, target)
        this.registerFeature(target)
        if (inferred.approximate) {
          ;(refs.approximateRowIds ??= []).push(rows.length + 1)
          // An explicit selection must pass the two-row check later or the
          // export fails. A successful selection is no longer approximate.
          const selected = (point?.description === 'L/+' || point?.description === 'N/-') &&
            this.opts.dualSupplyModes.some(c => c.materialNo === part.part_number && c.plug === point.plug)
          if (!selected) this.push(
            'warning',
            'FEATURE_APPROX',
            `部件 ${part.part_number} 功能「${f.name}」近似映射到「${target.featureDefinition}」，导入前请确认`,
            { partNumber: part.part_number, via: inferred.via, target: target.featureDefinition },
          )
        }
      }

      const row: AdsMaterialFeatureItem = {
        id: rows.length + 1,
        linkPointIndex: pins.length ? pins.join(' ') : null,
        linkPointDesc: point?.description || this.descFromPins(part, pins),
        // A pinless box template may have been omitted. Its first pin is not the box.
        isMainFunction: !point?.connection && (f.is_main === true || (i === 0 && !templates.some((x) => x.is_main))),
      }
      if (point?.plug) row.plugLocationAuto = point.plug
      if (point?.featureDesc) row.featureDesc = point.featureDesc
      if (point?.symbolOnly) {
        row.symbolLibraryName = point.symbolOnly === 'ANT' ? 'IEC_SYS_Symbol' : 'SPECIAL'
        row.symbolName = point.symbolOnly
      } else if (target) {
        row.featureDefinition = target.featureDefinition
        // 只有「库名 + 符号名」同时存在才写（ZHe：只有其中一个会被跳过）
        if (target.symbolName && target.symbolLibraryName) {
          row.symbolName = target.symbolName
          row.symbolLibraryName = target.symbolLibraryName
        }
      }
      // camelCase 列透传（导入侧 YHe 映射为码）
      for (const [k, v] of Object.entries(f.properties ?? {})) {
        if (FEATURE_PASSTHROUGH.has(k) && v != null && v !== '') {
          ;(row as Record<string, unknown>)[k] = String(v)
        }
      }
      if (templateIndex != null) {
        const link = { templateIndex, rowId: rows.length + 1 }
        ;(refs.templateRows ??= []).push(link)
        if (point?.detail) (refs.functionDetails ??= []).push({ ...link, ...point.detail })
      }
      rows.push(row)
    })
    insertPortsBefore(Infinity)
    return rows
  }

  private pinsFromProperties(f: Feature): string[] {
    const s = f.properties?.pins
    return s ? String(s).split(/\s+/).filter(Boolean) : []
  }

  /**
   * 无功能模板时补功能行，两条路径：
   *
   * 1. **厂商明示触点构成**（`1NO+1NC` / `2NO` / `2NC`）——按 EPLAN 惯例生成
   *    标准代号（NO → 13/14、23/24…；NC → 21/22、31/32…），逐组落常开/常闭。
   *    代号非 EDZ 原值，记 `FEATURE_PINS_SYNTHESIZED` 警告。
   * 2. **无触点声明但名称可判类别**（分励/欠电压/过电压脱扣器、汇流排、机械件）——
   *    走 `inferFeature` 的关键词表落系统功能定义，**不造连接点代号**
   *    （EDZ 无该数据，凭空编号会误导接线）。
   *
   * 两条都不成立才放弃（宁可少一行，不可让整包导入 throw）。
   */
  private synthesizeFeatures(part: Part, text: string): AdsMaterialFeatureItem[] {
    // 逐字段取首个含声明者：name 与 description 常重复同一串，
    // 拼接后会把 `1NO+1NC` 累加成 2NO+2NC。
    const decl =
      [part.name, part.description, part.type_number]
        .map((s) => declaredContacts(s ?? ''))
        .find((d) => d != null) ?? null
    if (!decl) return this.synthesizeByKeyword(part, text)
    const text2 = part.name || part.description || ''
    const groups = auxPinGroups(decl)
    const rows: AdsMaterialFeatureItem[] = []
    groups.forEach((pins, i) => {
      const inferred = inferFeature({ text: text2, poleCount: 1, pins })
      if (!inferred.target) return
      const target = inferred.target
      this.registerFeature(target)
      const row: AdsMaterialFeatureItem = {
        id: rows.length + 1,
        linkPointIndex: pins.join(' '),
        linkPointDesc: this.descFromPins(part, pins),
        isMainFunction: i === 0,
        featureDefinition: target.featureDefinition,
      }
      if (target.symbolName && target.symbolLibraryName) {
        row.symbolName = target.symbolName
        row.symbolLibraryName = target.symbolLibraryName
      }
      rows.push(row)
    })
    if (rows.length) {
      this.push(
        'warning',
        'FEATURE_PINS_SYNTHESIZED',
        `部件 ${part.part_number} 连接点代号按名称声明（${decl.no}NO+${decl.nc}NC）推导，非 EDZ 原值，导入前请核对`,
        { partNumber: part.part_number, declared: `${decl.no}NO+${decl.nc}NC` },
      )
    }
    return rows
  }

  /**
   * 无触点声明时按名称类别补**一条**功能行。
   *
   * 只写 `featureDefinition`（+ 成对符号名），**不写 linkPointIndex**：
   * EDZ 对这类附件既无功能模板也无连接点，代号无从得知。
   * 近似映射（`approximate`）记 `FEATURE_APPROX`，由用户导入前确认。
   */
  private synthesizeByKeyword(part: Part, text: string): AdsMaterialFeatureItem[] {
    const inferred = inferFeature({ text, poleCount: 0 })
    const target = inferred.target
    if (!target) return []
    this.featureTargets.set(target.featureDefinition, target)
    this.registerFeature(target)
    const row: AdsMaterialFeatureItem = {
      id: 1,
      linkPointIndex: null,
      linkPointDesc: '',
      isMainFunction: true,
      featureDefinition: target.featureDefinition,
    }
    if (target.symbolName && target.symbolLibraryName) {
      row.symbolName = target.symbolName
      row.symbolLibraryName = target.symbolLibraryName
    }
    this.push(
      'info',
      'FEATURE_BY_NAME',
      `部件 ${part.part_number} 无功能模板与连接点，按名称类别落「${target.featureDefinition}」，未写连接点代号`,
      { partNumber: part.part_number, target: target.featureDefinition, via: inferred.via },
    )
    if (inferred.approximate) {
      this.push(
        'warning',
        'FEATURE_APPROX',
        `部件 ${part.part_number} 名称类别近似映射到「${target.featureDefinition}」，导入前请确认`,
        { partNumber: part.part_number, via: inferred.via, target: target.featureDefinition },
      )
    }
    return [row]
  }

  /** 连接点描述：汇总该功能 pins 的接线能力（截面积 / 根数） */
  private descFromPins(part: Part, pins: string[]): string {
    const cps = (part.connection_points ?? []).filter((c) => pins.includes(c.pin))
    if (!cps.length) return ''
    const uniq = new Map<string, string>()
    for (const c of cps) {
      const parts: string[] = []
      if (c.min_cross_section != null && c.max_cross_section != null) {
        parts.push(`${c.min_cross_section}-${c.max_cross_section} mm²`)
      }
      if (c.max_wires != null) parts.push(`最多 ${c.max_wires} 根`)
      if (parts.length) uniq.set(c.pin, parts.join('，'))
    }
    return [...uniq.entries()].map(([pin, d]) => `${pin}: ${d}`).join('; ')
  }

  // Identical order numbers can identify several XML variants. Only the
  // package key is qualified. Never invent an order or material number.
  private materialRef(part: Part): string {
    return materialKey(part.part_number, part.id, this.siblingVariants.get(part))
  }

  private buildRelatedItems(
    part: Part,
    kind: 'accessory' | 'component',
    refs: BuiltRefs,
  ): Array<{ materialNo: string; clientId: string }> {
    const out: Array<{ materialNo: string; clientId: string }> = []
    for (const rel of part.relationships ?? []) {
      if (rel.relationship_type !== kind) continue
      const props = rel.properties
      const fromXml = kind === 'accessory' ? props?.source === 'accessoryposition'
        : ['assemblyposition', 'componentposition'].includes(props?.source?.toLowerCase())
      const candidates = (this.partsById.get(rel.target_part_id) ?? []).filter(p =>
        !fromXml || (p.source_number === props.partNumber && (!props.variant || variantId(p) === props.variant)))
      const target = candidates.length === 1 ? candidates[0] : undefined
      const no = target?.part_number || props?.partNumber
      if (!no?.trim()) {
        this.push('info', 'REL_UNRESOLVED', `部件 ${part.part_number} 的 ${kind} 目标 ${rel.target_part_id} 无物料号，已跳过`)
        continue
      }
      const clientId = kind + (out.length + 1)
      out.push({ materialNo: no, clientId })
      const link = { clientId, resolved: !!target, ...(target && { targetRefKey: this.materialRef(target) }) }
      const scope = props?.scope
      const position = fromXml && (scope === 'part' || scope === 'variant')
        ? { scope: scope as 'part' | 'variant', sourceIndex: Number(props.sourceIndex) } : undefined
      if (kind === 'component') {
        refs.componentRows ??= []
        refs.componentRows.push({ ...link, ...position, partNumber: props?.partNumber || no,
          variant: props?.variant, quantity: props?.quantity })
      } else if (position) {
        refs.accessoryRows ??= []
        refs.accessoryRows.push({ ...link, ...position })
      }
    }
    return out
  }

  /** 部件主功能对应的系统功能定义（供符号 featurePath） */
  private resolvePartFeature(part: Part): FeatureTarget | null {
    const main = part.features.find((f) => f.feature_type === 'function-template' && f.is_main)
      ?? part.features.find((f) => f.feature_type === 'function-template')
    if (!main) return null
    const pins = main.pins?.length ? main.pins : this.pinsFromProperties(main)
    const text = [part.name, part.description, part.type_number, part.part_number, main.name]
      .filter(Boolean)
      .join(' ')
    return inferFeature({
      text,
      poleCount: poleCountFromPins(pins),
      kind: main.properties?.kind,
    }).target
  }

  private registerFeature(target: Pick<FeatureTarget, 'featureDefinition' | 'featurePath'>): void {
    const key = `${target.featurePath.join('/')}::${target.featureDefinition}`
    if (this.features.has(key)) return
    const seq = this.seq.alloc('feature', target.featurePath, target.featureDefinition)
    this.features.set(key, {
      refKey: featureKey(target.featurePath, target.featureDefinition, seq),
      name: target.featureDefinition,
      featurePath: target.featurePath,
    })
  }

  /* ---------------------------------------------------------------- *
   * 校验
   * ---------------------------------------------------------------- */

  private validateReferences(pkg: AdsPackage): void {
    const brands = new Set(pkg.resources.brands.map((b) => b.refKey))
    const series = new Set(pkg.resources.brands.flatMap((b) => b.series.map((s) => s.refKey)))
    const pictures = new Map(pkg.resources.pictures.map((p) => [p.refKey, p]))
    const layouts = new Map(pkg.resources.layouts.map((l) => [l.refKey, l]))
    const macros = new Map(pkg.resources.macros.map((x) => [x.refKey, x]))

    for (const m of pkg.materials) {
      if (m.brandRefKey && !brands.has(m.brandRefKey)) {
        this.push('error', 'INVALID_BRAND_REF', `材料 ${m.materialNo} 引用不存在的品牌 ${m.brandRefKey}`)
      }
      if (m.seriesRefKey && !series.has(m.seriesRefKey)) {
        this.push('error', 'INVALID_SERIES_REF', `材料 ${m.materialNo} 引用不存在的系列 ${m.seriesRefKey}`)
      }
      // 导入器对解析不到的资源名直接 throw，故这里必须是 error
      if (m.pictureRefKey) {
        const p = pictures.get(m.pictureRefKey)
        if (!p?.name?.trim()) {
          this.push('error', 'INVALID_PICTURE_REF', `材料 ${m.materialNo} 主图 ref=${m.pictureRefKey} 未解析到名称`)
        }
      }
      if (m.layoutRefKey) {
        const l = layouts.get(m.layoutRefKey)
        if (!l?.name?.trim()) {
          this.push('error', 'INVALID_LAYOUT_REF', `材料 ${m.materialNo} 布局 ref=${m.layoutRefKey} 缺少名称`)
        }
      }
      // GHe 对解析不到名称的宏直接 throw「材料 … 符号宏 ref=… 缺少名称」
      if (m.macroRefKey) {
        const x = macros.get(m.macroRefKey)
        if (!x?.name?.trim()) {
          this.push('error', 'INVALID_MACRO_REF', `材料 ${m.materialNo} 宏 ref=${m.macroRefKey} 缺少名称`)
        } else if (!x.variants?.length) {
          this.push('error', 'MACRO_NO_VARIANT', `材料 ${m.materialNo} 宏 ${x.name} 无变体`)
        }
      }
    }

    // refKey 唯一性
    const seen = new Set<string>()
    for (const list of [pkg.materials, pkg.resources.pictures, pkg.resources.layouts, pkg.resources.macros, pkg.resources.symbols, pkg.resources.features]) {
      for (const item of list as Array<{ refKey: string }>) {
        if (seen.has(item.refKey)) {
          this.push('error', 'DUP_REFKEY', `refKey 重复: ${item.refKey}`)
        }
        seen.add(item.refKey)
      }
    }
  }

  private push(severity: Severity, code: string, message: string, context?: Record<string, unknown>): void {
    this.diagnostics.push({ severity, code, message, ...(context ? { context } : {}) })
  }
}

/** 变体名：A, B, C…（平台首变体缺省 'A'） */
function variantName(i: number): string {
  return String.fromCharCode(65 + (i % 26))
}

// ADS picture variant names are free-form. Do not wrap back to the primary A.
function pictureLetter(index: number): string {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = variantName(n - 1) + name
  return name
}

export interface MapResult {
  pkg: AdsPackage
  diagnostics: MapDiagnostic[]
}

/** 映射并返回诊断（不打印，交由调用方决定如何呈现） */
export function mapToAdsWithDiagnostics(pkg: IntermediatePackage, options?: MapOptions): MapResult {
  const mapper = new AdsMapper(options)
  const out = mapper.mapToAds(pkg)
  return { pkg: out, diagnostics: mapper.getDiagnostics() }
}

/** 兼容旧签名：只返回包 */
export function mapToAds(pkg: IntermediatePackage, options?: MapOptions): AdsPackage {
  return mapToAdsWithDiagnostics(pkg, options).pkg
}

export type { Diagnostic }
