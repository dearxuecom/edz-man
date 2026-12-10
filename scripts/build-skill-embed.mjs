// skill 真源 → exe 内嵌 + 分发薄壳。单一真源：apps/skills/edz-eleace/{SKILL.md,references/*}。
// 与 build-mapper-iife.mjs 同一套路：真源 → 产物 → sha256 → --check（CI/构建前置）。
//
// 用法: node scripts/build-skill-embed.mjs [--check]
//   产物 1: apps/cli/embed/skills/{SKILL,commands,workflows}.md + skills.sha256
//           （CLI include_str!；`edz skills get` 现吐，与 exe 同版本）
//   产物 2: apps/skills/dist/edz-eleace/SKILL.md
//           （**分发用薄壳**：frontmatter 抄真源 + 指向 `edz skills get` 的引导 + 内联硬规矩。
//             装进 ~/.workbuddy/skills/ 的就是这一份，正文不再随包走 → 杜绝版本漂移）
//
// 为什么薄壳里仍内联硬规矩：宿主可能先动手再读文档。安全底线（入库人工/凭据零经手/
// 写链前查先决/失败如实报/排障走 doctor）必须在发现阶段就在场，不能等 agent 去 get。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC_DIR = path.join(WS, 'apps/skills/edz-eleace')
const OUT_DIR = path.join(WS, 'apps/cli/embed/skills')
const HASH = path.join(OUT_DIR, 'skills.sha256')
const STUB_DIR = path.join(WS, 'apps/skills/dist/edz-eleace')
const STUB = path.join(STUB_DIR, 'SKILL.md')

// name（CLI 参数）→ 真源相对路径。加参考文档在此登记 + skills.rs 同步 include_str!。
const FILES = [
  { name: 'core', rel: 'SKILL.md', out: 'SKILL.md' },
  { name: 'commands', rel: 'references/commands.md', out: 'commands.md' },
  { name: 'workflows', rel: 'references/workflows.md', out: 'workflows.md' },
]

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex')

/**
 * 内嵌正文归一化（不改一个字，只做两件事）：
 * 1. CRLF → LF：Windows git autocrlf 会把真源检出成 CRLF，不归一化则 --check 天天误报漂移。
 * 2. 剥 frontmatter：那是**宿主发现用**元数据，薄壳已抄一份；agent 取正文不必再读 YAML。
 *    `^---\n` 锚定文件首，正文里的 markdown 水平线不受影响。
 */
function normalize(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^\n+/, '')
}

