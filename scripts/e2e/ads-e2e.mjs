// 端到端：中间模型 JSON → ADS 包 → .ads（gzip），并做全量校验 + 结构摘要
// 用法: node scripts/e2e/ads-e2e.mjs <intermediate.json> <out.ads>
// 前置: pnpm build:mapper（dist 必须存在）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MAPPER = path.join(WS, 'packages/ads-mapper')

const input = process.argv[2]
const outPath = process.argv[3]
if (!input) { console.error('usage: node ads-e2e.mjs <intermediate.json> [out.ads]'); process.exit(2) }

// 加载已编译的 dist（先跑 tsc）
const { pathToFileURL } = await import('node:url')
const mod = await import(pathToFileURL(MAPPER + '/dist/index.js').href)
const { mapToAdsWithDiagnostics, validateAds, packAds, unpackAds } = mod

const pkg = JSON.parse(fs.readFileSync(input, 'utf8'))
console.log('=== input ===')
console.log('parts', pkg.parts.length, 'assets', pkg.assets.length, 'brands', pkg.brands.length, 'cats', pkg.categories.length)

const t0 = Date.now()
const { pkg: ads, diagnostics } = mapToAdsWithDiagnostics(pkg)
const ms = Date.now() - t0

console.log('\n=== map (' + ms + 'ms) ===')
console.log('materials', ads.materials.length)
for (const k of ['pictures', 'layouts', 'symbols', 'macros', 'features', 'brands']) {
  console.log('  resources.' + k, ads.resources[k].length)
}
console.log('  categoryTree roots', ads.resources.categoryTree.map((n) => n.name).join(','))
console.log('  folderTrees.mainImage', JSON.stringify(ads.resources.folderTrees.mainImage).slice(0, 200))

const bySev = {}
for (const d of diagnostics) bySev[d.severity] = (bySev[d.severity] || 0) + 1
console.log('\n=== diagnostics ===', JSON.stringify(bySev))
const codes = {}
for (const d of diagnostics) codes[d.code] = (codes[d.code] || 0) + 1
console.log(JSON.stringify(codes, null, 1))
for (const d of diagnostics.filter((x) => x.severity !== 'info').slice(0, 12)) {
  console.log(' ', d.severity, d.code, d.message)
}

const v = validateAds(ads)
console.log('\n=== validate ===', 'valid=' + v.valid, 'errors=' + v.errors.length, 'warnings=' + v.warnings.length)
for (const e of v.errors.slice(0, 25)) console.log('  ERR', e)
for (const w of v.warnings.slice(0, 8)) console.log('  WARN', w)

// 材料抽样
const m = ads.materials[0]
console.log('\n=== material[0] ===')
const { otherAttributes, ...rest } = m
console.log(JSON.stringify(rest, null, 1))
const other = JSON.parse(otherAttributes)
console.log('attributes', JSON.stringify(other.attributes))
console.log('features', JSON.stringify(other.features, null, 1))

// 资源抽样
const p0 = ads.resources.pictures[0]
if (p0) {
  console.log('\n=== picture[0] ===', p0.refKey, p0.name, 'rep=' + p0.representationType)
  const c = JSON.parse(p0.variants[0].content)
  console.log('content.offset', c.offset, 'symbol len', c.symbol.length, 'has data:image', c.symbol.includes('data:image'))
}
const l0 = ads.resources.layouts[0]
if (l0) {
  console.log('\n=== layout[0] ===', l0.refKey, l0.name)
  const c = JSON.parse(l0.variants[0].content)
  const s = JSON.parse(l0.variants[0].shapes)
  console.log('content.offset', c.offset, 'shapes', s.shapes.length)
  console.log('shape types', JSON.stringify(s.shapes.reduce((a, x) => { a[x.type] = (a[x.type] || 0) + 1; return a }, {})))
  console.log('first shape', JSON.stringify(s.shapes[0]).slice(0, 300))
}
const s0 = ads.resources.symbols[0]
if (s0) {
  console.log('\n=== symbol[0] ===', s0.refKey, s0.name, 'featurePath', JSON.stringify(s0.featurePath))
  const s = JSON.parse(s0.variants[0].shapes)
  console.log('shapes', s.shapes.length, 'pins', s.shapes.filter((x) => x.type === 'pin').length)
}
console.log('\n=== features ===')
for (const f of ads.resources.features) console.log(' ', f.refKey, '|', f.featurePath.join('/'))

// 打包 + 往返
if (outPath) {
  const bytes = packAds(ads)
  fs.writeFileSync(outPath, bytes)
  const back = unpackAds(bytes)
  const roundTrip = JSON.stringify(back) === JSON.stringify(ads)
  console.log('\n=== pack ===', outPath, bytes.length, 'bytes', 'roundTrip=' + roundTrip)
  const jsonPath = outPath.replace(/\.ads$/, '.json')
  fs.writeFileSync(jsonPath, JSON.stringify(ads, null, 1))
  console.log('json', jsonPath, fs.statSync(jsonPath).size)
}
process.exit(v.valid ? 0 : 1)