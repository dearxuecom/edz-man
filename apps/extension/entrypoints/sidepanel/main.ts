/**
 * EDZ → ADS 侧栏主逻辑（纯浏览器本地，无网络上传）。
 *
 * 数据流与 cursor-ws/web 完全同链：
 *   .edz → WASM validate/probe/convert_edz_with_limit（public/wasm）
 *        → IntermediatePackage
 *        → ads-mapper.convertToAdsResult()（workspace 依赖 → packages/ads-mapper）
 *        → 校验 + 摘要 + 清单 + .ads / 报告 / JSON 下载
 *
 * 解包预算可配置：默认 512 MB，侧栏可调至 3 GB 硬顶（wasm32 线性内存
 * 4 GB，序列化峰值翻倍，再高必崩）。超预算如实提示调档或走 cursor-ws
 * 本地服务 / CLI，不静默失败。内联资产预算（48 MB）不随档位变化。
 */
import {
  convertToAdsResult,
  resolvePlcAttribute,
  type PlcAttribute,
  coverageLines,
  unpackAds,
  validateAds,
  type IntermediatePackage,
  type ConvertResult,
  type AdsPackage,
} from 'ads-mapper';
import { readPlcDictionary } from '../../lib/ea-read';
import { findEleaceTab, importAdsToEleace } from '../../lib/ea-import';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const engineEl = $<HTMLDivElement>('engine');
const dropEl = $<HTMLElement>('drop');
const fileInput = $<HTMLInputElement>('file');
const fileInfo = $<HTMLDivElement>('fileinfo');
const convertBtn = $<HTMLButtonElement>('convert');
const progressEl = $<HTMLDivElement>('progress');
const progressText = $<HTMLDivElement>('progress-text');
const errorEl = $<HTMLDivElement>('error');
const resultEl = $<HTMLElement>('result');
const bannerEl = $<HTMLDivElement>('banner');
const statsEl = $<HTMLDivElement>('stats');
const summaryEl = $<HTMLDivElement>('summary');
const materialsEl = $<HTMLDivElement>('materials');
const resourcesEl = $<HTMLDivElement>('resources');
const diagnosticsEl = $<HTMLDivElement>('diagnostics');
const optMacros = $<HTMLInputElement>('opt-macros');
const optRemark = $<HTMLInputElement>('opt-remark');
const optName = $<HTMLInputElement>('opt-name');
const optBudget = $<HTMLSelectElement>('opt-budget');

/** 解包预算（MB）：默认 512，可在侧栏调到 3072（WASM 硬顶），持久化到 storage.local */
const BUDGET_DEFAULT_MB = 512;
const BUDGET_HARD_CAP_MB = 3072;
let budgetMb = BUDGET_DEFAULT_MB;

void chrome.storage.local.get('budgetMb').then((s) => {
  const v = Number(s?.budgetMb);
  if (Number.isFinite(v) && v >= 64 && v <= BUDGET_HARD_CAP_MB) {
    budgetMb = v;
    optBudget.value = String(v);
  }
});
optBudget.addEventListener('change', () => {
  budgetMb = Math.min(BUDGET_HARD_CAP_MB, Math.max(64, Number(optBudget.value) || BUDGET_DEFAULT_MB));
  void chrome.storage.local.set({ budgetMb });
});

interface EdzProbe {
  container: string;
  fileCount: number;
  expandedBytes: number;
  parts: number;
  assets: number;
  wasmProfileOk: boolean;
  nativeProfileOk: boolean;
}

/** WASM 胶水按 URL 动态加载（public/ 原样拷贝，不经 vite 转译） */
type WasmModule = {
  default: (init: { module_or_path: URL }) => Promise<unknown>;
  convert_edz: (data: Uint8Array, filename: string) => string;
  convert_edz_with_limit: (data: Uint8Array, filename: string, expandedLimitMb: number) => string;
  validate_edz: (data: Uint8Array) => boolean;
  probe_edz: (data: Uint8Array, filename: string) => string;
  get_version: () => string;
};
let wasm: WasmModule | null = null;
let selectedFile: File | null = null;
let last: { result: ConvertResult; intermediate: IntermediatePackage; baseName: string } | null = null;

