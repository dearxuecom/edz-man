// mapper dist → 单文件 IIFE（供 apps/cli include_bytes! 内嵌 QuickJS 执行）。
// 同源保证：输入就是 packages/ads-mapper/dist/index.js（扩展/web 用的同一份）。
// 用法: node scripts/build-mapper-iife.mjs [--check]
//   产物: apps/cli/embed/mapper.iife.js + mapper.iife.sha256
//   --check: 只验产物与当前 dist 是否同源（CI/构建前置），不写。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ENTRY = path.join(WS, 'packages/ads-mapper/dist/index.js')
const OUT_DIR = path.join(WS, 'apps/cli/embed')
const OUT = path.join(OUT_DIR, 'mapper.iife.js')
const HASH = path.join(OUT_DIR, 'mapper.iife.sha256')

if (!fs.existsSync(ENTRY)) {
  console.error('缺 dist：先 pnpm build:mapper')
  process.exit(1)
}

// QuickJS 无 TextEncoder/TextDecoder/atob/btoa/Buffer —— banner 注入纯 JS polyfill。
// pako 纯 JS 已随 bundle 内联；uuid 未被 mapper 运行时使用（refKey 确定性拼接）。
const BANNER = `
// --- QuickJS polyfills (pure JS, no platform API) ---
var __b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function btoa(s) {
  var out = '', i = 0;
  while (i < s.length) {
    var c1 = s.charCodeAt(i++), c2 = s.charCodeAt(i++), c3 = s.charCodeAt(i++);
    var e1 = c1 >> 2, e2 = ((c1 & 3) << 4) | (c2 >> 4 || 0);
    var e3 = isNaN(c2) ? 64 : (((c2 & 15) << 2) | (c3 >> 6 || 0));
    var e4 = isNaN(c3) ? 64 : (c3 & 63);
    out += __b64chars[e1] + __b64chars[e2] + (e3 === 64 ? '=' : __b64chars[e3]) + (e4 === 64 ? '=' : __b64chars[e4]);
  }
  return out;
}
function atob(s) {
  s = String(s).replace(/=+$/, '');
  var out = '', buf = 0, bits = 0;
  for (var i = 0; i < s.length; i++) {
    var v = __b64chars.indexOf(s[i]);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 0xFF); }
  }
  return out;
}
function TextEncoder() {}
TextEncoder.prototype.encode = function (s) {
  // UTF-8 encode, pure JS
  var out = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
};
function TextDecoder() {}
TextDecoder.prototype.decode = function (u8) {
  var out = '', i = 0;
  while (i < u8.length) {
    var b = u8[i++], c;
    if (b < 0x80) c = b;
    else if (b < 0xE0) c = ((b & 31) << 6) | (u8[i++] & 63);
    else if (b < 0xF0) c = ((b & 15) << 12) | ((u8[i++] & 63) << 6) | (u8[i++] & 63);
    else c = ((b & 7) << 18) | ((u8[i++] & 63) << 12) | ((u8[i++] & 63) << 6) | (u8[i++] & 63);
    out += String.fromCodePoint(c);
  }
  return out;
};
// --- end polyfills ---
`

const result = await build({
  entryPoints: [ENTRY],
  bundle: true,
  format: 'iife',
  globalName: 'EdzMapper',
  platform: 'neutral',
  target: 'es2020',
  banner: { js: BANNER },
  write: false,
  legalComments: 'none',
  logLevel: 'warning',
})

const code = result.outputFiles[0].text
const sha = crypto.createHash('sha256').update(code).digest('hex')
const distSha = crypto.createHash('sha256').update(fs.readFileSync(ENTRY)).digest('hex')
const meta = `${sha}  mapper.iife.js\nsource-dist: ${distSha}\n`

if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || !fs.existsSync(HASH)) {
    console.error('缺产物：先 node scripts/build-mapper-iife.mjs')
    process.exit(1)
  }
  const cur = crypto.createHash('sha256').update(fs.readFileSync(OUT)).digest('hex')
  const recorded = fs.readFileSync(HASH, 'utf8')
  const ok = cur === sha && recorded.includes(`source-dist: ${distSha}`)
  console.log(ok ? 'mapper IIFE 与 dist 同源 ✓' : 'mapper IIFE 过期，需重建 ✗')
  process.exit(ok ? 0 : 1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(OUT, code)
fs.writeFileSync(HASH, meta)
console.log('wrote', OUT, code.length, 'bytes, sha256', sha.slice(0, 12))
