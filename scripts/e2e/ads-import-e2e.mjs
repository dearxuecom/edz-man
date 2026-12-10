// 侧栏「.ads 直接导入」验收（spec §3.4「不留死路」）。
//
// 为什么有这条链：浏览器 WASM 有 3GB 硬顶，更大的 EDZ 在浏览器里转不了。
// 用户拿别处（edz exe）转好的 .ads 拖进侧栏 → **不经 WASM 转换**（只 unpack+validate）
// → 走同一条 importAds 弹窗链 → 大文件也能导。入库仍人工点确定。
//
// 用法（仓库根）：
//   node scripts/e2e/ads-import-e2e.mjs --headless   # 无需登录：文件识别/解压校验/坏包负例/超预算文案（秒级）
//   node scripts/e2e/ads-import-e2e.mjs              # headed 全链：真开导入弹窗（**只点取消，绝不点确定**）
// 前置：CLI + 扩展已构建；headed 需先跑过 bridge-e2e 人工登录一次。
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { WS, SCRATCH, CLI, EXT, CHROME, SAMPLE_ABB, preflight, cli, scorer, freshProfileWithLogin } from './lib/bridge-env.mjs';

preflight();
const HEADLESS = process.argv.includes('--headless');
const t = scorer();
const TMP = path.join(SCRATCH, 'ads-import');
mkdirSync(TMP, { recursive: true });

// 用 CLI 现产一个 .ads（与扩展 WASM 同源 mapper，产物契约相同）
const ADS = path.join(TMP, 'sample.ads');
if (!existsSync(ADS)) {
  console.log('用 CLI 转 ABB 样本产 .ads（约 40s）…');
  execFileSync(CLI, ['convert', process.env.EDZ_E2E_SAMPLE || SAMPLE_ABB, '-o', ADS], { stdio: 'inherit' });
}
// 坏包负例：随机字节 pretending 是 .ads（gzip magic 都没有）
const BAD = path.join(TMP, 'broken.ads');
writeFileSync(BAD, Buffer.from('this is definitely not a gzip ads package'));

const PROFILE = HEADLESS ? path.join(SCRATCH, 'ads-import-profile') : freshProfileWithLogin('ads-import-profile');
if (HEADLESS) rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: HEADLESS,
  args: ['--no-sandbox', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});

