/**
 * EDZ → ADS 转换器 Web UI（真链版）。
 *
 * 数据流：
 *   .edz 文件
 *     ├─ 通道 A：浏览器 WASM（edz-worker/pkg，wasm 档 ≤512 MB 解包）
 *     └─ 通道 B：本地 Rust 服务 POST /convert（native 档，大文件）
 *   → 中间模型 IntermediatePackage
 *   → ads-mapper.convertToAdsResult()（浏览器安全，无 Node 依赖）
 *   → 校验 + 资源清单 + 摘要渲染 + .ads / JSON 下载
 *
 * 与 CLI（cargo run --example convert + ads-e2e）共用同一引擎与映射层，
 * 产物除 exportedAt 时间戳外逐字段一致。
 */

import { renderRoutes } from './routes';
import init, { convert_edz, validate_edz, probe_edz, get_version } from '../../../crates/edz-worker/pkg/edz_worker.js';
import {
  convertToAdsResult,
  coverageLines,
  resolvePlcAttribute,
  type IntermediatePackage,
  type ConvertResult,
  type AdsPackage,
  type AdsTreeNode,
  type MapDiagnostic,
  type ConvertReport,
  type MapOptions,
} from 'ads-mapper';

/* ------------------------------------------------------------------ *
 * DOM
 * ------------------------------------------------------------------ */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const uploadArea = $<HTMLDivElement>('uploadArea');
const fileInput = $<HTMLInputElement>('fileInput');
const convertBtn = $<HTMLButtonElement>('convertBtn');
const progress = $<HTMLDivElement>('progress');
const progressFill = $<HTMLDivElement>('progressFill');
const progressText = $<HTMLDivElement>('progressText');
const result = $<HTMLDivElement>('result');
const resultTitle = $<HTMLDivElement>('resultTitle');
const validationBanner = $<HTMLDivElement>('validationBanner');
const stats = $<HTMLDivElement>('stats');
const summaryEl = $<HTMLDivElement>('summary');
const gapsEl = $<HTMLDivElement>('gaps');
const materialsList = $<HTMLDivElement>('materialsList');
const resourcesList = $<HTMLDivElement>('resourcesList');
const categoryTreeEl = $<HTMLDivElement>('categoryTree');
const diagnosticsEl = $<HTMLDivElement>('diagnostics');
const downloadBtn = $<HTMLButtonElement>('downloadBtn');
const downloadJsonBtn = $<HTMLButtonElement>('downloadJsonBtn');
const downloadReportBtn = $<HTMLButtonElement>('downloadReportBtn');
const convertReportEl = $<HTMLDivElement>('convertReport');
const optMacros = $<HTMLInputElement>('optMacros');
const optNameOverride = $<HTMLInputElement>('optNameOverride');
const optRemark = $<HTMLInputElement>('optRemark');
const modeWasm = $<HTMLInputElement>('modeWasm');
const modeServer = $<HTMLInputElement>('modeServer');
const offline = !!document.querySelector('meta[name=edz-offline]');
const routeReview = $<HTMLDivElement>('routeReview');
const serverStatus = $<HTMLSpanElement>('serverStatus');

const SERVER_BASE = 'http://127.0.0.1:3000';

let wasmReady = false;
let selectedFile: File | null = null;
let lastResult: ConvertResult | null = null;
let lastIntermediate: IntermediatePackage | null = null;
let serverAlive = false;

/* ------------------------------------------------------------------ *
 * 工具
 * ------------------------------------------------------------------ */

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtBytes(n: number): string {
  if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return n + ' B';
}

function updateProgress(percent: number, text: string) {
  progressFill.style.width = `${percent}%`;
  progressText.textContent = text;
}

/** 让出主线程，使进度条在重活之间真正刷新 */
const tick = () => new Promise<void>((r) => setTimeout(r, 30));

