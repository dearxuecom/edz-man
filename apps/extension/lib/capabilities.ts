/**
 * AICmd 能力探测（设计规格 §4.5）：MAIN world 只读，绝不试发写命令。
 *
 * 三层：L-a 入口存在 / L-b 命令面（api-map 29 条名单探存在性）/ L-c 关键全局。
 * bundle 指纹：主 script src（index.<hash>.js）。
 */

/**
 * api-map.md 确证的命令名（快照 2026-12-05）。完整 29 条名单在 bundle `eG` 白名单里，
 * 文档未逐一列出 —— 不臆造。探测策略：
 * 1) 页面运行时可枚举内部命令表 → 枚举全量；
 * 2) 不可枚举 → 只探确证名单 + 入口存在性，命令面标记 partial。
 */
const AICMD_KNOWN = ['create', 'list', 'get', 'openMacro', 'importAds'];

const KEY_GLOBALS = [
  'showCurrentPage', 'showPageContent', 'showPageShapes', 'showSelected',
  'showAiFeed', 'showProjectExtensions', 'showSymbolContent',
  'collectAndSaveUsedParts', 'refreshFeatureTree',
];

export interface Capabilities {
  aicmd: boolean;
  commands: string[];      // 探测存在的命令
  missing: string[];       // 名单中缺失的
  globals: string[];       // 存在的关键全局
  bundle: string | null;   // 主 script 文件名（指纹）
  probedAt: string;
  /** true = 命令面仅确证名单（内部表不可枚举） */
  partial: boolean;
}

/** 在页面 MAIN world 执行（自包含，无外部引用） */
function mainWorldProbe(cmdNames: string[], globalNames: string[]) {
  const w = window as unknown as Record<string, unknown> & {
    AICmd?: { run?: unknown; [k: string]: unknown };
  };
  const aicmd = !!w.AICmd && typeof w.AICmd.run === 'function';
  const commands: string[] = [];
  const missing: string[] = [];
  if (aicmd) {
    // AICmd 内部命令表可枚举则枚举；否则按名单探（不执行）
    const ai = w.AICmd as Record<string, unknown>;
    const table = (ai.commands ?? ai._commands ?? ai.cmds) as Record<string, unknown> | undefined;
    if (table && typeof table === 'object') {
      // 全量枚举（真实命令面）
      for (const name of Object.keys(table)) commands.push(name);
      for (const name of cmdNames) if (!commands.includes(name)) missing.push(name);
    } else {
      // 无表可枚举：只确认入口，命令面标记为 unknown（CLI 侧按入口存在放行 importAds）
      for (const name of cmdNames) {
        if (typeof ai[name] === 'function') commands.push(name);
        else missing.push(name);
      }
    }
  }
  const globals = globalNames.filter((g) => typeof w[g] === 'function');
  let bundle: string | null = null;
  const scripts = Array.from(document.querySelectorAll('script[src]'));
  const main = scripts.find((s) => /index\.[0-9a-f]+\.js/.test((s as HTMLScriptElement).src));
  if (main) bundle = (main as HTMLScriptElement).src.split('/').pop() ?? null;
  return { aicmd, commands, missing, globals, bundle, partial: !(w.AICmd && ((w.AICmd as Record<string, unknown>).commands || (w.AICmd as Record<string, unknown>)._commands || (w.AICmd as Record<string, unknown>).cmds)) };
}

/** 对指定 tab 探测（只读，登录前后都可跑） */
export async function probeCapabilities(tabId: number): Promise<Capabilities | null> {
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: mainWorldProbe,
      args: [AICMD_KNOWN, KEY_GLOBALS],
    });
    const r = res?.result as Omit<Capabilities, 'probedAt'> | undefined;
    if (!r) return null;
    return { ...r, probedAt: new Date().toISOString() };
  } catch {
    return null;
  }
}