const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fmtBytes = (n: number) =>
  n >= 1 << 30 ? (n / (1 << 30)).toFixed(2) + ' GB' : n >= 1 << 20 ? (n / (1 << 20)).toFixed(1) + ' MB' : (n / 1024).toFixed(0) + ' KB';

const tick = () => new Promise((r) => setTimeout(r, 0));

function setProgress(text: string) {
  progressEl.hidden = false;
  progressText.textContent = text;
}

function showError(msg: string) {
  errorEl.hidden = false;
  errorEl.textContent = msg;
}

async function ensureWasm(): Promise<WasmModule> {
  if (wasm) return wasm;
  const url = chrome.runtime.getURL('wasm/edz_worker.js');
  const mod = (await import(/* @vite-ignore */ url)) as WasmModule;
  await mod.default({ module_or_path: new URL(chrome.runtime.getURL('wasm/edz_worker_bg.wasm')) });
  wasm = mod;
  return mod;
}

/* ------------------------------------------------------------------ *
 * 初始化
 * ------------------------------------------------------------------ */

void (async () => {
  try {
    const m = await ensureWasm();
    engineEl.textContent = `引擎就绪 v${m.get_version()}`;
    engineEl.classList.add('ok');
  } catch (e) {
    engineEl.textContent = '引擎加载失败';
    showError(`WASM 初始化失败：${String((e as Error)?.message ?? e)}`);
  }
})();

/* ------------------------------------------------------------------ *
 * 选文件
 * ------------------------------------------------------------------ */

function pickFile(f: File | null) {
  errorEl.hidden = true;
  resultEl.hidden = true;
  clearAds();
  if (!f) return;
  if (/\.ads$/i.test(f.name)) {
    // 已转好的 .ads：不进 WASM 转换链（spec §3.4「不留死路」——超预算大文件的唯一活路）
    void loadAds(f);
    return;
  }
  if (!/\.(edz|ema)$/i.test(f.name)) {
    showError('请选择 .edz（部件库）、.ema（窗口宏）或 .ads（已转好的包）');
    return;
  }
  selectedFile = f;
  fileInfo.hidden = false;
  fileInfo.textContent = `${f.name}（${fmtBytes(f.size)}）`;
  convertBtn.disabled = false;
}

dropEl.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => pickFile(fileInput.files?.[0] ?? null));
dropEl.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropEl.classList.add('over');
});
dropEl.addEventListener('dragleave', () => dropEl.classList.remove('over'));
dropEl.addEventListener('drop', (e) => {
  e.preventDefault();
  dropEl.classList.remove('over');
  pickFile(e.dataTransfer?.files?.[0] ?? null);
});

/* ------------------------------------------------------------------ *
 * 转换主流程
 * ------------------------------------------------------------------ */

