// 对比两个 .ads（gzip JSON）除 exportedAt 外是否逐字段语义一致。
// 用法: node compare-ads.mjs <a.ads> <b.ads>
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const [fa, fb] = process.argv.slice(2);
const load = (f) => JSON.parse(gunzipSync(readFileSync(f)).toString('utf8'));
const a = load(fa), b = load(fb);
delete a.exportedAt; delete b.exportedAt;

let diffs = 0;
function cmp(x, y, path) {
  if (x === y) return;
  const tx = x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x;
  const ty = y === null ? 'null' : Array.isArray(y) ? 'array' : typeof y;
  if (tx !== ty) { console.log(`TYPE ${path}: ${tx} vs ${ty}`); diffs++; return; }
  if (tx === 'array') {
    if (x.length !== y.length) { console.log(`LEN ${path}: ${x.length} vs ${y.length}`); diffs++; }
    const n = Math.min(x.length, y.length);
    for (let i = 0; i < n; i++) cmp(x[i], y[i], `${path}[${i}]`);
    return;
  }
  if (tx === 'object') {
    const ka = Object.keys(x), kb = Object.keys(y);
    const setB = new Set(kb);
    for (const k of ka) if (!setB.has(k)) { console.log(`MISSING in B ${path}.${k}`); diffs++; }
    const setA = new Set(ka);
    for (const k of kb) if (!setA.has(k)) { console.log(`EXTRA in B ${path}.${k}`); diffs++; }
    for (const k of ka) if (setB.has(k)) cmp(x[k], y[k], `${path}.${k}`);
    return;
  }
  console.log(`VAL ${path}: ${JSON.stringify(x)} vs ${JSON.stringify(y)}`); diffs++;
}
cmp(a, b, '$');
console.log(diffs === 0 ? 'IDENTICAL (除 exportedAt 逐字段一致)' : `DIFFS=${diffs}`);
console.log(`a: materials=${a.materials?.length} layouts=${a.resources?.layouts?.length} pictures=${a.resources?.pictures?.length}`);
console.log(`b: materials=${b.materials?.length} layouts=${b.resources?.layouts?.length} pictures=${b.resources?.pictures?.length}`);
process.exit(diffs === 0 ? 0 : 1);