function downloadBlob(bytes: Uint8Array | string, filename: string, mime: string) {
  const blob =
    typeof bytes === 'string'
      ? new Blob([bytes], { type: mime })
      : new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ------------------------------------------------------------------ *
 * 服务探测（通道 B 可用性）
 * ------------------------------------------------------------------ */

async function probeServer() {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    const res = await fetch(SERVER_BASE + '/', { signal: ctl.signal });
    clearTimeout(timer);
    serverAlive = res.ok;
  } catch {
    serverAlive = false;
  }
  if (serverAlive) {
    serverStatus.textContent = '● 本地服务在线（大文件可用）';
    serverStatus.className = 'mode-status ok';
    modeServer.disabled = false;
  } else {
    serverStatus.textContent = '○ 本地服务未启动（大文件请先跑 pnpm dev:server）';
    serverStatus.className = 'mode-status bad';
    modeServer.disabled = true;
    if (modeServer.checked) modeWasm.checked = true;
  }
}

/* ------------------------------------------------------------------ *
 * 文件选择
 * ------------------------------------------------------------------ */

uploadArea.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) handleFileSelect(f);
});
uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});
uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  const f = e.dataTransfer?.files?.[0];
  if (f) handleFileSelect(f);
});

function handleFileSelect(file: File) {
  selectedFile = file;
  convertBtn.disabled = false;
  uploadArea.querySelector('.upload-text')!.textContent = `已选择: ${file.name}`;
  uploadArea.querySelector('.upload-hint')!.textContent = `文件大小: ${fmtBytes(file.size)}`;
  result.style.display = 'none';
  lastResult = null;
  lastIntermediate = null;
}

/* ------------------------------------------------------------------ *
 * 提取：WASM / 本地服务
 * ------------------------------------------------------------------ */

async function ensureWasm() {
  if (!wasmReady) {
    updateProgress(12, '初始化 WASM 引擎…');
    await init();
    wasmReady = true;
    console.log('WASM 引擎版本:', get_version());
  }
}

interface EdzProbe {
  container: string;
  fileCount: number;
  expandedBytes: number;
  parts: number;
  assets: number;
  wasmProfileOk: boolean;
  nativeProfileOk: boolean;
}

async function extractViaWasm(file: File, bytes?: Uint8Array): Promise<IntermediatePackage> {
  await ensureWasm();
  updateProgress(25, '读取文件…');
  const u8 = bytes ?? new Uint8Array(await file.arrayBuffer());

  updateProgress(35, '校验文件格式…');
  if (!/\.ema$/i.test(file.name) && !validate_edz(u8)) throw new Error('无效的 EDZ 文件格式（非 ZIP / 7z EPLAN 数据包）');

  updateProgress(45, 'WASM 解包提取中（大文件请耐心等待）…');
  await tick();
  const json = convert_edz(u8, file.name);
  return JSON.parse(json) as IntermediatePackage;
}

async function extractViaServer(file: File): Promise<IntermediatePackage> {
  updateProgress(25, '上传到本地 Rust 服务…');
  const form = new FormData();
  form.append('file', file, file.name);
  const res = await fetch(SERVER_BASE + '/convert', { method: 'POST', body: form });
  if (!res.ok) {
    let msg = `服务返回 ${res.status}`;
    try {
      const j = await res.json();
      if (j?.error) msg += `：${j.error}`;
    } catch { /* 非 JSON 响应 */ }
    throw new Error(msg);
  }
  updateProgress(60, '服务提取完成，接收中间模型…');
  return (await res.json()) as IntermediatePackage;
}

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */

const plcAttributes = $<HTMLInputElement>('plcAttributes');
$('clearPlcAttributes').addEventListener('click', () => { plcAttributes.value = ''; });
const plcInput = $<HTMLInputElement>('plcMap');
const downloadPlcBtn = $<HTMLButtonElement>('downloadPlcBtn');
$('clearPlcMap').addEventListener('click', () => { plcInput.value = ''; });
const modelInput = $<HTMLInputElement>('wireModels');
$('clearModels').addEventListener('click', () => { modelInput.value = ''; });

async function readRows(input: HTMLInputElement, title: string): Promise<unknown[] | undefined> {
  const file = input.files?.[0];
  if (!file) return;
  if (!optMacros.checked) throw new Error('使用' + title + '需要开启「产出 2D 宏」，或先清除对应文件。');
  if (file.size > 4 * 1024 * 1024) throw new Error(title + '超过 4 MiB。');
  const message = title + '须为非空 JSON 数组。';
  let rows: unknown;
  try { rows = JSON.parse(await file.text()); } catch { throw new Error(message); }
  if (input === plcAttributes) return [resolvePlcAttribute(rows)];
  if (!Array.isArray(rows) || !rows.length) throw new Error(message);
  return rows;
}

