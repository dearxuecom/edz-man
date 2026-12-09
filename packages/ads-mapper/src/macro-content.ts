/**
 * 宏变体 `content` 构造（Phase 2b）。
 *
 * ## 单位与坐标：全程 mm，交给平台换算
 *
 * `GHe`@2166900 的处理顺序（逐字）：
 * ```
 * s(pictures,'picture') → s(layouts,'layout') → s(symbols,'symbol') → l(macros)
 * → LHe(e)                       // 只拆 layouts/pictures，macros 不拆
 * → rHe(e.resources.macros)      // nHe：EA svg → Vde 升格 + mm→px
 * → await CHe(macros,{loadSvg})  // 解析宏内系统符号 + 重建 defs
 * → cHe(macros)                  // lHe：A3 居中 + 20px 网格对齐
 * ```
 * **`rHe` 先于 `cHe`** ⇒ `uHe` 看到的已是升格后的图元（含 position/startPoint/…）
 * ⇒ 宏内基元可以直接写 **EA 精简 svg（mm）**，与 symbols/layouts 走同一条换算链，
 * 无需手写产品形态。（这纠正了早期「宏内必须写产品形态」的判断。）
 *
 * `nHe`@2140238 的三条分支必须记住：
 * - `OP(e)`（有 `svg` 字符串）→ `Vde` 升格，坐标 mm→px ✅ 本模块走这条
 * - `oX(e)`（无 svg 但有 `transform` 对象）→ **原样透传，不缩放** ⇒ 那条路必须写 px
 * - 无 svg 无 transform 且非文本 → **throw**「宏基元图元不是 EA 精简格式」
 *
 * ## symbol 图元只写「引用 + 位置」，几何由平台补
 *
 * `FHe` 收集 `symbolInfo{symbolLibraryName,symbolName,variant}` →
 * `IHe` 拉系统符号变体 → `EHe` 重建整个图元（含 `param.symbol` SVG、
 * `shapeAttr`、`featureInfo`、`attributeRecord`、`linkPointLogic`）。
 * 因此本模块**不产** symbol 的 SVG / defs / featureInfo：
 * - `defs` 由 `CHe` 按解析到的 variantId 重建（写空数组即可）
 * - `offset` **故意省略** —— `EHe` 取系统变体 `content.offset`。
 *   实测系统 offset 不是包围盒中心（O 的 bbox 中心 [5,20]、offset [0,-20]），
 *   自算会让符号错位。
 *
 * ## 布局
 *
 * 每个符号按 4mm 网格纵向堆叠（主功能在最上），x 对齐同一基准。
 * `lHe` 随后整体居中到 A3 中心 [1050,742.5]px 并对齐 20px 网格，
 * 故这里的绝对坐标只需保证**相对关系**正确。
 */

import type { AdsMacroVariant, AdsMacroVariantContent } from './types/ads-schema.js'
import type { EaShape } from './types/ads.js'
import type { MacroRowPlan } from './macro-map.js'

/** EA mm→px 系数（`Fx=5`），仅用于估算占位尺寸，不参与坐标写出 */
const MM_TO_PX = 5

/** 符号行距 mm（4mm 网格 × 10 = 40mm，与实测 QL3 极间距一致） */
const ROW_PITCH_MM = 40

/** 首行基准 mm（`lHe` 会整体居中，绝对值无关紧要） */
const ORIGIN_MM: [number, number] = [100, 100]

export interface MacroContentOptions {
  /** 图元 id 前缀，保证包内唯一 */
  idPrefix?: string
  /** 变体名，缺省 'A' */
  variantName?: string
  /** 额外基元（EA svg，mm），追加在符号之后 */
  extraShapes?: EaShape[]
  /** 行距 mm，缺省 40 */
  rowPitchMm?: number
}

/** 平台连接点分隔符（`fHe` 用 `join("¶")`） */
export const PIN_SEPARATOR = '¶'

/**
 * 构造宏变体。
 *
 * `rows` 必须已按主功能在首位排好（`planMacro` 已处理）——
 * `Kk` → `Wk` 排序后首个图元被视为主功能。
 */
