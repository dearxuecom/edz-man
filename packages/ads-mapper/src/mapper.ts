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
import { fitSymbol } from './geometry.js'
import { inferFeature, poleCountFromPins, type FeatureTarget } from './feature-map.js'
import { auxPinGroups, declaredContacts } from './pin-codes.js'
import {
  planMacro,
  poleCountFromTokens,
  type MacroPlan,
  type PinPolicy,
  type SymbolPolicy,
} from './macro-map.js'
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
   * 是否产出 2D 宏资源（Phase 2b）。默认 **false**（保持 Phase 1 行为）。
   *
   * 开启后：功能行全部可解析的部件会额外产一个 `SYMBOL_MACRO`，
   * 材料挂 `macroRefKey`。**注意**：一旦挂宏，平台 `QHe` 会用宏内容
   * 完全覆盖 features，部分功能行字段必然丢失（见 `report.ts`）。
   * 丢失的原值会写进 `otherAttributes.edzImport` 扩展备注。
   */
  emitMacros?: boolean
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
  pictureRefKey?: string
  layoutRefKey?: string
  macroRefKey?: string
  featureRows?: AdsMaterialFeatureItem[]
  overrides?: EdzImportExtension['overrides']
  macroPlan?: MacroPlan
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
  private opts: Required<MapOptions>
  private root: string

  private brandById = new Map<string, Brand>()
  private categoryById = new Map<string, Category>()
  private assetById = new Map<string, Asset>()
  private partById = new Map<string, Part>()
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
    this.opts = {
      rootFolder: options.rootFolder ?? DEFAULT_ROOT,
      emitSymbols: options.emitSymbols ?? true,
      emitLayouts: options.emitLayouts ?? true,
      emitPictures: options.emitPictures ?? true,
      allowUnmappedFeatures: options.allowUnmappedFeatures ?? false,
      emitMacros: options.emitMacros ?? false,
      macroSymbolPolicy: options.macroSymbolPolicy ?? 'shortest',
      macroPinPolicy: options.macroPinPolicy ?? 'override-verified',
      nameOverride: options.nameOverride ?? 'off',
      emitExtensionRemark: options.emitExtensionRemark ?? true,
    }
    this.root = this.opts.rootFolder
  }

  mapToAds(pkg: IntermediatePackage): AdsPackage {
    this.diagnostics = []
    this.seq = new SeqAllocator()
    this.features.clear()
    this.featureTargets.clear()
    this.partReports = []
    this.report = null

    this.brandById = new Map(pkg.brands.map((b) => [b.id, b]))
    this.categoryById = new Map(pkg.categories.map((c) => [c.id, c]))
    this.assetById = new Map(pkg.assets.map((a) => [a.id, a]))
    this.partById = new Map(pkg.parts.map((p) => [p.id, p]))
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

    const materials: AdsMaterial[] = []
    for (const part of pkg.parts) {
      const built = this.buildPartResources(part, symbols, layouts, pictures, macros)
      materials.push(this.buildMaterial(part, built))
    }

    const resources: AdsResources = {
      categoryTree: this.buildTree(pkg.categories.map((c) => c.path)),
      folderTrees: {
        macro: this.buildTree(macros.map((m) => m.folderPath)),
        mainImage: this.buildTree(pictures.map((p) => p.folderPath)),
        layout: this.buildTree(layouts.map((l) => l.folderPath)),
      },
      brands: this.buildBrands(pkg.brands),
      macros,
      pictures,
      layouts,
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
    this.report = buildReport({ parts: this.partReports })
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

  private buildBrands(brands: Brand[]): AdsBrand[] {
    return brands.map((b) => {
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
  ): BuiltRefs {
    const folder = this.partFolder(part)
    const baseName = sanitizeResourceName(part.part_number || part.name || part.id, 'part')
    const out: BuiltRefs = {}

    // ---- 主图（位图）----
    if (this.opts.emitPictures) {
      const asset = this.pickPictureAsset(part)
      if (asset) {
        const ext = extOfMime(asset.mime_type)
        const name = withExt(baseName, ext)
        const seq = this.seq.alloc('picture', folder, name)
        const refKey = symbolKey(folder, name, seq)
        pictures.push({
          refKey,
          name,
          description: part.description || undefined,
          representationType: '11',
          type: 1,
          folderPath: folder,
          variants: [pictureVariant(toDataUrl(asset.data, asset.mime_type || 'image/png'))],
        })
        out.pictureRefKey = refKey
      } else {
        this.push('info', 'NO_PICTURE', `部件 ${part.part_number} 无内联位图，未产主图`)
      }
    }

    // ---- 布局（ft6 安装面 / model_2d）----
    if (this.opts.emitLayouts) {
      const variant = this.buildLayoutVariant(part, baseName)
      if (variant) {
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
          variants: [variant],
        })
        out.layoutRefKey = refKey
      }
    }

    // ---- 原理图符号（ft1 多线）----
    if (this.opts.emitSymbols) {
      const ft1 = (part.variants ?? []).filter((v) => v.function_type === 1 && v.symbol?.prims?.length)
      if (ft1.length) {
        const name = `${baseName}_符号`
        const seq = this.seq.alloc('symbol', folder, name)
        const refKey = symbolKey(folder, name, seq)
        const variants = ft1
          .map((v, i) => symbolVariant(v, variantName(i), '1', `s${seq}_${i}_`))
          .filter((r): r is NonNullable<typeof r> => r != null)
        if (variants.length) {
          const target = this.resolvePartFeature(part)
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
    // 必须放在 buildFeatures 之后才能拿到功能行；这里先算一遍功能行
    // （buildMaterial 会再算一次，两者都是纯函数，结果一致）。
    const featureRows = this.buildFeatures(part)
    const override = applyNameOverride(part, featureRows, this.opts.nameOverride)
    const rows = override.rows
    out.featureRows = rows
    out.overrides = override.records

    const plan = planMacro(rows, {
      symbolPolicy: this.opts.macroSymbolPolicy,
      pinPolicy: this.opts.macroPinPolicy,
      poleCount: this.partPoleCount(part),
    })
    out.macroPlan = plan

    if (this.opts.emitMacros) {
      if (plan.eligible) {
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
          const srcPath = (src?.macro_source as { path?: string } | undefined)?.path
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

  /** 主图候选：优先 thumbnail，其次首个有位图的 image 资产 */
  private pickPictureAsset(part: Part): Asset | null {
    const ids = [part.thumbnail_asset_id, ...part.image_asset_ids].filter(Boolean) as string[]
    for (const id of ids) {
      const a = this.assetById.get(id)
      if (a && assetBytes(a.data).length && String(a.mime_type ?? '').startsWith('image/')) return a
    }
    return null
  }

  /**
   * 布局变体：优先 `model_2d`（已是 mm/y 向下）；
   * 否则用 ft6 安装面符号按物理宽高 `fitSymbol` 拟合（front_view.rs 算法）。
   */
  private buildLayoutVariant(part: Part, baseName: string) {
    if (part.model_2d?.prims?.length) {
      const r = layoutVariantFromModel(part.model_2d, 'A', `l_${baseName}_`)
      if (r) return r.variant
    }
    const ft6 = (part.variants ?? []).find((v) => v.function_type === 6 && v.symbol?.prims?.length)
    if (!ft6) return null
    // 诚实记录：厂商 GROUPSYMBOLMACRO 指向的是 2D 面板/安装面宏（ft6），
    // 不是原理图宏。它只能产布局图形，不能用来放原理图。
    const srcPath = (ft6.macro_source as { path?: string } | undefined)?.path
    if (srcPath) {
      this.push(
        'info',
        'MACRO_2D_PANEL',
        `部件 ${part.part_number} 厂商宏 ${srcPath} 是 2D 面板宏（ft6），已用作布局图形，非原理图宏`,
        { partNumber: part.part_number, macroPath: srcPath },
      )
    }
    const dims = this.dims(part)
    if (!(dims.width > 0) || !(dims.height > 0)) {
      this.push('info', 'LAYOUT_NO_DIMS', `部件 ${part.part_number} 缺宽高，未产布局`)
      return null
    }
    const fit = fitSymbol(ft6.symbol, dims.width, dims.height)
    if (!fit) return null
    const r = layoutVariantFromModel(
      { width: fit.contentWidth, height: fit.contentHeight, prims: fit.prims },
      'A',
      `l_${baseName}_`,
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
    const accessories = this.buildRelatedItems(part, 'accessory')
    const components = this.buildRelatedItems(part, 'component')
    if (accessories.length) other.accessoryItems = accessories
    if (components.length) other.componentGroupItems = components

    // ---- 扩展备注（裁决 2）----
    //
    // `otherAttributes` 顶层自定义键可活到服务器：PHe 只改 attributes 内 17 键，
    // zHe/QHe 只换 attributes/features，Fvt 的排除清单不含顶层未知键。
    const plan = refs.macroPlan
    if (this.opts.emitExtensionRemark && plan) {
      const ext = buildExtension({
        featureRows,
        plan: refs.macroRefKey ? plan : { ...plan, eligible: false },
        overrides: refs.overrides,
        // 宏来源诚实性同样进扩展备注（裁决 2：报告 + 备注两处都要）
        notes: [
          ...this.macroProvenanceNotes(part, !!refs.macroRefKey),
          ...this.edzSymbolAttrNotes(part),
        ],
      })
      ;(other as Record<string, unknown>)[EXTENSION_KEY] = ext
    }

    // ---- 逐部件报告（裁决 2+4）----
    this.partReports.push(this.buildPartReport(part, refs, featureRows))

    const material: AdsMaterial = {
      refKey: materialKey(part.part_number, part.id),
      materialNo: part.part_number || undefined,
      name: part.name || undefined,
      orderNo: part.order_number || undefined,
      model: part.type_number || undefined,
      description: part.description || undefined,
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
    const series = this.seriesForPart(part)
    if (brand && series) {
      material.seriesName = series.name
      material.seriesRefKey = seriesKey(brandKey(brand.name), series.name)
    }
    if (refs.pictureRefKey) material.pictureRefKey = refs.pictureRefKey
    if (refs.layoutRefKey) material.layoutRefKey = refs.layoutRefKey
    if (refs.macroRefKey) material.macroRefKey = refs.macroRefKey
    if (part.accessory) material.accessory = true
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
   * - `MACRO_2D_PANEL`：厂商 GROUPSYMBOLMACRO 指向的是 ft6 2D 面板宏，
   *   只能作布局图形，不能放原理图。
   */
  private macroProvenanceNotes(part: Part, hasMacro: boolean): PartReport['notes'] {
    const out: PartReport['notes'] = []
    if (hasMacro) {
      const src = (part.variants ?? []).find(
        (v) => isSchematicMacroSource(v.function_type) && v.macro_source,
      )
      const srcPath = (src?.macro_source as { path?: string } | undefined)?.path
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
    const panelPath = (ft6?.macro_source as { path?: string } | undefined)?.path
    if (panelPath) {
      out.push({
        code: 'MACRO_2D_PANEL',
        message: `厂商宏 ${panelPath} 是 2D 面板宏（ft6），仅用作布局图形，不能放原理图`,
        detail: { macroPath: panelPath, functionType: 6 },
      })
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
    notes.push(...this.macroProvenanceNotes(part, hasMacro))
    // 厂商 symbol 属性未解析的诚实说明（与宏是否产出无关，两处都记）
    notes.push(...this.edzSymbolAttrNotes(part))

    return {
      materialNo: part.part_number || part.id,
      name: part.name || undefined,
      facts: {
        macro: hasMacro,
        macroRowCount: hasMacro ? (plan?.rows.length ?? 0) : 0,
        symbolCount: 0,
        layoutCount: refs.layoutRefKey ? 1 : 0,
        pictureCount: refs.pictureRefKey ? 1 : 0,
        featureRowCount: featureRows.length,
        macroSymbols: hasMacro
          ? [...new Set((plan?.rows ?? []).map((r) => r.symbol.symbolName))]
          : [],
      },
      losses,
      notes,
    }
  }

  /** EDZ 无系列字段；仅当引擎给出 series 且部件号命中系列名时关联 */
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
  private buildFeatures(part: Part): AdsMaterialFeatureItem[] {
    const templates = part.features.filter((f) => f.feature_type === 'function-template')
    const rows: AdsMaterialFeatureItem[] = []
    const text = [part.name, part.description, part.type_number, part.part_number]
      .filter(Boolean)
      .join(' ')

    if (!templates.length) {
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

    templates.forEach((f, i) => {
      const pins = f.pins?.length ? f.pins : this.pinsFromProperties(f)
      const kind = f.properties?.kind || undefined
      const inferred = inferFeature({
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
      if (target) {
        this.featureTargets.set(target.featureDefinition, target)
        this.registerFeature(target)
        if (inferred.approximate) {
          this.push(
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
        linkPointDesc: this.descFromPins(part, pins),
        isMainFunction: f.is_main === true || (i === 0 && !templates.some((x) => x.is_main)),
      }
      if (target) {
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
      rows.push(row)
    })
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

  /** 部件组子件 / 附件（只写包内可解析的目标） */
  private buildRelatedItems(
    part: Part,
    kind: 'accessory' | 'component',
  ): Array<{ materialNo: string; clientId: string }> {
    const out: Array<{ materialNo: string; clientId: string }> = []
    let n = 0
    for (const rel of part.relationships ?? []) {
      if (rel.relationship_type !== kind) continue
      const target = this.partById.get(rel.target_part_id)
      const no = target?.part_number || rel.properties?.partNumber
      if (!no) {
        this.push('info', 'REL_UNRESOLVED', `部件 ${part.part_number} 的 ${kind} 目标 ${rel.target_part_id} 不在包内，已跳过`)
        continue
      }
      out.push({ materialNo: no, clientId: `${kind}${++n}` })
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

  private registerFeature(target: FeatureTarget): void {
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