// Prepare the standalone Eleace verification extension for "Load unpacked".
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { initSync, convert_edz } from '../crates/edz-worker/pkg/edz_worker.js'

const src = new URL('./eleace-plc-check/', import.meta.url)
const out = new URL('../dist-release/eleace-plc-check/', import.meta.url)
const fixture = 'EDOX-PLC-QA.ema'
initSync({ module: readFileSync(new URL('../crates/edz-worker/pkg/edz_worker_bg.wasm', import.meta.url)) })
const source = JSON.parse(convert_edz(readFileSync(new URL(fixture, src)), fixture))

mkdirSync(out, { recursive: true })
await build({
  entryPoints: [fileURLToPath(new URL('panel.js', src))],
  outfile: fileURLToPath(new URL('panel.js', out)),
  define: { __PLC_SOURCE__: JSON.stringify(source) },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'chrome120',
})
for (const file of ['manifest.json', 'panel.html', fixture, 'README.txt']) {
  copyFileSync(new URL(file, src), new URL(file, out))
}
console.log('Load unpacked:', fileURLToPath(out))
