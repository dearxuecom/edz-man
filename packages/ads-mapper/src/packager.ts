/**
 * ADS打包器
 * 
 * 将ADS包序列化为gzip压缩的.ads文件
 */

import { validPlcCode } from './ema-plc-attribute.js';
import { checkDrawingBindings } from './ema-editable.js'
import { pePairs } from './pe-groups.js'
import * as pako from 'pako';
import type { AdsMacroGraphJson, AdsMaterialFeatureItem, AdsPackage } from './types/ads.js';

type MaterialRows = Map<string, { rows: AdsMaterialFeatureItem[]; windowMacroRefKey?: string }>

/**
 * UTF-8 编解码：**不依赖 Node `Buffer`**。
 *
 * 浏览器 / WASM 侧无 Buffer，故优先 `TextEncoder`/`TextDecoder`（两端都有），
 * 仅在缺失时回退 Buffer。这样 pack/unpack 可直接在插件与 web 前端复用。
 */
function encodeUtf8(s: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s)
  return new Uint8Array(Buffer.from(s, 'utf-8'))
}

function decodeUtf8(b: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b)
  return Buffer.from(b).toString('utf-8')
}

// Resizable boxes and their member references are local to this variant, as
// are the DCP/PCP used to establish the placement base point.
function checkBoxFrames(graphs: Record<string, unknown>[], wires: unknown, at: string, errors: string[]) {
  const name = (g: Record<string, unknown>) => (g?.symbolInfo as { symbolName?: string })?.symbolName
  const boxes = graphs.filter(g => name(g) === 'PLCC' || name(g) === 'DC')
  const ids = new Set(boxes.map(g => g.id))
  if (ids.size !== boxes.length) errors.push(`${at} 盒子 ID 重复`)
  const graphIds = new Set(graphs.map(g => g?.id))
  for (const m of graphs) {
    if (m?.boxGraph != null && !graphIds.has(m.boxGraph))
      errors.push(`${at} 图元 ${m.id} 的 boxGraph 没有对应盒子`)
  }
  for (const g of boxes) {
    const kind = name(g) === 'DC' ? '设备' : 'PLC'
    const { variantName, variant } = g.symbolInfo as { variantName?: string; variant?: string }
    const w = Number(g.width), h = Number(g.height)
    if ((variantName ?? variant) !== 'A' || (variant && variant !== 'A') ||
        !Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1)
      errors.push(`${at} ${kind} 盒子必须为 A 变体且宽高至少 1 mm`)
    const members = graphs.filter(m => m?.boxGraph === g.id)
    if (!members.some(m => name(m) === 'DCP' || name(m) === 'PCP'))
      errors.push(`${at} ${kind} 盒子 ${g.id} 缺少本盒的 DCP/PCP 基准点`)
    if (!Array.isArray(g.position)) continue
    const [x,y] = g.position.map(Number)
    for (const m of members) {
      if (!Array.isArray(m.position)) continue
      const [px,py] = m.position.map(Number)
      if (px < x - 0.001 || py < y - 0.001 || px > x + w + 0.001 || py > y + h + 0.001)
        errors.push(`${at} ${kind} 端点 ${m.id} 在盒子范围之外`)
    }
  }
  if (Array.isArray(wires) && wires.some(w => ids.has(w?.fromSymbol) || ids.has(w?.toSymbol)))
    errors.push(`${at} 导线不得直接连接盒子`)
}

// Cross-check the operational graphs against provenance even when
// material remarks are disabled. Never accept a metadata-only address
// as proof of a native property.
function checkPlcBindings(graphs: Record<string, unknown>[], extra: unknown, at: string, errors: string[]) {
  const { plcPoints, plcBasePoints } = extra as Record<string, unknown>
  if (!Array.isArray(plcPoints) && !Array.isArray(plcBasePoints)) return
  const byId = new Map(graphs.map(g => [g?.id, g]))
  const name = (id: unknown) => (byId.get(id)?.symbolInfo as { symbolName?: string })?.symbolName
  const bases = new Set()
  if (Array.isArray(plcBasePoints)) for (const b of plcBasePoints) {
    if (!b || bases.has(b.boxGraph) || name(b.boxGraph) !== 'PLCC' || name(b.graphId) !== 'DCP' ||
        byId.get(b.graphId)?.boxGraph !== b.boxGraph || !['PLCCP','NWB1CPPOJIC'].includes(b.originalSymbol) ||
        !['network','common'].includes(b.role)) {
      errors.push(`${at} PLC 基准点与盒子或原始符号不符`)
      continue
    }
    bases.add(b.boxGraph)
  }
  if (Array.isArray(plcPoints)) for (const p of plcPoints) {
    if (p?.nativeCode == null) continue
    const record = byId.get(p.graphId)?.attributeRecord as Record<number, unknown> | undefined
    if (!validPlcCode(p.nativeCode) || !p.address || p.conflict ||
        !['PLCCP', 'PLC_CBOX_LEFT', 'PLC_CBOX_CON'].includes(String(name(p.graphId))) ||
        record?.[p.nativeCode] !== p.address)
      errors.push(`${at} PLC 端点 ${p.graphId} 原生地址属性与来源不一致`)
  }
}

