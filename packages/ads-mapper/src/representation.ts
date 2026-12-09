/**
 * 表达类型（representation type）三套编号的**权威**换算。
 *
 * ## 为什么必须单独一个模块：三套编号互不相同，混用必错
 *
 * 本轮取证发现 **三套**编号并存，且 EPLAN 与 ADS 的 2/4 恰好**对调**：
 *
 * | 语义 | EPLAN `MacroFuncType` | ADS 符号码 | ADS 宏级字符串 |
 * |---|---|---|---|
 * | 多线 | **1** | **1** | `Multi-line` |
 * | 单线 | **2** | **4** | `Single-line` |
 * | 总览 | **4** | **2** | `Overview` |
 * | 成对关联参考 | 3 | 3 | — |
 * | 图形 | 5 | 9 | — |
 * | 安装板布局（2D 面板） | **6** | **10** | `D2_layout` |
 * | 3D 安装布局 | **10** | — | — |
 *
 * ### 证据 1：EPLAN 官方 API 文档（逐字）
 * `MacroBoxPropertyList.MACROBOX_REPRESENTATION_TYPE`（属性 #23007）：
 * > 1 = Multi-line, 2 = Single-line, 3 = Pair cross-reference, 4 = Overview,
 * > 5 = Graphic, 6 = Panel layout, 7 = P&I diagram, 8 = Multi-line Fluid power,
 * > 9 = Topology, 10 = 3D mounting layout, 11 = Functional, 12 = Pre-planning.
 *
 * `MacroFuncType` 就是这套编号 —— 由 vendor 代码行为反证：
 * - `ema.rs:693` `single_line: function_type == 2` ⇒ 2 = 单线 ✅
 * - `ema.rs:670` 取 `MacroFuncType == "1"` 作主功能测量 ⇒ 1 = 多线 ✅
 * - `layout.rs:1` 注释「3D macros … `MacroFuncType 10`」⇒ 10 = 3D ✅
 * - `ema.rs:482` 测试把 ft 1/4/6 都归为「非单线」✅
 *
 * ### 证据 2：ADS 官方字典接口（实测快照）
 * `cad/api/symbol/list-symbol-representation-type-brief` 返回：
 * ```
 * 1 Multi-line 多线 / 2 Overview 总览 / 3 Palr cross-reference 成对关联参考
 * 4 Single-line 单线 / 5 Topology 拓扑 / 6 P&I diagram / 7 Functional
 * 8 Pre-planning / 9 Graphic 图形 / 10 D2_layout 2D布局 / 11 Picture 主图
 * ```
 * ⇒ ADS 的 **2=总览、4=单线**，与 EPLAN **正好对调**。
 *
 * ### 证据 3：宏级字符串合法集（bundle 逐字）
 * `rKe = ["Multi-line","Single-line","Overview","D2_layout"]`（`Bde` 校验）
 * `Kk` 只认 `representationType === "Multi-line"` ⇒ 主功能只从多线变体提取。
 *
 * ## 陷阱：bundle 里有一张**错**的显示名表
 *
 * `mHe = {1:"多线", 2:"单线", 9:"图形", 10:"2D布局", 11:"主图"}`（@2149282）
 * 把 **2 标成「单线」**，与官方字典的「2=总览」冲突。
 * 但 `gh`@1910120 写的是 `symbolInfo.representationType = +Te.representationType`
 * （直接取系统符号的码，不经 `mHe`）⇒ **`mHe` 只是某处 UI 显示映射，不是数据契约**。
 * 本模块以**官方字典接口**为准，不采信 `mHe`。
 *
 * ## 与《符号宏导出ADS.md》第 66–70 行一致
 *
 * 指南表格「多线→Multi-line / 符号 rep 1；总览→Overview / rep 2；单线→Single-line / rep 4」
 * 说的是 **ADS 侧**编号，与官方字典吻合。指南没有给 EPLAN 侧编号，
 * 故早期把 `ft2` 当总览、`ft4` 当单线的写法是**错的**，本模块纠正。
 */

/** EPLAN `MacroFuncType`（官方 API #23007） */
export const EPLAN_FUNC_TYPE = {
  MULTI_LINE: 1,
  SINGLE_LINE: 2,
  PAIR_CROSS_REFERENCE: 3,
  OVERVIEW: 4,
  GRAPHIC: 5,
  PANEL_LAYOUT: 6,
  PI_DIAGRAM: 7,
  MULTI_LINE_FLUID: 8,
  TOPOLOGY: 9,
  MOUNTING_3D: 10,
  FUNCTIONAL: 11,
  PRE_PLANNING: 12,
} as const

