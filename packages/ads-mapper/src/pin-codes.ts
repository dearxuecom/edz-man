/**
 * IEC 61346 / EPLAN 连接点代号 → 触点语义。
 *
 * ## 为什么需要
 *
 * OpenECraft 对 EDZ 功能模板多数落 `FnKind::Generic`（实测西门子 238/238），
 * 名称关键词只能判「辅助触点」这一**类别**，判不出**常开 / 常闭**。
 * 但连接点代号本身带强语义，是 EPLAN / IEC 的标准编号约定：
 *
 * | 代号 | 语义 |
 * |------|------|
 * | `13 14` | 常开（NO）辅助触点 |
 * | `21 22` | 常闭（NC）辅助触点 |
 * | `11 12 14` | 转换（CO）触点：11 公共、12 常闭、14 常开 |
 * | `A1 A2` | 线圈 |
 * | `1 2` / `3 4` / `5 6` | 主回路极（断路器 / 接触器主触点） |
 * | `N` / `N.` | 中性线 |
 * | `PE` | 保护接地 |
 * | `95 96` | 热过载常闭跳闸触点 |
 * | `97 98` | 热过载常开报警触点 |
 *
 * 末位数字规则（辅助触点两位码）：
 * - `x1 x2` → NC（如 21/22、31/32、41/42）
 * - `x3 x4` → NO（如 13/14、23/24、33/34）
 * - `x1 x2 x4`（三位，含公共端）→ CO
 *
 * ## 精度边界
 *
 * 只在**代号完全落在已知模式**时给出判定，否则返回 `null`（不猜）。
 * 判定结果优先于名称关键词，但仍受 `feature-map` 的唯一名约束。
 */

/** 触点语义 */
export type ContactKind = 'no' | 'nc' | 'co' | 'coil' | 'main' | 'overloadNc' | 'overloadNo' | 'neutral' | 'pe'

export interface PinSemantics {
  kind: ContactKind
  /** 判定依据（诊断用） */
  via: 'exact' | 'suffix' | 'none'
  /** 参与判定的代号（已 trim） */
  pins: string[]
}

const norm = (pins: string[]) => pins.map((p) => String(p ?? '').trim()).filter(Boolean)
const key = (pins: string[]) => norm(pins).join(' ')

/** 精确表：整组代号完全匹配 */
const EXACT: Record<string, ContactKind> = {
  'A1 A2': 'coil',
  '13 14': 'no',
  '23 24': 'no',
  '33 34': 'no',
  '43 44': 'no',
  '53 54': 'no',
  '63 64': 'no',
  '21 22': 'nc',
  '31 32': 'nc',
  '41 42': 'nc',
  '51 52': 'nc',
  '61 62': 'nc',
  '11 12 14': 'co',
  '21 22 24': 'co',
  '11 12': 'nc',
  '11 14': 'no',
  '95 96': 'overloadNc',
  '97 98': 'overloadNo',
  '1 2': 'main',
  '3 4': 'main',
  '5 6': 'main',
  '7 8': 'main',
  '1 2 3 4': 'main',
  '1 2 3 4 5 6': 'main',
  '1 2 3 4 5 6 7 8': 'main',
  N: 'neutral',
  'N.': 'neutral',
  PE: 'pe',
}

/**
 * 判定一组连接点代号的语义。
 *
 * 顺序：精确表 → 两位辅助码末位规则 → null。
 * 混合组（如 `1/2 2/1 N N.`）不作判定 —— 那是主回路 + 中性线，
 * 由部件类别（断路器）决定，不是触点语义。
 */
export function pinSemantics(pins: string[]): PinSemantics | null {
  const ps = norm(pins)
  if (!ps.length) return null
  const exact = EXACT[key(ps)]
  if (exact) return { kind: exact, via: 'exact', pins: ps }

  // 两位纯数字辅助码：末位 1/2 → NC，3/4 → NO；十位相同才算一对
  if (ps.length === 2 && ps.every((p) => /^\d{2}$/.test(p))) {
    const [a, b] = ps.map(Number)
    if (Math.floor(a / 10) === Math.floor(b / 10)) {
      const la = a % 10
      const lb = b % 10
      if (la === 1 && lb === 2) return { kind: 'nc', via: 'suffix', pins: ps }
      if (la === 3 && lb === 4) return { kind: 'no', via: 'suffix', pins: ps }
    }
  }
  // 三位转换码 x1 x2 x4
  if (ps.length === 3 && ps.every((p) => /^\d{2}$/.test(p))) {
    const ns = ps.map(Number)
    const tens = new Set(ns.map((n) => Math.floor(n / 10)))
    const units = ns.map((n) => n % 10).sort((x, y) => x - y)
    if (tens.size === 1 && units.join(',') === '1,2,4') return { kind: 'co', via: 'suffix', pins: ps }
  }
  return null
}

/**
 * 从部件名中的 `nNO+mNC` / `nNO` / `mNC` 声明推触点构成。
 *
 * 实测西门子附件名形如「故障信号触点(FC)，1NO+1NC」「辅助触点(AS)，2NO」。
 * 这是厂商明示的构成，比代号更可靠（部分附件 EDZ 无功能模板、无代号）。
 */
export interface ContactDeclaration {
  no: number
  nc: number
  /** 声明中出现的顺序（用于决定主功能取 NO 还是 NC） */
  order: Array<'no' | 'nc'>
}

export function declaredContacts(text: string): ContactDeclaration | null {
  const s = String(text ?? '')
  const re = /(\d+)\s*(NO|NC)\b/gi
  const order: Array<'no' | 'nc'> = []
  let no = 0
  let nc = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    const n = Number(m[1])
    const k = m[2].toUpperCase() === 'NO' ? 'no' : 'nc'
    if (!Number.isFinite(n) || n <= 0) continue
    if (k === 'no') no += n
    else nc += n
    for (let i = 0; i < n; i++) order.push(k)
  }
  if (!no && !nc) return null
  return { no, nc, order }
}

/**
 * 按声明构造标准辅助触点代号组。
 *
 * NO 用 13/14 起（13-14、23-24…），NC 用 21/22 起（21-22、31-32…）。
 * 与 EPLAN 惯例一致，便于用户在平台核对。
 */
export function auxPinGroups(decl: ContactDeclaration): string[][] {
  const out: string[][] = []
  let noIdx = 1
  let ncIdx = 2
  for (const k of decl.order) {
    if (k === 'no') {
      out.push([`${noIdx}3`, `${noIdx}4`])
      noIdx++
    } else {
      out.push([`${ncIdx}1`, `${ncIdx}2`])
      ncIdx++
    }
    // 十位用尽（>9）时停止，避免造出非法代号
    if (noIdx > 9 || ncIdx > 9) break
  }
  return out
}