// Pin IDs are local to a symbol. Validate references without assuming
// contiguous numbering or requiring a copy of the system pin library.
function checkWires(graphs: Record<string, unknown>[], wires: unknown[], at: string, errors: string[]) {
  const symbols = new Set<string>(), ids = new Set<string>(), pairs = new Set<string>();
  for (const g of graphs) {
    if (typeof g?.id !== 'string') continue;
    if (ids.has(g.id)) errors.push(`${at} 重复图元 id ${g.id}`);
    ids.add(g.id);
    if (String(g.type).toLowerCase() === 'symbol') symbols.add(g.id);
  }
  for (const [index, wire] of wires.entries()) {
    const where = `${at} wires[${index}]`;
    const w = wire as Record<string, unknown> | null;
    if (!w || typeof w.id !== 'string' || !w.id.trim() || ids.has(w.id)) {
      errors.push(`${where} 缺少或重复导线 id`);
      continue;
    }
    ids.add(w.id);
    const ends = [];
    for (const side of ['from', 'to']) {
      const sym = w[side + 'Symbol'], pin = w[side + 'Pin'];
      if (typeof sym !== 'string' || !symbols.has(sym) || typeof pin !== 'number' ||
          !Number.isSafeInteger(pin) || pin <= 0) {
        errors.push(`${where} ${side} 符号或引脚引用无效`);
      } else ends.push(JSON.stringify([sym, pin]));
    }
    if (ends.length !== 2) continue;
    const pair = JSON.stringify(ends.sort());
    if (ends[0] === ends[1] || pairs.has(pair)) errors.push(`${where} 自连或重复导线`);
    pairs.add(pair);
  }
}

// QuickJS has no DOMParser. Check for repeated XML attributes on each
// start tag without matching strings inside quoted values or text nodes.
// The independent end-to-end check parses complete fragments as XML.
function checkSvgAttributes(svg: string, at: string, errors: string[]): void {
  const tags = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[A-Za-z_][\w:.-]*/g;
  const attr = /\s+([\w:.-]+)\s*=\s*(['"])/y;
  const seen = new Set<string>();
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(svg))) {
    if (tag[0].startsWith('<!')) continue;
    seen.clear();
    attr.lastIndex = tags.lastIndex;
    let pair: RegExpExecArray | null;
    while ((pair = attr.exec(svg))) {
      const [, key, quote] = pair;
      if (seen.has(key)) {
        errors.push(`${at} SVG 元素 ${tag[0].slice(1)} 重复属性 ${key}`);
        return;
      }
      seen.add(key);
      const end = svg.indexOf(quote, attr.lastIndex);
      if (end < 0) return;
      tags.lastIndex = attr.lastIndex = end + 1;
    }
  }
}

export class AdsPackager {
  /**
   * 打包 ADS 包为 gzip 字节（`.ads` 文件内容）。
   *
   * 返回 `Uint8Array` 而非 `Buffer`：浏览器可直接 `new Blob([bytes])`，
   * Node 侧 `fs.writeFileSync` 同样接受。
   */
  pack(adsPackage: AdsPackage): Uint8Array {
    const jsonString = JSON.stringify(adsPackage, null, 0);
    return pako.gzip(encodeUtf8(jsonString));
  }

  /**
   * 解包 `.ads` 字节
   */
  unpack(compressedData: Uint8Array): AdsPackage {
    const jsonString = decodeUtf8(pako.ungzip(compressedData));
    const adsPackage = JSON.parse(jsonString) as AdsPackage;
    if (adsPackage.format !== 'ea-part-ads') {
      throw new Error(`无效的ADS格式: ${adsPackage.format}`);
    }
    return adsPackage;
  }

  /**
   * 验证 ADS 包结构 —— 覆盖导入器会**硬 throw** 的全部前置条件。
   *
   * 取证来源（`eleace_index.js`）：
   * - `Mde`：version 必须在 `['1.0']`；materials 必须数组
   * - `svt`：`categoryPath` 为空 → throw「部件分组路径为空」
   * - `zP`：representationType 只接受 `'1'|'10'|'11'|1|10|11` 或 Graphics/ArticlePlacement
   * - `LHe`：同一资源混表达类型时只允许 10/11 互补，否则 throw
   * - `iX`：shapes 内 EA 精简项与产品格式**不可混用**
   * - `GHe`：pictureRefKey / layoutRefKey / macroRefKey 解析不到名称 → throw
   * - `pve`/`mve`：`Number(refKey.split('::').at(-1))` 必须可数值化
   * - `qHe`：featureDefinition 名不存在或重名 → throw（本层只校验非空，
   *   唯一性由 `feature-map-data.json` 离线保证）
   * - `ZHe`：功能行 symbolLibraryName 与 symbolName 必须同时存在或同时缺失
   */
  validate(pkg: AdsPackage): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (pkg.format !== 'ea-part-ads') errors.push(`format 非法: ${String(pkg.format)}`);
    if (pkg.version !== '1.0') errors.push(`version 不受支持: ${String(pkg.version)}（仅 '1.0'）`);
    if (!pkg.exportedAt) errors.push('缺少 exportedAt');
    if (!Array.isArray(pkg.materials)) errors.push('materials 必须是数组');
    if (!pkg.resources) errors.push('缺少 resources');
    if (!pkg.resources) return { valid: false, errors, warnings };

