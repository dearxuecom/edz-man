#!/usr/bin/env node
/**
 * sync-wasm: crates/edz-worker/pkg → apps/extension/public/wasm
 *
 * WASM 是 wasm-pack 产物，无法走 npm workspace 依赖，保留 vendor 复制。
 * 本脚本替代手工复制：逐文件字节比对，报告差异，--check 只验不写。
 *
 * 用法：
 *   node scripts/sync-wasm.mjs          # 同步
 *   node scripts/sync-wasm.mjs --check  # 只校验一致性（CI 用）
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'crates/edz-worker/pkg');
const DST = join(ROOT, 'apps/extension/public/wasm');
const CHECK_ONLY = process.argv.includes('--check');

if (!existsSync(SRC)) {
  console.error(`pkg 不存在：${SRC}\n先跑 pnpm build:wasm`);
  process.exit(1);
}
mkdirSync(DST, { recursive: true });

const sha = (b) => createHash('sha256').update(b).digest('hex');
let changed = 0, same = 0;
for (const f of readdirSync(SRC)) {
  if (f === '.gitignore') continue;
  const s = readFileSync(join(SRC, f));
  const dPath = join(DST, f);
  const d = existsSync(dPath) ? readFileSync(dPath) : null;
  if (d && sha(s) === sha(d)) { same++; continue; }
  changed++;
  if (CHECK_ONLY) {
    console.log(`DIFF ${f} (${d ? '内容不同' : '缺失'})`);
  } else {
    writeFileSync(dPath, s);
    console.log(`SYNC ${f} (${(s.length / 1024).toFixed(0)} KB)`);
  }
}
console.log(`${CHECK_ONLY ? 'check' : 'sync'}: ${same} 一致, ${changed} ${CHECK_ONLY ? '差异' : '已同步'}`);
process.exit(CHECK_ONLY && changed > 0 ? 1 : 0);
