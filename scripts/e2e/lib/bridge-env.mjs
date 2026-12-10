// 桥接 e2e 公共环境（apps/cli + apps/extension 真机验收共用）。
// 规矩：路径一律相对仓库根推导，绝不写死工作区绝对路径；临时产物只进仓内 .scratch/。
import { existsSync, mkdirSync, rmSync, copyFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pExecFile = promisify(execFile);

export const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const SCRATCH = path.join(WS, '.scratch');
export const CLI = path.join(WS, 'target/debug/edz.exe');
export const EXT = path.join(WS, 'apps/extension/.output/chrome-mv3');
export const SAMPLE_ABB = path.join(WS, 'crates/samples/ABB.2CSA255908R9135.edz');

/** 本地 playwright chromium（可用 EDZ_E2E_CHROME 覆盖）。绝不碰用户自己的 Chrome。 */
export const CHROME =
  process.env.EDZ_E2E_CHROME ||
  path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright/chromium-1243/chrome-win64/chrome.exe');

/** 已人工登录过的持久 profile（headed 首跑由 bridge-e2e.mjs 建立并登录一次）。 */
export const LOGIN_PROFILE = path.join(SCRATCH, 'bridge-profile');

export function preflight() {
  const missing = [];
  if (!existsSync(CLI)) missing.push(`${CLI}（先 cargo build -p edz-cli）`);
  if (!existsSync(path.join(EXT, 'manifest.json'))) missing.push(`${EXT}（先 pnpm --filter @edz/extension build）`);
  if (!existsSync(CHROME)) missing.push(`${CHROME}（本地 playwright chromium；可用 EDZ_E2E_CHROME 指定）`);
  if (missing.length) {
    console.error('前置缺失：\n  - ' + missing.join('\n  - '));
    process.exit(2);
  }
}

/** 调 CLI 并解析 JSON（失败也尽量解析 stdout，便于断言错误码）。 */
export async function cli(...args) {
  try {
    const { stdout } = await pExecFile(CLI, args, { maxBuffer: 256 << 20 });
    return JSON.parse(stdout);
  } catch (e) {
    if (e.stdout) { try { return JSON.parse(e.stdout); } catch {} }
    return { ok: false, error: { message: e.message } };
  }
}

export function scorer() {
  const s = { pass: 0, fail: 0 };
  s.ok = (name, cond, extra = '') => {
    if (cond) { s.pass++; console.log(`PASS ${name} ${extra}`); }
    else { s.fail++; console.log(`FAIL ${name} ${extra}`); }
  };
  s.done = () => {
    console.log(`\n=== ${s.pass} pass / ${s.fail} fail ===`);
    process.exit(s.fail ? 1 : 0);
  };
  return s;
}

/**
 * 造一个全新 profile 并从已登录 profile 迁登录态。
 * 为什么必须全新：持久 profile 的 MV3 service worker 会继续跑**旧注册代码**，
 * 改盘上文件 + reload 都不保证生效（reload 还会让扩展页 ERR_BLOCKED_BY_CLIENT）。
 * 为什么必须迁 Local Storage：eleace 的 JWT 在 localStorage.Authorization，**不是 cookie**，
 * 只拷 Cookies 会得到「页面看着已登录但 hasToken=false / eleace.loggedOut」。
 */
export function freshProfileWithLogin(name) {
  const dst = path.join(SCRATCH, name);
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(path.join(dst, 'Default/Network'), { recursive: true });
  mkdirSync(path.join(dst, 'Default/Local Storage/leveldb'), { recursive: true });
  if (!existsSync(LOGIN_PROFILE)) {
    console.log(`!! 无已登录 profile（${LOGIN_PROFILE}）。先跑 headed：node scripts/e2e/bridge-e2e.mjs 并人工登录一次。`);
    return dst;
  }
  for (const f of ['Default/Network/Cookies', 'Default/Network/Cookies-journal', 'Local State']) {
    if (existsSync(path.join(LOGIN_PROFILE, f))) copyFileSync(path.join(LOGIN_PROFILE, f), path.join(dst, f));
  }
  const ls = path.join(LOGIN_PROFILE, 'Default/Local Storage/leveldb');
  if (existsSync(ls)) {
    for (const f of readdirSync(ls)) {
      if (f === 'LOCK') continue; // 锁文件不拷
      copyFileSync(path.join(ls, f), path.join(dst, 'Default/Local Storage/leveldb', f));
    }
  }
  return dst;
}

export const isLoginUrl = (u) => /login|passport|auth|signin/.test(u);

/** F2 凭据零经手：精确凭据键集合（不能用子串匹配，业务字段 tokenStatus 会误报）。 */
export const CREDENTIAL_KEYS = ['token', 'authorization', 'accesstoken', 'refreshtoken', 'jwt', 'password', 'secret', 'sessiontoken'];
export const credentialKeysOf = (obj) =>
  obj && typeof obj === 'object' ? Object.keys(obj).filter((k) => CREDENTIAL_KEYS.includes(k.toLowerCase())) : [];
