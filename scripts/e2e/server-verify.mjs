// P0/P1 验收：西门子样本走 native 服务 → 中间模型 → ADS，统计跳过类警告与功能覆盖。
// 用法: node scripts/e2e/server-verify.mjs <edz绝对路径> [输出前缀] [port]
// 前置: native 服务已起（pnpm dev:server，默认 3000）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const edzPath = process.argv[2]
const outPrefix = process.argv[3] ?? path.join(WS, '.scratch/server-verify/out')
const port = process.argv[4] ?? '3000'
const OUT_DIR = path.dirname(outPrefix)
fs.mkdirSync(OUT_DIR, { recursive: true })

const t0 = Date.now()
const buf = fs.readFileSync(edzPath)
const fd = new FormData()
fd.append('file', new Blob([buf]), path.basename(edzPath))
const res = await fetch(`http://127.0.0.1:${port}/convert`, { method: 'POST', body: fd })
if (!res.ok) { console.error('HTTP', res.status, await res.text()); process.exit(1) }
const inter = await res.json()
const tExtract = Date.now() - t0
fs.writeFileSync(`${outPrefix}-inter.json`, JSON.stringify(inter))

// ---- 引擎侧统计 ----
const size = (a) => (typeof a.data === 'string' && a.data ? Buffer.from(a.data, 'base64').length : 0)
let inlined = 0, meshBytes = 0, emptyData = 0
const byType = {}
for (const a of inter.assets) {
  const n = size(a)
  byType[a.asset_type] ??= { n: 0, withData: 0, bytes: 0 }
  byType[a.asset_type].n++
  if (n) { byType[a.asset_type].withData++; byType[a.asset_type].bytes += n; inlined += n }
  else emptyData++
  if (a.asset_type === 'macro-3d') meshBytes += n
}
const skipCodes = new Set(['ASSET_SKIPPED', 'MESH_SKIPPED', 'INLINE_BUDGET'])
const codeCount = {}
for (const p of inter.parts) for (const d of p.diagnostics ?? []) codeCount[d.code] = (codeCount[d.code] ?? 0) + 1
for (const d of inter.metadata.diagnostics ?? []) codeCount[`META:${d.code}`] = (codeCount[`META:${d.code}`] ?? 0) + 1

console.log(`\n=== ${path.basename(edzPath)} ===`)
console.log(`extract ${tExtract}ms | parts=${inter.parts.length} assets=${inter.assets.length} files=${inter.metadata.file_count} expanded=${inter.metadata.expanded_bytes}`)
console.log(`inlined ${(inlined / 1048576).toFixed(2)}MB (3d ${(meshBytes / 1048576).toFixed(2)}MB) | empty-data assets=${emptyData}`)
console.log('by type:', JSON.stringify(byType))
console.log('part diagnostics:', JSON.stringify(codeCount))
console.log('meta diagnostics:')
for (const d of inter.metadata.diagnostics ?? []) console.log(`  [${d.severity}] ${d.code}: ${d.message}`)
const skipTotal = [...skipCodes].reduce((s, c) => s + (codeCount[c] ?? 0) + (codeCount[`META:${c}`] ?? 0), 0)
console.log(`>>> SKIP WARNINGS TOTAL = ${skipTotal}`)

// 引用完整性：所有 *_asset_ids 必须能在 assets 里找到
const assetIds = new Set(inter.assets.map((a) => a.id))
let dangling = 0
for (const p of inter.parts) {
  const ids = [p.thumbnail_asset_id, p.model_3d_asset_id, ...(p.image_asset_ids ?? []), ...(p.macro_asset_ids ?? []), ...(p.symbol_asset_ids ?? [])].filter(Boolean)
  for (const id of ids) if (!assetIds.has(id)) { dangling++; if (dangling < 5) console.log('  DANGLING', p.part_number, id) }
}
console.log(`>>> dangling asset refs = ${dangling}`)

// ---- 映射侧 ----
const { pathToFileURL } = await import('node:url')
const { convertToAdsResult } = await import(pathToFileURL(path.join(WS, 'packages/ads-mapper/dist/index.js')).href)
const t1 = Date.now()
const r = convertToAdsResult(inter)
const tMap = Date.now() - t1
fs.writeFileSync(`${outPrefix}.ads`, Buffer.from(r.bytes))
fs.writeFileSync(`${outPrefix}.ads.json`, JSON.stringify(r.ads, null, 2))

const mapCount = {}
for (const d of r.diagnostics) mapCount[`${d.severity}:${d.code}`] = (mapCount[`${d.severity}:${d.code}`] ?? 0) + 1
console.log(`\nmap ${tMap}ms | materials=${r.ads.materials.length} pictures=${r.ads.resources.pictures.length} layouts=${r.ads.resources.layouts.length} symbols=${r.ads.resources.symbols.length} features=${r.ads.resources.features.length}`)
console.log(`validation valid=${r.validation.valid} errors=${r.validation.errors.length} warnings=${r.validation.warnings.length}`)
for (const e of r.validation.errors.slice(0, 10)) console.log('  ERR', e)
console.log('map diagnostics:', JSON.stringify(mapCount, null, 0))

let withFeature = 0, rows = 0
const defUse = {}
const noFeature = []
for (const m of r.ads.materials) {
  const o = JSON.parse(m.otherAttributes ?? '{}')
  const fs_ = o.features ?? []
  if (fs_.length) withFeature++
  else noFeature.push(`${m.materialNo} | ${m.name}`)
  rows += fs_.length
  for (const f of fs_) { const k = f.featureDefinition ?? '(none)'; defUse[k] = (defUse[k] ?? 0) + 1 }
}
console.log(`materials with feature rows = ${withFeature}/${r.ads.materials.length}, total rows=${rows}`)
console.log('featureDefinition usage:', JSON.stringify(defUse))
console.log(`materials WITHOUT feature rows = ${noFeature.length}`)
for (const n of noFeature) console.log('  ' + n)
fs.writeFileSync(`${outPrefix}-report.json`, JSON.stringify({ skipTotal, dangling, inlined, meshBytes, byType, codeCount, mapCount, withFeature, noFeature, validation: r.validation }, null, 2))
console.log(`\nwrote ${outPrefix}.ads / .ads.json / -inter.json / -report.json`)