const plcRead = $<HTMLButtonElement>('plc-read');
const plcExport = $<HTMLButtonElement>('plc-export');
const plcStatus = $('plc-status');
const plcMap = $<HTMLInputElement>('plc-map');
const keepPlcSymbols = $<HTMLInputElement>('keep-plc-symbols');
let plcDefinition: PlcAttribute | undefined;
const defaultPlcStatus = plcStatus.textContent;
const clearPlc = $<HTMLButtonElement>('plc-clear');
function invalidatePlcResult() {
  resultEl.hidden = true;
  last = null;
}
plcMap.addEventListener('change', invalidatePlcResult);
keepPlcSymbols.addEventListener('change', invalidatePlcResult);
clearPlc.addEventListener('click', () => {
  invalidatePlcResult();
  plcDefinition = undefined;
  plcExport.disabled = true;
  plcMap.value = '';
  plcStatus.textContent = defaultPlcStatus;
});
plcRead.addEventListener('click', async () => {
  invalidatePlcResult();
  plcDefinition = undefined;
  plcRead.disabled = plcExport.disabled = clearPlc.disabled = true;
  plcStatus.textContent = '正在读取 Eleace 属性字典…';
  try {
    const tab = await findEleaceTab();
    if (tab?.id == null) throw new Error('请先打开并登录 Eleace 设计页。');
    const attr = resolvePlcAttribute(await readPlcDictionary(tab.id));
    if (!attr) throw new Error('没有可用的 PLC 地址属性。');
    plcDefinition = attr;
    plcExport.disabled = false;
    plcStatus.textContent = `已载入 ${attr.name}（属性码 ${attr.code}），本次侧栏会话有效。`;
  } catch (error) {
    plcStatus.textContent = String((error as Error).message ?? error);
  } finally {
    plcRead.disabled = clearPlc.disabled = false;
  }
});
plcExport.addEventListener('click', () => {
  if (plcDefinition) download(new Blob([JSON.stringify([plcDefinition], null, 2)], { type: 'application/json' }), 'eleace-plc-attribute.json');
});

convertBtn.addEventListener('click', async () => {
  if (!selectedFile) return;
  const file = selectedFile;
  if (plcRead.disabled) return;
  plcRead.disabled = clearPlc.disabled = plcMap.disabled = keepPlcSymbols.disabled = true;
  convertBtn.disabled = true;
  errorEl.hidden = true;
  resultEl.hidden = true;
  const t0 = performance.now();
  try {
    const m = await ensureWasm();
    setProgress('读取文件…');
    await tick();
    const bytes = new Uint8Array(await file.arrayBuffer());

    setProgress('校验文件格式…');
    await tick();
    if (!/\.ema$/i.test(file.name) && !m.validate_edz(bytes)) throw new Error('无效的 EDZ 文件格式（非 ZIP / 7z EPLAN 数据包）');

    setProgress('探测归档体积（不内联资产）…');
    await tick();
    const probe = JSON.parse(m.probe_edz(bytes, file.name)) as EdzProbe;
    const budgetBytes = budgetMb * 1024 * 1024;
    if (probe.expandedBytes > budgetBytes) {
      // 文案铁律（spec §4.3）：用户 UI 不出现命令/仓库路径/技术黑话。
      // 且必须给出**活路**而不是死路：调档 → 助手转 → 转好的 .ads 拖回来导。
      throw new Error(
        `这个文件解开后有 ${fmtBytes(probe.expandedBytes)}，超过浏览器当前上限 ${budgetMb} MB，` +
          `在这里硬转会卡死页面，所以没有继续。你有三条路：` +
          (budgetMb < BUDGET_HARD_CAP_MB
            ? `① 把上方「解包上限」调高再试（最高 ${BUDGET_HARD_CAP_MB / 1024} GB，需要较大内存）；`
            : `① 已到浏览器最高上限，这台机器的浏览器转不了它；`) +
          `② 对你的 AI 助手说「用 edz 把这个文件转成 ads」，它在本机转，多大的文件都行；` +
          `③ 拿到转好的 .ads 后，直接拖回本侧栏即可导入（不再受浏览器上限限制）。`,
      );
    }

    setProgress(`WASM 解包提取中（${probe.fileCount} 个文件，预算 ${budgetMb} MB，大文件请耐心等待）…`);
    await tick();
    const intermediate = JSON.parse(
      m.convert_edz_with_limit(bytes, file.name, budgetMb),
    ) as IntermediatePackage;

    setProgress(`提取 ${intermediate.parts?.length ?? 0} 个部件，映射 ADS…`);
    await tick();
    const table = plcMap.files?.[0];
    if ((table || plcDefinition) && !optMacros.checked) throw new Error('PLC 地址需要开启 2D 宏。');
    if (table && table.size > 4 * 1024 * 1024) throw new Error('PLC 地址表超过 4 MiB。');
    const plcAddresses = table ? JSON.parse(await table.text()) : undefined;
    if (table && (!Array.isArray(plcAddresses) || !plcAddresses.length)) throw new Error('PLC 地址表须为非空 JSON 数组。');
    const result = convertToAdsResult(intermediate, {
      plcAddresses,
      plcAttributes: plcDefinition ? [plcDefinition] : undefined,
      keepPlcSymbols: keepPlcSymbols.checked,
      emitMacros: optMacros.checked,
      emitExtensionRemark: optRemark.checked,
      nameOverride: optName.checked ? 'name-wins' : 'off',
    });

    const baseName = file.name.replace(/\.(edz|ema)$/i, '');
    last = { result, intermediate, baseName };
    render(result, intermediate, ((performance.now() - t0) / 1000).toFixed(1));
    progressEl.hidden = true;
  } catch (e) {
    progressEl.hidden = true;
    showError(String((e as Error)?.message ?? e));
  } finally {
    plcRead.disabled = clearPlc.disabled = plcMap.disabled = keepPlcSymbols.disabled = false;
    convertBtn.disabled = false;
  }
});

