/**
 * MV3 background：侧栏行为 + M2 桥客户端宿主。
 *
 * 桥（lib/bridge.ts）：ws 连本地 edz CLI，收 cmd → 执行 → 回 result。
 * 白名单 v1：getStatus / importAds（设计规格 §4.2）。
 * MV3 休眠：chrome.alarms 每 25s 唤醒 → 检查桥状态，断了重连。
 */
import { connect, onCommand, emit, sendCapabilities, pair, currentState } from '../lib/bridge';
import { probeCapabilities } from '../lib/capabilities';
import { findEleaceTab, importAdsToEleace } from '../lib/ea-import';

export default defineBackground(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

  // ---- 命令处理（白名单） ----
  onCommand(async (cmd, args, _id) => {
    if (cmd === 'getStatus') {
      const tab = await findEleaceTab();
      const caps = tab?.id ? await probeCapabilities(tab.id) : null;
      return {
        ext: { version: chrome.runtime.getManifest().version },
        designTab: tab ? { id: tab.id, url: tab.url, visible: true } : null,
        capabilities: caps,
      };
    }
    if (cmd === 'importAds') {
      const a = args as { adsUrl?: string; adsJson?: string };
      let adsJson: string;
      if (a.adsUrl) {
        const r = await fetch(a.adsUrl);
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
      const tab = await findEleaceTab();
      if (!tab?.id) {
        emit('import.result', { ok: false, error: 'design.notOpen' });
        throw new Error('design.notOpen: 请打开 eleace.cn/design 页');
      }
      const res = await importAdsToEleace(tab.id, adsJson);
      if (res.ok) {
        emit('import.result', { ok: true, ...res.value });
        return res.value;
      }
      emit('import.result', { ok: false, error: res.error });
      throw new Error(res.error);
    }
    throw new Error(`cmd.notWhitelisted: ${cmd}`);
  });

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
  }
  void ensureBridge();

  // MV3 保活：alarms 周期唤醒（service worker 休眠后 ws 会断，唤醒即重连）
  chrome.alarms.create('bridge-keepalive', { periodInMinutes: 0.4 });
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === 'bridge-keepalive') void ensureBridge();
  });

  // 侧栏消息：配对 / 状态查询 / 手动重连
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'bridge-pair') {
      void pair(String(msg.code)).then((ok) => sendResponse({ ok }));
      return true;
    }
    if (msg?.type === 'bridge-reconnect') {
      void connect().then(() => sendResponse({ state: currentState() }));
      return true;
    }
    return false;
  });
});
