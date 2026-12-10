/**
 * M2 桥客户端（设计规格 §4）：扩展 service worker ↔ edz CLI（127.0.0.1 ws）。
 *
 * 零配对（傻瓜式）：启动/唤醒自动扫候选段 47632-47641，握手即连，用户不贴任何码。
 * - 端口发现：默认 47632，失败按候选段短探（500ms/端口），
 *   命中锁定存 chrome.storage.local；CLI 换端口自动跟上。
 * - 防假桥：ws 通不算数，必须 hello.ok（Origin+协议验过）才认。
 *   身份靠浏览器强制的 Origin 头（chrome-extension://），网页无法伪造。
 * - 四态：disconnected / handshaking / connected / stale（心跳 >60s）。
 * - 重连：指数退避 1s→30s；MV3 休眠由 background 的 chrome.alarms 唤醒。
 */

export type BridgeState = 'disconnected' | 'handshaking' | 'connected' | 'stale';

export interface BridgeStatus {
  state: BridgeState;
  port: number | null;
  lastError: string | null;
  since: number;
}

const PORT_BASE = 47632;
const PORT_COUNT = 10;
const PROTOCOL = 1;
const HEARTBEAT_MS = 25_000;
const STALE_MS = 60_000;
const PROBE_TIMEOUT_MS = 500;

let ws: WebSocket | null = null;
let state: BridgeState = 'disconnected';
let lockedPort: number | null = null;
let lastPong = 0;
let lastError: string | null = null;
let retryDelay = 1000;
let kicked = false; // 被新会话顶掉：不立即抢回（防双活 ping-pong），交给 alarms 周期决策
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
/** 重入守卫：connect() 扫描是异步的，期间再来 connect()（侧栏重连/alarms）必须合并，
 *  否则两个并发扫描各连一次 → 桥 kicked 顶掉第一个 → 旧 socket 的 onclose 覆盖新状态。 */
let connecting: Promise<void> | null = null;
/** cmd 处理器：background 注入（importAds 等） */
let cmdHandler: ((cmd: string, args: unknown, id: string) => Promise<unknown>) | null = null;

export function onCommand(h: (cmd: string, args: unknown, id: string) => Promise<unknown>) {
  cmdHandler = h;
}

async function getStoredPort(): Promise<number | undefined> {
  const s = await chrome.storage.local.get('bridgePort');
  return s.bridgePort as number | undefined;
}

async function setState(s: BridgeState, err: string | null = null) {
  state = s;
  lastError = err;
  const status: BridgeStatus = {
    state: s,
    port: lockedPort,
    lastError: err,
    since: Date.now(),
  };
  await chrome.storage.local.set({ bridgeStatus: status });
}

/** 单端口短探：ws 连 + hello（Origin 由浏览器自动带）→ hello.ok 才算命中 */
function probePort(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (ok: boolean, sock?: WebSocket) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (ok && sock) {
        adoptConnection(sock, port);
      } else {
        try { sock?.close(); } catch { /* noop */ }
      }
      resolve(ok);
    };
    const timer = setTimeout(() => done(false, sock), PROBE_TIMEOUT_MS);
    let sock: WebSocket;
    try {
      sock = new WebSocket(`ws://127.0.0.1:${port}`);
    } catch {
      done(false);
      return;
    }
    sock.onopen = () => {
      const hello = { type: 'hello', role: 'extension', protocol: PROTOCOL, extVersion: chrome.runtime.getManifest().version };
      sock.send(JSON.stringify(hello));
    };
    sock.onmessage = (e) => {
      try {
        const v = JSON.parse(String(e.data));
        if (v.type === 'hello.ok') {
          done(true, sock);
        } else if (v.type === 'error') {
          done(false, sock);
        }
      } catch { /* 非 JSON 忽略 */ }
    };
    sock.onerror = () => done(false, sock);
    sock.onclose = () => done(false, sock);
  });
}

