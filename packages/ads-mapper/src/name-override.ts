/**
 * 名称覆盖厂商功能模板（用户裁决 4）。
 *
 * ## 问题（实测确证，非推测）
 *
 * 西门子 5ST3 系列四个部件的 EDZ 功能模板**完全相同**（1NO+1NC），
 * 但部件名声明的构成不同：
 *
 * | 部件号 | 名称声明 | EDZ 模板 |
 * |--------|----------|----------|
 * | 5ST3 011-0CC | 辅助触点(AS)，**2NO** | [13,14](main) + [21,22] |
 * | 5ST3 012-0CC | 辅助触点(AS)，**2NC** | [13,14](main) + [21,22] |
 * | 5ST3 014-2 | 辅助触点(弱电流)带测试按钮，**2NO** | [13,14](main) + [21,22] |
 * | 5ST3 015-2 | 辅助触点(弱电流)带测试按钮，**2NC** | [13,14](main) + [21,22] |
 *
 * 厂商在 EDZ 里复制了同一个模板，名称才是真实构成。
 * 用户裁决：**以名称为准覆盖模板**，并把覆盖记录写进转换报告与扩展备注。
 *
 * ## 触发条件（保守，避免误伤）
 *
 * 1. 部件名/描述里有明确的 `nNO` / `mNC` 声明；
 * 2. EDZ 功能模板推得的构成与声明**不一致**；
 * 3. 声明的触点总数与模板行数**相等**（只是 NO/NC 类型错配）。
 *
 * 第 3 条是关键：数量不等意味着厂商模板本身不完整，
 * 那属于「补行」而非「纠正」，交给 `synthesizeFeatures` 处理，本模块不动。
 */

import type { AdsMaterialFeatureItem } from './types/ads.js'
import type { Part } from './types/intermediate.js'
import { auxPinGroups, declaredContacts, pinSemantics, type ContactDeclaration } from './pin-codes.js'

/** 覆盖策略 */
export type OverridePolicy = 'off' | 'name-wins'

export interface OverrideRecord {
  field: string
  from: unknown
  to: unknown
  reason: string
}

export interface OverrideResult {
  rows: AdsMaterialFeatureItem[]
  records: OverrideRecord[]
}

/** 功能定义名 → 触点类型 */
function kindOfDefinition(name: string): 'no' | 'nc' | null {
  const s = String(name ?? '')
  if (/^常开触点/.test(s)) return 'no'
  if (/^常闭触点/.test(s)) return 'nc'
  return null
}

const NO_DEFINITION = '常开触点,辅助触点'
const NC_DEFINITION = '常闭触点,辅助触点'

/** 从模板行推构成（只统计能判定 NO/NC 的行） */
function templateContacts(rows: readonly AdsMaterialFeatureItem[]): {
  no: number
  nc: number
  kinds: Array<'no' | 'nc' | null>
} {
  const kinds = rows.map((r) => {
    const byDef = kindOfDefinition(String(r.featureDefinition ?? ''))
    if (byDef) return byDef
    const pins = String(r.linkPointIndex ?? '').split(/[\s¶]+/).filter(Boolean)
    const sem = pins.length ? pinSemantics(pins) : null
    if (sem?.kind === 'no' || sem?.kind === 'nc') return sem.kind
    return null
  })
  return {
    no: kinds.filter((k) => k === 'no').length,
    nc: kinds.filter((k) => k === 'nc').length,
    kinds,
  }
}

/**
 * 按名称声明覆盖功能模板。
 *
 * `policy='off'` 时原样返回（默认关闭，由 mapper 选项开启）。
 * 覆盖只改 `featureDefinition` / `symbolName` / `linkPointIndex`，
 * 行数与顺序不变 —— 保证主功能位置与其余 meta 不受影响。
 */
export function applyNameOverride(
  part: Part,
  rows: readonly AdsMaterialFeatureItem[],
  policy: OverridePolicy = 'off',
): OverrideResult {
  if (policy === 'off' || !rows.length) return { rows: [...rows], records: [] }

  // 逐字段取首个含声明者：name 与 description 常重复同一串，
  // 拼接会把 `2NO` 累加成 4NO。
  const decl: ContactDeclaration | null =
    [part.name, part.description, part.type_number]
      .map((s) => declaredContacts(s ?? ''))
      .find((d) => d != null) ?? null
  if (!decl) return { rows: [...rows], records: [] }

  const tpl = templateContacts(rows)
  // 只处理「全部行都是辅助触点」的情形，避免误改主回路/线圈
  if (tpl.kinds.some((k) => k === null)) return { rows: [...rows], records: [] }
  if (tpl.no === decl.no && tpl.nc === decl.nc) return { rows: [...rows], records: [] }
  // 数量必须相等：否则是模板缺行，不属于「类型错配」
  if (tpl.no + tpl.nc !== decl.no + decl.nc) return { rows: [...rows], records: [] }

  const groups = auxPinGroups(decl)
  if (groups.length !== rows.length) return { rows: [...rows], records: [] }

  const records: OverrideRecord[] = []
  const out = rows.map((row, i) => {
    const want = decl.order[i]
    const have = tpl.kinds[i]
    const pins = groups[i]
    const next: AdsMaterialFeatureItem = { ...row }
    if (have !== want) {
      const toDef = want === 'no' ? NO_DEFINITION : NC_DEFINITION
      records.push({
        field: `features[${i}].featureDefinition`,
        from: row.featureDefinition ?? null,
        to: toDef,
        reason: `名称声明 ${decl.no}NO+${decl.nc}NC，厂商模板为 ${tpl.no}NO+${tpl.nc}NC，以名称为准`,
      })
      next.featureDefinition = toDef
      // 符号名跟随功能定义（S=常开 / O=常闭）。
      //
      // 原行可能**没有** symbolName（`inferFeature` 未命中唯一名时不写），
      // 此时也要补上 —— 否则功能定义说「常开」而符号缺失/仍是常闭，自相矛盾。
      // 库名与符号名必须成对（`ZHe`：只有其中一个会被跳过）。
      const toSym = want === 'no' ? 'S' : 'O'
      if (row.symbolName !== toSym) {
        records.push({
          field: `features[${i}].symbolName`,
          from: row.symbolName ?? null,
          to: toSym,
          reason: '符号随功能定义纠正',
        })
        next.symbolName = toSym
        next.symbolLibraryName = row.symbolLibraryName || 'IEC_SYS_Symbol'
      }
    }
    const fromPins = String(row.linkPointIndex ?? '')
    const toPins = pins.join(' ')
    if (fromPins !== toPins) {
      records.push({
        field: `features[${i}].linkPointIndex`,
        from: fromPins || null,
        to: toPins,
        reason: '连接点代号按名称声明的触点类型重排（EPLAN 惯例 NO=13/14…、NC=21/22…）',
      })
      next.linkPointIndex = toPins
    }
    return next
  })

  return { rows: out, records }
}