    const r = pkg.resources;
    for (const k of ['categoryTree', 'brands', 'macros', 'pictures', 'layouts', 'features', 'symbols'] as const) {
      if (!Array.isArray(r[k])) errors.push(`resources.${k} 必须是数组`);
    }
    if (!r.folderTrees || !Array.isArray(r.folderTrees.macro)
      || !Array.isArray(r.folderTrees.mainImage) || !Array.isArray(r.folderTrees.layout)) {
      errors.push('resources.folderTrees 必须含 macro/mainImage/layout 三个数组');
    }

    const REP_OK = new Set(['1', '10', '11', 'Graphics', 'ArticlePlacement']);
    const normRep = (v: unknown): string => {
      if (v === 'Graphics') return '11';
      if (v === 'ArticlePlacement') return '10';
      return String(v ?? '');
    };

    /** 资源类通用校验 */
    const checkResource = (
      list: Array<{ refKey: string; name: string; representationType: unknown; folderPath: string[]; variants?: Array<{ name?: string; type?: string; representationType?: unknown; content?: string; shapes?: string }> }>,
      kind: string,
      expectRep: string,
    ) => {
      const seen = new Set<string>();
      for (const [i, item] of list.entries()) {
        const at = `${kind}[${i}] ${item.name || item.refKey}`;
        if (!item.refKey) errors.push(`${at} 缺少 refKey`);
        else if (seen.has(item.refKey)) errors.push(`${at} refKey 重复: ${item.refKey}`);
        else seen.add(item.refKey);
        if (!item.name?.trim()) errors.push(`${at} 缺少 name（导入器按名称落库，会 throw）`);
        if (!Array.isArray(item.folderPath)) errors.push(`${at} folderPath 必须是数组`);
        const rep = normRep(item.representationType);
        if (!REP_OK.has(String(item.representationType))) {
          errors.push(`${at} representationType 非法: ${JSON.stringify(item.representationType)}`);
        } else if (rep !== expectRep) {
          errors.push(`${at} representationType=${rep} 与落点 ${kind}（应为 ${expectRep}）不符`);
        }
        // 末段必须可数值化（pve/mve/Fvt 建 id 映射）
        const tail = Number(String(item.refKey).split('::').at(-1));
        if (!Number.isFinite(tail) || tail <= 0) {
          errors.push(`${at} refKey 末段必须是正整数序号: ${item.refKey}`);
        }
        if (!item.variants?.length) {
          errors.push(`${at} 至少需要一个变体`);
          continue;
        }
        const reps = new Set<string>();
        const pictureKeys = new Set<string>()
        for (const v of item.variants) {
          const variantRep = normRep(v.representationType ?? item.representationType)
          reps.add(variantRep)
          if (kind === 'pictures' && variantRep === '11') {
            const key = v.type ?? v.name ?? 'A'
            if (typeof key !== 'string' || !key.trim() || pictureKeys.has(key)) errors.push(`${at} 主图变体重复或为空: ${key}`)
            pictureKeys.add(key)
          }
          if (v.shapes) this.checkShapes(v.shapes, `${at}/${v.name ?? 'A'}`, errors);
          if (v.content) this.checkContent(v.content, `${at}/${v.name ?? 'A'}`, errors);
        }
        if (reps.size > 1) {
          const ok = reps.size === 2 && reps.has('10') && reps.has('11');
          if (!ok) errors.push(`${at} 混表达类型 ${[...reps].join('/')}，仅支持 10/11 互补拆分`);
          else if (!reps.has(expectRep)) errors.push(`${at} 缺少本资源主表达类型 ${expectRep} 的变体`);
        }
      }
    };

    checkResource(r.pictures as never, 'pictures', '11');
    checkResource(r.layouts as never, 'layouts', '10');
    checkResource(r.symbols as never, 'symbols', '1');

    // 品牌 / 系列
    const brandKeys = new Set<string>();
    const seriesKeys = new Set<string>();
    for (const b of r.brands) {
      if (!b.refKey || !b.name) errors.push(`品牌 ${b.name || b.refKey} 缺少 refKey/name`);
      if (brandKeys.has(b.refKey)) errors.push(`品牌 refKey 重复: ${b.refKey}`);
      brandKeys.add(b.refKey);
      if (!Array.isArray(b.series)) errors.push(`品牌 ${b.name} series 必须是数组`);
      for (const s of b.series ?? []) {
        if (seriesKeys.has(s.refKey)) errors.push(`系列 refKey 重复: ${s.refKey}`);
        seriesKeys.add(s.refKey);
      }
    }

    // 功能摘要
    const featKeys = new Set<string>();
    for (const f of r.features) {
      if (!f.refKey || !f.name) errors.push(`功能 ${f.name || f.refKey} 缺少 refKey/name`);
      if (!f.featurePath?.length) errors.push(`功能 ${f.name} 缺少 featurePath`);
      if (featKeys.has(f.refKey)) errors.push(`功能 refKey 重复: ${f.refKey}`);
      featKeys.add(f.refKey);
    }

