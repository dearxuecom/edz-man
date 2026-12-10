// 登录态全断言（权威版）：全新 profile + 迁登录态 → fresh SW 必执行**当前构建**。
// 用于验证扩展侧改动（如 F2 凭据剔除）真生效——持久 profile 的 SW 会跑旧注册代码，验不出新构建。
//
// 用法（仓库根）：node scripts/e2e/bridge-login-e2e.mjs
// 前置：先跑一次 headed `node scripts/e2e/bridge-e2e.mjs` 人工登录 eleace（建立 .scratch/bridge-profile）；
//       edz bridge serve 在跑；cargo build -p edz-cli；扩展已构建。
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { EXT, CHROME, SAMPLE_ABB, preflight, cli, scorer, freshProfileWithLogin, isLoginUrl, credentialKeysOf } from './lib/bridge-env.mjs';

preflight();
const EDZ = process.env.EDZ_E2E_SAMPLE || SAMPLE_ABB;
const t = scorer();
const PROFILE = freshProfileWithLogin('bridge-profile-verify');

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME, headless: false,
  args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 15000 }));
const extId = new URL(sw.url()).host;
console.log('fresh ext id:', extId);

const sp = await ctx.newPage();
await sp.goto(`chrome-extension://${extId}/sidepanel.html`);
let st = '';
for (let i = 0; i < 40; i++) {
  st = await sp.evaluate(async () => (await chrome.storage.local.get('bridgeStatus')).bridgeStatus?.state ?? 'none');
  if (st === 'connected') break;
  await sleep(500);
}
t.ok('零配对自动连接', st === 'connected', `state=${st}`);

const eleace = await ctx.newPage();
await eleace.goto('https://www.eleace.cn/design/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
await sleep(4000);
const loggedIn = !isLoginUrl(eleace.url());
t.ok('登录态迁移成功（cookie + localStorage）', loggedIn, eleace.url());
let aicmdReady = false;
if (loggedIn) {
  for (let i = 0; i < 50; i++) {
    aicmdReady = await eleace.evaluate(() => typeof window.AICmd?.run === 'function').catch(() => false);
    if (aicmdReady) break;
    await sleep(1000);
  }
}
console.log('AICmd ready:', aicmdReady);

if (loggedIn && aicmdReady) {
  const gs = await cli('bridge', 'send', 'getStatus', '--args', '{}', '--wait');
  const g = gs?.data?.data ?? {};
  t.ok('capabilities.aicmd', g?.capabilities?.aicmd === true, `bundle=${g?.capabilities?.bundle}`);
  t.ok('login.ok', g?.login?.ok === true, `org=${g?.login?.organizationId}`);
  t.ok('designTab', !!g?.designTab);
  const imp = await cli('import', EDZ, '--wait'); // 只开弹窗，绝不点确定
  t.ok('import ok', imp?.ok === true, imp?.error?.code ?? '');
  t.ok('modalFound', imp?.data?.import?.modalFound === true, `n=${imp?.data?.import?.materialCount}`);
  const rc = await cli('bridge', 'send', 'readContext', '--args', '{"key":"symbolLibraries"}', '--wait');
  t.ok('readContext symbolLibraries', rc?.ok === true && Array.isArray(rc?.data?.data), `${rc?.data?.data?.length ?? '?'} 库`);
  const rc2 = await cli('bridge', 'send', 'readContext', '--args', '{"key":"loginInfo"}', '--wait');
  const li = rc2?.data?.data;
  t.ok('readContext loginInfo', rc2?.ok === true && li?.organizationId != null, `org=${li?.organizationId}`);
  const cred = credentialKeysOf(li);
  t.ok('loginInfo 无凭据泄露（F2）', li && cred.length === 0, `keys=${li ? Object.keys(li).length : '?'} credKeys=[${cred}] token=${li?.token}`);
} else {
  console.log('SKIP 登录态断言：请先 headed 人工登录一次');
}
const nw = await cli('bridge', 'send', 'deleteEverything', '--args', '{}', '--wait');
t.ok('非白名单拒', nw?.ok === false && nw?.error?.code === 'cmd.notWhitelisted');

await ctx.close();
t.done();
