#!/usr/bin/env node
/**
 * package-extension: wxt build → 分发 zip
 *
 * 用系统 bsdtar（Windows: C:/Windows/System32/tar.exe）打 zip —— 正斜杠路径。
 * ⚠️ 勿用 PowerShell Compress-Archive：条目反斜杠路径，Chrome 加载可能失败。
 *
 * 用法：node scripts/package-extension.mjs [--skip-build]
 * 产物：dist-release/edz-ads-extension-v<version>-chrome.zip
 */
import { execSync } from 'node:child_process';
import { readFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = join(ROOT, 'apps/extension');
const OUT = join(EXT, '.output/chrome-mv3');
const RELEASE = join(ROOT, 'dist-release');

if (!process.argv.includes('--skip-build')) {
  execSync('pnpm build:ext', { cwd: ROOT, stdio: 'inherit' });
}
if (!existsSync(join(OUT, 'manifest.json'))) {
  console.error('构建产物缺失，先 pnpm build:ext');
  process.exit(1);
}
const version = JSON.parse(readFileSync(join(EXT, 'package.json'), 'utf8')).version;
mkdirSync(RELEASE, { recursive: true });
const zip = join(RELEASE, `edz-ads-extension-v${version}-chrome.zip`);

const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : process.platform === 'linux' ? 'bsdtar' : 'tar';
execSync(
  `"${tar}" -a -cf "${zip}" -C "${OUT}" manifest.json background.js sidepanel.html assets chunks wasm`,
  { stdio: 'inherit' },
);
console.log(`\nzip: ${zip} (${(statSync(zip).size / 1024 / 1024).toFixed(1)} MB)`);
console.log('安装：解压 → chrome://extensions 开发者模式 → 加载已解压的扩展程序');