    // 材料
    // Legacy ADS files can omit both model collections. New exports carry both.
    if (r.deviceModels !== undefined || r.folderTrees?.deviceModel !== undefined) {
      if (!Array.isArray(r.deviceModels) || !Array.isArray(r.folderTrees?.deviceModel)) {
        errors.push('器件模型资源和文件夹树必须同时为数组')
      }
    }
    const modelKeys = new Set<string>()
    for (const model of Array.isArray(r.deviceModels) ? r.deviceModels : []) {
      if (!model?.name || !Array.isArray(model.folderPath) ||
          model.refKey !== ['dm', ...model.folderPath, model.name].join('::') ||
          modelKeys.has(model.refKey) || !model.fileName || !model.fileData) {
        errors.push('器件模型资源无效或重复')
      } else modelKeys.add(model.refKey)
    }
    const picMap = new Map(r.pictures.map((p) => [p.refKey, p.name]));
    const layMap = new Map(r.layouts.map((l) => [l.refKey, l.name]));
    const macMap = new Map(r.macros.map((m) => [m.refKey, m.name]));
    const matKeys = new Set<string>();
    const materialRows: MaterialRows = new Map()
    for (const [i, m] of (pkg.materials ?? []).entries()) {
      const at = `材料[${i}] ${m.materialNo || m.refKey}`;
      if (!m.refKey) errors.push(`${at} 缺少 refKey`);
      else if (matKeys.has(m.refKey)) errors.push(`${at} refKey 重复: ${m.refKey}`);
      else matKeys.add(m.refKey);
      if (!m.categoryPath?.length) errors.push(`${at} categoryPath 为空（导入会 throw）`);
      if (m.brandRefKey && !brandKeys.has(m.brandRefKey)) errors.push(`${at} brandRefKey 未定义: ${m.brandRefKey}`);
      if (m.seriesRefKey && !seriesKeys.has(m.seriesRefKey)) errors.push(`${at} seriesRefKey 未定义: ${m.seriesRefKey}`);
      if (m.deviceModelRefKey && !modelKeys.has(m.deviceModelRefKey))
        errors.push(`${at} deviceModelRefKey 无效: ${m.deviceModelRefKey}`)
      if (m.pictureRefKey && !picMap.get(m.pictureRefKey)?.trim()) errors.push(`${at} pictureRefKey 解析不到名称: ${m.pictureRefKey}`);
      if (m.layoutRefKey && !layMap.get(m.layoutRefKey)?.trim()) errors.push(`${at} layoutRefKey 解析不到名称: ${m.layoutRefKey}`);
      if (m.macroRefKey && !macMap.get(m.macroRefKey)?.trim()) errors.push(`${at} macroRefKey 解析不到名称: ${m.macroRefKey}`);

      if (m.otherAttributes) {
        let other: Record<string, unknown>;
        try {
          other = JSON.parse(m.otherAttributes);
        } catch (e) {
          errors.push(`${at} otherAttributes JSON 解析失败: ${String(e)}`);
          continue;
        }
        if (!other || typeof other !== 'object' || Array.isArray(other)) {
          errors.push(`${at} otherAttributes 必须是对象`);
          continue;
        }
        const feats = other.features;
        if (feats != null && !Array.isArray(feats)) {
          errors.push(`${at} otherAttributes.features 必须是数组`);
          continue
        }
        const ext = other.edzImport as { windowMacroRefKey?: string } | undefined
        if (Array.isArray(feats)) materialRows.set(m.refKey, { rows: feats, windowMacroRefKey: ext?.windowMacroRefKey })
        for (const [j, f] of ((feats as Array<Record<string, unknown>>) ?? []).entries()) {
          const fa = `${at} 功能行[${j}]`;
          const lib = String(f.symbolLibraryName ?? '').trim();
          const sym = String(f.symbolName ?? '').trim();
          if (!!lib !== !!sym) {
            errors.push(`${fa} symbolLibraryName 与 symbolName 必须同时存在（lib="${lib}" sym="${sym}"）`);
          }
          if (!lib && !sym && !String(f.featureDefinition ?? '').trim()) {
            errors.push(`${fa} 缺少符号与功能定义，导入会 throw`);
          }
          if ('featureId' in f || 'symbolId' in f || 'symbolLibraryId' in f) {
            warnings.push(`${fa} 包内不应写 featureId/symbolId/symbolLibraryId（schema 约定）`);
          }
        }
      }
    }