export function macroVariant(
  rows: readonly MacroRowPlan[],
  opts: MacroContentOptions = {},
): AdsMacroVariant | null {
  if (!rows.length) return null
  const prefix = opts.idPrefix ?? 'm'
  const pitch = opts.rowPitchMm ?? ROW_PITCH_MM
  const name = opts.variantName ?? 'A'

  const graphs: AdsMacroVariantContent['graphs'] = []

  rows.forEach((row, i) => {
    const x = ORIGIN_MM[0]
    const y = ORIGIN_MM[1] + i * pitch
    const graph: AdsMacroVariantContent['graphs'][number] = {
      id: `${prefix}sym${i + 1}`,
      type: 'symbol',
      // nHe 的 symbol 分支：`o.position=[$p(u),$p(s)]`（$p = ×5）
      // ⇒ 此处必须写 mm，写 px 会被放大 5 倍。
      position: [x, y],
      rotation: 0,
      symbolInfo: {
        symbolLibraryName: row.symbol.symbolLibraryName,
        symbolName: row.symbol.symbolName,
        // FHe 读 variant ?? variantName，两者都给更稳
        variant: row.symbol.variant,
        variantName: row.symbol.variant,
      } as AdsMacroVariantContent['graphs'][number]['symbolInfo'] & { variant: string },
      fields: {
        featureDefinition: row.featureDefinition,
        mainFunction: row.isMain,
      },
    }
    // offset 故意不写：EHe 取系统 content.offset
    if (row.pins?.length) {
      graph.param = {
        pins: row.pins.map((index, k) => ({
          id: k + 1,
          type: 'none',
          index,
          desc: '',
          rotation: 0,
          direction: k % 2 === 0 ? 'up' : 'down',
          offset: [0, k % 2 === 0 ? -25 : 25],
        })),
      }
    }
    graphs.push(graph)
  })

  // 额外基元：EA 精简 svg（mm），rHe → Vde 自动升格
  for (const [i, sh] of (opts.extraShapes ?? []).entries()) {
    graphs.push({
      id: `${prefix}sh${i + 1}`,
      type: (sh.type ?? 'line') as AdsMacroVariantContent['graphs'][number]['type'],
      svg: sh.svg,
    } as AdsMacroVariantContent['graphs'][number])
  }

  const content: AdsMacroVariantContent = {
    graphs,
    wires: [],
    linkInfos: [],
    // CHe 会按解析到的 variantId 重建；这里留空
    defs: [],
  }

  return {
    name,
    type: name,
    representationType: 'Multi-line',
    content: JSON.stringify(content),
  }
}

/**
 * 估算宏包围盒（mm），仅供诊断/report 使用。
 * 真实尺寸由平台 `lHe` 居中后决定。
 */
export function estimateMacroSize(
  rows: readonly MacroRowPlan[],
  rowPitchMm = ROW_PITCH_MM,
): { widthMm: number; heightMm: number; widthPx: number; heightPx: number } {
  const h = Math.max(rowPitchMm, rows.length * rowPitchMm)
  const w = rowPitchMm
  return { widthMm: w, heightMm: h, widthPx: w * MM_TO_PX, heightPx: h * MM_TO_PX }
}

/**
 * 属性文本（dynamicText）图元。
 *
 * **必须写 EA 码 22001/22002/22003**，不是平台码 3401/3406/3411：
 * `$de`@2119815 的白名单 `SKe` 只认这三个 EA 码并映射到平台码，
 * 其它 code 返回 null ⇒ `rX` 返回 null ⇒ 图元被静默丢弃。
 */
export function attributeTextGraph(
  id: string,
  code: 22001 | 22002 | 22003,
  positionMm: [number, number],
): AdsMacroVariantContent['graphs'][number] {
  const names = { 22001: '部件编号[1]', 22002: '型号[1]', 22003: '订货号[1]' } as const
  return {
    id,
    type: 'dynamicText',
    text: names[code],
    position: positionMm,
    binding: { code, name: names[code] },
  } as AdsMacroVariantContent['graphs'][number]
}