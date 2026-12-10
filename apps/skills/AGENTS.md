# AGENTS.md — apps/skills（desktop agent 技能包）

给 desktop agent（WorkBuddy 等）用的**自然语言 → edz CLI** 技能。不是代码模块，是 prompt + 参考文档。
当前唯一技能：`edz-eleace/`（EDZ→ADS 转换 + eleace 私库导入）。

## 薄壳化（2026-12-10 用户裁决：「走双轨，先动手把 skill 薄壳化」）

**真源在本目录，正文由 exe 现吐，分发出去的只是薄壳。**

```
apps/skills/edz-eleace/**            ← 唯一真源（人手改这里）
   │ node scripts/build-skill-embed.mjs
   ├─→ apps/cli/embed/skills/*.md    ← include_str! 进 exe；`edz skills get` 现吐
   └─→ apps/skills/dist/edz-eleace/SKILL.md  ← 分发薄壳（装进宿主的就是这份）
```

- **为什么**：以前 skill 文本与 exe 分头分发，改了命令面忘同步 → agent 照旧文档发旧命令。
  现在正文跟着 exe 走，**版本永不漂移**；薄壳只负责「把 agent 引到 `edz skills get core`」。
- **薄壳里仍内联 §0 硬规矩**（入库人工/凭据零经手/写链前查先决/失败如实报/排障走 doctor）：
  宿主可能先动手再读文档，安全底线必须在发现阶段就在场，不能等 agent 去 get。
- **薄壳 frontmatter 抄真源**（触发词是宿主发现技能的唯一依据，不能丢）。
- `dist/` 与 `embed/skills/` 都是**派生产物，勿手改**；改真源后重跑同步脚本。

## 文件

| 文件 | 职责 |
|---|---|
| `edz-eleace/SKILL.md` | **真源**技能主体：触发词、硬规矩、人话→命令工作流、错误处置表、先决条件链 P1-P6、安全模型、MCP 接入 |
| `edz-eleace/references/commands.md` | **真源**命令面速查 + 退出码 + JSON 契约 + 错误码处置 |
| `edz-eleace/references/workflows.md` | **真源** 7 个端到端场景（小文件/大文件/转换并导入/只读查询/断连自愈/校验产物/MCP 宿主） |
| `dist/edz-eleace/SKILL.md` | **派生产物勿手改**：分发薄壳（frontmatter + 指向 CLI + 内联硬规矩），`edz skills install` 装的就是它 |

## 设计契约

本 skill 是 `docs/spec/agent-bridge-specification.md` §5 的实现。改命令面/错误码/先决条件 → **两处手写 + 一步派生**：
1. `apps/cli`（实现）
2. `apps/skills/edz-eleace/SKILL.md` + `references/*`（agent 指令**真源**）
3. `docs/spec/agent-bridge-specification.md`（契约）
4. **跑 `node scripts/build-skill-embed.mjs`**（内嵌正文 + 分发薄壳自动派生，**不再手抄第三份**）
   → `--check` 验同源；`cargo build -p edz-cli` 后 `node scripts/e2e/skills-smoke.mjs` 验 exe 吐的与真源逐字一致。

⚠️ 只改真源不跑同步脚本 = exe 还吐旧正文；只重编不跑同步脚本 = 内嵌仍是旧快照。**两步都要做。**

## 硬规矩（与 CLI/扩展一致，不可妥协）

1. **入库确认永远人工**：import 只开弹窗（L2），「确定」用户自己点，agent 绝不代点/模拟点击/绕过弹窗调写接口。
2. **凭据零经手**：不碰 eleace cookie/密码/JWT；未登录只提醒，绝不代登录。
3. **写链前查先决**：导入前必 `edz bridge status`，不满足先补救再发令。
4. **失败如实报**：不静默重试写操作；校验不过展示诊断让用户裁决。
5. **排障走 doctor**：「连不上/没反应」→ 第一步 `edz doctor --json`，按 checks 汇报。**不用 CDP 探查用户浏览器**（用户 Chrome CDP 当前不可用，见 apps/extension/AGENTS.md）。
6. **零配对**：扩展自动扫端口连上即用，用户不贴任何码（Origin 校验防伪桥）。

## 安装 / 分发

- **首选 `edz skills install`**：exe 自带薄壳，不依赖仓库、不依赖网络，解压 exe 即可装。
  缺省装到 `%USERPROFILE%\.workbuddy\skills\edz-eleace\`（unix `$HOME/.workbuddy/skills/`）；
  `--dir <skills 根目录>` 指定别的宿主；已存在且内容不同 → 需 `--force`（**只写一个文件，绝不删任何东西**）。
- 手工拷也行：把 `dist/edz-eleace/`（**不是真源目录**）拷进宿主 skills 目录。
- MCP 宿主首选：配 `{ "mcpServers": { "edz": { "command": "<edz.exe>", "args": ["mcp"] } } }` 即获 **11 个 tools**（含 `edz_skills`/`edz_audit`），无需 shell。
- 冒烟：
  - `scripts/e2e/skills-smoke.mjs`（同源/命令面/install 安全边界/MCP edz_skills，**24 pass**，秒级，不依赖桥与浏览器）
  - `scripts/e2e/mcp-smoke.mjs`（initialize/tools 10 个/ping/edz_info/probe/validate/未知 method -32601/未知 tool isError，**10 pass**）

## skills 命令面

```bash
edz skills list                    # 文档清单 + bundle 指纹 + 用法
edz skills get core                # 主体（缺省 name=core）；JSON 契约 {ok,data:{name,content,bundle,...}}
edz skills get commands|workflows  # 命令面速查 / 端到端示例
edz skills get core --full         # 一次拿全部（体量约 3 倍）
edz skills get core --raw          # 直出 markdown（人读/存文件；唯一非 JSON 出口）
edz skills install [--dir D] [--force]
```
`edz info` 回显 `skills.bundle`（整包 sha256）→ agent 可判「指令是否更新过」。

## 维护

- 技能文本说人话（用户裁决：缩写要解释，grill 过程不进设计文档）。
- 改 CLI 命令面后：改真源 → `node scripts/build-skill-embed.mjs` → 重编 → 跑 `skills-smoke` + `mcp-smoke`。
- 加参考文档：在 `scripts/build-skill-embed.mjs` 的 `FILES` 登记 + `apps/cli/src/skills.rs` 的 `DOCS` 同步 `include_str!`。
- 中间垃圾任务收尾真删，**删完立刻审计+清空回收站并复核**（根 AGENTS.md 铁律 2/3）。