/* ------------------------------------------------------------------ *
 * 渲染
 * ------------------------------------------------------------------ */

function render(r: ConvertResult, inter: IntermediatePackage, secs: string) {
  const ads = r.ads;
  const s = r.report.summary;
  resultEl.hidden = false;

  bannerEl.className = 'banner ' + (r.validation.valid ? 'ok' : 'bad');
  bannerEl.textContent = r.validation.valid
    ? `ADS 校验通过（errors=0，warnings=${r.validation.warnings.length}）· 耗时 ${secs}s`
    : `ADS 校验失败：${r.validation.errors.length} errors（仍可下载诊断）`;

  const counts: Array<[string, number]> = [
    [inter.metadata.source_format === 'eplan-ema' ? '占位物料' : '材料', ads.materials?.length ?? 0],
    ['宏', ads.resources?.macros?.length ?? 0],
    ['布局', ads.resources?.layouts?.length ?? 0],
    ['图片', ads.resources?.pictures?.length ?? 0],
    ['品牌', ads.resources?.brands?.length ?? 0],
    ['分类树根', ads.resources?.categoryTree?.length ?? 0],
  ];
  statsEl.innerHTML = counts.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');

  const lossCount = r.report.parts.reduce((n, p) => n + (p.losses?.length ?? 0), 0);
  const noteCount = r.report.parts.reduce((n, p) => n + (p.notes?.length ?? 0), 0);
  summaryEl.innerHTML = [
    `<div>部件 <b>${s.parts}</b>｜已绑定宏 ${s.withMacro}｜独立窗口宏 ${s.standaloneWindowMacros ?? 0}｜功能行 ${s.featureRows}</div>`,
    ...coverageLines(s).map(line => `<div>${esc(line)}</div>`),
    `<div>损失 ${lossCount} 项｜备注 ${noteCount} 条｜诊断 ${r.diagnostics.length} 条</div>`,
    `<div>源文件 ${esc(inter.metadata?.source_file ?? '')}｜引擎 ${esc(inter.metadata?.engine ?? '')}</div>`,
  ].join('');

  const mats = ads.materials ?? [];
  $<HTMLSpanElement>('mat-count').textContent = String(mats.length);
  materialsEl.innerHTML = mats
    .slice(0, 500)
    .map(
      (mt) =>
        `<div class="item"><span class="no">${esc(mt.materialNo ?? mt.refKey)}</span>` +
        `<span class="nm">${esc(mt.name ?? '')}</span>` +
        (mt.macroRefKey ? '<span class="tag">宏</span>' : '') +
        (mt.layoutRefKey ? '<span class="tag">布局</span>' : '') +
        (mt.pictureRefKey ? '<span class="tag">图</span>' : '') +
        `</div>`,
    )
    .join('') + (mats.length > 500 ? `<div class="hint">…共 ${mats.length} 条，完整清单见转换报告</div>` : '');

  const res = ads.resources ?? {};
  const resRows: string[] = [];
  for (const [kind, list] of [
    ['宏', res.macros ?? []],
    ['布局', res.layouts ?? []],
    ['图片', res.pictures ?? []],
  ] as Array<[string, Array<{ refKey: string; name?: string; variants?: unknown[] }>]>) {
    for (const it of list.slice(0, 200)) {
      resRows.push(
        `<div class="item"><span class="tag">${kind}</span><span class="nm">${esc(it.name ?? it.refKey)}</span>` +
          `<span class="no">${it.variants?.length ?? 0} 变体</span></div>`,
      );
    }
    if (list.length > 200) resRows.push(`<div class="hint">…${kind}共 ${list.length} 条</div>`);
  }
  resourcesEl.innerHTML = resRows.join('') || '<div class="hint">无资源</div>';

  const diags = [...r.diagnostics].sort(
    (a, b) => ({ error: 0, warning: 1, info: 2 })[a.severity] - ({ error: 0, warning: 1, info: 2 })[b.severity],
  );
  $<HTMLSpanElement>('diag-count').textContent = String(diags.length);
  diagnosticsEl.innerHTML =
    diags
      .slice(0, 300)
      .map((d) => `<div class="item ${d.severity}"><span class="tag">${esc(d.code)}</span><span class="nm">${esc(d.message)}</span></div>`)
      .join('') + (diags.length > 300 ? `<div class="hint">…共 ${diags.length} 条，完整见报告</div>` : '') ||
    '<div class="hint">无诊断</div>';
}