function adoptConnection(sock: WebSocket, port: number) {
  ws = sock;
  kicked = false;
  lockedPort = port;
  lastPong = Date.now();
  retryDelay = 1000;
  void chrome.storage.local.set({ bridgePort: port });
  void setState('connected');

  sock.onmessage = async (e) => {
    let v: { type?: string; id?: string; cmd?: string; args?: unknown };
    try { v = JSON.parse(String(e.data)); } catch { return; }
    if (v.type === 'ping') {
      sock.send(JSON.stringify({ type: 'pong' }));
      lastPong = Date.now();
      if (state === 'stale') void setState('connected');
    } else if (v.type === 'pong') {
      lastPong = Date.now();
      if (state === 'stale') void setState('connected');
    } else if (v.type === 'kicked') {
      // 被新会话顶掉（reload/重连竞态）：本 socket 终局关闭，不立即抢回（防 ping-pong）
      // 只处理「仍是当前 socket」：旧 socket 的迟到 kicked 不得覆盖新会话状态
      if (ws !== sock) return;
      kicked = true;
      ws = null;
      void setState('disconnected', '被新连接替换');
      try { sock.close(); } catch { /* noop */ }
    } else if (v.type === 'cmd' && v.cmd && v.id && cmdHandler) {
      try {
        const data = await cmdHandler(v.cmd, v.args, v.id);
        sock.send(JSON.stringify({ type: 'result', id: v.id, ok: true, data }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        sock.send(JSON.stringify({ type: 'result', id: v.id, ok: false, error: { code: 'ext.execFailed', message: msg } }));
      }
    }
  };
  sock.onclose = () => {
    // 只处理「仍是当前 socket」：被顶替的旧 socket 关闭不得把新会话打回 disconnected
    if (ws !== sock) return;
    ws = null;
    void setState('disconnected', '连接关闭');
    scheduleReconnect();
  };
  sock.onerror = () => { /* onclose 会跟 */ };

  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (Date.now() - lastPong > STALE_MS) {
      void setState('stale', '心跳超时');
    }
    ws.send(JSON.stringify({ type: 'ping' }));
  }, HEARTBEAT_MS);
}

function scheduleReconnect() {
  if (kicked) return; // 被顶掉：让位给新会话，alarms 周期里再决策是否重连
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void connect();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, 30_000);
}

/** 主连接流程：锁定端口优先 → 候选段扫描（全自动，无需任何用户输入） */
export function connect(): Promise<void> {
  if (ws && ws.readyState === WebSocket.OPEN) {
    // 已连：刷新 storage（侧栏可能刚清过/初开，需同步当前态）
    void setState('connected');
    return Promise.resolve();
  }
  // 重入合并：扫描进行中再来 connect() 直接等同一个 promise，绝不并发开第二个扫描
  if (connecting) return connecting;
  connecting = doConnect().finally(() => { connecting = null; });
  return connecting;
}

async function doConnect(): Promise<void> {
  void setState('handshaking');
  const port = await getStoredPort();
  const order: number[] = [];
  if (port) order.push(port);
  if (lockedPort && !order.includes(lockedPort)) order.push(lockedPort);
  for (let p = PORT_BASE; p < PORT_BASE + PORT_COUNT; p++) if (!order.includes(p)) order.push(p);

  for (const p of order) {
    const ok = await probePort(p);
    if (ok) return;
  }
  void setState('disconnected', '候选端口未发现 edz 桥');
  scheduleReconnect();
}

/** 手动「重新检测」：取消排队中的退避重连、重置退避，立即扫一轮。
 *  与自动重连的区别：用户点了按钮 = 明确要现在试一次，不该再等 30s 退避。
 *  仍走 connect() 重入合并——检测进行中再点不会开第二个扫描。 */
export function retryNow(): Promise<void> {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  retryDelay = 1000;
  return connect();
}

export function disconnect() {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
  try { ws?.close(); } catch { /* noop */ }
  ws = null;
  void setState('disconnected');
}

/** 发送事件（import.result 等） */
export function emit(event: string, data: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'event', event, data }));
  }
}

/** 补发 capabilities（background 探测完成后） */
export function sendCapabilities(caps: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'capabilities', capabilities: caps }));
  }
}

export function currentState(): BridgeState {
  return state;
}