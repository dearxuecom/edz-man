/**
 * M4 只读上下文（设计规格 §4.4 P4 / §5.2）：
 * - probeLogin：REST 探针 ram/api/user/query-login-info（api-map.md §1 实测契约）。
 *   判据顺序（api-map §1 教训）：localStorage.Authorization 是否存在 → 探针 code。
 *   10203003 不直接当登录失效（可能是参数形状问题），但本探针 body={} 是确证稳定形状。
 * - readContext：白名单只读 REST 端点转发（页面 MAIN world fetch，带页面自身 header）。
 *
 * 凭据零经手（F2）：JWT 只在页面 localStorage → 页面 fetch 自己带；
 * 扩展/CLI/agent 全程不接触 token 明文，只拿业务数据。
 *
 * MAIN world 函数必须完全自包含（executeScript 序列化注入）。
 */

/** 登录探针结果（不含任何凭据） */
export type LoginProbe = {
  ok: boolean;
  /** localStorage.Authorization 是否存在（独立事实，api-map §1 判据 1） */
  hasToken: boolean;
  organizationId?: number | string;
  userName?: string;
  name?: string;
  /** 失败时的机器码：eleace.loggedOut / eleace.probeFailed */
  code?: string;
  message?: string;
};

function mainWorldLoginProbe(): Promise<LoginProbe> {
  const hasToken = !!localStorage.getItem('Authorization');
  if (!hasToken) {
    return Promise.resolve({ ok: false, hasToken: false, code: 'eleace.loggedOut', message: 'localStorage 无 Authorization（未登录或会话已清）' });
  }
  return fetch('/ram/api/user/query-login-info', {
    method: 'POST',
    headers: {
      'x-requested-with': 'XMLHttpRequest',
      'Content-Type': 'application/json',
      Authorization: localStorage.getItem('Authorization') ?? '',
    },
    body: '{}',
  })
    .then((r) => r.json())
    .then((j: { code?: number; data?: { organizationId?: number | string; userName?: string; name?: string }; message?: string }) => {
      if (j.code === 200 && j.data) {
        return { ok: true, hasToken: true, organizationId: j.data.organizationId, userName: j.data.userName, name: j.data.name };
      }
      if (j.code === 10203001 || j.code === 10203003) {
        // 探针 body={} 是确证稳定形状 → 此码即会话问题
        return { ok: false, hasToken: true, code: 'eleace.loggedOut', message: `探针返回 ${j.code}（会话失效）` };
      }
      return { ok: false, hasToken: true, code: 'eleace.probeFailed', message: `探针返回 ${j.code}: ${j.message ?? ''}` };
    })
    .catch((e: unknown) => ({ ok: false, hasToken: true, code: 'eleace.probeFailed', message: String((e as Error)?.message ?? e) }));
}

/** readContext 白名单（api-map.md §2 确证只读端点；写端点永不进此表） */
const READ_ENDPOINTS: Record<string, { path: string; body?: Record<string, unknown> }> = {
  loginInfo: { path: '/ram/api/user/query-login-info', body: {} },
  organizations: { path: '/ram/api/organization/list-organization-by-user-id', body: {} },
  folderTree: { path: '/cad/api/folder/list-organization-folder-tree', body: {} },
  recentProjects: { path: '/cad/api/project/list-recently-used-project-by-page', body: {} },
  symbolLibraries: { path: '/cad/api/symbol/list-symbol-library-brief', body: {} },
  pageTypes: { path: '/cad/api/page/list-page-type-brief', body: {} },
  materials: { path: '/pdm/api/material/list-material-by-page', body: { pageIndex: 1, pageSize: 20 } },
};

export const READ_CONTEXT_KEYS = Object.keys(READ_ENDPOINTS);

/** 凭据字段名（小写匹配）：readContext 输出过桥前剔除，落实 F2 凭据零经手 */
const CREDENTIAL_KEYS = new Set(['token', 'authorization', 'accesstoken', 'refreshtoken', 'jwt', 'password', 'secret', 'sessiontoken']);
function stripCredentials(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stripCredentials);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (CREDENTIAL_KEYS.has(k.toLowerCase())) continue;
      out[k] = stripCredentials(val);
    }
    return out;
  }
  return v;
}

function mainWorldRead(path: string, body: string): Promise<{ ok: boolean; code?: number; data?: unknown; message?: string }> {
  const token = localStorage.getItem('Authorization');
  if (!token) return Promise.resolve({ ok: false, message: 'eleace.loggedOut' });
  return fetch(path, {
    method: 'POST',
    headers: {
      'x-requested-with': 'XMLHttpRequest',
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body,
  })
    .then((r) => r.json())
    .then((j: { code?: number; data?: unknown; message?: string }) =>
      j.code === 200 ? { ok: true, code: 200, data: j.data } : { ok: false, code: j.code, message: j.message },
    )
    .catch((e: unknown) => ({ ok: false, message: String((e as Error)?.message ?? e) }));
}

/** 对指定 tab 跑登录探针（只读 L1） */
export async function probeLogin(tabId: number): Promise<LoginProbe | null> {
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: mainWorldLoginProbe,
    });
    return (res?.result as LoginProbe | undefined) ?? null;
  } catch {
    return null;
  }
}

/** 白名单只读查询：key ∈ READ_CONTEXT_KEYS，可选 body 覆盖（仍只读端点） */
export async function readContext(
  tabId: number,
  key: string,
  bodyOverride?: Record<string, unknown>,
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const ep = READ_ENDPOINTS[key];
  if (!ep) return { ok: false, error: `readContext.unknownKey: ${key}（白名单: ${READ_CONTEXT_KEYS.join(', ')}）` };
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: mainWorldRead,
      args: [ep.path, JSON.stringify(bodyOverride ?? ep.body ?? {})],
    });
    const r = res?.result as { ok: boolean; data?: unknown; message?: string } | undefined;
    if (!r) return { ok: false, error: '页面无返回' };
    // 凭据零经手（F2）：query-login-info 等端点的 data 里可能夹带 token/Authorization 明文，
    // 过桥给 agent 前一律剔除（只留业务字段）。JWT 只在页面 localStorage，扩展/CLI/agent 不接触。
    return r.ok ? { ok: true, data: stripCredentials(r.data) } : { ok: false, error: r.message ?? '未知错误' };
  } catch (e) {
    return { ok: false, error: String((e as Error)?.message ?? e) };
  }
}
// Fixed, read-only target metadata request for the side panel only. No new
// bridge command or generic endpoint. The EDZ and project table stay local.
export async function readPlcDictionary(tabId: number): Promise<unknown> {
  const [res] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func: mainWorldRead,
    args: ['/cad/api/attribute/list-attribute-info', '{}'],
  });
  const reply = res?.result;
  if (!reply?.ok || !Array.isArray(reply.data)) throw new Error('无法读取属性字典，请检查 Eleace 设计页的登录状态。');
  return reply.data.map(({ code, name, sourceObjectName, categoryName, readOnly, isReadOnly, readonly }) =>
    ({ code, name, sourceObjectName, categoryName, readOnly, isReadOnly, readonly }));
}