/* ------------------------------------------------------------------ *
 * 下载 / 跳转
 * ------------------------------------------------------------------ */

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

$<HTMLButtonElement>('dl-ads').addEventListener('click', () => {
  if (!last) return;
  download(new Blob([last.result.bytes as BlobPart], { type: 'application/octet-stream' }), `${last.baseName}.ads`);
});
$<HTMLButtonElement>('dl-report').addEventListener('click', () => {
  if (!last) return;
  download(new Blob([JSON.stringify(last.result.report, null, 2)], { type: 'application/json' }), `${last.baseName}.report.json`);
});
$<HTMLButtonElement>('dl-json').addEventListener('click', () => {
  if (!last) return;
  download(new Blob([JSON.stringify(last.intermediate)], { type: 'application/json' }), `${last.baseName}.intermediate.json`);
});
$<HTMLButtonElement>('open-eleace').addEventListener('click', () => {
  void chrome.tabs.create({ url: 'https://www.eleace.cn/design/' });
});

/* ------------------------------------------------------------------ *
 * 导入到 eleace 私库（AICmd importAds → 打开导入弹窗，用户确认后入库）
 * ------------------------------------------------------------------ */

const importBtn = $<HTMLButtonElement>('import-eleace');

/** 等 design 页 AICmd 就绪（新开的页要加载编辑器），轮询 tabs.status + 注入探测。 */
async function waitTabReady(tabId: number, timeoutMs = 30_000): Promise<boolean> {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (tab?.status === 'complete') return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

/** 导入状态行（按钮下方，独立于顶部 error —— 结果区很长，顶部报错用户看不见） */
const importStatusEl = $<HTMLDivElement>('import-status');
function setImportStatus(text: string, kind: 'ok' | 'bad' | 'busy') {
  importStatusEl.hidden = false;
  importStatusEl.className = 'import-status ' + kind;
  importStatusEl.textContent = text;
}

/**
 * 开导入弹窗（两条入口共用：WASM 转换产物 / 直接拖入的 .ads）。
 * 只开弹窗，**绝不代点确定**——入库永远人工（L3 硬规矩）。
 */
async function openImportModal(
  ads: AdsPackage,
  btn: HTMLButtonElement,
  setStatus: (text: string, kind: 'ok' | 'bad' | 'busy') => void,
  showBanner: boolean,
) {
  btn.disabled = true;
  errorEl.hidden = true;
  setStatus('正在找 eleace 标签页…', 'busy');
  try {
    let tab = await findEleaceTab();
    if (!tab?.id) {
      // 没有打开的 design 页：帮用户开一个，等加载完
      setImportStatus('没有打开的 eleace design 页，正在新开并等待加载…', 'busy');
      const created = await chrome.tabs.create({ url: 'https://www.eleace.cn/design/', active: true });
      if (!created.id) throw new Error('无法打开 eleace 标签页');
      await waitTabReady(created.id);
      tab = await chrome.tabs.get(created.id);
    }
    if (!tab?.id) throw new Error('eleace 标签页不可用');

    // ads 对象 → 字符串（页面侧 importAds 会 JSON.parse；字符串跨 world 传输最稳）
    setStatus('正在注入 ADS 到页面…', 'busy');
    const adsJson = JSON.stringify(ads);
    let r = await importAdsToEleace(tab.id, adsJson);
    // AICmd 未就绪（页面还在加载编辑器）：轮询重试，最长 30s
    if (!r.ok && /AICmd 未就绪/.test(r.error)) {
      const t0 = Date.now();
      while (!r.ok && Date.now() - t0 < 30_000) {
        setStatus('页面编辑器还在加载，等 AICmd 就绪…', 'busy');
        await new Promise((res) => setTimeout(res, 1500));
        r = await importAdsToEleace(tab.id, adsJson);
        if (r.ok || !/AICmd 未就绪/.test(r.error)) break;
      }
    }
    if (!r.ok) throw new Error(r.error);
    const n = r.value?.materialCount;
    const href = r.value?.href ?? '';
    if (r.value?.modalFound) {
      setStatus(
        `导入弹窗已打开${n != null ? `（${n} 个材料）` : ''} —— 切到页面勾选部件并点「确定」入库。`,
        'ok',
      );
      if (showBanner) {
        bannerEl.className = 'banner ok';
        bannerEl.textContent = `导入弹窗已打开${n != null ? `（${n} 个材料）` : ''} —— 请在页面弹窗里确认后入库。`;
      }
    } else {
      // importAds 执行成功但弹窗没渲染：如实报告 + 诊断细节，不假成功
      const d = r.value?.diag;
      const diagTxt = d
        ? `诊断：弹窗DOM=${d.modalInDom ? '有' : '无'}，wrap.display=${d.wrapDisplay ?? '-'}，` +
          `尺寸=${d.rect ? d.rect.w + 'x' + d.rect.h : '-'}，ModalHost=${d.hasModalHost ? '有' : '无'}，画布=${d.hasCanvas ? '有' : '无'}。`
        : '';
      setStatus(
        `命令已执行${n != null ? `（${n} 个材料）` : ''}，但页面没有出现导入弹窗。` +
          `注入目标：${href}。${diagTxt}` +
          `请在那个标签页里打开一个项目进入设计编辑器（能看到画布），再点一次导入；` +
          `或在 eleace「部件库 → 导入」手动上传这个 .ads 文件。`,
        'bad',
      );
      if (showBanner) {
        bannerEl.className = 'banner bad';
        bannerEl.textContent = '命令已执行但弹窗未出现 —— 见按钮下方诊断。';
      }
    }
    if (showBanner) resultEl.hidden = false;
    void chrome.tabs.update(tab.id, { active: true });
  } catch (e) {
    setStatus(`导入失败：${String((e as Error)?.message ?? e)}`, 'bad');
  } finally {
    btn.disabled = false;
  }
}

importBtn.addEventListener('click', () => {
  if (!last) {
    setImportStatus('请先转换一个 .edz 或 .ema 文件', 'bad');
    return;
  }
  if (!last.result.validation.valid) {
    setImportStatus('ADS 校验未通过，先下载报告诊断，不导入无效包。', 'bad');
    return;
  }
  void openImportModal(last.result.ads, importBtn, setImportStatus, true);
});

/* ------------------------------------------------------------------ *
 * 已转好的 .ads 直接导入（spec §3.4「不留死路」）
 *
 * 为什么必须有：浏览器 WASM 有 3 GB 硬顶，更大的 EDZ 在浏览器里转不了。
 * 以前那种情况是死路（只能去命令行）。现在用户拿别处转好的 .ads 拖进来，
 * **不经 WASM 转换**（只解压 gzip + 校验），直接走同一条弹窗链 → 大文件也能导。
 * 入库仍人工点确定，与转换链完全一致的闸门。
 * ------------------------------------------------------------------ */

const adsBox = $<HTMLElement>('ads-box');
const adsInfo = $<HTMLDivElement>('ads-info');
const adsImportBtn = $<HTMLButtonElement>('ads-import');
const adsStatusEl = $<HTMLDivElement>('ads-status');
let loadedAds: { ads: AdsPackage; name: string } | null = null;

function setAdsStatus(text: string, kind: 'ok' | 'bad' | 'busy') {
  adsStatusEl.hidden = false;
  adsStatusEl.className = 'import-status ' + kind;
  adsStatusEl.textContent = text;
}

function clearAds() {
  loadedAds = null;
  adsBox.hidden = true;
  adsStatusEl.hidden = true;
  selectedFile = null;
  fileInfo.hidden = true;
  convertBtn.disabled = true;
}

$<HTMLButtonElement>('ads-clear').addEventListener('click', () => {
  clearAds();
  fileInput.value = '';
});

/** 读 .ads → 解压 + 校验（不进 WASM，无解包预算限制）→ 显示摘要待用户点导入。 */
async function loadAds(f: File) {
  adsBox.hidden = false;
  adsImportBtn.disabled = true;
  adsInfo.textContent = `正在读取 ${f.name}（${fmtBytes(f.size)}）…`;
  setAdsStatus('正在解压并校验…', 'busy');
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    await tick();
    const ads = unpackAds(bytes);
    const v = validateAds(ads);
    const mats = ads.materials?.length ?? 0;
    const res = ads.resources ?? {};
    const resCount = (res.macros?.length ?? 0) + (res.layouts?.length ?? 0) + (res.pictures?.length ?? 0);
    loadedAds = { ads, name: f.name };
    adsInfo.innerHTML =
      `<div><b>${esc(f.name)}</b>（${fmtBytes(f.size)}）</div>` +
      `<div>材料 <b>${mats}</b>｜资源 ${resCount}（宏 ${res.macros?.length ?? 0}／布局 ${res.layouts?.length ?? 0}／图 ${res.pictures?.length ?? 0}）</div>` +
      `<div>校验 ${v.valid ? '<b class="ok-text">通过</b>' : '<b class="bad-text">未通过</b>'}` +
      `｜错误 ${v.errors.length}｜警告 ${v.warnings.length}</div>` +
      (v.errors.length
        ? `<div class="bad-text">${v.errors.slice(0, 5).map(esc).join('<br>')}${v.errors.length > 5 ? '<br>…' : ''}</div>`
        : '');
    if (!v.valid) {
      // 与转换链同一规矩：校验不过不导入，如实展示让用户裁决
      setAdsStatus('这个 .ads 校验未通过，不导入无效包。请见上方错误，或重新转换。', 'bad');
      adsImportBtn.disabled = true;
      return;
    }
    adsStatusEl.hidden = true;
    adsImportBtn.disabled = false;
  } catch (e) {
    loadedAds = null;
    adsInfo.textContent = `${f.name}（${fmtBytes(f.size)}）`;
    setAdsStatus(
      `读不出这个 .ads：${String((e as Error)?.message ?? e)}。` +
        `它应是本工具或 edz 转换助手产出的 .ads 文件（gzip 压缩的 ADS 包）。`,
      'bad',
    );
    adsImportBtn.disabled = true;
  }
}

