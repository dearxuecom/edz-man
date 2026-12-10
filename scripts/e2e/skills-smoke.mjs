// skill 薄壳化冒烟：内嵌正文与真源同源 + skills 命令面 + install 安全边界 + MCP edz_skills。
// 不依赖桥/浏览器/样本（秒级）。用法（仓库根）：node scripts/e2e/skills-smoke.mjs
// 前置：cargo build -p edz-cli；node scripts/build-skill-embed.mjs
// 临时产物只进仓内 .scratch/skills-smoke/，收尾真删（根 AGENTS.md 铁律）。
import { existsSync, readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { WS, SCRATCH, CLI, preflight, scorer, cli } from './lib/bridge-env.mjs';

preflight();
const t = scorer();
const TMP = path.join(SCRATCH, 'skills-smoke');
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

const norm = (s) => s.replace(/\r\n/g, '\n');
const stripFm = (s) => norm(s).replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n+/, '');
const SRC = path.join(WS, 'apps/skills/edz-eleace');
const STUB = path.join(WS, 'apps/skills/dist/edz-eleace/SKILL.md');

try {
  // --- 1. 同源：exe 吐的正文必须与真源逐字一致（薄壳化的全部意义） ---
  const list = await cli('skills', 'list');
  const names = (list.data?.docs ?? []).map((d) => d.name);
  t.ok('skills list ok', list.ok === true && names.join() === 'core,commands,workflows', names.join());
  t.ok('list 带 bundle 指纹', /^[0-9a-f]{64}$/.test(list.data?.bundle ?? ''), (list.data?.bundle ?? '').slice(0, 12));

  const pairs = [
    ['core', path.join(SRC, 'SKILL.md')],
    ['commands', path.join(SRC, 'references/commands.md')],
    ['workflows', path.join(SRC, 'references/workflows.md')],
  ];
  for (const [name, src] of pairs) {
    const got = await cli('skills', 'get', name);
    const want = stripFm(readFileSync(src, 'utf8'));
    t.ok(`get ${name} 与真源逐字同源`, got.ok === true && got.data?.content === want, `${got.data?.bytes ?? 0}B`);
  }

  const full = await cli('skills', 'get', 'core', '--full');
  const cmds = await cli('skills', 'get', 'commands');
  t.ok('--full 含其余文档', full.data?.content?.includes(cmds.data?.content) === true, `${full.data?.bytes}B`);

  // --raw 是唯一非 JSON 出口（人读 markdown）
  const raw = execFileSync(CLI, ['skills', 'get', 'core', '--raw'], { encoding: 'utf8', maxBuffer: 8 << 20 });
  t.ok('--raw 直出 markdown', norm(raw).trim() === stripFm(readFileSync(pairs[0][1], 'utf8')).trim());

  const bad = await cli('skills', 'get', 'nope');
  t.ok('未知文档 exit2 + skills.unknownName', bad.ok === false && bad.error?.code === 'skills.unknownName');

  // --- 2. 分发薄壳：frontmatter 抄真源 + 指向 CLI + 内联硬规矩 ---
  t.ok('薄壳存在', existsSync(STUB));
  const stub = norm(readFileSync(STUB, 'utf8'));
  const srcFm = norm(readFileSync(pairs[0][1], 'utf8')).match(/^---\n[\s\S]*?\n---\n/)?.[0] ?? '';
  t.ok('薄壳 frontmatter 与真源一致', stub.startsWith(srcFm) && srcFm.includes('name: edz-eleace'));
  t.ok('薄壳指向 skills get core', stub.includes('edz skills get core'));
  t.ok('薄壳内联硬规矩', stub.includes('入库确认永远人工') && stub.includes('凭据零经手') && stub.includes('edz doctor --json'));
  t.ok('薄壳不含完整命令面（正文归 exe）', !stub.includes('## 3. 错误处置表') && !stub.includes('## 4. 先决条件链'));

  // --- 3. install：幂等 / 不静默覆盖用户改动 / --force 显式覆盖 / 不删东西 ---
  const dir = path.join(TMP, 'skills-root');
  const a = await cli('skills', 'install', '--dir', dir);
  const target = path.join(dir, 'edz-eleace', 'SKILL.md');
  t.ok('install 写入薄壳', a.ok === true && a.data?.installed === true && norm(readFileSync(target, 'utf8')) === stub);
  const b = await cli('skills', 'install', '--dir', dir);
  t.ok('重复 install 幂等', b.ok === true && b.data?.installed === false);

  const sentinel = path.join(dir, 'edz-eleace', '用户自己的笔记.md');
  writeFileSync(sentinel, '别删我');
  writeFileSync(target, stub + '\n用户自己加的一行\n');
  const c = await cli('skills', 'install', '--dir', dir);
  t.ok('内容不同则拒覆盖', c.ok === false && c.error?.code === 'skills.installFailed' && /--force/.test(c.error?.message ?? ''));
  t.ok('拒覆盖时不动用户文件', readFileSync(sentinel, 'utf8') === '别删我' && readFileSync(target, 'utf8').includes('用户自己加的一行'));
  const d = await cli('skills', 'install', '--dir', dir, '--force');
  t.ok('--force 覆盖成功', d.ok === true && d.data?.overwritten === true && norm(readFileSync(target, 'utf8')) === stub);
  t.ok('覆盖也不删同目录其他文件', existsSync(sentinel));

  // --- 4. info 回显 skill bundle（与 list 一致，agent 可判漂移） ---
  const info = await cli('info');
  t.ok('info.skills 与 list 同指纹', info.data?.skills?.bundle === list.data?.bundle && info.data?.commands?.includes('skills'));

  // --- 5. MCP edz_skills（宿主首选入口） ---
  const mcpOut = execFileSync(CLI, ['mcp'], {
    input: [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'smoke', version: '0' } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'edz_skills', arguments: { name: 'core' } } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'edz_skills', arguments: {} } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n',
    encoding: 'utf8',
    maxBuffer: 32 << 20,
    timeout: 60000,
  });
  const msgs = mcpOut.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const byId = (id) => msgs.find((m) => m.id === id);
  const tools = (byId(2)?.result?.tools ?? []).map((x) => x.name);
  t.ok('MCP tools/list 11 个含 edz_skills', tools.length === 11 && tools.includes('edz_skills'), tools.join(','));
  const skillText = byId(3)?.result?.content?.[0]?.text ?? '';
  t.ok('MCP edz_skills(core) 返回同源正文', byId(3)?.result?.isError !== true && JSON.parse(skillText).data?.content === stripFm(readFileSync(pairs[0][1], 'utf8')));
  t.ok('MCP edz_skills 省略 name → 清单', JSON.parse(byId(4)?.result?.content?.[0]?.text ?? '{}').data?.docs?.length === 3);
  t.ok('MCP instructions 引导先读 core', /edz_skills/.test(byId(1)?.result?.instructions ?? ''));
} finally {
  rmSync(TMP, { recursive: true, force: true });
}
t.done();
