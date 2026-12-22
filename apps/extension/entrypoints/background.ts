/**
 * MV3 background：侧栏行为 + M2 桥客户端宿主。
 *
 * 桥（lib/bridge.ts）：ws 连本地 edz CLI，收 cmd → 执行 → 回 result。
 * 白名单 v1：getStatus / importAds（设计规格 §4.2）。
 * MV3 休眠：chrome.alarms 每 25s 唤醒 → 检查桥状态，断了重连。
 */
import { connect, retryNow, onCommand, emit, sendCapabilities, currentState, fetchPayload } from '../lib/bridge';
import { probeCapabilities } from '../lib/capabilities';
import { findEleaceTab, importAdsToEleace, takeConfirmObservation } from '../lib/ea-import';
import { probeLogin, readContext } from '../lib/ea-read';

export default defineBackground(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

  // ---- 命令处理（白名单） ----
  onCommand(async (cmd, args, _id) => {
    if (cmd === 'getStatus') {
      const tab = await findEleaceTab();
      const caps = tab?.id ? await probeCapabilities(tab.id) : null;
      const login = tab?.id ? await probeLogin(tab.id) : null;
      return {
        ext: { version: chrome.runtime.getManifest().version },
        designTab: tab ? { id: tab.id, url: tab.url, visible: true } : null,
        capabilities: caps,
        login,
      };
    }
    if (cmd === 'readContext') {
      // M4 只读白名单（L1，免确认）：key ∈ READ_CONTEXT_KEYS
      const a = args as { key?: string; body?: Record<string, unknown> };
      if (!a.key) throw new Error('readContext 需要 key');
      const tab = await findEleaceTab();
      if (!tab?.id) throw new Error('design.notOpen: 请打开 eleace.cn/design 页');
      const r = await readContext(tab.id, a.key, a.body);
      if (!r.ok) throw new Error(r.error ?? 'readContext 失败');
      return r.data;
    }
    if (cmd === 'importAds') {
      const a = args as { adsUrl?: string; adsJson?: string; source?: string };
      const tab = await findEleaceTab();
      if (!tab?.id) {
        emit('import.result', { ok: false, error: 'design.notOpen' });
        throw new Error('design.notOpen: 请先登录并打开 eleace.cn/design/ 设计页，再发送勾选部件');
      }
      let adsJson: string;
      if (a.adsUrl) {
        const r = await fetchPayload(a.adsUrl);
        if (!r.ok) throw new Error(`payload 下载失败: HTTP ${r.status}`);
        const buf = new Uint8Array(await r.arrayBuffer());
        // ads 是 gzip：页面 importAds 要 JSON 字符串 → 用 DecompressionStream 解
        const ds = new DecompressionStream('gzip');
        const stream = new Blob([buf]).stream().pipeThrough(ds);
        adsJson = await new Response(stream).text();
      } else if (a.adsJson) {
        adsJson = a.adsJson;
      } else {
        throw new Error('importAds 需要 adsUrl 或 adsJson');
      }
      if (a.source === 'desktop') {
        await chrome.tabs.update(tab.id, { active: true });
        await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
      }
      const res = await importAdsToEleace(tab.id, adsJson);
      if (res.ok) {
        emit('import.result', { ok: true, ...res.value });
        // M4：弹窗开成功 → 进入确认观察（alarms 周期 pollConfirm）
        if (res.value?.modalFound && tab.id) {
          pendingImport = { tabId: tab.id, materialCount: res.value.materialCount ?? 0 };
        }
        return res.value;
      }
      emit('import.result', { ok: false, error: res.error });
      throw new Error(res.error);
    }
    throw new Error(`cmd.notWhitelisted: ${cmd}`);
  });

  // ---- M4 import.confirmed 观察：有待确认导入时周期取走页面观察结果 ----
  let pendingImport: { tabId: number; materialCount: number } | null = null;
  async function pollConfirm() {
    if (!pendingImport || currentState() !== 'connected') return;
    const obs = await takeConfirmObservation(pendingImport.tabId);
    if (!obs) return;
    // 服务端入库成功（create-material code 200）→ 发 import.confirmed，结束观察
    const okReq = obs.requests.find((r) => (r as { code?: number }).code === 200) as
      | { data?: unknown } | undefined;
    if (obs.done && okReq) {
      emit('import.confirmed', {
        materialCount: pendingImport.materialCount,
        serverData: okReq.data ?? null,
        clickedAt: obs.clickedAt,
      });
      pendingImport = null;
      return;
    }
    // 用户点了确定但请求失败 → 如实上报失败事件（不重试）
    const failReq = obs.requests.find((r) => {
      const c = (r as { code?: number }).code;
      return c !== undefined && c !== 200;
    });
    if (failReq) {
      emit('import.confirmed', { ok: false, materialCount: pendingImport.materialCount, request: failReq });
      pendingImport = null;
      return;
    }
    // 用户主动点取消 → 如实上报取消（不重试）
    if (obs.cancelled) {
      emit('import.confirmed', { ok: false, reason: 'cancelled', materialCount: pendingImport.materialCount, cancelledAt: obs.cancelledAt });
      pendingImport = null;
      return;
    }
    // 弹窗消失且曾点确定但未观察到入库 → 用户确定后关闭/失败，结束观察
    if (!obs.modalPresent && obs.clicked) {
      emit('import.confirmed', { ok: false, reason: 'modalClosed', materialCount: pendingImport.materialCount });
      pendingImport = null;
    }
  }

  // ---- 桥连接 + 能力探测 ----
  async function ensureBridge() {
    if (currentState() !== 'connected') await connect();
    // 连上后补发 capabilities（有 design 页才探得到）
    if (currentState() === 'connected') {
      const tab = await findEleaceTab();
      if (tab?.id) {
        const caps = await probeCapabilities(tab.id);
        if (caps) sendCapabilities(caps);
      }
    }
    await pollConfirm();
  }
  void ensureBridge();

  // MV3 保活：alarms 周期唤醒（service worker 休眠后 ws 会断，唤醒即重连）
  chrome.alarms.create('bridge-keepalive', { periodInMinutes: 0.4 });
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === 'bridge-keepalive') void ensureBridge();
  });

  // 侧栏消息：手动重连 / 状态查询（零配对，无需贴码）
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'bridge-reconnect') {
      // 手动检测：取消退避立即扫一轮（connect 重入合并防并发）
      void retryNow().then(() => sendResponse({ state: currentState() }));
      return true;
    }
    if (msg?.type === 'bridge-status') {
      // 侧栏初始渲染主动问 SW（storage 可能滞后/被清）
      sendResponse({ state: currentState() });
      return false;
    }
    return false;
  });
});