convertBtn.addEventListener('click', async () => {
  if (!selectedFile) return;
  const file = selectedFile;
  convertBtn.disabled = true;
  result.style.display = 'none';
  progress.style.display = 'block';
  const t0 = performance.now();

  try {
    const wireModels = await readRows(modelInput, '引脚模型');
    const attributes = await readRows(plcAttributes, '目标属性字典');
    const plcAddresses = await readRows(plcInput, 'PLC 地址表');
    let useServer = modeServer.checked && serverAlive;
    let autoNote = '';

    // 自动选通道：先用 meta 档探测解包体积（不内联资产，秒级），
    // 超 WASM 预算且本地服务在线 → 自动走服务，避免用户撞 512 MB 墙。
    if (!useServer) {
      updateProgress(5, '探测归档体积（meta 档，不内联资产）…');
      await tick();
      try {
        await ensureWasm();
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!/\.ema$/i.test(file.name) && !validate_edz(bytes)) throw new Error('无效的 EDZ 文件格式（非 ZIP / 7z EPLAN 数据包）');
        const probe = JSON.parse(probe_edz(bytes, file.name)) as EdzProbe;
        console.log('EDZ probe:', probe);
        if (!probe.wasmProfileOk) {
          if (serverAlive) {
            useServer = true;
            autoNote = `（解包 ${fmtBytes(probe.expandedBytes)} 超浏览器 512 MB 预算，已自动切换本地服务通道）`;
            modeServer.checked = true;
          } else {
            throw new Error(
              `解包后 ${fmtBytes(probe.expandedBytes)}，超浏览器 WASM 预算 512 MB。` +
              (offline ? '请用原生 edz convert 命令转换大文件。' : '请先运行 pnpm dev:server 启动本地服务，再选「本地服务」通道重试。'),
            );
          }
        }
      } catch (e) {
        // 探测失败不阻断：若是明确的体积/格式错误直接抛出，否则回落默认 WASM 路径
        const msg = e instanceof Error ? e.message : String(e);
        if (/\.ema$/i.test(file.name) || msg.includes('超浏览器') || msg.includes('无效的 EDZ')) throw e;
        console.warn('probe 失败，回落直接 WASM 转换:', msg);
      }
    }

    updateProgress(8, (useServer ? '通道：本地 Rust 服务' : '通道：浏览器 WASM') + autoNote);
    await tick();

    const intermediate = useServer ? await extractViaServer(file) : await extractViaWasm(file);
    lastIntermediate = intermediate;
    const tExtract = performance.now() - t0;

    updateProgress(75, '映射到 ADS（几何拟合 / 功能匹配 / refKey 生成）…');
    await tick();
    const mapOptions: MapOptions = {
      emitMacros: optMacros.checked,
      wireModels,
      plcAddresses,
      plcAttributes: attributes,
      keepPlcSymbols: $<HTMLInputElement>('keepPlcSymbols').checked,
      nameOverride: optNameOverride.checked ? 'name-wins' : 'off',
      emitExtensionRemark: optRemark.checked,
    };
    const r = convertToAdsResult(intermediate, mapOptions);
    lastResult = r;
    const tTotal = performance.now() - t0;

    updateProgress(95, '渲染结果…');
    await tick();
    renderResult(r, intermediate, { useServer, tExtract, tTotal, fileSize: file.size, autoNote });

    updateProgress(100, '转换完成');
    setTimeout(() => { progress.style.display = 'none'; }, 800);
  } catch (err) {
    console.error('转换失败:', err);
    showError(err instanceof Error ? err.message : String(err));
    progress.style.display = 'none';
  } finally {
    convertBtn.disabled = false;
  }
});

/* ------------------------------------------------------------------ *
 * 渲染
 * ------------------------------------------------------------------ */

