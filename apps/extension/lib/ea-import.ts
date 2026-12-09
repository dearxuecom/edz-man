/**
 * eleace 私库导入桥（仿 eleace-ext/lib/ea-bridge.ts 的 MAIN-world 注入模式）。
 *
 * 取证（2026-12-09 线上 bundle index.467c482e.js）：
 *   AICmd.run('importAds', adsJson)
 *     → iWe: string 则 JSON.parse（失败 throw「[AICmd] importAds JSON 解析失败」）
 *     → Bde: 校验 format ∈ ['ea-part-ads','ea-part-adz']（Tde 深校验）
 *     → rWe: hi().openAdzImportModal(pkg) —— 打开私库导入弹窗
 *     → 返回 { materialCount, sourceFormat }
 *
 * 即：importAds 只把 ADS 装进导入弹窗，**最终入库仍由用户在弹窗里确认**，
 * 天然满足写操作逐次确认的约束。扩展不代替用户点确认。
 *
 * MAIN-world 函数会被 chrome.scripting.executeScript 序列化，
 * 必须完全自包含：不能 import、不能引用模块作用域变量。
 */

export type ImportValue = {
  materialCount?: number;
  sourceFormat?: string;
  /** 注入后 DOM 里是否真的出现了导入弹窗（.adz-import-modal） */
  modalFound?: boolean;
  /** 该标签页当时的 URL（诊断注入到了哪个页） */
  href?: string;
  /** 弹窗渲染诊断 */
  diag?: {
    modalInDom: boolean;
    wrapDisplay: string | null;
    rect: { w: number; h: number } | null;
    hasModalHost: boolean;
    hasCanvas: boolean;
  };
};
export type ImportResult = { ok: true; value: ImportValue | null } | { ok: false; error: string };

/** 在 eleace 页面 MAIN world 里执行 AICmd.run('importAds', adsJson)，并验证弹窗真的出现。 */
function mainWorldImportAds(adsJson: string): Promise<ImportResult> | ImportResult {
  const w = window as unknown as { AICmd?: { run?: (c: string, ...a: unknown[]) => unknown } };
  const ai = w.AICmd;
  if (!ai || typeof ai.run !== 'function') {
    return { ok: false, error: 'AICmd 未就绪 —— 请打开 eleace.cn/design 编辑器页并等加载完成' };
  }
  try {
    const out = ai.run('importAds', adsJson);
    return Promise.resolve(out).then(
      async (v) => {
        // 弹窗是 Vue 异步渲染 + ModalPortal teleport 到 body：轮询查 DOM，最长 6s
        let modal: Element | null = null;
        const t0 = Date.now();
        while (Date.now() - t0 < 6000) {
          modal = document.querySelector('.adz-import-modal');
          if (modal) break;
          await new Promise((r) => setTimeout(r, 400));
        }
        const wrap = modal?.closest('.ant-modal-wrap') as HTMLElement | null;
        const hiddenByStyle = !!wrap && getComputedStyle(wrap).display === 'none';
        const rect = modal?.getBoundingClientRect();
        const modalVisible = !!modal && !hiddenByStyle && (rect?.width ?? 0) > 0;
        return {
          ok: true as const,
          value: {
            ...((v ?? {}) as { materialCount?: number; sourceFormat?: string }),
            modalFound: modalVisible,
            href: location.href,
            diag: {
              modalInDom: !!modal,
              wrapDisplay: wrap ? getComputedStyle(wrap).display : null,
              rect: rect ? { w: Math.round(rect.width), h: Math.round(rect.height) } : null,
              hasModalHost: !!document.querySelector('.panel-ace-modal-host'),
              hasCanvas: !!document.querySelector('canvas'),
            },
          },
        };
      },
      (e: unknown) => ({ ok: false as const, error: String((e as Error)?.message ?? e) }),
    );
  } catch (e: unknown) {
    return { ok: false, error: String((e as Error)?.message ?? e) };
  }
}

const ELEACE_PATTERNS = ['https://*.eleace.cn/design/*', 'https://eleace.cn/design/*'];

/**
 * 选注入目标：所有 eleace design 标签里**真正在前台可见**的那个优先。
 * 教训（2026-12-09 实测）：用户开了两个 design 标签，旧逻辑按 active/lastAccessed
 * 选中了后台 hidden 的那个 —— 弹窗渲染了但用户看不见。visibilityState 才是真相。
 */
export async function findEleaceTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ url: ELEACE_PATTERNS });
  if (!tabs.length) return null;
  // 逐个问页面 visibilityState（只读探测，开销极小）
  const vis = await Promise.all(
    tabs.map(async (t) => {
      if (!t.id) return { t, visible: false };
      try {
        const [r] = await chrome.scripting.executeScript({
          target: { tabId: t.id },
          world: 'MAIN',
          func: () => document.visibilityState === 'visible',
        });
        return { t, visible: r?.result === true };
      } catch {
        return { t, visible: false };
      }
    }),
  );
  const visible = vis.filter((v) => v.visible).map((v) => v.t);
  if (visible.length) {
    return visible.find((t) => t.active) ?? visible[0];
  }
  // 全都 hidden（浏览器最小化等）：退回 active/最近访问
  const active = tabs.find((t) => t.active);
  if (active) return active;
  return tabs.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}

/**
 * 把 ADS JSON 送进 eleace 私库导入弹窗。
 * adsJson 传字符串（页面侧 iWe 会 JSON.parse），避免大对象跨 world 结构化克隆的开销。
 */
export async function importAdsToEleace(tabId: number, adsJson: string): Promise<ImportResult> {
  const [res] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func: mainWorldImportAds,
    args: [adsJson],
  });
  return (res?.result as ImportResult | undefined) ?? { ok: false, error: '页面无返回（可能已跳转/关闭）' };
}
