// CLI 审计日志冒烟（spec §6.4）。秒级，不需桥/浏览器/登录。
//
// 验什么：每条命令留痕（cmd/args 摘要/exit/error/durationMs/meta）、失败也留痕、
// 桥事件留痕函数面、**绝不落 ads 全文与凭据**、滚动上限、edz audit --tail、
// MCP edz_audit tool。全程 EDZ_AUDIT_DIR 隔离到仓内 .scratch/，不碰真日志。
//
// 用法（仓库根）：node scripts/e2e/audit-smoke.mjs
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { WS, SCRATCH, CLI, SAMPLE_ABB, scorer } from './lib/bridge-env.mjs';

const pExecFile = promisify(execFile);
const t = scorer();
const DIR = path.join(SCRATCH, 'audit-smoke');

async function cli(args, env = {}) {
  try {
    const { stdout } = await pExecFile(CLI, args, {
      env: { ...process.env, EDZ_AUDIT_DIR: DIR, ...env },
      maxBuffer: 64 << 20,
    });
    return JSON.parse(stdout);
  } catch (e) {
    if (e.stdout) { try { return JSON.parse(e.stdout); } catch {} }
    return { ok: false, error: { message: e.message } };
  }
}

const readLog = () =>
  readFileSync(path.join(DIR, 'audit.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));

try {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  if (!existsSync(CLI)) { console.error('前置缺失：先 cargo build -p edz-cli'); process.exit(2); }

  // ---- 1. 成功命令留痕 ----
  const info = await cli(['info']);
  t.ok('info 成功', info.ok === true);
  t.ok('info 回显 audit.log 路径', typeof info.data.audit?.log === 'string' && info.data.audit.log.includes('audit.log'));
  let log = readLog();
  t.ok('info 已留痕', log.length === 1 && log[0].cmd === 'info' && log[0].kind === 'cmd');
  t.ok('留痕含时间/exit/耗时', /^\d{4}-\d{2}-\d{2}T.*Z$/.test(log[0].time) && log[0].exit === 0 && typeof log[0].durationMs === 'number');

  // ---- 2. probe 留痕带关键元数据（parts/expandedBytes）----
  const probe = await cli(['probe', SAMPLE_ABB]);
  t.ok('probe 成功', probe.ok === true);
  log = readLog();
  const pe = log.find((e) => e.cmd === 'probe');
  t.ok('probe 留痕含元数据', pe && pe.meta.parts >= 1 && pe.meta.expandedbytes > 0);
  t.ok('args 只留文件名', pe.args.every((a) => !a.includes(':\\') && !a.includes('/')), JSON.stringify(pe.args));

  // ---- 3. 失败命令也留痕（error.code + exit）----
  const bad = await cli(['validate', path.join(DIR, 'no-such.ads')]);
  t.ok('失败命令 exit 非 0', bad.ok === false);
  log = readLog();
  const fe = log.find((e) => e.cmd === 'validate');
  t.ok('失败留痕含 error.code 与 exit', fe && fe.exit === 1 && fe.error === 'input.unreadable', JSON.stringify(fe?.error));

  // ---- 4. 绝不落 ads 全文与凭据 ----
  // 造一个真 .ads（CLI convert，约 40s）→ validate 成功留痕 → 全文搜日志
  const adsPath = path.join(DIR, 'sample.ads');
  const conv = await cli(['convert', SAMPLE_ABB, '-o', adsPath]);
  t.ok('convert 成功产 .ads', conv.ok === true && existsSync(adsPath));
  await cli(['validate', adsPath]);
  const raw = readFileSync(path.join(DIR, 'audit.log'), 'utf8');
  const adsText = JSON.parse((await import('node:zlib')).gunzipSync(readFileSync(adsPath)).toString());
  // ads 全文的特征串（材料名/资源内容）绝不出现在日志
  const marker = adsText.materials?.[0]?.name ?? 'Arc fault detection';
  t.ok('日志无 ads 全文特征', !raw.includes(marker.slice(0, 40)), marker.slice(0, 40));
  t.ok('日志无凭据键', !/"(token|authorization|accesstoken|refreshtoken|jwt|password|secret|sessiontoken)"\s*:/i.test(raw));
  t.ok('convert 留痕只有小元数据', (() => {
    const ce = readLog().find((e) => e.cmd === 'convert');
    return ce && ce.meta.adsbytes > 0 && ce.meta.materials >= 1 && JSON.stringify(ce).length < 2000;
  })());

  // ---- 5. edz audit --tail ----
  const audit = await cli(['audit', '--tail', '3']);
  t.ok('audit --tail 3 返回 3 条', audit.ok === true && audit.data.count === 3 && audit.data.entries.length === 3);
  const badTail = await cli(['audit', '--tail', 'abc']);
  t.ok('audit --tail 非法值报用法错', badTail.ok === false && badTail.error.code === 'usage.missingValue');

  // ---- 6. 滚动上限（EDZ_AUDIT_MAX_BYTES 调小逼滚动）----
  for (let i = 0; i < 15; i++) await cli(['info'], { EDZ_AUDIT_MAX_BYTES: '800' });
  t.ok('超限滚动出 audit.log.1', existsSync(path.join(DIR, 'audit.log.1')));
  const cur = readFileSync(path.join(DIR, 'audit.log'), 'utf8');
  t.ok('当前文件不超上限太多', cur.length < 2400, `${cur.length} bytes`);
  // 跨代合并：tail 条数 = .1 行数 + 当前行数（滚动只留一代，两代都要能读）
  const oldLines = readFileSync(path.join(DIR, 'audit.log.1'), 'utf8').trim().split('\n').length;
  const curLines = cur.trim().split('\n').length;
  const tailAll = await cli(['audit', '--tail', '1000'], { EDZ_AUDIT_MAX_BYTES: '800' });
  t.ok('tail 跨滚动代合并可读', tailAll.data.count === oldLines + curLines && tailAll.data.count > curLines,
    `${tailAll.data.count} = ${oldLines}(旧代) + ${curLines}(当前)`);

  // ---- 7. MCP edz_audit tool ----
  const { spawn } = await import('node:child_process');
  const mcp = spawn(CLI, ['mcp'], { env: { ...process.env, EDZ_AUDIT_DIR: DIR } });
  let buf = '';
  const responses = [];
  mcp.stdout.on('data', (d) => {
    buf += d.toString();
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx); buf = buf.slice(idx + 1);
      if (line.trim()) { try { responses.push(JSON.parse(line)); } catch {} }
    }
  });
  const send = (o) => mcp.stdin.write(JSON.stringify(o) + '\n');
  const wait = async (id, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const r = responses.find((x) => x.id === id);
      if (r) return r;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`MCP 响应超时 id=${id}`);
  };
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  await wait(1);
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const tools = (await wait(2)).result.tools;
  t.ok('MCP tools 11 个含 edz_audit', tools.length === 11 && tools.some((x) => x.name === 'edz_audit'), `${tools.length} 个`);
  send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'edz_audit', arguments: { tail: 2 } } });
  const call = await wait(3);
  const payload = JSON.parse(call.result.content[0].text);
  t.ok('edz_audit 调用返回留痕', payload.ok === true && payload.data.count === 2);
  mcp.kill();

  t.done();
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
