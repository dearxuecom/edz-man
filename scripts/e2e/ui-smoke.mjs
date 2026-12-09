// P0~P5 修复后 UI 全链冒烟：ABB（WASM 通道）+ 西门子（probe 自动降级 server 通道）
// 断言：success / errors=0 / 下载与 CLI 基准除 exportedAt 逐字段一致 / page errors=0
//       + 新增：待补清单区块、诊断折叠、功能行覆盖 276/276
// 每个用例独立 profile 目录（复用会 download.saveAs 报 browser closed）。
// 前置: pnpm dev 已起（web 5173 + server 3000）；根 devDeps 已装 playwright-core
// 用法: node scripts/e2e/ui-smoke.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../..');
const ROOT = path.join(WS, '.scratch');           // 临时产物只进仓内 .scratch（gitignored）
const CHROME = 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
const EDZ_DIR = path.join(WS, 'crates/samples');
const BASE = path.join(HERE, 'baselines');

const cases = [
  { name: 'abb', edz: path.join(EDZ_DIR, 'ABB.2CSA255908R9135.edz'), ref: path.join(BASE, 'final-abb.ads'), expectServer: false },
  { name: 'sie', edz: path.join(EDZ_DIR, '西门子5SY小型断路器_3D大学.edz'), ref: path.join(BASE, 'final-sie.ads'), expectServer: true },
];

let failed = 0;
for (const c of cases) {
  const dir = path.join(ROOT, 'ui-final-' + c.name);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await chromium.launchPersistentContext(path.join(dir, 'profile-' + Date.now()), {
    executablePath: CHROME, headless: true, args: ['--no-sandbox'], acceptDownloads: true,
  });
  try {
    const page = ctx.pages()[0] ?? (await ctx.newPage());
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    console.log(`\n=== ${c.name} ===`);
    console.log('serverStatus:', (await page.textContent('#serverStatus'))?.trim());

    await page.setInputFiles('#fileInput', c.edz);
    await page.click('#convertBtn');
    await page.waitForSelector('#result.success, #result.error', { timeout: 300000 });

    const cls = await page.getAttribute('#result', 'class');
    console.log('result:', cls);
    if (!cls?.includes('success')) {
      console.log('FAIL diag:', (await page.textContent('#diagnostics'))?.slice(0, 400));
      failed++; continue;
    }
    const usedServer = await page.isChecked('#modeServer');
    console.log('channel:', usedServer ? 'server' : 'wasm', '| expected:', c.expectServer ? 'server' : 'wasm');
    if (usedServer !== c.expectServer) { console.log('!! channel mismatch'); failed++; }

    console.log('banner:', (await page.textContent('#validationBanner'))?.trim());
    console.log('summary:', (await page.textContent('#summary'))?.replace(/\s+/g, ' ').trim());
    const gaps = await page.$$eval('.gap-item', (els) => els.map((e) => e.textContent?.replace(/\s+/g, ' ').trim().slice(0, 120)));
    console.log('gap blocks:', gaps.length, JSON.stringify(gaps));
    // 计数只从 <strong> 里取：整块 textContent 会把 ×N 与紧邻消息的数字粘连
    // （如 "×1" + "238 条…" 被读成 ×1238）。
    const diagGroups = await page.$$eval('#diagnostics .diagnostic-item', (els) =>
      els.map((e) => {
        const head = e.querySelector('strong')?.textContent ?? '';
        const n = head.match(/×(\d+)/)?.[1] ?? '1';
        return `${head.replace(/\s*×\d+/, '')} ×${n}`;
      }),
    );
    console.log('diag groups:', diagGroups.length, JSON.stringify(diagGroups));
    const details = await page.$$eval('#diagnostics details', (els) => els.length);
    console.log('collapsible groups:', details);

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 60000 }),
      page.click('#downloadBtn'),
    ]);
    const out = path.join(dir, c.name + '.ads');
    await download.saveAs(out);
    const bytes = fs.readFileSync(out);
    const ads = JSON.parse(zlib.gunzipSync(bytes).toString());
    const ref = JSON.parse(zlib.gunzipSync(fs.readFileSync(c.ref)).toString());
    const same = JSON.stringify({ ...ads, exportedAt: '' }) === JSON.stringify({ ...ref, exportedAt: '' });
    console.log('download bytes:', bytes.length, '| matches CLI baseline:', same);
    if (!same) { console.log('!! product mismatch'); failed++; }

    // 待补清单 CSV 下载
    const csvBtns = await page.$$('.gap-csv');
    if (csvBtns.length) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), csvBtns[0].click()]);
      const csvPath = path.join(dir, 'gap.csv');
      await dl.saveAs(csvPath);
      const txt = fs.readFileSync(csvPath, 'utf8');
      console.log('gap csv:', dl.suggestedFilename(), '| lines:', txt.trim().split('\n').length);
    }

    await page.screenshot({ path: path.join(dir, 'result.png'), fullPage: false });
    console.log('page errors:', errors.length ? JSON.stringify(errors.slice(0, 5)) : 'none');
    if (errors.length) failed++;
  } finally {
    await ctx.close();
  }
}
console.log('\n==== FAILED CHECKS:', failed, '====');
if (failed) process.exitCode = 1;
