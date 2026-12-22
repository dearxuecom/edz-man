// Run the executable users receive, including the unpacked Mac signature.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const mac = process.platform === 'darwin'
if (!mac && process.platform !== 'win32') throw Error('Run on Windows or macOS')
const tag = 'v' + JSON.parse(readFileSync('package.json', 'utf8')).version
const platform = mac ? 'macos-universal' : 'windows-x64'
const zip = resolve('dist-release/edz-studio-' + platform + '-' + tag + '.zip')
const tar = mac ? '/usr/bin/tar' : 'C:/Windows/System32/tar.exe'
mkdirSync('.scratch', { recursive: true })
const dir = mkdtempSync(resolve('.scratch/studio-smoke-'))
try {
  execFileSync(tar, ['-xf', zip, '-C', dir])
  const app = resolve(dir, 'EDZ Studio.app')
  const exe = mac ? resolve(app, 'Contents/MacOS/edz-desktop') : resolve(dir, 'edz-desktop.exe')
  if (mac) {
    execFileSync('codesign', ['--verify', '--strict', app])
    execFileSync('lipo', [exe, '-verify_arch', 'arm64', 'x86_64'])
  }
  execFileSync(exe, ['--smoke-test'], { cwd: dir, stdio: 'inherit', timeout: 30000 })
  console.log('Desktop startup and ADS validator passed', platform, tag)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
