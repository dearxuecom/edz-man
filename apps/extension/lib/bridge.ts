/**
 * M2 桥客户端（设计规格 §4）：扩展 service worker ↔ edz CLI（127.0.0.1 ws）。
 *
 * - 端口发现：默认 47632，失败按候选段 47632-47641 短探（500ms/端口），
 *   命中锁定存 chrome.storage.local；CLI 换端口自动跟上。
 * - 防假桥：ws 通不算数，必须 hello.ok（token 验过）才认。
 * - 四态：disconnected / handshaking / connected / stale（心跳 >60s）。
 * - 重连：指数退避 1s→30s；MV3 休眠由 background 的 chrome.alarms 唤醒。
 * - 配对：侧栏贴 6 位码 → hello.pairingCode → 收 paired.token 存 storage。
 */

export type BridgeState = 'disconnected' | 'handshaking' | 'connected' | 'stale';

export interface BridgeStatus {
  state: BridgeState;
  port: number | null;
  paired: boolean;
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
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
/** cmd 处理器：background 注入（importAds 等） */
let cmdHandler: ((cmd: string, args: unknown, id: string) => Promise<unknown>) | null = null;

export function onCommand(h: (cmd: string, args: unknown, id: string) => Promise<unknown>) {
  cmdHandler = h;
}

async function getStored(): Promise<{ token?: string; port?: number }> {
  const s = await chrome.storage.local.get(['bridgeToken', 'bridgePort']);
  return { token: s.bridgeToken as string | undefined, port: s.bridgePort as number | undefined };
}

async function setState(s: BridgeState, err: string | null = null) {
  state = s;
  lastError = err;
  const status: BridgeStatus = {
    state: s,
    port: lockedPort,
    paired: !!(await getStored()).token,
    lastError: err,
    since: Date.now(),
  };
  await chrome.storage.local.set({ bridgeStatus: status });
}

/** 单端口短探：ws 连 + hello（带 token 或配对码）→ hello.ok/paired 才算命中 */
function probePort(port: number, token?: string, pairingCode?: string): Promise<boolean> {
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
      const hello: Record<string, unknown> = { type: 'hello', role: 'extension', protocol: PROTOCOL, extVersion: chrome.runtime.getManifest().version };
      if (token) hello.token = token;
      if (pairingCode) hello.pairingCode = pairingCode;
      // capabilities 由 background 探测后补发（先连上，探测异步）
      sock.send(JSON.stringify(hello));
    };
    sock.onmessage = async (e) => {
      try {
        const v = JSON.parse(String(e.data));
        if (v.type === 'paired' && v.token) {
          await chrome.storage.local.set({ bridgeToken: v.token });
          return; // 等后续 hello.ok
        }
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
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void connect();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, 30_000);
}

/** 主连接流程：锁定端口优先 → 候选段扫描 */
export async function connect(pairingCode?: string): Promise<void> {
  if (ws && ws.readyState === WebSocket.OPEN) return;
  void setState('handshaking');
  const { token, port } = await getStored();
  const order: number[] = [];
  if (port) order.push(port);
  if (lockedPort && !order.includes(lockedPort)) order.push(lockedPort);
  for (let p = PORT_BASE; p < PORT_BASE + PORT_COUNT; p++) if (!order.includes(p)) order.push(p);

  for (const p of order) {
    // 已锁定端口给足超时（serve 可能在启动），扫描端口用短探
    const ok = await probePort(p, token, pairingCode);
    if (ok) return;
  }
  void setState('disconnected', '候选端口未发现 edz 桥');
  scheduleReconnect();
}

/** 侧栏「配对」按钮：贴码重连 */
export async function pair(code: string): Promise<boolean> {
  try { ws?.close(); } catch { /* noop */ }
  ws = null;
  await chrome.storage.local.remove('bridgeToken');
  await connect(code.trim().toUpperCase());
  return (await getStored()).token !== undefined;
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
