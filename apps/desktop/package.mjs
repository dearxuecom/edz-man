// Run at the repository root. Use Cargo's actual executable path, including on
// incremental builds and when CARGO_TARGET_DIR points outside the workspace.
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = dirname(fileURLToPath(import.meta.url))
const root = resolve(desktop, '../..')
const gnu = process.argv.includes('--gnu')
const mac = process.platform === 'darwin' && !gnu
const universal = process.argv.includes('--universal')
if ((universal && !mac) || (!mac && !gnu && process.platform !== 'win32')) {
  throw Error('Build on Windows or macOS, or use --gnu with the Windows x64 cross toolchain')
}

function build(target) {
  const env = { ...process.env }
  if (target.endsWith('-msvc')) {
    // Embed the CRT for a portable Windows build. Leave other Cargo targets alone.
    const flag = '-Ctarget-feature=+crt-static'
    const key = 'CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUSTFLAGS'
    if (env.CARGO_ENCODED_RUSTFLAGS) env.CARGO_ENCODED_RUSTFLAGS += '\x1f' + flag
    else if (env.RUSTFLAGS) env.RUSTFLAGS += ' ' + flag
    else env[key] = [env[key], flag].filter(Boolean).join(' ')
  }
  if (mac) env.MACOSX_DEPLOYMENT_TARGET = '11.0'
  const output = execFileSync(
    'cargo',
    ['build', '--locked', '--profile', 'desktop', '-p', 'edz-desktop', '--target', target,
      '--message-format=json-render-diagnostics'],
    { cwd: root, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 16 * 1024 ** 2 },
  )
  const events = output.trim().split('\n').map((line) => JSON.parse(line))
  const artifact = events.find((e) => e.target?.name === 'edz-desktop' && e.executable)
  if (!artifact) throw Error('Cargo did not report the desktop executable')
  const version = artifact.package_id.split('@').at(-1)
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Unexpected desktop version ' + version)
  return { exe: artifact.executable, version }
}

const targets = mac
  ? (universal ? ['aarch64', 'x86_64'] : [process.arch === 'arm64' ? 'aarch64' : 'x86_64'])
      .map((cpu) => cpu + '-apple-darwin')
  : ['x86_64-pc-windows-' + (gnu ? 'gnu' : 'msvc')]
const builds = targets.map(build)
const { version, exe } = builds[0]
const platform = mac ? 'macOS-' + (universal ? 'universal' : process.arch) : 'Windows-x64'
const zip = resolve(root, 'dist-release/EDZ-Studio-v' + version + '-' + platform + '.zip')
mkdirSync(dirname(zip), { recursive: true })

function macBundle(stage) {
  const app = resolve(stage, 'EDZ Studio.app')
  const contents = resolve(app, 'Contents')
  const bin = resolve(contents, 'MacOS/edz-desktop')
  mkdirSync(dirname(bin), { recursive: true })
  if (universal) execFileSync('lipo', ['-create', ...builds.map((b) => b.exe), '-output', bin])
  else copyFileSync(exe, bin)
  chmodSync(bin, 0o755)
  const properties = {
    CFBundleIdentifier: 'com.dearxue.edz-studio',
    CFBundleName: 'EDZ Studio',
    CFBundleExecutable: 'edz-desktop',
    CFBundlePackageType: 'APPL',
    CFBundleShortVersionString: version,
    CFBundleVersion: version,
    LSMinimumSystemVersion: '11.0',
  }
  const plist = resolve(contents, 'Info.plist')
  writeFileSync(plist, [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<plist version="1.0"><dict>',
    ...Object.entries(properties).map(([k, v]) => '<key>' + k + '</key><string>' + v + '</string>'),
    '<key>NSHighResolutionCapable</key><true/>',
    '</dict></plist>',
  ].join('\n'))
  execFileSync('plutil', ['-lint', plist])
  execFileSync('codesign', ['--force', '--sign', '-', app])
  execFileSync('codesign', ['--verify', '--strict', app])
}

const scratch = resolve(root, '.scratch')
mkdirSync(scratch, { recursive: true })
const stage = mkdtempSync(resolve(scratch, 'studio-'))
try {
  if (mac) macBundle(stage)
  const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe'
    : process.platform === 'darwin' ? '/usr/bin/tar' : 'bsdtar'
  const files = mac ? ['-C', stage, 'EDZ Studio.app'] : ['-C', dirname(exe), 'edz-desktop.exe']
  execFileSync(tar, [
    '-a', '-cf', zip, ...files, '-C', desktop, 'README.md', 'fonts/OFL.txt',
    '-C', resolve(root, 'crates/vendor/openecraft'), 'LICENSE-MIT', 'LICENSE-APACHE',
  ], { stdio: 'inherit' })
  console.log(zip)
} finally {
  rmSync(stage, { recursive: true, force: true })
}
