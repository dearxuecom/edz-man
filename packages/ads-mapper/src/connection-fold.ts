/**
 * 连接点折叠（《符号宏导出ADS.md》第 56–60 行）。
 *
 * 指南逐字：
 * > 全部变量读完后做一次连接点折叠，按变量和表达类型分组：
 * > - `PLCCP2` 旁边有配对的 `ACBP`，把 `PLCCP2` 改名为 `PLCCP`，删掉 `ACBP`，
 * >   并打上「已替换」标记。
 * > - `DCP2` 旁边有配对的 `ACBP`，把 `DCP2` 改名为 `DCP`，同样删掉 `ACBP`。
 * > - 配对看变量方向：A 在下方、C 在上方、左右变量在对应一侧，对齐容差约 1.5。
 *
 * ## 为什么做成独立模块
 *
 * 折叠是**纯规则**：输入符号行（名/变量/坐标），输出改名与删除决定。
 * 不依赖 EDZ 样本、不依赖平台 bundle，可独立单测。
 * 当前双样本无 ft1/2/4 原理图宏，故先把规则落地并测死，
 * 等有样本时直接接线（#42 第 5 项）。
 *
 * ## 坐标系约定
 *
 * 输入坐标是 **ADS 画布系（mm，y 向下）**——与 `fitSymbol` / 宏 content 一致。
 * 故「A 在下方」= ACBP 的 y **大于** PLCCP2 的 y。
 * 若上游给的是 EPLAN 原始系（y 向上），须先翻 y 再调用本模块。
 */

/** 对齐容差 mm（指南「约 1.5」） */
export const FOLD_TOLERANCE_MM = 1.5

/** 折叠改名映射：双连接点符号 → 单连接点符号 */
const FOLD_RENAME: Readonly<Record<string, string>> = {
  PLCCP2: 'PLCCP',
  DCP2: 'DCP',
}

/** 被配对吸收的符号名 */
const PAIR_SYMBOL = 'ACBP'

/** 参与折叠的符号行（只取规则需要的字段） */
export interface FoldCandidate {
  /** 行标识，用于回报决定 */
  id: string
  /** 系统符号名，如 PLCCP2 / DCP2 / ACBP */
  symbolName: string
  /** 符号变量 A/B/C/…（指南的「变量方向」） */
  variant: string
  /** 表达类型：Multi-line / Single-line / Overview */
  representationType: string
  /** 基准点 mm（ADS 画布系，y 向下） */
  position: [number, number]
}

export interface FoldDecision {
  /** 被改名的行 id（PLCCP2 / DCP2） */
  renameId: string
  from: string
  to: string
  /** 被删除的配对行 id（ACBP） */
  removeId: string
  /** 已替换标记（指南要求） */
  replaced: true
}

export interface FoldResult {
  /** 保留的行（已应用改名，已剔除被吸收的 ACBP） */
  kept: FoldCandidate[]
  decisions: FoldDecision[]
}

/**
 * 变量方向 → ACBP 相对双连接点符号的期望方位。
 *
 * 指南：A 在下方、C 在上方、左右变量在对应一侧。
 * ADS y 向下 ⇒ below = dy>0，above = dy<0。
 * B/D 为左右变量（EPLAN 变量序 A 下 / B 右 / C 上 / D 左）。
 */
function expectedSide(variant: string): 'below' | 'above' | 'right' | 'left' | null {
  switch (variant.toUpperCase()) {
    case 'A':
      return 'below'
    case 'C':
      return 'above'
    case 'B':
      return 'right'
    case 'D':
      return 'left'
    default:
      return null
  }
}

/**
 * 判断 ACBP 是否与双连接点符号配对。
 *
 * 两个条件都要满足：
 * 1. **方位**符合变量方向（A 下 / C 上 / B 右 / D 左）；
 * 2. **垂直于该方向的那一维对齐**在容差内
 *    （上下配对看 x 对齐，左右配对看 y 对齐）。
 *
 * 同方向那一维只要求符号正确（严格大于/小于），不设上限——
 * 指南只说「旁边」，未给距离上限，故不擅自加。
 */
export function isPaired(dual: FoldCandidate, acbp: FoldCandidate): boolean {
  const side = expectedSide(dual.variant)
  if (!side) return false
  const dx = acbp.position[0] - dual.position[0]
  const dy = acbp.position[1] - dual.position[1]
  switch (side) {
    case 'below':
      return dy > 0 && Math.abs(dx) <= FOLD_TOLERANCE_MM
    case 'above':
      return dy < 0 && Math.abs(dx) <= FOLD_TOLERANCE_MM
    case 'right':
      return dx > 0 && Math.abs(dy) <= FOLD_TOLERANCE_MM
    case 'left':
      return dx < 0 && Math.abs(dy) <= FOLD_TOLERANCE_MM
  }
}

/**
 * 执行连接点折叠。
 *
 * 按「变量 + 表达类型」分组（指南要求），组内每个 PLCCP2/DCP2
 * 找**最近**的一个未被占用的 ACBP 配对：
 * - 一个 ACBP 只能被吸收一次（避免多个双符号抢同一个）；
 * - 找不到配对则原样保留（不改名、不删）。
 *
 * 输入不被修改（返回新数组与新对象）。
 */
export function foldConnectionPoints(rows: readonly FoldCandidate[]): FoldResult {
  const kept: FoldCandidate[] = rows.map((r) => ({ ...r, position: [...r.position] }))
  const decisions: FoldDecision[] = []

  // 分组：变量 + 表达类型
  const groups = new Map<string, FoldCandidate[]>()
  for (const r of kept) {
    const key = `${r.variant.toUpperCase()}|${r.representationType}`
    const list = groups.get(key) ?? []
    list.push(r)
    groups.set(key, list)
  }

  const removed = new Set<string>()
  for (const list of groups.values()) {
    const duals = list.filter((r) => FOLD_RENAME[r.symbolName] != null)
    const acbps = list.filter((r) => r.symbolName === PAIR_SYMBOL)
    if (!duals.length || !acbps.length) continue
    const used = new Set<string>()
    for (const dual of duals) {
      let best: FoldCandidate | null = null
      let bestDist = Infinity
      for (const a of acbps) {
        if (used.has(a.id)) continue
        if (!isPaired(dual, a)) continue
        const d = Math.hypot(
          a.position[0] - dual.position[0],
          a.position[1] - dual.position[1],
        )
        if (d < bestDist) {
          bestDist = d
          best = a
        }
      }
      if (!best) continue
      used.add(best.id)
      removed.add(best.id)
      const to = FOLD_RENAME[dual.symbolName]
      decisions.push({
        renameId: dual.id,
        from: dual.symbolName,
        to,
        removeId: best.id,
        replaced: true,
      })
      dual.symbolName = to
    }
  }

  return { kept: kept.filter((r) => !removed.has(r.id)), decisions }
}