    const artwork = new Map<string, string | undefined>()
    for (const symbol of r.symbols ?? []) for (const v of symbol.variants ?? []) {
      artwork.set(JSON.stringify([symbol.refKey, v.type]), v.content)
    }
    this.checkMacros(r.macros as never, errors, warnings, materialRows, artwork)
    return { valid: errors.length === 0, errors, warnings };
  }

  /**
   * 宏资源校验。**不能复用 `checkResource`**：
   *
   * 1. 宏的表达类型是字符串枚举（`Multi-line`/`Single-line`/`Overview`/`D2_layout`），
   *    不是 symbols/layouts 的 `'1'/'10'/'11'`。
   * 2. 宏**允许变体表达类型异构** —— `cvt`@3321146 只用首变体的 rep 决定宏 rep，
   *    其余变体各自保留（`e1(n.slice(1).map(u=>({...u,representationType:u.representationType||'Multi-line'})))`）。
   *    而 `checkResource` 的「仅 10/11 互补」规则会误报。
   * 3. 宏 content 是 `{graphs,wires,linkInfos,defs}`，不是 `{shapes}` / `{offset,pins}`。
   *
   * 硬约束（逐字取证）：
   * - `FHe`：symbol 图元的 `symbolInfo` 必须同时有库名/符号名/变体名，缺一即跳过 → `Kk` 丢行
   * - `nHe`：symbol 的 `position` 必须是可数值化的 [x,y]（mm）
   * - `nHe`：非 symbol 基元必须有 `svg`（EA 精简）或 `transform`（产品 px），否则 **throw**
   * - `sHe`：宏含盒子（DC/SC/PLCC/PAN）且无 DCP/PCP → **throw**
   * - `Kk`：只有 `Multi-line` 变体会产功能行
   */
  private checkMacros(
    list: Array<{
      refKey: string; name: string; category?: string; folderPath?: string[];
      variants?: Array<{ name?: string; representationType?: unknown; content?: string }>;
    }>,
    errors: string[],
    warnings: string[],
    materialRows: MaterialRows,
    artwork: Map<string, string | undefined>,
  ): void {
    const REP_OK = new Set(['Multi-line', 'Single-line', 'Overview', 'D2_layout']);
    const CAT_OK = new Set(['WINDOW_MACRO', 'SYMBOL_MACRO', 'PAGE_MACRO']);
    const BOX = new Set(['DC', 'SC', 'PLCC', 'PAN', 'DC2', 'PLCC3', 'SC2']);
    const DCP = new Set(['DCP', 'PCP']);
    const EA_WHITELIST = new Set([
      'line', 'rect', 'polyline', 'polygon', 'path', 'circle', 'arc',
      'pin', 'ellipse', 'text', 'basetext', 'dynamictext', 'picture', 'placeholder',
    ]);
    const seen = new Set<string>();

    for (const [i, m] of (list ?? []).entries()) {
      const at = `macros[${i}] ${m.name || m.refKey}`;
      if (!m.refKey) errors.push(`${at} 缺少 refKey`);
      else if (seen.has(m.refKey)) errors.push(`${at} refKey 重复: ${m.refKey}`);
      else seen.add(m.refKey);
      if (!m.name?.trim()) errors.push(`${at} 缺少 name（GHe 解析不到名称会 throw）`);
      if (!Array.isArray(m.folderPath)) errors.push(`${at} folderPath 必须是数组`);
      if (m.category != null && !CAT_OK.has(String(m.category))) {
        errors.push(`${at} category 非法: ${String(m.category)}`);
      }
      const tail = Number(String(m.refKey).split('::').at(-1));
      if (!Number.isFinite(tail) || tail <= 0) {
        errors.push(`${at} refKey 末段必须是正整数序号: ${m.refKey}`);
      }
      if (!m.variants?.length) {
        errors.push(`${at} 至少需要一个变体`);
        continue;
      }

      let multiLine = 0;
      let peMaterial: string | undefined
      for (const [vi, v] of m.variants.entries()) {
        const va = `${at}/${v.name ?? String.fromCharCode(65 + vi)}`;
        if (!v.name?.trim()) errors.push(`${va} 缺少变体名`);
        const rep = String(v.representationType ?? 'Multi-line');
        if (!REP_OK.has(rep)) errors.push(`${va} representationType 非法: ${rep}`);
        if (rep === 'Multi-line') multiLine++;
        if (!v.content) {
          errors.push(`${va} 缺少 content`);
          continue;
        }
        let c: Record<string, unknown>;
        try {
          c = JSON.parse(v.content);
        } catch (e) {
          errors.push(`${va} content JSON 解析失败: ${String(e)}`);
          continue;
        }
        if (!c || typeof c !== 'object' || Array.isArray(c)) {
          errors.push(`${va} content 必须是对象`);
          continue;
        }
        if (!Array.isArray(c.graphs)) {
          errors.push(`${va} content.graphs 必须是数组（nHe 会 throw）`);
          continue;
        }
        for (const k of ['wires', 'linkInfos', 'defs'] as const) {
          if (c[k] != null && !Array.isArray(c[k])) errors.push(`${va} content.${k} 必须是数组`);
        }

        const boxes: string[] = [];
        const dcps: string[] = [];
        const grouped = (c.extra as { edzGraphic?: { pinlessGroup?: string } })?.edzGraphic?.pinlessGroup !== undefined
        if (grouped) {
          this.checkProductShapes(c.graphs.filter(g => g?.type !== 'group'), va, errors)
          if ((c.wires as unknown[])?.length || (c.linkInfos as unknown[])?.length)
            errors.push(va + ' 无端子编组不应包含连接')
        }
        let symbolCount = 0;
        for (const [gi, g] of (c.graphs as Array<Record<string, unknown>>).entries()) {
          const ga = `${va} graphs[${gi}]`;
          if (!g || typeof g !== 'object') { errors.push(`${ga} 非法图元`); continue; }
          if (!g.id) errors.push(`${ga} 缺少 id`);
          const type = String(g.type ?? '').toLowerCase();
          if (!type) { errors.push(`${ga} 缺少 type`); continue; }

          if (type === 'symbol') {
            symbolCount++;
            const si = (g.symbolInfo ?? {}) as Record<string, unknown>;
            const lib = String(si.symbolLibraryName ?? '').trim();
            const sym = String(si.symbolName ?? '').trim();
            const varName = String(si.variant ?? si.variantName ?? '').trim();
            if (!lib || !sym || !varName) {
              errors.push(`${ga} symbolInfo 不完整（lib="${lib}" name="${sym}" variant="${varName}"），FHe 会跳过该图元导致功能行丢失`);
            }
            const pos = g.position;
            if (!Array.isArray(pos) || pos.length < 2
              || !Number.isFinite(Number(pos[0])) || !Number.isFinite(Number(pos[1]))) {
              errors.push(`${ga} symbol.position 须为可数值化的 [x,y]（mm）: ${JSON.stringify(pos)}`);
            }
            if (BOX.has(sym)) boxes.push(sym);
            if (DCP.has(sym)) dcps.push(sym);
            continue;
          }

          // 非 symbol 基元：EA svg 或 产品 transform，二者必居其一
          const hasSvg = typeof g.svg === 'string';
          const hasTransform = !!g.transform && typeof g.transform === 'object' && !Array.isArray(g.transform);
          const isText = type === 'text' || type === 'basetext' || type === 'dynamictext';
          if (!hasSvg && !hasTransform && !isText) {
            errors.push(`${ga} 既无 svg 也无 transform（type=${type}），nHe 会 throw「不是 EA 精简格式」`);
          }
          if (hasSvg) checkSvgAttributes(g.svg as string, ga, errors);
          if (hasSvg && !EA_WHITELIST.has(type)) {
            errors.push(`${ga} 不支持的 EA 基元类型: ${type}`);
          }
          // Identity-only groups have no coordinates of their own. Their
          // members and transform are checked by the EDZ placement validator.
          if (hasTransform && !hasSvg && !isText && !grouped &&
              !(type === 'group' && (c.extra as { edzGraphic?: { bindings?: unknown } })?.edzGraphic?.bindings)) {
            warnings.push(`${ga} 产品形态图元带 transform ⇒ 坐标按 px 原样透传（不换算），写 mm 会缩小 5 倍`);
          }
          if (type === 'dynamictext') {
            const code = Number((g.binding as Record<string, unknown> | undefined)?.code);
            if (![22001, 22002, 22003].includes(code)) {
              errors.push(`${ga} dynamicText.binding.code=${code} 不在宏白名单（22001/22002/22003），图元会被丢弃`);
            }
          }
        }
        if (Array.isArray(c.wires) && c.wires.length) checkWires(c.graphs, c.wires, va, errors);
        if (c.extra) checkPlcBindings(c.graphs, c.extra, va, errors)
        if (c.extra && !checkDrawingBindings(c.graphs as AdsMacroGraphJson[], c.extra, rep, v.name ?? '', artwork))
          errors.push(va + ' EDZ 视图的符号、来源对象或坐标与绑定不一致')
        const links = (c.extra as { peRowLinks?: unknown } | undefined)?.peRowLinks
        if (links !== undefined) {
          // Recheck the actual material and graph positions, including the
          // case where two otherwise valid PE row IDs have been exchanged.
          const key = Array.isArray(links) ? links[0]?.materialRefKey : undefined
          const material = materialRows.get(key)
          const pairs = material && pePairs(material.rows, c.graphs as AdsMacroGraphJson[])
          if (!Array.isArray(links) || links.length !== 2 || !pairs ||
              (peMaterial && peMaterial !== key) ||
              (material?.windowMacroRefKey && material.windowMacroRefKey !== m.refKey) ||
              !pairs.every(p => links.some(l => l?.graphId === p.graphId &&
                l.materialRefKey === key && l.featureRowId === p.featureRowId))) {
            errors.push(`${va} peRowLinks 与材料行或三相端子组不一致`)
          }
          peMaterial = key
        }
        if (boxes.includes('PLCC') || boxes.includes('DC')) checkBoxFrames(c.graphs, c.wires, va, errors)
        if (boxes.length && !dcps.length) {
          errors.push(`${va} 含盒子符号 ${boxes.join('/')} 但无 DCP/PCP，sHe 会 throw「宏盒子无连接点，无法定基准点」`);
        }
        if (rep === 'Multi-line' && !symbolCount) {
          warnings.push(`${va} Multi-line 变体无 symbol 图元，Kk 不会产出功能行`);
        }
      }
      if (!multiLine) {
        warnings.push(`${at} 无 Multi-line 变体，Kk 只认 Multi-line ⇒ 该宏不产功能行，材料 features 会被清空`);
      }
    }
  }

  /** shapes：EA 精简项与产品格式不可混用；精简项必须有 svg 且类型在白名单 */
  private checkShapes(raw: string, at: string, errors: string[]): void {
    let payload: { shapes?: unknown };
    try {
      payload = JSON.parse(raw);
    } catch (e) {
      errors.push(`${at} shapes JSON 解析失败: ${String(e)}`);
      return;
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      errors.push(`${at} shapes 必须是 { shapes: [...] } 对象`);
      return;
    }
    const list = payload.shapes;
    if (!Array.isArray(list)) {
      errors.push(`${at} shapes.shapes 必须是数组`);
      return;
    }
    if (!list.length) return;
    const ea = list.filter((s) => !!s && typeof s === 'object' && typeof (s as { svg?: unknown }).svg === 'string');
    if (ea.length !== 0 && ea.length !== list.length) {
      errors.push(`${at} shapes 混有 EA 精简格式与产品格式（EA ${ea.length}/${list.length}），导入会 throw`);
      return;
    }
    if (!ea.length) {
      // 纯产品形态：`iX` 原样透传，但落库 `nvt` 会严格 `sl(type)` + `fromJson`，
      // 缺字段直接 throw。故必须按各类 fromJson 契约校验。
      this.checkProductShapes(list as Array<Record<string, unknown>>, at, errors);
      return;
    }
    const WHITELIST = new Set([
      'line', 'rect', 'polyline', 'polygon', 'path', 'circle', 'arc',
      'pin', 'ellipse', 'text', 'basetext', 'dynamictext', 'picture', 'placeholder',
    ]);
    for (const [i, s] of (ea as Array<Record<string, unknown>>).entries()) {
      const svg = String(s.svg ?? '');
      checkSvgAttributes(svg, `${at} shapes[${i}]`, errors);
      const tag = /^<\s*([a-zA-Z][\w:-]*)/.exec(svg.trim())?.[1]?.toLowerCase().replace(/^svg:/, '');
      if (!tag) {
        errors.push(`${at} shapes[${i}] 无法解析 svg 根标签`);
        continue;
      }
      const declared = String(s.type ?? '').toLowerCase();
      const norm = declared === 'basetext' ? 'text'
        : declared === 'dynamictext' ? 'dynamictext'
        : (declared === 'image' || declared === 'picture' || tag === 'image') ? 'picture'
        : declared || tag;
      if (!WHITELIST.has(norm)) {
        errors.push(`${at} shapes[${i}] 不支持的 EA shape 类型: type=${declared} tag=${tag}`);
      }
      if (norm === 'pin') {
        const pid = Number(s.pinId ?? s.index);
        if (!Number.isFinite(pid) || pid <= 0) {
          errors.push(`${at} shapes[${i}] pin 缺少有效 pinId（须 Number >0）`);
        }
      }
    }
  }

  /**
   * 产品形态 shapes 校验（对齐落库 `nvt` → `sl(type)` + `fromJson`）。
   *
   * 取证契约：
   * - `sl(type)`：类型不在映射表内 → `nvt` throw「不支持的 shape 类型」
   * - 基类 `iu.fromJson`：读 `t.transform.rotate` 与 `t.macroInfo`
   *   ⇒ **transform 必须是对象**，否则 TypeError
   * - `pm`(line)：`startPoint`/`endPoint`/`attrs`
   * - `cd`(polyline)/`Bd`(polygon)：`points`（首项须存在）/`attrs`
   * - `rh`(circle)：`center`/`radius`/`attrs`
   * - `W0`(rect)：`position`/`size`/`attrs`
   * - `ma`(text)：`text`/`position`/`attrs`/`transform`；
   *   `autoWrap:false && isDxfText:true` 走 DOM 实测，否则 `sizeTo(...t.size)`
   *   ⇒ 非该组合时 `size` 必填
   *
   * 坐标与描边宽单位 **px**（产品形态不再经 `iX`/`Ode` 换算）。
   */
  private checkProductShapes(
    list: Array<Record<string, unknown>>,
    at: string,
    errors: string[],
  ): void {
    // `sl()` 支持的产品类型（取证 switch 分支 + KN 表）
    const TYPES = new Set([
      'line', 'rect', 'polyline', 'polygon', 'path', 'circle', 'arc', 'pin',
      'ellipse', 'text', 'dynamicText', 'picture', 'dxf',
      'colText', 'rowText', 'colGroup', 'rowGroup', 'combinedAttribute',
      'tableHeader', 'tableRow', 'tableFooter',
      'linemark', 'continuousmark', 'incrementmark', 'baselinemark', 'radiusmark',
      'crossArea', 'attrArea',
    ]);
    const pair = (v: unknown, label: string): boolean => {
      if (!Array.isArray(v) || v.length < 2) {
        errors.push(`${at} ${label} 须为 [x,y]`);
        return false;
      }
      if (!Number.isFinite(Number(v[0])) || !Number.isFinite(Number(v[1]))) {
        errors.push(`${at} ${label} 坐标非法: ${JSON.stringify(v)}`);
        return false;
      }
      return true;
    };
    for (const [i, s] of list.entries()) {
      const p = `${at} shapes[${i}]`;
      if (!s || typeof s !== 'object') {
        errors.push(`${p} 非法（须为对象）`);
        continue;
      }
      const type = String(s.type ?? '');
      if (!TYPES.has(type)) {
        errors.push(`${p} 不支持的 shape 类型: ${type}（nvt 会 throw）`);
        continue;
      }
      if (!s.transform || typeof s.transform !== 'object' || Array.isArray(s.transform)) {
        errors.push(`${p} 缺 transform 对象（iu.fromJson 读 transform.rotate 会 throw）`);
      }
      const isText = type === 'text' || type === 'dynamicText';
      if (!isText && (!s.attrs || typeof s.attrs !== 'object')) {
        errors.push(`${p} 缺 attrs 对象（fromJson 遍历 Object.keys(attrs) 会 throw）`);
      }
      switch (type) {
        case 'line':
          pair(s.startPoint, `${p}.startPoint`);
          pair(s.endPoint, `${p}.endPoint`);
          break;
        case 'polyline':
        case 'polygon': {
          const pts = s.points;
          if (!Array.isArray(pts) || pts.length < 2) {
            errors.push(`${p}.points 须为 ≥2 点数组`);
          } else {
            for (const q of pts) {
              // 支持 [[x,y],…] 与 [['M',x,y],…] 两种（cd/Bd.fromJson 逐字）
              if (Array.isArray(q) && typeof q[0] === 'number') pair(q, `${p}.points[]`);
              else if (!Array.isArray(q) || q.length < 3) errors.push(`${p}.points[] 非法: ${JSON.stringify(q)}`);
            }
          }
          break;
        }
        case 'circle':
          pair(s.center, `${p}.center`);
          if (!(Number(s.radius) > 0)) errors.push(`${p}.radius 须 >0`);
          break;
        case 'rect':
          pair(s.position, `${p}.position`);
          pair(s.size, `${p}.size`);
          break;
        case 'text':
        case 'dynamicText': {
          pair(s.position, `${p}.position`);
          if (!s.attrs || typeof s.attrs !== 'object') {
            errors.push(`${p} 缺 attrs 对象（ma.fromJson 遍历 attrs 会 throw）`);
          }
          const autoResize = s.autoWrap === false && s.isDxfText === true;
          if (!autoResize) pair(s.size, `${p}.size（非 autoWrap:false+isDxfText:true 时必填）`);
          break;
        }
      }
    }
  }

  /** content：必须是对象；offset/pins[].offset 须为 [x,y] 有限数 */
  private checkContent(raw: string, at: string, errors: string[]): void {
    let c: Record<string, unknown>;
    try {
      c = JSON.parse(raw);
    } catch (e) {
      errors.push(`${at} content JSON 解析失败: ${String(e)}`);
      return;
    }
    if (!c || typeof c !== 'object' || Array.isArray(c)) {
      errors.push(`${at} content 必须是对象`);
      return;
    }
    const pair = (v: unknown, label: string) => {
      if (!Array.isArray(v) || v.length < 2) {
        errors.push(`${at} ${label} 须为 [x,y]`);
        return;
      }
      if (!Number.isFinite(Number(v[0])) || !Number.isFinite(Number(v[1]))) {
        errors.push(`${at} ${label} 坐标非法: ${JSON.stringify(v)}`);
      }
    };
    if (typeof c.symbol === 'string') checkSvgAttributes(c.symbol, `${at} content.symbol`, errors);
    if (c.offset != null) pair(c.offset, 'content.offset');
    for (const key of ['pins', 'pinTexts'] as const) {
      const list = c[key];
      if (list == null) continue;
      if (!Array.isArray(list)) {
        errors.push(`${at} content.${key} 必须是数组`);
        continue;
      }
      const ids = key === 'pins' ? new Set(list.map(p => String(p?.id))) : null
      for (const [i, item] of (list as Array<Record<string, unknown>>).entries()) {
        if (item?.offset != null) pair(item.offset, `content.${key}[${i}].offset`);
        if (ids && item?.transfer != null) {
          const refs = item.transfer
          if (!Array.isArray(refs) || ids.size !== list.length || new Set(refs.map(String)).size !== refs.length ||
              refs.some(id => !/^[1-9]\d*$/.test(String(id)) || !ids.has(String(id)) || String(id) === String(item.id))) {
            errors.push(`${at} content.pins[${i}].transfer 引脚目标无效或重复`)
          }
        }
      }
    }
    if (c.symbol != null && typeof c.symbol !== 'string') {
      errors.push(`${at} content.symbol 必须是字符串`);
    }
  }
}

/**
 * 打包ADS包为.ads文件数据
 */
export function packAds(adsPackage: AdsPackage): Uint8Array {
  const packager = new AdsPackager();
  return packager.pack(adsPackage);
}

/**
 * 解包.ads文件数据
 */
export function unpackAds(compressedData: Uint8Array): AdsPackage {
  const packager = new AdsPackager();
  return packager.unpack(compressedData);
}

/**
 * 验证ADS包
 */
export function validateAds(adsPackage: AdsPackage): { valid: boolean; errors: string[]; warnings: string[] } {
  const packager = new AdsPackager();
  return packager.validate(adsPackage);
}
