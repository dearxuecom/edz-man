/**
 * ADS `refKey` 生成 —— 逐字对齐平台导出实现。
 *
 * 取证（`eleace_index.js`）：
 * - `d6(...segs)` = `segs.map(trim).filter(Boolean).join('::')`
 * - 材料：`d6("mat", materialNo || id)` —— **无随机段**
 * - 品牌：`brand::{name}`；系列：`series::{brandRefKey}::{seriesName}`
 * - 符号/主图/布局：`sym::{folderPath...}::{name}::{id}`
 * - 宏：`macro::{folderPath...}::{name}::{id}`
 * - 功能：`feat::{featurePath...}::{library}::{name}`（`Ght`：功能符号）
 *   或 `feat::{featurePath...}::{name}`（`d6("feat", ...path, name)`）
 *
 * **末段必须可 `Number()` 化**（资源类）：落库层 `pve`/`mve`/`Fvt` 均以
 * `Number(refKey.split("::").at(-1))` 建立「包内 id → 环境 id」映射。
 * 本转换器无导出环境 id，故用**包内确定性序号**（从 1 起，同输入两次一致）。
 */

/** 平台 `d6`：trim + 丢空段 + `::` 拼接 */
export function joinKey(...segs: Array<string | number | null | undefined>): string {
  return segs.map((s) => String(s ?? '').trim()).filter(Boolean).join('::')
}

export function brandKey(name: string): string {
  return joinKey('brand', name)
}

export function seriesKey(brandRefKey: string, seriesName: string): string {
  return joinKey('series', brandRefKey, seriesName)
}

// Qualify only confirmed sibling variants. Preserve both source numbers.
export function materialKey(materialNo: string | undefined, fallback: string, sibling?: string): string {
  return joinKey('mat', materialNo || fallback, sibling ? 'variant' : undefined, sibling)
}

export function symbolKey(folderPath: string[], name: string, seq: number): string {
  return joinKey('sym', ...folderPath, name, seq)
}

export function macroKey(folderPath: string[], name: string, seq: number): string {
  return joinKey('macro', ...folderPath, name, seq)
}

export function featureKey(featurePath: string[], name: string, seq: number): string {
  return joinKey('feat', ...featurePath, name, seq)
}

/**
 * 资源名净化 —— 对齐平台 `RHe`：
 * 替换 `\ / : * ? " < > |` 为 `_`，压缩空白；空则回落 `image`。
 */
export function sanitizeResourceName(name: string, fallback = 'image'): string {
  const t = String(name ?? '').trim()
  if (!t) return fallback
  return t.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ')
}

/** 对齐平台 `CR`：无扩展名时补 `.{ext}` */
export function withExt(name: string, ext: string): string {
  const n = sanitizeResourceName(name)
  return /\.[a-zA-Z0-9]{1,8}$/.test(n) ? n : `${n}.${ext}`
}

/** mime → 扩展名（对齐平台 `AHe`） */
export const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
}

export function extOfMime(mime: string | null | undefined): string {
  return MIME_EXT[String(mime ?? '').toLowerCase()] ?? 'png'
}

/**
 * 确定性序号分配器。
 *
 * 同「资源类别 + folderPath + name」复用同一序号（对齐平台去重语义：
 * 按「目标文件夹路径 + name」比对，不按 refKey 对齐环境 id）。
 */
export class SeqAllocator {
  private map = new Map<string, number>()
  private next = 0

  /** 返回 1 起的序号；同 key 幂等 */
  alloc(kind: string, folderPath: string[], name: string): number {
    const k = `${kind}::${folderPath.join('/')}::${name}`
    const hit = this.map.get(k)
    if (hit != null) return hit
    const seq = ++this.next
    this.map.set(k, seq)
    return seq
  }

  get size(): number {
    return this.map.size
  }
}