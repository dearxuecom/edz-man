// M4 import.confirmed 事件验收 —— **只走取消路径，绝不入库**。
// import 开弹窗 → 观察器 arm → Playwright 真实点击「取 消」→ 弹窗消失 → 事件 {ok:false,reason:'cancelled'}。
// 成功入库是不可逆写（L3：永远人工点确定），不做自动化触发。
//
// 用法（仓库根）：node scripts/e2e/import-confirm-e2e.mjs
// 前置：headed bridge-e2e 已人工登录一次；edz bridge serve 在跑；CLI/扩展已构建。
// 坑：Ant Design 两汉字按钮文案带空格（「确 定」「取 消」）；page.evaluate(el.click()) 弹窗不关，必须真实点击。
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { EXT, CHROME, SAMPLE_ABB, preflight, cli, scorer, freshProfileWithLogin } from './lib/bridge-env.mjs';

preflight();
const EDZ = process.env.EDZ_E2E_SAMPLE || SAMPLE_ABB;
const t = scorer();
const PROFILE = freshProfileWithLogin('bridge-profile-confirm');

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME, headless: false,
  args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
const eleace = await ctx.newPage();
await eleace.goto('https://www.eleace.cn/design/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
await sleep(4000);
for (let i = 0; i < 40; i++) {
  if (await eleace.evaluate(() => typeof window.AICmd?.run === 'function').catch(() => false)) break;
  await sleep(1000);
}
for (let i = 0; i < 30; i++) { const s = await cli('bridge', 'status'); if (s?.data?.ext?.ok) break; await sleep(1000); }

// 持久 cli 角色 ws 连接，捕获扩展主动上报的 event 帧（Node 22 内置 WebSocket）
const events = [];
const status = await cli('bridge', 'status');
const port = status?.data?.bridge?.port;
if (!port) { console.error('桥不可达：先起 edz bridge serve'); process.exit(2); }
const ws = new WebSocket(`ws://127.0.0.1:${port}`);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
ws.send(JSON.stringify({ type: 'hello', role: 'cli', protocol: 1 }));
ws.addEventListener('message', (ev) => { try { const v = JSON.parse(String(ev.data)); if (v.type === 'event') events.push(v); } catch {} });
await sleep(500);

const imp = await cli('import', EDZ, '--wait');
t.ok('import ok', imp?.ok === true, imp?.error?.code ?? '');
t.ok('modalFound', imp?.data?.import?.modalFound === true);
await sleep(1500);
const armed = await eleace.evaluate(() => ({
  armed: !!window.__edzConfirmObserverArmed,
  hasState: !!window.__edzImportConfirm,
  modal: !!document.querySelector('.adz-import-modal'),
}));
t.ok('确认观察器已 arm', armed.armed && armed.hasState, JSON.stringify(armed));
t.ok('弹窗在 DOM', armed.modal);

// 真实点击「取 消」（安全，非入库）
const cancelBtn = eleace.locator('.ant-modal-wrap button').filter({ hasText: '取' }).filter({ hasText: '消' }).first();
if (await cancelBtn.count()) { await cancelBtn.click({ force: true }); console.log('cancel: clicked cancel'); }
else console.log('cancel: no cancel btn');
for (let i = 0; i < 10; i++) {
  await sleep(1000);
  if (!(await eleace.evaluate(() => !!document.querySelector('.adz-import-modal')))) { console.log('modal gone at', i, 's'); break; }
}
console.log('等 alarms pollConfirm 周期（最多 35s）…');
let confirmed = null;
for (let i = 0; i < 35; i++) {
  await sleep(1000);
  confirmed = events.find((e) => e.event === 'import.confirmed');
  if (confirmed) break;
}
t.ok('收到 import.confirmed 事件', !!confirmed, JSON.stringify(confirmed?.data ?? {}).slice(0, 200));
if (confirmed) {
  t.ok('取消路径 ok:false reason:cancelled', confirmed.data?.ok === false && confirmed.data?.reason === 'cancelled', JSON.stringify(confirmed.data).slice(0, 200));
}
try { ws.close(); } catch {}
await ctx.close();
t.done();
