// 大载荷桥往返测试（确定性，不依赖 eleace 登录）：
// cli 角色 putPayload 发 >16MiB base64 单帧 → 桥存储 → http /payload/<token> 取回 → 字节一致。
// 验证 ws_config() 256MiB 帧上限修复（默认 16MiB 会拒大帧）。用 Node 22 内置 WebSocket。
import { readFileSync } from 'node:fs';
const disc = JSON.parse(readFileSync(`${process.env.LOCALAPPDATA}/edz/bridge.json`, 'utf8'));
const port = disc.port;
console.log('bridge port:', port);

// 18MB 原始字节 → base64 ~24MB（> 默认 16MiB 帧上限，< 256MiB 新上限）
const N = 18 * 1024 * 1024;
const raw = Buffer.alloc(N);
for (let i = 0; i < N; i++) raw[i] = (i * 31 + 7) & 0xff;
const b64 = raw.toString('base64');
console.log('raw bytes:', N, 'base64 chars:', b64.length, '(~' + (b64.length / 1048576).toFixed(1) + 'MiB)');

const ws = new WebSocket(`ws://127.0.0.1:${port}`);
const id = 'BIGTEST1';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('PASS', n, x); } else { fail++; console.log('FAIL', n, x); } };
const timer = setTimeout(() => { console.log('FAIL 超时'); try { ws.close(); } catch {} process.exit(1); }, 60000);

ws.addEventListener('open', () => ws.send(JSON.stringify({ type: 'hello', role: 'cli', protocol: 1 })));
ws.addEventListener('message', async (ev) => {
  let v; try { v = JSON.parse(String(ev.data)); } catch { return; }
  if (v.type === 'hello.ok') {
    ws.send(JSON.stringify({ type: 'putPayload', id, dataB64: b64 }));
  } else if (v.type === 'payloadUrl' && v.id === id) {
    ok('putPayload 大帧被桥接受', !!v.url, v.url);
    try {
      const r = await fetch(v.url);
      ok('payload http 200', r.status === 200, `status=${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      ok('取回字节数一致', buf.length === N, `${buf.length} vs ${N}`);
      ok('取回字节内容一致', buf.equals(raw));
      const r2 = await fetch(v.url);
      ok('取后即焚（二次 404）', r2.status === 404, `status=${r2.status}`);
    } catch (e) { ok('payload 下载', false, e.message); }
    clearTimeout(timer);
    try { ws.close(); } catch {}
    console.log(`\n=== ${pass} pass / ${fail} fail ===`);
    process.exit(fail ? 1 : 0);
  } else if (v.type === 'result' && v.ok === false) {
    ok('putPayload', false, JSON.stringify(v.error));
    clearTimeout(timer); try { ws.close(); } catch {} process.exit(1);
  } else if (v.type === 'error') {
    ok('握手/协议', false, JSON.stringify(v));
    clearTimeout(timer); try { ws.close(); } catch {} process.exit(1);
  }
});
ws.addEventListener('error', (e) => { console.log('FAIL ws error', e.message ?? e); clearTimeout(timer); process.exit(1); });