/**
 * 厂商（EPLAN）符号名 / 变量 → ADS 系统符号名 / 变量 的规范化。
 *
 * 依据《符号宏导出ADS.md》第 78–82 行（逐字）：
 * > - SPECIAL 库的 `DCPNG` 写成 `DCP`，并按变量方向挪基准点。
 * > - SPECIAL 库的 `PLCCPOV` 写成 `PLCCP`。
 * > - `PLCC` 的变量一律写成 A。
 * > - PLC 连接点和 `DCP2` 的变量 E/F/G/H 写成 A/B/C/D。
 * > - `DCP2` 在对应方向 20 mm 内还有断开符号（`ACBP`、`DCBR`、`CBRK`、`BRK`，
 * >   或功能定义含「断开」）时，名字再改成 `DCP`。
 *
 * ## 为什么必须有这一步（离线取证，非推测）
 *
 * `special-lib-dump.mjs` 扫全部快照得 ADS 系统库 **762 个符号**
 * （lib 17 = SPECIAL 37 个 / lib 18 = IEC_SYS_Symbol 725 个）。
 * EPLAN 侧这些名在 ADS **根本不存在**：
 *
 * | EPLAN 名 | ADS 是否存在 | 目标 |
 * |---|---|---|
 * | DCPNG   | ✗ | DCP    (SPECIAL id=160) |
 * | PLCCPOV | ✗ | PLCCP  (SPECIAL id=310) |
 * | PLCCP2  | ✗ | PLCCP  (SPECIAL id=310) |
 * | DCBR / CBRK / BRK | ✗ | 只作「断开」判据，本身不改名 |
 * | DCP2    | ✓ id=161 | 条件满足才改 DCP |
 * | ACBP    | ✓ id=1991 | 折叠时删除（见 connection-fold） |
 *
 * ⇒ 不改名则 `IHe` 拉不到系统变体 → `EHe` 无 featureInfo → `Kk` 丢行。
 *
 * ## 变量字母表也被取证钉死
 *
 * - `DCP`   变体只有 **A/B/C/D**（id 566/567/568/569）
 * - `PLCCP` 变体只有 **A/B/C/D**（id 1718/1744/1745/1746）
 * - `PLCC`  变体只有 **A**（id 1690）⇒ 指南「PLCC 变量一律 A」是硬约束
 * - `ERDE`  变体 A–H 全有 ⇒ **不能**把它的 E/F/G/H 也压成 A/B/C/D
 *
 * 故变量压缩只对「PLC 连接点族 + DCP2/DCP」生效，不做全局映射。
 *
 * ## 执行顺序（不可颠倒）
 *
 * 1. **变量规范化**（PLCC 恒 A；PLC 连接点/DCP2 的 E/F/G/H → A/B/C/D）
 * 2. **无条件改名**（DCPNG→DCP、PLCCPOV→PLCCP）
 * 3. **DCP2 近邻断开判定** → DCP（用规范化后的变量定方向）
 * 4. `foldConnectionPoints`（PLCCP2/DCP2 + ACBP → PLCCP/DCP，1.5mm 配对）
 *
 * 第 1 步必须最先：第 3 步与第 4 步都按变量字母定方位，
 * 若先判方向再压字母，E（应视作 A=下方）会被当成未知方向而漏判。
 *
 * ## 诚实边界
 *
 * - 「按变量方向挪基准点」（DCPNG→DCP）的**挪动量指南未给**。
 *   本模块只产改名与方向，`positionShift` 留给上游按真实宏坐标决定；
 *   不擅自编造偏移量。
 * - 「断开符号」里的 DCBR/CBRK/BRK 在 ADS 不存在，说明它们是 EPLAN 侧名。
 *   本模块按名匹配（EPLAN 侧输入），不要求它们在 ADS 存在。
 * - 当前双样本无 ft1/2/4 原理图宏，故本模块**先落地测死**，
 *   等有样本时由 #42 接线（与 connection-fold 同一策略）。
 */

/** 库名（ADS 侧写法） */
export const LIB_SPECIAL = 'SPECIAL'
export const LIB_IEC = 'IEC_SYS_Symbol'

/** 无条件改名表（仅 SPECIAL 库生效） */
const UNCONDITIONAL_RENAME: Readonly<Record<string, string>> = {
  DCPNG: 'DCP',
  PLCCPOV: 'PLCCP',
}

