/**
 * 宏 `category` 判定 —— 对齐《符号宏导出ADS.md》第 10 行规格。
 *
 * 指南逐字：
 * > `.ema` 的 `category` 是 `WINDOW_MACRO`，`.ems` 是 `SYMBOL_MACRO`。
 *
 * ## 为什么不能只看扩展名
 *
 * 平台 `aKe` 合法集是 `['WINDOW_MACRO','SYMBOL_MACRO','PAGE_MACRO']`，
 * 但**宏来源有两种**，语义不同：
 *
 * 1. **厂商宏文件**（`variant.macro_source.path`）：容器类型由扩展名决定，
 *    `.ema` = 窗口宏（一页图纸上的放置组合），`.ems` = 符号宏（单个符号）。
 * 2. **合成宏**（无厂商原理图宏时由功能行合成）：内容是若干符号占位 +
 *    属性文本，本质是符号宏语义，写 `SYMBOL_MACRO`。
 *
 * 实测双样本（西门子 235 / ABB 1）`macro_source` **全部是 ft6 的 `.ema`
 * 2D 面板宏**，没有 ft1/2/4 原理图宏 ⇒ 这些 `.ema` 走布局资源（rep 10），
 * **不进 macros**，故合成宏仍应是 `SYMBOL_MACRO`。
 * 直接把所有宏硬写 `WINDOW_MACRO` 会错。
 *
 * ## 容器类型不从 vendor struct 来
 *
 * `openecraft-core/src/symlib/ema.rs::Variant` 无容器类型字段
 * （无 WindowMacro/SymbolMacro），但 `macro_source.path` 带扩展名，
 * 且 key 形如 `user:ema:$(md_macros)/…:6:0` ⇒ 从路径推导是唯一可行来源。
 */

import { EPLAN_FUNC_TYPE } from './representation.js'

/** 平台合法宏 category（`aKe`，取证逐字） */
export const MACRO_CATEGORIES = ['WINDOW_MACRO', 'SYMBOL_MACRO', 'PAGE_MACRO'] as const
export type MacroCategory = (typeof MACRO_CATEGORIES)[number]

/** 宏来源说明（进报告，便于用户核对 category 判定依据） */
export interface MacroCategoryDecision {
  category: MacroCategory
  /** 判定依据：厂商容器扩展名 / 合成 */
  basis: 'vendor-ema' | 'vendor-ems' | 'vendor-other' | 'synthesized'
  /** 原始来源路径（合成时为 undefined） */
  sourcePath?: string
}

/** 取扩展名（小写，不含点）。无扩展名返回空串。 */
export function macroExtension(path: string): string {
  const m = /\.([A-Za-z0-9]+)$/.exec(path.trim())
  return m ? m[1].toLowerCase() : ''
}

/**
 * 按厂商宏文件路径判定 category。
 *
 * `.ema` → `WINDOW_MACRO`；`.ems` → `SYMBOL_MACRO`；
 * `.emp` → `PAGE_MACRO`（页宏）；其它/缺失 → `SYMBOL_MACRO`（保守回落）。
 */
export function categoryFromMacroPath(path: string | null | undefined): MacroCategoryDecision {
  const p = (path ?? '').trim()
  if (!p) return { category: 'SYMBOL_MACRO', basis: 'synthesized' }
  const ext = macroExtension(p)
  if (ext === 'ema') return { category: 'WINDOW_MACRO', basis: 'vendor-ema', sourcePath: p }
  if (ext === 'ems') return { category: 'SYMBOL_MACRO', basis: 'vendor-ems', sourcePath: p }
  if (ext === 'emp') return { category: 'PAGE_MACRO', basis: 'vendor-other', sourcePath: p }
  return { category: 'SYMBOL_MACRO', basis: 'vendor-other', sourcePath: p }
}

/**
 * 是否为**原理图**宏来源（可进 `resources.macros`）。
 *
 * ft6 是安装板布局/2D 面板宏，属布局资源（ADS rep 10），**不是原理图宏**。
 * 指南「只读原理图符号宏，不读三维宏 ARTICLE_MACRO」同一精神：
 * 2D 面板宏也不该冒充原理图宏。
 *
 * EPLAN `MacroFuncType`（官方 API #23007）：**1=多线 2=单线 4=总览** 6=安装板布局 10=3D。
 * 注意 ADS 侧的 2/4 与 EPLAN **对调**（ADS 2=总览 4=单线），
 * 换算见 `representation.ts` —— 本函数只判 EPLAN 侧，不涉及 ADS 码。
 */
export function isSchematicMacroSource(functionType: number | undefined): boolean {
  return (
    functionType === EPLAN_FUNC_TYPE.MULTI_LINE ||
    functionType === EPLAN_FUNC_TYPE.SINGLE_LINE ||
    functionType === EPLAN_FUNC_TYPE.OVERVIEW
  )
}
