#!/usr/bin/env node
/**
 * package-release: 标签发布时分别生成 EDZ Studio 和 CLI 的平台 ZIP。
 *
 * 与 package-extension.mjs 的分工：
 *   - package-extension.mjs → 只打 Chrome 扩展（两个平台共用一份）
 *   - 本脚本                → 打平台分发包：edz 可执行文件 + 扩展 zip + 安装脚本 + README
 *
 * ⚠️ zip 必须 bsdtar（Windows `C:/Windows/System32/tar.exe -a -cf`，正斜杠）。
 *    在 Linux 交叉打包 Windows 版时使用 bsdtar。
 *
 * 用法（根目录）：
 *   node scripts/package-release.mjs                      # 当前平台，自动找 target/release 产物
 *   node scripts/package-release.mjs --exe <路径>          # 指定可执行文件（CI 里 lipo 出来的用）
 *   node scripts/package-release.mjs --os windows          # 强制平台名（决定装哪个安装脚本）
 *   node scripts/package-release.mjs --arch universal      # 强制架构名（macOS lipo 产物用）
 *   node scripts/package-release.mjs --skip-ext            # 仅打包 CLI，跳过桌面和扩展
 *
 * 产物：dist-release/edz-<version>-<os>-<arch>.zip
 * 暂存：.scratch/release-stage/（打完即删，遵守根 AGENTS.md 硬规矩 1/2）
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  readFileSync, mkdirSync, existsSync, statSync, copyFileSync, rmSync, chmodSync,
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

/** 版本使用 apps/cli/Cargo.toml，配套的扩展和桌面必须同版本 */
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
const version = cliVersion();
const os = detectOs();
const arch = detectArch();
const exeName = os === 'windows' ? 'edz.exe' : 'edz';
const exePath = argVal('--exe') ?? join(ROOT, 'target', 'release', exeName);

if (!existsSync(exePath)) {
  console.error(`找不到可执行文件：${exePath}\n先编：cargo build -p edz-cli --release`);
  process.exit(1);
}

const archive = join(RELEASE, 'edz-ads-extension-v' + version + '-chrome.zip');
const extZip = !SKIP_EXT && existsSync(archive) ? archive : null;
if (!extZip && !SKIP_EXT) {
  console.error('找不到扩展 zip（dist-release/edz-ads-extension-v*-chrome.zip）\n先打：pnpm package:ext');
  process.exit(1);
}

// The existing tag workflow collects all edz-*.zip from each platform job.
// Ship a standalone Studio download with an unpacked MV3 directory alongside
// the executable. Keep the CLI installer ZIP separate and backward-compatible.
if (!SKIP_EXT) {
  const flags = ['--bundle-extension'];
  if (os === 'macos' && arch === 'universal') flags.push('--universal');
  else if (os === 'windows' && arch === 'x64') {
    if (process.platform !== 'win32') flags.push('--gnu');
  } else throw Error('Unsupported desktop release target ' + os + '-' + arch);
  execFileSync(process.execPath, [join(ROOT, 'apps/desktop/package.mjs'), ...flags], {
    cwd: ROOT, stdio: 'inherit',
  });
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

const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : process.platform === 'linux' ? 'bsdtar' : 'tar';

const zip = join(RELEASE, `${pkgName}.zip`);
execFileSync(tar, ['-a', '-cf', zip, '-C', stage, ...files], { stdio: 'inherit' });

const sha = createHash('sha256').update(readFileSync(zip)).digest('hex');
const mb = (statSync(zip).size / 1024 / 1024).toFixed(1);

rmSync(STAGE_ROOT, { recursive: true, force: true });

console.log(`\nzip:    ${zip} (${mb} MB)`);
console.log(`sha256: ${sha}`);
console.log(`内含:   ${files.join(', ')}`);
