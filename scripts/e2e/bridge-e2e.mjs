// M2/M4 桥接真机验收（playwright 独立 chromium，不碰用户自己的 Chrome）。
//
// 用法（仓库根）：
//   node scripts/e2e/bridge-e2e.mjs --headless   # 零配对/状态卡/重入守卫/负例（无需登录，全新 profile）
//   node scripts/e2e/bridge-e2e.mjs              # headed 全断言；首跑请在弹出窗口人工登录 eleace（最多等 300s）
// 前置：cargo build -p edz-cli；扩展已构建；edz bridge serve 已在跑（或 scripts/bridge.bat）。
//
// 断言链：零配对自动连 → 状态卡 is-connected → 重连重入不破坏 → CLI 交叉验证 → getStatus
//        → import 开弹窗（**绝不点入库确定**）→ readContext + F2 凭据零泄露 → 非白名单拒。
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { WS, SCRATCH, EXT, CHROME, SAMPLE_ABB, LOGIN_PROFILE, preflight, cli, scorer, isLoginUrl, credentialKeysOf } from './lib/bridge-env.mjs';

preflight();
const HEADLESS = process.argv.includes('--headless');
// headless 用全新 profile（排除旧 SW/storage 残留）；headed 用持久 profile 复用人工登录态
const PROFILE = HEADLESS ? path.join(SCRATCH, 'bridge-profile-headless') : LOGIN_PROFILE;
const EDZ = process.env.EDZ_E2E_SAMPLE || SAMPLE_ABB;
const t = scorer();

if (HEADLESS) rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });
const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: HEADLESS,
  args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});

let sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 15000 }));
const extId = new URL(sw.url()).host;
console.log('extension id:', extId);

// ---- 1. 零配对自动连接（SW 自驱；不 remove storage、不点重连，验真·全自动） ----
const sp = await ctx.newPage();
await sp.goto(`chrome-extension://${extId}/sidepanel.html`);
let st = '';
for (let i = 0; i < 40; i++) {
  st = await sp.evaluate(async () => (await chrome.storage.local.get('bridgeStatus')).bridgeStatus?.state ?? 'none');
  if (st === 'connected') break;
  await sleep(500);
}
t.ok('零配对自动连接 → connected', st === 'connected', `state=${st}`);
const card = await sp.evaluate(() => document.getElementById('bridge-box').className);
t.ok('状态卡绿（is-connected）', card.includes('is-connected'), card);
// 重入守卫回归：连点重连不得把已连状态打回 disconnected（connect() 竞态旧 bug）
await sp.evaluate(() => document.getElementById('bridge-reconnect').click());
await sleep(800);
const st2 = await sp.evaluate(async () => (await chrome.storage.local.get('bridgeStatus')).bridgeStatus?.state ?? 'none');
t.ok('重连重入不破坏已连状态', st2 === 'connected', `state=${st2}`);
const xstatus = await cli('bridge', 'status');
t.ok('CLI status 交叉验证 ext.ok', xstatus?.data?.ext?.ok === true);

// ---- 2. eleace design 页 + getStatus ----
const eleace = await ctx.newPage();
await eleace.goto('https://www.eleace.cn/design/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => console.log('eleace goto:', e.message));
await sleep(3000);
console.log('eleace url:', eleace.url());
if (isLoginUrl(eleace.url()) && !HEADLESS) {
  console.log('!! eleace 未登录。请在弹出的浏览器窗口里人工登录（扫码/账号密码均可），最多等 300s…');
  for (let i = 0; i < 300; i++) {
    await sleep(1000);
    if (!isLoginUrl(eleace.url())) { console.log(`检测到登录完成（${i}s）:`, eleace.url()); break; }
    if (i > 0 && i % 15 === 0) console.log(`  …仍在登录页（已等 ${i}s）`);
  }
  if (!isLoginUrl(eleace.url())) {
    await eleace.goto('https://www.eleace.cn/design/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await sleep(3000);
  }
}
const loggedIn = !isLoginUrl(eleace.url());
let aicmdReady = false;
if (loggedIn) {
  for (let i = 0; i < 60; i++) {
    aicmdReady = await eleace.evaluate(() => typeof window.AICmd?.run === 'function').catch(() => false);
    if (aicmdReady) break;
    await sleep(1000);
  }
}
console.log('AICmd ready:', aicmdReady, '| url:', eleace.url());

const gs = await cli('bridge', 'send', 'getStatus', '--args', '{}', '--wait');
// bridge send 返回完整 result 帧 {ok,data:{type,id,ok,data:<扩展返回值>}} → 业务数据在 gs.data.data
const g = gs?.data?.data ?? {};
if (loggedIn && aicmdReady) {
  t.ok('getStatus ok', gs?.ok === true);
  t.ok('capabilities.aicmd', g?.capabilities?.aicmd === true, `bundle=${g?.capabilities?.bundle}`);
  t.ok('login.ok', g?.login?.ok === true, `org=${g?.login?.organizationId}`);
  t.ok('designTab', !!g?.designTab, `id=${g?.designTab?.id}`);
} else {
  // 未登录（headless 无登录态）时扩展可能已休眠/断连，getStatus 不作断言，只记录
  console.log('SKIP getStatus/capabilities/login/designTab（未登录）:', gs?.error?.code ?? 'ok');
}

// ---- 3. import：只开弹窗，绝不点入库确定（L3 硬规矩） ----
if (loggedIn && aicmdReady) {
  const imp = await cli('import', EDZ, '--wait');
  t.ok('import ok', imp?.ok === true, imp?.error?.code ?? '');
  t.ok('modalFound', imp?.data?.import?.modalFound === true, `materialCount=${imp?.data?.import?.materialCount}`);
  const modal = await eleace.evaluate(() => {
    const m = document.querySelector('.adz-import-modal');
    if (!m) return 'no modal';
    const r = m.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)}`;
  });
  t.ok('页面 DOM 弹窗', modal !== 'no modal', modal);
} else {
  console.log('SKIP import（未登录）');
}

// ---- 4. readContext + F2 ----
if (loggedIn && aicmdReady) {
  const rc = await cli('bridge', 'send', 'readContext', '--args', '{"key":"symbolLibraries"}', '--wait');
  t.ok('readContext symbolLibraries', rc?.ok === true && Array.isArray(rc?.data?.data), `${rc?.data?.data?.length ?? '?'} 库`);
  const rc2 = await cli('bridge', 'send', 'readContext', '--args', '{"key":"loginInfo"}', '--wait');
  const li = rc2?.data?.data;
  t.ok('readContext loginInfo', rc2?.ok === true && li?.organizationId != null, `org=${li?.organizationId}`);
  const cred = credentialKeysOf(li);
  t.ok('loginInfo 无凭据泄露（F2）', li && cred.length === 0, `keys=${li ? Object.keys(li).length : '?'} credKeys=[${cred}]`);
}

// ---- 5. 负例：非白名单命令必须被拒 ----
const nw = await cli('bridge', 'send', 'deleteEverything', '--args', '{}', '--wait');
t.ok('非白名单拒', nw?.ok === false && nw?.error?.code === 'cmd.notWhitelisted', nw?.error?.code ?? '');

await sp.close().catch(() => {});
await eleace.close().catch(() => {});
await ctx.close();
t.done();