adsImportBtn.addEventListener('click', () => {
  if (!loadedAds) {
    setAdsStatus('请先选一个 .ads 文件', 'bad');
    return;
  }
  void openImportModal(loadedAds.ads, adsImportBtn, setAdsStatus, false);
});
// ---- M2 桥连接状态卡（四态；零配对全自动；参照 WorkBuddy 官方扩展 UI） ----
const bridgeBox = $<HTMLElement>('bridge-box');
const bridgeText = $<HTMLElement>('bridge-text');
const bridgeHint = $<HTMLSpanElement>('bridge-hint');
const bridgeRefresh = $<HTMLButtonElement>('bridge-reconnect');

interface BridgeStatusView {
  state: 'disconnected' | 'handshaking' | 'connected' | 'stale';
  port: number | null;
  lastError: string | null;
}

function renderBridge(s: BridgeStatusView | undefined) {
  const st = s?.state ?? 'disconnected';
  // 卡片色调：connected 绿 / handshaking+stale 黄（呼吸）/ disconnected 红
  bridgeBox.className = 'connection-card ' + (
    st === 'connected' ? 'is-connected' :
    (st === 'handshaking' || st === 'stale') ? 'is-connecting' : 'is-unavailable'
  );
  // 文案铁律：用户不知道 CLI/桥/端口/仓库路径是什么。只说「助手」+ 一句人话动作。
  // 启动助手的正路 = 对 AI 助手说一句话（agent 走 edz bridge serve --daemon），不是让用户找 bat。
  if (st === 'connected') {
    bridgeText.textContent = '转换助手已连接';
    bridgeHint.textContent = '可从 EDZ Studio 发送勾选的部件，请先打开 Eleace 设计页';
    bridgeHint.hidden = false;
  } else if (st === 'handshaking') {
    bridgeText.textContent = '连接中…';
    bridgeHint.textContent = '正在自动寻找本地转换助手';
    bridgeHint.hidden = false;
  } else if (st === 'stale') {
    bridgeText.textContent = '连接不稳定';
    bridgeHint.textContent = '正在自动重连，请稍候';
    bridgeHint.hidden = false;
  } else {
    bridgeText.textContent = '转换助手未启动';
    bridgeHint.textContent = '打开 EDZ Studio 后点击右侧刷新按钮。侧栏转换文件不受影响。';
    bridgeHint.hidden = false;
  }
}

