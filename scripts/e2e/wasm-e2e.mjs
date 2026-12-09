// WASM 端到端：真实 EDZ → wasm convert_edz → ads-mapper → .ads
// Node 侧加载 wasm（--target web 产物需手动喂字节）
// 用法: node scripts/e2e/wasm-e2e.mjs <file.edz> <out.ads>
// 前置: pnpm build:wasm && pnpm build:mapper
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PKG = path.join(WS, 'crates/edz-worker/pkg')
const MAPPER = path.join(WS, 'packages/ads-mapper/dist/index.js')

const input = process.argv[2]
const outPath = process.argv[3]
if (!input) { console.error('usage: node wasm-e2e.mjs <file.edz> [out.ads]'); process.exit(2) }

const wasm = await import(pathToFileURL(PKG + '/edz_worker.js').href)
const bytes = fs.readFileSync(PKG + '/edz_worker_bg.wasm')
// --target web 的加载器是 default export（不是命名导出 init）
await wasm.default({ module_or_path: bytes })
console.log('wasm version', wasm.get_version(), 'wasm bytes', bytes.length)

const edz = fs.readFileSync(input)
const name = path.basename(input)
console.log('edz', name, edz.length, 'bytes')

console.log('validate_edz', wasm.validate_edz(new Uint8Array(edz)))

const probe = JSON.parse(wasm.probe_edz(new Uint8Array(edz), name))
console.log('probe', JSON.stringify(probe))
const profile = process.argv[4] || (probe.wasmProfileOk ? 'wasm' : 'native')
console.log('profile', profile)

const t0 = Date.now()
const json = wasm.convert_edz_with_profile(new Uint8Array(edz), name, profile)
const ms = Date.now() - t0
console.log('convert', ms + 'ms', 'json', json.length, 'chars')
const inter = JSON.parse(json)
console.log('parts', inter.parts.length, 'assets', inter.assets.length,
  'assetDataIsString', typeof inter.assets[0]?.data)

const m = await import(pathToFileURL(MAPPER).href)
const t1 = Date.now()
const r = m.convertToAdsResult(inter)
console.log('map+pack', (Date.now() - t1) + 'ms')
console.log('materials', r.ads.materials.length,
  'pictures', r.ads.resources.pictures.length,
  'layouts', r.ads.resources.layouts.length,
  'features', r.ads.resources.features.length)
console.log('validate', JSON.stringify(r.validation))
const bySev = {}
for (const d of r.diagnostics) bySev[d.severity] = (bySev[d.severity] || 0) + 1
console.log('diagnostics', JSON.stringify(bySev))
console.log('ads bytes', r.bytes.length, 'isUint8Array', r.bytes instanceof Uint8Array)

const back = m.unpackAds(r.bytes)
console.log('roundTrip', JSON.stringify(back) === JSON.stringify(r.ads))

if (outPath) {
  fs.writeFileSync(outPath, r.bytes)
  console.log('wrote', outPath, fs.statSync(outPath).size)
}
process.exit(r.validation.valid ? 0 : 1)