function showError(message: string) {
  result.style.display = 'block';
  result.className = 'result error';
  resultTitle.textContent = '❌ 转换失败';
  validationBanner.style.display = 'none';
  routeReview.replaceChildren();
  stats.innerHTML = '';
  summaryEl.innerHTML = '';
  gapsEl.innerHTML = '';
  materialsList.innerHTML = '';
  resourcesList.innerHTML = '';
  categoryTreeEl.innerHTML = '';
  diagnosticsEl.innerHTML = `<div class="diagnostic-item error">${esc(message)}</div>`;
  downloadBtn.style.display = 'none';
  downloadJsonBtn.style.display = 'none';
  downloadReportBtn.style.display = 'none';
  downloadPlcBtn.style.display = 'none';
  convertReportEl.innerHTML = '';
}

interface RunInfo {
  useServer: boolean;
  tExtract: number;
  tTotal: number;
  fileSize: number;
  autoNote?: string;
}

function renderResult(r: ConvertResult, inter: IntermediatePackage, info: RunInfo) {
  const { ads, diagnostics, validation, bytes } = r;
  result.style.display = 'block';
  result.className = 'result ' + (validation.valid ? 'success' : 'error');
  resultTitle.textContent = validation.valid ? '✅ 转换成功' : '⚠️ 转换完成，但校验未通过（仍可下载排查）';

  validationBanner.style.display = 'block';
  validationBanner.className = 'validation-banner ' + (validation.valid ? 'ok' : 'bad');
  validationBanner.textContent = validation.valid
    ? `ADS 校验通过：errors=0 warnings=${validation.warnings.length}（ea-part-ads 1.0）`
    : `ADS 校验失败：errors=${validation.errors.length} warnings=${validation.warnings.length}`;

  const res = ads.resources;
  const statItems: Array<[string | number, string]> = [
    [ads.materials.length, inter.metadata.source_format === 'eplan-ema' ? '占位物料' : '材料（部件）'],
    [res.brands.length, '品牌'],
    [res.pictures.length, '主图'],
    [res.layouts.length, '布局图'],
    [res.symbols.length, '原理图符号'],
    [res.macros.length, '宏'],
    [res.features.length, '功能定义'],
    [fmtBytes(bytes.length), '.ads 体积'],
  ];
  stats.innerHTML = statItems
    .map(([v, l]) => `<div class="stat"><div class="stat-value">${esc(v)}</div><div class="stat-label">${esc(l)}</div></div>`)
    .join('');

  renderSummary(ads, inter, info, bytes.length);
  renderMaterials(ads);
  renderResources(ads);
  renderTree(res.categoryTree, categoryTreeEl);
  renderDiagnostics(inter, diagnostics, validation);
  renderConvertReport(r.report);
  renderRoutes(routeReview, r);

  const baseName = (inter.metadata.source_file || 'output').replace(/\.(edz|zip|ema)$/i, '');
  downloadBtn.style.display = 'block';
  downloadBtn.textContent = `下载 ${baseName}.ads（${fmtBytes(bytes.length)}，gzip）`;
  downloadBtn.onclick = () => downloadBlob(bytes, baseName + '.ads', 'application/gzip');

  downloadJsonBtn.style.display = 'block';
  downloadJsonBtn.onclick = () => downloadBlob(JSON.stringify(ads, null, 1), baseName + '.ads.json', 'application/json');

  const terminals = new Map<string, Record<string, string>>();
  for (const macro of res.macros) for (const variant of macro.variants) {
    if (!variant.content?.includes('"plcPoints"')) continue;
    for (const p of JSON.parse(variant.content).extra?.plcPoints ?? []) {
      if (!p.terminal) continue;
      const { materialNo, terminal, kind, channel, dataType, signal } = p;
      const key = JSON.stringify([materialNo, terminal]);
      const previous = terminals.get(key);
      terminals.set(key, { materialNo, terminal, kind, channel: channel ?? previous?.channel,
        dataType: dataType ?? previous?.dataType, signal: signal ?? previous?.signal,
        address: p.source === 'project' ? p.address : '', sourceAddress: p.source === 'P20400' ? p.address : undefined });
    }
  }
  downloadPlcBtn.style.display = terminals.size ? 'block' : 'none';
  downloadPlcBtn.textContent = `下载 PLC 地址表 JSON（${terminals.size} 个端子）`;
  downloadPlcBtn.onclick = () =>
    downloadBlob(JSON.stringify([...terminals.values()], null, 2), baseName + '.plc.json', 'application/json');
  downloadReportBtn.style.display = 'block';
  downloadReportBtn.onclick = () =>
    downloadBlob(JSON.stringify(r.report, null, 1), baseName + '.report.json', 'application/json');
}