/** 变量恒 A 的符号（指南第 80 行；实测 PLCC 只有变体 A） */
const VARIANT_ALWAYS_A: ReadonlySet<string> = new Set(['PLCC'])

/**
 * 需要做 E/F/G/H → A/B/C/D 变量压缩的符号族。
 *
 * 「PLC 连接点」按功能定义判定（族名众多：PLCCP/PLCCP2/PLCCPOV/PLC_CBOX_*），
 * 外加 DCP2 与改名后的 DCP。ERDE 等 A–H 全变体符号**不在内**。
 */
const VARIANT_COMPRESS_NAMES: ReadonlySet<string> = new Set([
  'PLCCP',
  'PLCCP2',
  'PLCCPOV',
  'DCP2',
  'DCP',
])

/** E/F/G/H → A/B/C/D（指南第 81 行） */
const VARIANT_COMPRESS: Readonly<Record<string, string>> = {
  E: 'A',
  F: 'B',
  G: 'C',
  H: 'D',
}

/** 近邻断开判定距离 mm（指南第 82 行「20 mm 内」） */
export const BREAK_NEAR_MM = 20

/** 断开符号名（EPLAN 侧；DCBR/CBRK/BRK 在 ADS 不存在） */
const BREAK_SYMBOLS: ReadonlySet<string> = new Set(['ACBP', 'DCBR', 'CBRK', 'BRK'])

/** 功能定义含「断开」也算断开符号（指南第 82 行） */
function isBreakByDefinition(def?: string): boolean {
  return typeof def === 'string' && def.includes('断开')
}

/** 参与规范化的符号行（只取规则需要的字段） */
export interface RenameCandidate {
  /** 行标识，用于回报决定 */
  id: string
  /** 厂商（EPLAN）符号名 */
  symbolName: string
  /** 符号库名；缺省按 SPECIAL 处理改名（指南限定 SPECIAL） */
  symbolLibraryName?: string
  /** 符号变量 A…H */
  variant: string
  /** 功能定义名，用于「断开」判据 */
  featureDefinition?: string
  /** 基准点 mm（ADS 画布系，y 向下）；DCP2 近邻判定需要 */
  position?: [number, number]
}

export interface RenameDecision {
  id: string
  /** 'variant' | 'name' */
  field: 'variant' | 'name'
  from: string
  to: string
  reason: string
}

export interface RenameResult {
  /** 规范化后的行（新对象，输入不被修改） */
  rows: RenameCandidate[]
  decisions: RenameDecision[]
}

/** 是否 SPECIAL 库（两侧 trim；指南的 IEC_symbol/IEC_symbole 归一在别处） */
function isSpecial(lib?: string): boolean {
  return String(lib ?? '').trim().toUpperCase() === LIB_SPECIAL
}

/** 是否属「PLC 连接点」族（按名或功能定义） */
function isPlcConnectionPoint(row: RenameCandidate): boolean {
  if (VARIANT_COMPRESS_NAMES.has(row.symbolName.trim().toUpperCase())) return true
  const def = String(row.featureDefinition ?? '')
  return def.includes('PLC') && def.includes('连接点')
}

/**
 * 变量规范化（第 1 步）。
 *
 * - PLCC → 恒 A
 * - PLC 连接点族 / DCP2 / DCP 的 E/F/G/H → A/B/C/D
 * - 其余原样（含 ERDE 的 E–H，实测系统真有这些变体）
 */
export function normalizeVariant(row: RenameCandidate): {
  variant: string
  decision?: RenameDecision
} {
  const name = row.symbolName.trim().toUpperCase()
  const cur = String(row.variant ?? '').trim().toUpperCase() || 'A'

  if (VARIANT_ALWAYS_A.has(name)) {
    if (cur === 'A') return { variant: 'A' }
    return {
      variant: 'A',
      decision: {
        id: row.id,
        field: 'variant',
        from: cur,
        to: 'A',
        reason: `${name} 系统只有变体 A（指南第 80 行）`,
      },
    }
  }

  if (isPlcConnectionPoint(row) && VARIANT_COMPRESS[cur]) {
    const to = VARIANT_COMPRESS[cur]
    return {
      variant: to,
      decision: {
        id: row.id,
        field: 'variant',
        from: cur,
        to,
        reason: 'PLC 连接点/DCP2 的 E/F/G/H 变量写成 A/B/C/D（指南第 81 行）',
      },
    }
  }
  return { variant: cur }
}