/** 从真源 SKILL.md 切出 frontmatter 原文与指定编号小节（薄壳复用，不手抄）。 */
function splitSkill(raw) {
  const s = raw.replace(/\r\n/g, '\n')
  const m = s.match(/^---\n([\s\S]*?)\n---\n/)
  const frontmatter = m ? m[0] : ''
  const body = m ? s.slice(m[0].length) : s
  const section = (heading) => {
    const i = body.indexOf(heading)
    if (i < 0) throw new Error(`真源缺小节：${heading}`)
    const rest = body.slice(i + heading.length)
    const j = rest.search(/\n## /)
    return (heading + (j < 0 ? rest : rest.slice(0, j))).trimEnd()
  }
  return { frontmatter, section }
}

const rawSkill = fs.readFileSync(path.join(SRC_DIR, 'SKILL.md'), 'utf8')
const { frontmatter, section } = splitSkill(rawSkill)
if (!frontmatter) {
  console.error('真源 SKILL.md 缺 frontmatter（name/description 触发词）')
  process.exit(1)
}

const items = FILES.map((f) => {
  const src = path.join(SRC_DIR, f.rel)
  if (!fs.existsSync(src)) {
    console.error(`缺真源：${src}`)
    process.exit(1)
  }
  const raw = fs.readFileSync(src)
  const content = normalize(raw.toString('utf8'))
  return { ...f, content, sha: sha256(content), sourceSha: sha256(raw) }
})

// 整包指纹：任一文件变 → bundle 变（edz info 回显，agent 可判指令是否更新过）
const bundle = sha256(items.map((i) => `${i.name}:${i.sha}`).join('\n'))
const meta =
  items.map((i) => `${i.sha}  ${i.out}`).join('\n') +
  `\nbundle: ${bundle}\n` +
  items.map((i) => `source-${i.name}: ${i.sourceSha}`).join('\n') +
  '\n'

// ---- 分发薄壳（派生产物，勿手改；改真源后重跑本脚本）----
const stub = `${frontmatter}
# edz-eleace：EDZ → ADS → eleace 私库

本文件是**发现用薄壳（discovery stub）**，不是使用手册。正文由 \`edz\` CLI 现吐，
永远与你装的 exe 同版本 —— 薄壳不随版本变，所以它只负责把你引到正确的入口。

## 先做这一步

\`\`\`bash
edz skills get core          # 工作流 / 错误处置表 / 先决条件链 / 安全模型（从这里开始）
edz skills list              # 本机 exe 内嵌的全部指令文档
edz skills get commands      # 命令面速查 + 退出码 + JSON 契约 + 错误码全表
edz skills get workflows     # 端到端场景示例
edz skills get core --raw    # 直出 markdown（给人看 / 存文件；缺省是 JSON 契约）
\`\`\`

- \`edz\` 不在 PATH：用 exe 绝对路径（Windows 例 \`D:\\tools\\edz\\edz.exe skills get core\`）。
  exe 来自分发包 \`edz-<version>-windows-x64.zip\`，解压即用，无需安装器/Node。
- 完全找不到 exe：先按 core 文档 §1 指引用户获取，**不要凭记忆猜命令面**。
- **MCP 宿主**：配 \`{ "mcpServers": { "edz": { "command": "<edz.exe 绝对路径>", "args": ["mcp"] } } }\`
  即得全部 tools（含 \`edz_skills\`，等价于上面的 skills get）。不支持 MCP 的宿主走本薄壳 + shell。

${section('## 0. 硬规矩（不可妥协）')}

> 以上底线在薄壳里内联，是因为宿主可能先动手再读文档。其余细节（人话→命令映射、
> exit code 处置、P1-P6 先决条件、MCP 工具面）一律以 \`edz skills get core\` 为准。

## 自检与排障

\`\`\`bash
edz info                     # 版本 / protocol / 内嵌 mapper sha / skill bundle 指纹
edz doctor --json            # 全链体检 D1-D10：「连不上 / 没反应」第一步
\`\`\`

## 安装本薄壳

\`\`\`bash
edz skills install                              # 装到 ~/.workbuddy/skills/edz-eleace/
edz skills install --dir <skills 目录> [--force]  # 自定义宿主目录；已存在需 --force
\`\`\`
`

if (process.argv.includes('--check')) {
  const missing = [HASH, STUB, ...items.map((i) => path.join(OUT_DIR, i.out))].filter((p) => !fs.existsSync(p))
  if (missing.length) {
    console.error('缺产物：先 node scripts/build-skill-embed.mjs\n  - ' + missing.join('\n  - '))
    process.exit(1)
  }
  const stale = items.filter((i) => sha256(fs.readFileSync(path.join(OUT_DIR, i.out))) !== i.sha)
  const recorded = fs.readFileSync(HASH, 'utf8')
  const stubOk = fs.readFileSync(STUB, 'utf8').replace(/\r\n/g, '\n') === stub
  const ok = stale.length === 0 && recorded.includes(`bundle: ${bundle}`) && stubOk
  const why = [
    stale.length ? `内嵌过期：${stale.map((i) => i.name).join(',')}` : '',
    recorded.includes(`bundle: ${bundle}`) ? '' : 'bundle 指纹不符',
    stubOk ? '' : '分发薄壳过期',
  ].filter(Boolean).join('；')
  console.log(ok ? `skill 内嵌 + 薄壳与真源同源 ✓（bundle ${bundle.slice(0, 12)}）` : `skill 产物过期 ✗ ${why} → 重建`)
  process.exit(ok ? 0 : 1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })
for (const i of items) {
  const p = path.join(OUT_DIR, i.out)
  fs.writeFileSync(p, i.content)
  console.log('wrote', path.relative(WS, p), Buffer.byteLength(i.content), 'bytes')
}
fs.writeFileSync(HASH, meta)
fs.mkdirSync(STUB_DIR, { recursive: true })
fs.writeFileSync(STUB, stub)
console.log('wrote', path.relative(WS, STUB), Buffer.byteLength(stub), 'bytes（分发薄壳）')
console.log('bundle', bundle.slice(0, 12), '→', path.relative(WS, HASH))