/**
 * 转换报告：facts（得到了什么）/ losses（丢了什么）分离。
 * 只列有问题的部件，避免几百行噪声。
 */
function renderConvertReport(rep: ConvertReport | undefined) {
  if (!rep) { convertReportEl.innerHTML = '<div class="summary-line">无报告</div>'; return; }
  const s = rep.summary;
  const parts: string[] = [];
  parts.push(
    `<div class="summary-line"><strong>部件 ${s.parts}</strong>｜绑定宏 ${s.withMacro}｜独立窗口宏 ${s.standaloneWindowMacros ?? 0}｜功能行 ${s.featureRows}</div>`,
  );

  parts.push(...coverageLines(s).map(line => `<div class="summary-line">${esc(line)}</div>`));
  if (s.coverage) parts.push('<div class="summary-line">按部件及视图分别统计。— 表示无可用分母。图元绘制和属性留存不代表电气功能已还原。</div>');
  const issues = Object.entries(s.issuesByCode).sort((a, b) => b[1] - a[1]);
  if (issues.length) {
    parts.push('<div class="summary-line">问题汇总：' +
      issues.map(([c, n]) => `<code>${esc(c)}</code>×${n}`).join('、') + '</div>');
  }

  // ADS 侧已知损失（静态清单）
  parts.push('<details><summary>ADS 侧已知损失（' + rep.adsCaveats.length + ' 项，宏路径）</summary><ul>' +
    rep.adsCaveats.map((c) =>
      `<li><code>${esc(c.field)}</code>${c.code ? '(' + esc(c.code) + ')' : ''} — ${esc(c.reason)}` +
      `${c.scope === 'both' ? ' <strong>［两条路径都丢］</strong>' : ''}</li>`).join('') +
    '</ul></details>');

  const flagged = rep.parts.filter((p) => p.losses.length || p.notes.length);
  if (flagged.length) {
    const shown = flagged.slice(0, 30);
    parts.push(`<details><summary>需关注的部件（${flagged.length}，列前 ${shown.length}）</summary><ul>` +
      shown.map((p) => {
        const lines = [
          ...p.notes.map((n) => `<div>[${esc(n.code)}] ${esc(n.message)}</div>`),
          ...p.losses.slice(0, 6).map((l) => `<div>［丢失·${esc(l.kind)}］${esc(l.message)}</div>`),
        ];
        const more = p.losses.length > 6 ? `<div>…另 ${p.losses.length - 6} 条，见报告 JSON</div>` : '';
        return `<li><strong>${esc(p.materialNo)}</strong>${p.name ? ' — ' + esc(p.name) : ''}${lines.join('')}${more}</li>`;
      }).join('') + '</ul></details>');
  }
  convertReportEl.innerHTML = parts.join('');
}

