// edz mcp 冒烟（M3）：JSON-RPC over stdio 协议面 + 本地 tools。不依赖桥/浏览器。
// 用法（仓库根）：node scripts/e2e/mcp-smoke.mjs [已转好的.ads]
//   省略 ads 时自动用 CLI 转一个 ABB 样本到 .scratch/（约 40s）。
// 前置：cargo build -p edz-cli；样本在 crates/samples/。
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { WS, SCRATCH, CLI, SAMPLE_ABB, preflight, scorer } from './lib/bridge-env.mjs';

preflight();
const t = scorer();
const EDZ = process.env.EDZ_E2E_SAMPLE || SAMPLE_ABB;
let ADS = process.argv[2];
if (!ADS) {
  mkdirSync(SCRATCH, { recursive: true });
  ADS = path.join(SCRATCH, 'mcp-smoke-abb.ads');
  if (!existsSync(ADS)) {
    console.log('转 ABB 样本供 validate 断言（约 40s）…');
    execFileSync(CLI, ['convert', EDZ, '-o', ADS], { stdio: 'inherit' });
  }
}

const proc = spawn(CLI, ['mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
let buf = '';
const pending = new Map();
let seq = 0;
proc.stdout.on('data', (d) => {
  buf += d.toString();
  let idx;
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    try {
      const m = JSON.parse(line);
      if (m.id && pending.has(m.id)) { const { res } = pending.get(m.id); pending.delete(m.id); res(m); }
    } catch {}
  }
});
const rpc = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, { res });
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  setTimeout(() => { if (pending.has(id)) { pending.delete(id); rej(new Error('timeout ' + method)); } }, 60000);
});

const init = await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'smoke', version: '0' } });
t.ok('initialize', init.result?.protocolVersion === '2024-11-05', `server=${init.result?.serverInfo?.name}`);
t.ok('initialize.instructions 含安全提醒', /人工|入库/.test(init.result?.instructions ?? ''));
proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

const list = await rpc('tools/list');
const names = (list.result?.tools ?? []).map((x) => x.name);
t.ok('tools/list 11 个', names.length === 11, names.join(','));
t.ok('含 edz_import/edz_read_context/edz_skills/edz_audit', names.includes('edz_import') && names.includes('edz_read_context') && names.includes('edz_skills') && names.includes('edz_audit'));

const ping = await rpc('ping');
t.ok('ping', ping.result && !ping.error);

const info = await rpc('tools/call', { name: 'edz_info', arguments: {} });
const infoText = info.result?.content?.[0]?.text ?? '';
t.ok('edz_info ok', info.result?.isError !== true && /version|protocol/.test(infoText), infoText.slice(0, 80));

const probe = await rpc('tools/call', { name: 'edz_probe', arguments: { file: EDZ } });
const probeText = probe.result?.content?.[0]?.text ?? '';
t.ok('edz_probe ok', probe.result?.isError !== true && /parts|ok/.test(probeText), probeText.slice(0, 80));

const val = await rpc('tools/call', { name: 'edz_validate', arguments: { file: ADS } });
const valText = val.result?.content?.[0]?.text ?? '';
t.ok('edz_validate valid', val.result?.isError !== true && /"valid":true/.test(valText), valText.slice(0, 80));

const unk = await rpc('no/such/method');
t.ok('未知 method -32601', unk.error?.code === -32601);

const unkTool = await rpc('tools/call', { name: 'edz_nope', arguments: {} });
t.ok('未知 tool isError', unkTool.result?.isError === true || unkTool.error != null);

proc.kill();
t.done();
