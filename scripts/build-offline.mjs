// Package Vite's single JS chunk (which already contains the WASM binary)
// with its HTML shell. Keep the served web app and its server mode intact.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dist = new URL('../apps/web/dist/', import.meta.url)
const shell = readFileSync(new URL('index.html', dist), 'utf8')
const scripts = [...shell.matchAll(/<script type="module"(?: crossorigin)? src="\/(assets\/[\w.-]+\.js)"><\/script>/g)]
assert.equal(scripts.length, 1, 'Expected one bundled Vite module')
const js = readFileSync(new URL(scripts[0][1], dist), 'utf8')
assert(js.includes('data:application/wasm;base64,') && !/<\/script/i.test(js), 'Expected inlineable JS with embedded WASM')
const policy = "default-src 'none'; connect-src data:; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'"
const html = shell
  .replace('<head>', '<head>\n  <meta name="edz-offline" content="true">\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace(scripts[0][0], () => '<script type="module">\n' + js + '\n</script>')
const target = new URL('edz-offline.html', dist)
writeFileSync(target, html)
console.log(fileURLToPath(target), Buffer.byteLength(html), 'bytes')