function renderSummary(ads: AdsPackage, inter: IntermediatePackage, info: RunInfo, adsSize: number) {
  const md = inter.metadata;
  const assetCount = inter.assets?.length ?? 0;

  // 真实覆盖率按**产物**统计，不按引擎的 Generic 计数：
  // Generic 只是 EPLAN 的 FnKind，映射层已按代号/名称落到系统功能定义。
  let withFeature = 0;
  let featureRows = 0;
  const noFeature: string[] = [];
  const noSize: string[] = [];
  const noPicture: string[] = [];
  for (const m of ads.materials) {
    let other: { features?: unknown[]; attributes?: Record<string, unknown> } = {};
    try {
      other = JSON.parse(m.otherAttributes ?? '{}');
    } catch { /* 忽略解析失败 */ }
    const rows = other.features ?? [];
    featureRows += rows.length;
    if (rows.length) withFeature++;
    else noFeature.push(m.materialNo ?? m.refKey);
    const a = other.attributes ?? {};
    if (a.width == null || a.height == null) noSize.push(m.materialNo ?? m.refKey);
    if (!m.pictureRefKey) noPicture.push(m.materialNo ?? m.refKey);
  }

  const lines = [
    `源文件：${md.source_file}（${fmtBytes(info.fileSize)}，容器 ${md.container ?? '?'}，内含 ${md.file_count ?? '?'} 个文件）`,
    `引擎：${md.engine ?? 'openecraft-edz'} · 通道：${info.useServer ? '本地 Rust 服务（native 档）' : '浏览器 WASM（wasm 档）'}${info.autoNote ?? ''}`,
    `解包体积：${fmtBytes(md.expanded_bytes ?? 0)} · 提取耗时 ${(info.tExtract / 1000).toFixed(2)}s · 总耗时 ${(info.tTotal / 1000).toFixed(2)}s`,
    `中间资产：${assetCount} 个（按内容去重后的唯一资产） · .ads 产物：${fmtBytes(adsSize)}（gzip）`,
    md.source_format === 'eplan-ema' ? '独立 EMA 使用占位物料编号。文件不含原厂功能模板。' : `功能行覆盖：${withFeature}/${ads.materials.length} 个材料，共 ${featureRows} 行`,
    `导出时间：${ads.exportedAt}`,
  ];
  summaryEl.innerHTML = lines.map((l) => `<div class="summary-line">${esc(l)}</div>`).join('');

  // 待补数据清单：这些是 EDZ 源本身缺失，不是转换缺陷，需用户回厂商补
  if (md.source_format === 'eplan-ema') {
    gapsEl.textContent = '独立窗口宏没有部件库记录，请在使用前核对设备连接点。3D 预览图仅供参考。';
    return;
  }
  const gaps: Array<[string, string[]]> = [
    ['无功能行', noFeature],
    ['缺外形尺寸（宽或高）', noSize],
    ['无主图', noPicture],
  ];
  const blocks = gaps
    .filter(([, list]) => list.length)
    .map(([label, list]) => {
      const preview = list.slice(0, 20).join('、');
      const tail = list.length > 20 ? ` …等 ${list.length} 项` : '';
      return `<div class="gap-item"><strong>${esc(label)}（${list.length}）</strong>
        <div class="diag-msg">${esc(preview + tail)}</div>
        <button class="gap-csv" data-label="${esc(label)}">下载待补清单 CSV</button></div>`;
    })
    .join('');
  gapsEl.innerHTML = blocks || '<div class="summary-line">无待补数据项</div>';
  const baseName = (md.source_file || 'output').replace(/\.(edz|zip|ema)$/i, '');
  gapsEl.querySelectorAll<HTMLButtonElement>('.gap-csv').forEach((btn, i) => {
    const label = btn.dataset.label ?? 'gap';
    const list = gaps.filter(([, l]) => l.length)[i][1];
    btn.onclick = () => {
      const csv = '﻿materialNo,gap\n' + list.map((n) => `"${n.replace(/"/g, '""')}","${label}"`).join('\n');
      downloadBlob(csv, `${baseName}-待补-${label}.csv`, 'text/csv;charset=utf-8');
    };
  });
}

function renderMaterials(ads: AdsPackage) {
  if (ads.materials.length === 0) {
    materialsList.innerHTML = '<div class="empty-note">无材料</div>';
    return;
  }
  const rows = ads.materials.slice(0, 500).map((m) => {
    let attrs: Record<string, unknown> = {};
    try {
      attrs = JSON.parse(m.otherAttributes ?? '{}')?.attributes ?? {};
    } catch { /* 忽略解析失败 */ }
    const dims = ['width', 'height', 'depth']
      .map((k) => (attrs[k] != null ? `${attrs[k]}` : '–'))
      .join(' × ');
    return `<tr>
      <td>${esc(m.materialNo ?? m.model ?? '–')}</td>
      <td>${esc(m.name ?? '–')}</td>
      <td>${esc(m.brandName ?? '–')}</td>
      <td>${esc((m.categoryPath ?? []).join(' / '))}</td>
      <td>${esc(dims)} mm</td>
      <td class="refkey">${esc(m.refKey)}</td>
    </tr>`;
  });
  const more = ads.materials.length > 500 ? `<div class="empty-note">…共 ${ads.materials.length} 条，仅显示前 500</div>` : '';
  materialsList.innerHTML = `<table class="resource-table">
    <thead><tr><th>物料号</th><th>名称</th><th>品牌</th><th>分类路径</th><th>宽×高×深</th><th>refKey</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>${more}`;
}