try {
  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 15000 }));
  const extId = new URL(sw.url()).host;
  const sp = await ctx.newPage();
  await sp.goto(`chrome-extension://${extId}/sidepanel.html`);
  await sleep(1500);

  // ---- 1. 入口存在且不吓人（文案铁律：无命令/仓库路径） ----
  const sub = await sp.evaluate(() => document.querySelector('.drop-sub')?.textContent ?? '');
  t.ok('拖放区提示可收 .ads', /\.ads/.test(sub), sub.trim());
  const accept = await sp.evaluate(() => document.getElementById('file').getAttribute('accept'));
  t.ok('file input 接受 .ads', accept.includes('.ads'), accept);

  // ---- 2. 选 .ads → 走 ads 分支（不进 WASM 转换链） ----
  await sp.setInputFiles('#file', ADS);
  for (let i = 0; i < 40; i++) {
    if (!(await sp.evaluate(() => document.getElementById('ads-box').hidden))) break;
    await sleep(250);
  }
  t.ok('ads 面板出现', !(await sp.evaluate(() => document.getElementById('ads-box').hidden)));
  // 关键：转换按钮必须仍禁用（证明没进 WASM 链），进度条不该出现
  const notWasm = await sp.evaluate(() => ({
    convertDisabled: document.getElementById('convert').disabled,
    progressHidden: document.getElementById('progress').hidden,
  }));
  t.ok('未进 WASM 转换链（convert 仍禁用 + 无进度条）', notWasm.convertDisabled && notWasm.progressHidden, JSON.stringify(notWasm));

  for (let i = 0; i < 40; i++) {
    if (!(await sp.evaluate(() => document.getElementById('ads-import').disabled))) break;
    await sleep(250);
  }
  const info = await sp.evaluate(() => document.getElementById('ads-info').innerText);
  console.log('ads-info:', info.replace(/\n/g, ' | '));
  t.ok('解压+校验通过并显示材料数', /校验\s*通过/.test(info) && /材料\s*[1-9]/.test(info), info.slice(0, 120));
  t.ok('导入按钮已可用', !(await sp.evaluate(() => document.getElementById('ads-import').disabled)));

  // ---- 3. 坏包负例：如实报错，不假成功、不放行导入 ----
  await sp.setInputFiles('#file', BAD);
  await sleep(1500);
  const badState = await sp.evaluate(() => ({
    status: document.getElementById('ads-status').innerText,
    cls: document.getElementById('ads-status').className,
    disabled: document.getElementById('ads-import').disabled,
  }));
  t.ok('坏 .ads 如实报错', badState.cls.includes('bad') && /读不出/.test(badState.status), badState.status.slice(0, 100));
  t.ok('坏包禁止导入', badState.disabled === true);

  // ---- 4. 超预算文案：人话 + 三条活路，无开发者黑话 ----
  // 直接调 pickFile 分支不易造 >3GB 文件，改为断言构建产物里的文案常量（真实代码路径同一字符串）
  const bundle = await sp.evaluate(async () => {
    const html = await (await fetch(chrome.runtime.getURL('sidepanel.html'))).text();
    const m = html.match(/src="\/chunks\/(sidepanel-[^"]+\.js)"/);
    if (!m) return '';
    return await (await fetch(chrome.runtime.getURL('chunks/' + m[1]))).text();
  });
  const overMsg = bundle.slice(bundle.indexOf('超过浏览器当前上限') - 200, bundle.indexOf('超过浏览器当前上限') + 700);
  t.ok('超预算文案给三条活路', /三条路/.test(overMsg) && /拖回本侧栏/.test(overMsg), overMsg.slice(0, 80));
  t.ok('超预算文案无开发者黑话', !/pnpm|dev:server|CLI 转换|cursor-ws/.test(overMsg));

  if (!HEADLESS) {
    // ---- 5. 真开导入弹窗（headed，需登录态） ----
    const eleace = await ctx.newPage();
    await eleace.goto('https://www.eleace.cn/design/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await sleep(4000);
    for (let i = 0; i < 40; i++) {
      if (await eleace.evaluate(() => typeof window.AICmd?.run === 'function').catch(() => false)) break;
      await sleep(1000);
    }
    const ready = await eleace.evaluate(() => typeof window.AICmd?.run === 'function').catch(() => false);
    if (!ready) {
      console.log('SKIP 开弹窗（AICmd 未就绪 / 未登录）：先跑 headed bridge-e2e 人工登录一次');
    } else {
      await sp.bringToFront();
      await sp.setInputFiles('#file', ADS);
      for (let i = 0; i < 40; i++) {
        if (!(await sp.evaluate(() => document.getElementById('ads-import').disabled))) break;
        await sleep(250);
      }
      await sp.click('#ads-import');
      let okStatus = '';
      for (let i = 0; i < 60; i++) {
        okStatus = await sp.evaluate(() => document.getElementById('ads-status').innerText);
        if (/弹窗已打开|导入失败|没有出现/.test(okStatus)) break;
        await sleep(1000);
      }
      console.log('ads-status:', okStatus.slice(0, 200));
      t.ok('.ads 直接导入开出弹窗', /弹窗已打开/.test(okStatus), okStatus.slice(0, 120));
      await sleep(1500);
      const modal = await eleace.evaluate(() => !!document.querySelector('.adz-import-modal'));
      t.ok('弹窗真在 eleace DOM', modal);

      // **只点取消**（L3：入库确定永远人工，自动化绝不触碰）
      const cancel = eleace.locator('.ant-modal-wrap button').filter({ hasText: '取' }).filter({ hasText: '消' }).first();
      if (await cancel.count()) {
        await cancel.click({ force: true });
        console.log('已点取消（绝不点入库确定）');
      }
      await sleep(2000);
      t.ok('取消后弹窗关闭', !(await eleace.evaluate(() => !!document.querySelector('.adz-import-modal'))));
    }
  } else {
    console.log('SKIP 开弹窗（--headless 无登录态）');
  }
} finally {
  await ctx.close();
  // 收尾真删本轮临时产物（根 AGENTS.md 铁律 2）；调用方随后立刻审计+清空回收站
  rmSync(TMP, { recursive: true, force: true });
  if (HEADLESS) rmSync(PROFILE, { recursive: true, force: true });
}
t.done();
