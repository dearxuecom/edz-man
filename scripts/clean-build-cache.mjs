// Rust 编译缓存回收（磁盘止血，2026-12-10 用户明令）。
//
// 为什么需要：cargo 按「feature 组合 × 产物类型」给每个 crate 存一份 build 副本，
// 旧组合的副本**永不自动回收**。切一次 --no-default-features / 跑一次 cargo test
// 就多一份；实测 openecraft-core 攒到 4 份 = 4.3GB，整仓 target 涨到 11GB。
//
// 判据（安全）：只删「同一 crate + 同一产物类型」里 invoked.timestamp 最旧的那些，
// 每种类型永远保留最新一份 → 下次构建仍是增量，不会触发全量重编。
// 不同 feature 组合的当前活跃副本可能不是最新（如瘦身档刚编过），所以按类型分组保留，
// 而不是全局只留一个。
//
// 用法: node scripts/clean-build-cache.mjs [--dry-run] [--keep N] [--all-targets]
//   --dry-run     只报告，不删
//   --keep N      每种类型保留最新 N 份（默认 1）
//   --all-targets 连 crates/*/target 独立缓存一起处理（默认只处理根 target）
//
// ⚠️ 本机 rm 可能被 safe-delete shim 静默转进回收站：删完必须审计 + 清空回收站 + du 复核，
//    否则「删了但磁盘没释放」（根 AGENTS.md 铁律 3）。本脚本只负责删与报告，回收站复核见输出提示。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const DRY = argv.includes('--dry-run')
const ALL = argv.includes('--all-targets')
const keepIdx = argv.indexOf('--keep')
const KEEP = keepIdx >= 0 ? Math.max(1, Number(argv[keepIdx + 1]) || 1) : 1

const sizeOf = (p) => {
  let n = 0
  const st = [p]
  while (st.length) {
    const cur = st.pop()
    let es
    try { es = fs.readdirSync(cur, { withFileTypes: true }) } catch { continue }
    for (const e of es) {
      const q = path.join(cur, e.name)
      if (e.isDirectory()) st.push(q)
      else { try { n += fs.statSync(q).size } catch {} }
    }
  }
  return n
}
const mb = (b) => (b / 1e6).toFixed(0) + ' MB'

/** 一个 hash 副本的身份：产物类型（bin / test-bin / lib / …）+ 最后使用时间。 */
function identity(dir) {
  const fp = path.join(dir, 'fingerprint')
  let kinds = []
  let ts = 0
  try {
    const files = fs.readdirSync(fp)
    kinds = files.filter((f) => /^(dep-)?(test-)?(bin|lib|cdylib|rlib|staticlib|proc-macro)-/.test(f) && !f.endsWith('.json'))
    const t = path.join(fp, 'invoked.timestamp')
    if (fs.existsSync(t)) ts = fs.statSync(t).mtimeMs
  } catch {}
  if (!ts) { try { ts = fs.statSync(dir).mtimeMs } catch {} }
  // 归一到「类型」：dep-bin-edz / bin-edz → bin；test-bin-edz → test-bin
  const kind = kinds.map((k) => k.replace(/^dep-/, '').replace(/-[^-]+$/, '')).sort().join(',') || 'unknown'
  return { kind, ts }
}

const targets = [path.join(WS, 'target')]
if (ALL) {
  for (const sub of ['crates', 'apps']) {
    const base = path.join(WS, sub)
    if (!fs.existsSync(base)) continue
    for (const d of fs.readdirSync(base)) {
      const t = path.join(base, d, 'target')
      if (fs.existsSync(t)) targets.push(t)
    }
  }
}

let totalStale = 0
let totalKept = 0
const toDelete = []

for (const target of targets) {
  for (const profile of ['debug', 'release']) {
    const buildDir = path.join(target, profile, 'build')
    if (!fs.existsSync(buildDir)) continue
    // crate → kind → [副本]
    const groups = new Map()
    for (const crate of fs.readdirSync(buildDir)) {
      const cd = path.join(buildDir, crate)
      if (!fs.statSync(cd).isDirectory()) continue
      for (const hash of fs.readdirSync(cd)) {
        const hd = path.join(cd, hash)
        if (!fs.statSync(hd).isDirectory()) continue
        const { kind, ts } = identity(hd)
        const key = `${crate}::${kind}`
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push({ dir: hd, ts, size: sizeOf(hd), crate, kind })
      }
    }
    for (const [key, list] of groups) {
      list.sort((a, b) => b.ts - a.ts)
      const keep = list.slice(0, KEEP)
      const stale = list.slice(KEEP)
      totalKept += keep.reduce((s, x) => s + x.size, 0)
      if (!stale.length) continue
      totalStale += stale.reduce((s, x) => s + x.size, 0)
      for (const s of stale) toDelete.push(s)
      if (stale.length) {
        console.log(`${key}: 留 ${keep.length} 份（${mb(keep.reduce((a, x) => a + x.size, 0))}），旧 ${stale.length} 份可回收 ${mb(stale.reduce((a, x) => a + x.size, 0))}`)
      }
    }
    // incremental 缓存：可重建，且 cargo 从不回收旧的
    const inc = path.join(target, profile, 'incremental')
    if (fs.existsSync(inc)) {
      const b = sizeOf(inc)
      if (b > 0) {
        console.log(`${path.relative(WS, inc)}: ${mb(b)}（可重建，一并回收）`)
        totalStale += b
        toDelete.push({ dir: inc, size: b, crate: 'incremental', kind: profile })
      }
    }
  }
}

console.log(`\n保留活跃缓存 ${mb(totalKept)}；可回收 ${mb(totalStale)}（${toDelete.length} 项）`)
if (DRY) {
  console.log('--dry-run：未删除任何东西')
  process.exit(0)
}
if (!toDelete.length) {
  console.log('无可回收项')
  process.exit(0)
}
for (const s of toDelete) {
  fs.rmSync(s.dir, { recursive: true, force: true })
}
console.log(`已硬删 ${toDelete.length} 项`)
console.log('\n⚠️ 必须复核回收站（本机 rm 可能被 safe-delete shim 转进回收站，exit 0 ≠ 磁盘释放）：')
console.log('  1) 审计 D:\\$Recycle.Bin 的 $I 元数据，确认全是本仓产物')
console.log('  2) Clear-RecycleBin -DriveLetter D -Force')
console.log('  3) du -sb 复核 ≈ 0，df -h 复核余量真涨')