/** 从主图变体 content.symbol 中抽第一个 data:image 作缩略图 */
function pictureThumb(content?: string): string {
  if (!content) return '';
  const m = /data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/.exec(content);
  return m ? m[0] : '';
}

function shapeCount(shapes?: string): number | null {
  if (!shapes) return null;
  try {
    return (JSON.parse(shapes)?.shapes ?? []).length;
  } catch {
    return null;
  }
}

function renderResources(ads: AdsPackage) {
  const res = ads.resources;
  interface Row { kind: string; badge: string; name: string; path: string; detail: string; refKey: string; thumb?: string }
  const rows: Row[] = [];

  for (const p of res.pictures) {
    rows.push({
      kind: '主图', badge: 'picture', name: p.name,
      path: (p.folderPath ?? []).join(' / '),
      detail: `表达类型 ${p.representationType} · ${p.variants?.length ?? 0} 变体`,
      refKey: p.refKey,
      thumb: pictureThumb(p.variants?.[0]?.content),
    });
  }
  for (const l of res.layouts) {
    const n = shapeCount(l.variants?.[0]?.shapes);
    rows.push({
      kind: '布局图', badge: 'layout', name: l.name,
      path: (l.folderPath ?? []).join(' / '),
      detail: `表达类型 ${l.representationType}${n != null ? ` · ${n} 图元` : ''}`,
      refKey: l.refKey,
    });
  }
  for (const s of res.symbols) {
    const n = shapeCount(s.variants?.[0]?.shapes);
    rows.push({
      kind: '原理图符号', badge: 'symbol', name: s.name,
      path: (s.folderPath ?? []).join(' / '),
      detail: `${n != null ? `${n} 图元` : '–'}${s.featurePath ? ' · 功能 ' + s.featurePath.join('/') : ''}`,
      refKey: s.refKey,
    });
  }
  for (const m of res.macros) {
    rows.push({
      kind: '宏', badge: 'macro', name: m.name,
      path: (m.folderPath ?? []).join(' / '),
      detail: `${m.category} · ${m.variants?.length ?? 0} 变体`,
      refKey: m.refKey,
    });
  }
  for (const f of res.features) {
    rows.push({
      kind: '功能', badge: 'feature', name: f.name,
      path: (f.featurePath ?? []).join(' / '),
      detail: '功能定义', refKey: f.refKey,
    });
  }
  for (const b of res.brands) {
    rows.push({
      kind: '品牌', badge: 'brand', name: b.name,
      path: b.fullName ?? '',
      detail: b.abbreviation ? `缩写 ${b.abbreviation}` : '',
      refKey: b.refKey,
    });
  }

  if (rows.length === 0) {
    resourcesList.innerHTML = '<div class="empty-note">无资源</div>';
    return;
  }
  const html = rows.slice(0, 1000).map((r) => `<tr>
    <td><span class="badge ${r.badge}">${esc(r.kind)}</span></td>
    <td>${r.thumb ? `<img class="thumb" src="${r.thumb}" alt="">` : ''}</td>
    <td>${esc(r.name)}</td>
    <td>${esc(r.path)}</td>
    <td>${esc(r.detail)}</td>
    <td class="refkey">${esc(r.refKey)}</td>
  </tr>`);
  const more = rows.length > 1000 ? `<div class="empty-note">…共 ${rows.length} 条，仅显示前 1000</div>` : '';
  resourcesList.innerHTML = `<table class="resource-table">
    <thead><tr><th>类型</th><th>预览</th><th>名称</th><th>文件夹路径</th><th>详情</th><th>refKey</th></tr></thead>
    <tbody>${html.join('')}</tbody></table>${more}`;
}

function renderTree(nodes: AdsTreeNode[], el: HTMLElement) {
  if (!nodes || nodes.length === 0) {
    el.innerHTML = '<div class="empty-note">无分类</div>';
    return;
  }
  const walk = (ns: AdsTreeNode[]): string =>
    '<ul style="margin-left:18px;font-size:13px;color:#555;">' +
    ns
      .map((n) => {
        const meta = n.meta?.featureTemplateType ? ` <span class="badge feature">${esc(n.meta.featureTemplateType)}</span>` : '';
        return `<li>${esc(n.name)}${meta}${n.children?.length ? walk(n.children) : ''}</li>`;
      })
      .join('') +
    '</ul>';
  el.innerHTML = walk(nodes);
}