void chrome.storage.local.get('bridgeStatus').then((s) => renderBridge(s.bridgeStatus as BridgeStatusView | undefined));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.bridgeStatus) {
    renderBridge(changes.bridgeStatus.newValue as BridgeStatusView | undefined);
  }
});
// 初始主动问 SW（storage 可能滞后/被清；SW 已连时 connect() 不重写 storage）
void chrome.runtime.sendMessage({ type: 'bridge-status' }).then((r) => {
  if (r?.state) {
    void chrome.storage.local.get('bridgeStatus').then((s) => {
      const cur = s.bridgeStatus as BridgeStatusView | undefined;
      if (!cur || cur.state !== r.state) {
        renderBridge({ state: r.state, port: cur?.port ?? null, lastError: cur?.lastError ?? null });
      }
    });
  }
}).catch(() => {});

// 手动检测：转圈 = 真实检测期间（SW 回包即停），不无限转；检测中禁点防连击。
// 结果直接体现在状态卡（storage 推送），按钮本身不需要额外提示文案。
let bridgeChecking = false;
bridgeRefresh.addEventListener('click', () => {
  if (bridgeChecking) return;
  bridgeChecking = true;
  bridgeRefresh.disabled = true;
  bridgeRefresh.classList.add('is-spinning');
  bridgeRefresh.title = '正在检测…';
  void chrome.runtime.sendMessage({ type: 'bridge-reconnect' }).catch(() => null).finally(() => {
    bridgeChecking = false;
    bridgeRefresh.disabled = false;
    bridgeRefresh.classList.remove('is-spinning');
    bridgeRefresh.title = '重新检测连接';
  });
});