/** ADS 符号级表达码（官方字典接口实测） */
export const ADS_REP_CODE = {
  MULTI_LINE: 1,
  OVERVIEW: 2,
  PAIR_CROSS_REFERENCE: 3,
  SINGLE_LINE: 4,
  TOPOLOGY: 5,
  PI_DIAGRAM: 6,
  FUNCTIONAL: 7,
  PRE_PLANNING: 8,
  GRAPHIC: 9,
  D2_LAYOUT: 10,
  PICTURE: 11,
} as const

/** ADS 宏级表达类型字符串（bundle `rKe` 合法集） */
export type MacroRep = 'Multi-line' | 'Single-line' | 'Overview' | 'D2_layout'

/** 三种**原理图**表达（指南只读这三种；2D 面板与 3D 不进 macros） */
export const SCHEMATIC_MACRO_REPS: readonly MacroRep[] = ['Multi-line', 'Single-line', 'Overview']

/** EPLAN ft → ADS 宏级字符串（只覆盖能进 macros 的四种） */
const EPLAN_TO_MACRO_REP: Readonly<Record<number, MacroRep>> = {
  [EPLAN_FUNC_TYPE.MULTI_LINE]: 'Multi-line',
  [EPLAN_FUNC_TYPE.SINGLE_LINE]: 'Single-line',
  [EPLAN_FUNC_TYPE.OVERVIEW]: 'Overview',
  [EPLAN_FUNC_TYPE.PANEL_LAYOUT]: 'D2_layout',
}

/** ADS 宏级字符串 → 符号级码（官方字典） */
const MACRO_REP_TO_CODE: Readonly<Record<MacroRep, number>> = {
  'Multi-line': ADS_REP_CODE.MULTI_LINE,
  Overview: ADS_REP_CODE.OVERVIEW,
  'Single-line': ADS_REP_CODE.SINGLE_LINE,
  D2_layout: ADS_REP_CODE.D2_LAYOUT,
}

/** 中文名（AICmd `switchMacroVariant` 接受中文，`sR` 映射逐字） */
const MACRO_REP_ZH: Readonly<Record<MacroRep, string>> = {
  'Multi-line': '多线',
  Overview: '总览',
  'Single-line': '单线',
  D2_layout: '2D布局',
}

/**
 * EPLAN `function_type` → ADS 宏级表达类型。
 *
 * 不支持的 ft（3/5/7/8/9/10/11/12 及未知）返回 `null` —— 调用方应跳过该变体，
 * **不要**回落到 `Multi-line`（那会把 3D 宏当原理图宏，`Kk` 会从中提主功能）。
 */
export function macroRepFromEplanFuncType(ft: number | undefined | null): MacroRep | null {
  if (ft == null) return null
  return EPLAN_TO_MACRO_REP[ft] ?? null
}

/** ADS 宏级表达类型 → 符号级码（写 `symbolInfo.representationType` 用） */
export function repCodeFromMacroRep(rep: MacroRep): number {
  return MACRO_REP_TO_CODE[rep]
}

/** EPLAN ft → ADS 符号级码（一步到位；不支持返回 null） */
export function repCodeFromEplanFuncType(ft: number | undefined | null): number | null {
  const rep = macroRepFromEplanFuncType(ft)
  return rep ? MACRO_REP_TO_CODE[rep] : null
}

/** 中文名（供 AICmd / 报告展示） */
export function macroRepZh(rep: MacroRep): string {
  return MACRO_REP_ZH[rep]
}

/**
 * 是否**原理图**宏变体（可进 `resources.macros` 并参与主功能提取）。
 *
 * ft6（2D 面板）虽有合法宏级字符串 `D2_layout`，但它是布局语义：
 * 实测双样本 235+1 个 ft6 全部走 `resources.layouts`（rep 10），不进 macros。
 */
export function isSchematicRep(rep: MacroRep): boolean {
  return SCHEMATIC_MACRO_REPS.includes(rep)
}

/**
 * EPLAN 宏变量序号 → 变量字母（指南第 35 行「变量序号 0、1、2 写成 A、B、C」）。
 *
 * EPLAN 每个表达类型最多 26 个变量（官方文档）⇒ 0–25 → A–Z。
 * 越界返回 `null`，不钳位。
 */
export function macroVariantLetter(variantId: number | undefined | null): string | null {
  if (variantId == null || !Number.isInteger(variantId) || variantId < 0 || variantId > 25) {
    return null
  }
  return String.fromCharCode(65 + variantId)
}

/** 宏变体的唯一键：同一「表达类型 + 变量」合成一个 variant（指南第 64 行） */
export function macroVariantKey(rep: MacroRep, variantLetterValue: string): string {
  return `${rep}|${variantLetterValue.toUpperCase()}`
}