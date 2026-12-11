#!/usr/bin/env node
/**
 * package-release: 组装「用户要下载的那一个 zip」。
 *
 * 与 package-extension.mjs 的分工：
 *   - package-extension.mjs → 只打 Chrome 扩展（两个平台共用一份）
 *   - 本脚本                → 打平台分发包：edz 可执行文件 + 扩展 zip + 安装脚本 + README
 *
 * ⚠️ zip 必须 bsdtar（Windows `C:/Windows/System32/tar.exe -a -cf`，正斜杠）。
 *    GNU tar（Linux）不支持 `-a` 出 zip —— 本脚本在 Linux 上会直接报错退出，
 *    不做「假装成功」的降级。
 *
 * 用法（根目录）：
 *   node scripts/package-release.mjs                      # 当前平台，自动找 target/release 产物
 *   node scripts/package-release.mjs --exe <路径>          # 指定可执行文件（CI 里 lipo 出来的用）
 *   node scripts/package-release.mjs --os windows          # 强制平台名（决定装哪个安装脚本）
 *   node scripts/package-release.mjs --arch universal      # 强制架构名（macOS lipo 产物用）
 *   node scripts/package-release.mjs --skip-ext            # 不校验扩展 zip 存在（只测 exe 打包）
 *
 * 产物：dist-release/edz-<version>-<os>-<arch>.zip
 * 暂存：.scratch/release-stage/（打完即删，遵守根 AGENTS.md 硬规矩 1/2）
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  readFileSync, mkdirSync, existsSync, statSync, copyFileSync, rmSync, chmodSync, readdirSync,
} from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RELEASE = join(ROOT, 'dist-release');
const STAGE_ROOT = join(ROOT, '.scratch', 'release-stage');

const argv = process.argv.slice(2);
const argVal = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
};
const SKIP_EXT = argv.includes('--skip-ext');

/** 版本单一真源 = apps/cli/Cargo.toml（`edz info` 报的就是它；扩展有自己的版本号不管） */
function cliVersion() {
  const toml = readFileSync(join(ROOT, 'apps/cli/Cargo.toml'), 'utf8');
  const m = toml.match(/^version\s*=\s*"([^"]+)"/m);
  if (!m) throw new Error('apps/cli/Cargo.toml 里找不到 version');
  return m[1];
}

function detectOs() {
  const forced = argVal('--os');
  if (forced) return forced;
  if (process.platform === 'win32') return 'windows';
  if (process.platform === 'darwin') return 'macos';
  return 'linux';
}

function detectArch() {
  const forced = argVal('--arch');
  if (forced) return forced;
  if (process.arch === 'arm64') return 'arm64';
  if (process.arch === 'x64') return 'x64';
  return process.arch;
}

/** 扩展 zip：两个平台共用同一份（纯 WASM + JS，无 native） */
function findExtZip() {
  if (!existsSync(RELEASE)) return null;
  const hit = readdirSync(RELEASE).find((f) => /^edz-ads-extension-v.*-chrome\.zip$/.test(f));
  return hit ? join(RELEASE, hit) : null;
}

const version = cliVersion();
const os = detectOs();
const arch = detectArch();
const exeName = os === 'windows' ? 'edz.exe' : 'edz';
const exePath = argVal('--exe') ?? join(ROOT, 'target', 'release', exeName);

if (!existsSync(exePath)) {
  console.error(`找不到可执行文件：${exePath}\n先编：cargo build -p edz-cli --release`);
  process.exit(1);
}

const extZip = findExtZip();
if (!extZip && !SKIP_EXT) {
  console.error('找不到扩展 zip（dist-release/edz-ads-extension-v*-chrome.zip）\n先打：pnpm package:ext');
  process.exit(1);
}

const installer = os === 'windows' ? 'install.cmd' : 'install.sh';
const installerSrc = join(ROOT, 'scripts', 'release', installer);
if (!existsSync(installerSrc)) {
  console.error(`缺安装脚本：${installerSrc}`);
  process.exit(1);
}

const pkgName = `edz-${version}-${os}-${arch}`;
const stage = join(STAGE_ROOT, pkgName);
rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

const files = [exeName, installer, 'README.md'];
copyFileSync(exePath, join(stage, exeName));
copyFileSync(installerSrc, join(stage, installer));
copyFileSync(join(ROOT, 'scripts', 'release', 'README.md'), join(stage, 'README.md'));
if (extZip) {
  copyFileSync(extZip, join(stage, basename(extZip)));
  files.push(basename(extZip));
}
if (os !== 'windows') {
  chmodSync(join(stage, exeName), 0o755);
  chmodSync(join(stage, installer), 0o755);
}

// bsdtar：Windows 用系统自带 tar.exe；macOS 自带 bsdtar；Linux 的 GNU tar 不支持出 zip → 明确报错
const isGnuTar = process.platform === 'linux';
if (isGnuTar) {
  console.error(
    'Linux 的 GNU tar 不支持 `-a` 生成 zip（只有 bsdtar 支持）。\n' +
    '请在 macOS / Windows 上打包，或装 bsdtar（Debian: apt install libarchive-tools → 用 bsdtar）。',
  );
  process.exit(1);
}
const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'tar';

mkdirSync(RELEASE, { recursive: true });
const zip = join(RELEASE, `${pkgName}.zip`);
execFileSync(tar, ['-a', '-cf', zip, '-C', stage, ...files], { stdio: 'inherit' });

const sha = createHash('sha256').update(readFileSync(zip)).digest('hex');
const mb = (statSync(zip).size / 1024 / 1024).toFixed(1);

rmSync(STAGE_ROOT, { recursive: true, force: true });

console.log(`\nzip:    ${zip} (${mb} MB)`);
console.log(`sha256: ${sha}`);
console.log(`内含:   ${files.join(', ')}`);