/**
 * 变量方向 → 期望方位（ADS y 向下）。
 * A 下 / B 右 / C 上 / D 左 —— 与 `connection-fold.expectedSide` 同一约定。
 */
export function variantSide(
  variant: string,
): 'below' | 'above' | 'right' | 'left' | null {
  switch (String(variant ?? '').trim().toUpperCase()) {
    case 'A':
      return 'below'
    case 'B':
      return 'right'
    case 'C':
      return 'above'
    case 'D':
      return 'left'
    default:
      return null
  }
}

/**
 * 近邻断开判定（第 3 步的谓词，独立导出便于单测）。
 *
 * 条件：`other` 是断开符号（名在 BREAK_SYMBOLS 或功能定义含「断开」），
 * 且位于 `dcp2` 变量方向对应的一侧，欧氏距离 ≤ 20mm。
 *
 * 与折叠的 1.5mm 配对**不同**：这里只要求「同侧 + 20mm 内」，
 * 不要求垂直维严格对齐（指南原文只说「对应方向 20 mm 内」）。
 */
export function hasNearbyBreak(
  dcp2: RenameCandidate,
  others: readonly RenameCandidate[],
): RenameCandidate | null {
  if (!dcp2.position) return null
  const side = variantSide(dcp2.variant)
  if (!side) return null
  let best: RenameCandidate | null = null
  let bestDist = Infinity
  for (const o of others) {
    if (o.id === dcp2.id) continue
    const nm = o.symbolName.trim().toUpperCase()
    if (!BREAK_SYMBOLS.has(nm) && !isBreakByDefinition(o.featureDefinition)) continue
    if (!o.position) continue
    const dx = o.position[0] - dcp2.position[0]
    const dy = o.position[1] - dcp2.position[1]
    const onSide =
      side === 'below' ? dy > 0
      : side === 'above' ? dy < 0
      : side === 'right' ? dx > 0
      : dx < 0
    if (!onSide) continue
    const d = Math.hypot(dx, dy)
    if (d > BREAK_NEAR_MM) continue
    if (d < bestDist) {
      bestDist = d
      best = o
    }
  }
  return best
}

/**
 * 执行符号名 / 变量规范化（第 1–3 步）。
 *
 * **不含**连接点折叠（第 4 步）——那一步删行，由 `foldConnectionPoints` 负责。
 * 本函数只改名/改变量，行数与顺序不变。
 *
 * 输入不被修改。
 */
export function normalizeSymbolRows(
  rows: readonly RenameCandidate[],
): RenameResult {
  const decisions: RenameDecision[] = []

  // 第 1 步：变量
  const stage1: RenameCandidate[] = rows.map((r) => {
    const { variant, decision } = normalizeVariant(r)
    if (decision) decisions.push(decision)
    return { ...r, variant, position: r.position ? [...r.position] : undefined }
  })

  // 第 2 步：无条件改名（仅 SPECIAL）
  const stage2: RenameCandidate[] = stage1.map((r) => {
    const nm = r.symbolName.trim().toUpperCase()
    const to = UNCONDITIONAL_RENAME[nm]
    if (!to || !isSpecial(r.symbolLibraryName)) return r
    decisions.push({
      id: r.id,
      field: 'name',
      from: r.symbolName,
      to,
      reason: `SPECIAL 库 ${nm} 在 ADS 不存在，写成 ${to}（指南第 78–79 行）`,
    })
    return { ...r, symbolName: to, symbolLibraryName: LIB_SPECIAL }
  })

  // 第 3 步：DCP2 近邻断开 → DCP（判据用 stage2 的名与 stage1 的变量）
  const out: RenameCandidate[] = stage2.map((r) => {
    if (r.symbolName.trim().toUpperCase() !== 'DCP2') return r
    const hit = hasNearbyBreak(r, stage2)
    if (!hit) return r
    decisions.push({
      id: r.id,
      field: 'name',
      from: r.symbolName,
      to: 'DCP',
      reason: `变量 ${r.variant} 方向 ${BREAK_NEAR_MM}mm 内有断开符号 ${hit.symbolName}（指南第 82 行）`,
    })
    return { ...r, symbolName: 'DCP' }
  })

  return { rows: out, decisions }
}