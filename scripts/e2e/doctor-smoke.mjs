// doctor 冒烟（只读，不带 --fix）：D1-D13 项齐 + 工作目录不污染调用方 cwd。
// 不依赖桥/浏览器/样本（秒级）。用法（仓库根）：node scripts/e2e/doctor-smoke.mjs
// 前置：cargo build -p edz-cli
// 临时产物只进仓内 .scratch/doctor-smoke/，收尾真删（根 AGENTS.md 铁律）。
// **绝不跑 --fix**：--fix 会拉守护并往 ~/.workbuddy/skills 装薄壳，那是用户环境，自动化不碰。
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { WS, SCRATCH, CLI } from './lib/bridge-env.mjs';

if (!existsSync(CLI)) { console.error(`缺 ${CLI}（先 cargo build -p edz-cli）`); process.exit(2); }

const TMP = path.join(SCRATCH, 'doctor-smoke');
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

let pass = 0, fail = 0;
const ok = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`PASS  ${name} ${detail}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

function run(args, cwd) {
  const env = { ...process.env, EDZ_WORK_DIR: path.join(TMP, 'work'), EDZ_AUDIT_DIR: path.join(TMP, 'audit') };
  try {
    const out = execFileSync(CLI, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout: out, stderr: '' };
  } catch (e) {
    return { status: e.status ?? 1, stdout: e.stdout ?? '', stderr: e.stderr ?? '' };
  }
}

const WANT = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'];

try {
  // --- 1. --json 结构与项齐 ---
  const r = run(['doctor', '--json'], TMP);
  const j = JSON.parse(r.stdout);
  const checks = j.data?.checks ?? [];
  const ids = checks.map((c) => c.id);
  ok('checks 项齐 D1-D13', WANT.every((d) => ids.includes(d)), ids.join(','));
  ok('每项字段完整', checks.every((c) => c.id && c.name && c.detail !== undefined && 'remedy' in c && 'fixable' in c));
  ok('status 取值合法', checks.every((c) => ['pass', 'fail', 'warn', 'skip'].includes(c.status)));
  const sum = j.data?.summary ?? {};
  ok('summary 与明细一致', ['pass', 'fail', 'warn', 'skip'].every((k) => sum[k] === checks.filter((c) => c.status === k).length), JSON.stringify(sum));
  ok('exit 与 fail 数一致', r.status === (sum.fail > 0 ? 1 : 0), `exit=${r.status} fail=${sum.fail}`);

  const by = Object.fromEntries(checks.map((c) => [c.id, c]));

  // --- 2. D10 工作目录：必须落 EDZ_WORK_DIR，且不在调用方 cwd 建 .scratch ---
  ok('D10 落重定向的工作目录', (by.D10?.detail ?? '').includes(path.join(TMP, 'work')), by.D10?.detail);
  ok('cwd 未被建 .scratch（不污染调用方目录）', !existsSync(path.join(TMP, '.scratch')));

  // --- 3. D11/D12/D13 语义 ---
  if (by.D11?.status === 'skip') ok('D11 跳过（无主目录）', true);
  else if (by.D11?.status === 'pass') ok('D11 同源带 bundle 指纹', /bundle [0-9a-f]{12}/.test(by.D11?.detail ?? ''), by.D11?.detail);
  else ok('D11 指向宿主 skills 目录', (by.D11?.detail ?? '').includes('skills'), by.D11?.detail);
  ok('D12 状态合法', ['pass', 'warn'].includes(by.D12?.status), by.D12?.status);
  if (by.D12?.status === 'warn') ok('D12 warn 给 PATH 指引', (by.D12?.remedy ?? '').includes('PATH'), by.D12?.remedy);
  if (by.D13?.status === 'skip') ok('D13 跳过（取不到余量）', true);
  else ok('D13 报出可用空间', /\d+(\.\d+)? (GB|MB|B)/.test(by.D13?.detail ?? ''), by.D13?.detail);

  // --- 4. 人读模式：stderr 出表格，stdout 仍是 JSON（契约不变） ---
  const h = run(['doctor'], TMP);
  ok('缺省人读表格走 stderr', h.stderr.includes('D13'), h.stderr.split('\n').filter((l) => l.includes('D13'))[0] ?? '');
  ok('stdout 仍是 JSON', (() => { try { return Array.isArray(JSON.parse(h.stdout).data?.checks); } catch { return false; } })());
} finally {
  rmSync(TMP, { recursive: true, force: true });
}

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);