function renderDiagnostics(inter: IntermediatePackage, mapDiags: MapDiagnostic[], validation: ConvertResult['validation']) {
  const items: Array<{ severity: string; code: string; message: string }> = [];
  for (const d of inter.metadata?.diagnostics ?? []) items.push({ severity: d.severity, code: d.code, message: d.message });
  for (const p of inter.parts ?? []) {
    for (const d of p.diagnostics ?? []) items.push({ severity: d.severity, code: d.code, message: `[${p.part_number}] ${d.message}` });
  }
  for (const d of mapDiags) items.push({ severity: d.severity, code: d.code, message: d.message });
  for (const e of validation.errors) items.push({ severity: 'error', code: 'VALIDATE', message: e });
  for (const w of validation.warnings) items.push({ severity: 'warning', code: 'VALIDATE', message: w });

  // 去重（引擎与映射层可能报同一条）
  const seen = new Set<string>();
  const uniq = items.filter((d) => {
    const k = d.severity + '|' + d.code + '|' + d.message;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  if (uniq.length === 0) {
    diagnosticsEl.innerHTML = '<div class="diagnostic-item info">没有警告或错误</div>';
    return;
  }
  const order: Record<string, number> = { error: 0, warning: 1, info: 2 };

  // 按 (severity, code) 折叠：西门子包同类警告可达数百条，逐条铺开无法阅读。
  // 每组显示计数 + 前 3 条样例，其余可展开。
  const groups = new Map<string, typeof uniq>();
  for (const d of uniq) {
    const k = d.severity + '|' + d.code;
    const list = groups.get(k);
    if (list) list.push(d);
    else groups.set(k, [d]);
  }
  const sorted = [...groups.entries()].sort((a, b) => {
    const sa = order[a[1][0].severity] ?? 3;
    const sb = order[b[1][0].severity] ?? 3;
    return sa - sb || b[1].length - a[1].length;
  });

  diagnosticsEl.innerHTML = sorted
    .map(([key, list], gi) => {
      const [severity, code] = key.split('|');
      // 计数放进 <strong>：整块 textContent 里 ×N 会与紧邻消息的数字粘连，
      // 自动化断言（和读屏）都分不清 "×1" + "238 条…" 与 "×1238"。
      const head = `<strong>[${esc(severity.toUpperCase())}] ${esc(code)} ×${list.length}</strong>`;
      const shown = list.slice(0, 3);
      const rest = list.slice(3);
      const body = shown.map((d) => `<div class="diag-msg">${esc(d.message)}</div>`).join('');
      if (!rest.length) return `<div class="diagnostic-item ${esc(severity)}">${head}${body}</div>`;
      const more = rest
        .slice(0, 300)
        .map((d) => `<div class="diag-msg">${esc(d.message)}</div>`)
        .join('');
      const tail = rest.length > 300 ? `<div class="diag-msg">…另有 ${rest.length - 300} 条未显示</div>` : '';
      return `<div class="diagnostic-item ${esc(severity)}">${head}${body}
        <details class="diag-more"><summary>展开其余 ${rest.length} 条</summary>${more}${tail}</details>
      </div>`;
    })
    .join('');
}

/* ------------------------------------------------------------------ *
 * 启动
 * ------------------------------------------------------------------ */

console.log('EDZ → ADS Converter UI（真链版）已加载');
if (offline) {
  document.documentElement.classList.add('offline');
  document.querySelector('h1')!.textContent = 'EDZ / EMA → ADS 转换器';
  uploadArea.querySelector('.upload-icon')!.innerHTML = '<svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 15h32v22H8zM15 7v12m9-12v12m9-12v12M15 33v12m9-12v12m9-12v12M13 26h6l3-5 4 10 3-5h6"/></svg>';
  modeServer.disabled = true;
  modeServer.closest('label')!.hidden = true;
  serverStatus.textContent = '文件仅在本机处理';
  serverStatus.className = 'mode-status ok';
  document.querySelector('.subtitle')!.textContent = 'OpenECraft · 离线版 · 无需安装 EPLAN';
} else {
  void probeServer();
  setInterval(() => {
    if (document.visibilityState === 'visible') void probeServer();
  }, 15000);
}
