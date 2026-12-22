// Run at the repository root. Package exactly the executable and, on MinGW,
// the matching loader reported by Cargo, including on incremental builds.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = dirname(fileURLToPath(import.meta.url))
const root = resolve(desktop, '../..')
const gnu = process.argv.includes('--gnu')
const target = 'x86_64-pc-windows-' + (gnu ? 'gnu' : 'msvc')
const output = execFileSync(
  'cargo',
  ['build', '--locked', '--release', '-p', 'edz-desktop', '--target', target, '--message-format=json-render-diagnostics'],
  { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 16 * 1024 ** 2 },
)
const events = output.trim().split('\n').map((line) => JSON.parse(line))
const exe = events.find((e) => e.target?.name === 'edz-desktop' && e.executable)?.executable
if (!exe) throw Error('Cargo did not report edz-desktop.exe')
const zip = resolve(root, 'dist-release/EDZ-Studio-Windows-x64.zip')
mkdirSync(dirname(zip), { recursive: true })
const args = ['-a', '-cf', zip, '-C', dirname(exe), 'edz-desktop.exe']
if (gnu) {
  const loader = events.find((e) => e.out_dir && e.package_id.includes('webview2-com-sys@'))
  if (!loader) throw Error('Missing WebView2 loader directory')
  args.push('-C', resolve(loader.out_dir, 'x64'), 'WebView2Loader.dll')
}
args.push('-C', desktop, 'README.md', '-C', resolve(root, 'crates/vendor/openecraft'), 'LICENSE-MIT', 'LICENSE-APACHE')
const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar'
execFileSync(tar, args, { stdio: 'inherit' })
console.log(zip)
