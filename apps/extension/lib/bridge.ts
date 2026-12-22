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
/** 锁定端口（上次连成功过）给足握手时间：桥要先 peek 首块 → ws 升级 → 等 hello → 回 hello.ok，
 *  机器繁忙/刚启动时 500ms 会不够。候选段仍用 500ms 保持整轮扫描够快。 */
const LOCKED_PROBE_TIMEOUT_MS = 2_000;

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

/** Only retrieve a one-shot ADS from the server that owns this connection. */
export function fetchPayload(url: string) {
  const parsed = new URL(url);
  if (state !== 'connected' || parsed.origin !== `http://127.0.0.1:` + lockedPort ||
      !/^\/payload\/[A-Z2-9]{32}$/.test(parsed.pathname) || parsed.search || parsed.hash) {
    throw new Error('无效的本地 ADS 地址，请重新连接转换助手');
  }
  return fetch(parsed, { redirect: 'error', credentials: 'omit', cache: 'no-store' });
}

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

/** 探测结果：必须区分「没人监听」和「桥明确拒绝了握手」——
 *  两者处置完全不同（后者是版本/协议问题，不是桥没起来），混为一谈会让人白等。 */
type ProbeResult =
  | { ok: true }
  | { ok: false; reason: 'timeout' | 'closed' | 'rejected'; code?: string };

/** 单端口短探：ws 连 + hello（Origin 由浏览器自动带）→ hello.ok 才算命中 */
function probePort(port: number, timeoutMs = PROBE_TIMEOUT_MS): Promise<ProbeResult> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (r: ProbeResult, sock?: WebSocket) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (r.ok && sock) {
        adoptConnection(sock, port);
      } else {
        try { sock?.close(); } catch { /* noop */ }
      }
      resolve(r);
    };
    const timer = setTimeout(() => done({ ok: false, reason: 'timeout' }, sock), timeoutMs);
    let sock: WebSocket;
    try {
      sock = new WebSocket(`ws://127.0.0.1:${port}`);
    } catch {
      done({ ok: false, reason: 'closed' });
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
          done({ ok: true }, sock);
        } else if (v.type === 'error') {
          // 桥活着但拒绝了：auth.failed / protocol.mismatch —— 必须如实记下原因
          done({ ok: false, reason: 'rejected', code: String(v.code ?? 'unknown') }, sock);
        }
      } catch { /* 非 JSON 忽略 */ }
    };
    sock.onerror = () => done({ ok: false, reason: 'closed' }, sock);
    sock.onclose = () => done({ ok: false, reason: 'closed' }, sock);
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
      // 僵尸 socket 必须**主动拆掉重连**。只标 stale 不会自愈：connect() 见 readyState===OPEN
      // 就早退，于是永远卡在 stale，只有重载扩展（清空模块状态）才能救——这正是
      // 「不重载就永远连不上」的根因。
      const dead = ws;
      ws = null;
      void setState('disconnected', '心跳超时，已断开重连');
      try { dead.close(); } catch { /* noop */ }
      scheduleReconnect();
      return;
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
    // 已连：先确认不是僵尸（心跳早于 STALE_MS）。僵尸 socket 的 readyState 仍是 OPEN，
    // 若在这里无条件早退，alarms/侧栏的每次重连都会被吞掉 → 永久卡死。
    if (Date.now() - lastPong <= STALE_MS) {
      void setState('connected');
      return Promise.resolve();
    }
    const dead = ws;
    ws = null;
    try { dead.close(); } catch { /* noop */ }
  }
  // 重入合并：扫描进行中再来 connect() 直接等同一个 promise，绝不并发开第二个扫描
  if (connecting) return connecting;
  connecting = doConnect().finally(() => { connecting = null; });
  return connecting;
}

async function doConnect(): Promise<void> {
  void setState('handshaking');
  const stored = await getStoredPort();
  const preferred = stored ?? lockedPort;
  const order: number[] = [];
  if (preferred) order.push(preferred);
  if (lockedPort && !order.includes(lockedPort)) order.push(lockedPort);
  for (let p = PORT_BASE; p < PORT_BASE + PORT_COUNT; p++) if (!order.includes(p)) order.push(p);

  let rejected: string | null = null;
  for (let i = 0; i < order.length; i++) {
    const p = order[i];
    const r = await probePort(p, i === 0 && preferred ? LOCKED_PROBE_TIMEOUT_MS : PROBE_TIMEOUT_MS);
    if (r.ok) return;
    if (r.reason === 'rejected') rejected = `${p}: ${r.code}`;
  }
  // 区分「没桥」与「桥拒绝」：后者是版本/协议不匹配，等再久也不会好，必须说清楚
  void setState(
    'disconnected',
    rejected
      ? `桥拒绝了握手（${rejected}）—— 扩展或 edz 版本过旧，重载扩展 / 更新 edz`
      : '候选端口未发现 edz 桥',
  );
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