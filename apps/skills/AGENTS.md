# AGENTS.md — apps/skills（desktop agent 技能包）

给 desktop agent（WorkBuddy 等）用的**自然语言 → edz CLI** 技能。不是代码模块，是 prompt + 参考文档。
当前唯一技能：`edz-eleace/`（EDZ→ADS 转换 + eleace 私库导入）。

## 文件

| 文件 | 职责 |
|---|---|
| `edz-eleace/SKILL.md` | 技能主体：触发词、硬规矩、人话→命令工作流、错误处置表、先决条件链 P1-P6、安全模型、MCP 接入 |
| `edz-eleace/references/commands.md` | 命令面速查 + 退出码 + JSON 契约 + 错误码处置 |
| `edz-eleace/references/workflows.md` | 7 个端到端场景（小文件/大文件/转换并导入/只读查询/断连自愈/校验产物/MCP 宿主） |

## 设计契约

本 skill 是 `docs/spec/agent-bridge-specification.md` §5 的实现。改命令面/错误码/先决条件 → **三处同步**：
1. `apps/cli`（实现）
2. `apps/skills/edz-eleace/SKILL.md` + `references/*`（agent 指令）
3. `docs/spec/agent-bridge-specification.md`（契约）

## 硬规矩（与 CLI/扩展一致，不可妥协）

1. **入库确认永远人工**：import 只开弹窗（L2），「确定」用户自己点，agent 绝不代点/模拟点击/绕过弹窗调写接口。
2. **凭据零经手**：不碰 eleace cookie/密码/JWT；未登录只提醒，绝不代登录。
3. **写链前查先决**：导入前必 `edz bridge status`，不满足先补救再发令。
4. **失败如实报**：不静默重试写操作；校验不过展示诊断让用户裁决。
5. **排障走 doctor**：「连不上/没反应」→ 第一步 `edz doctor --json`，按 checks 汇报。**不用 CDP 探查用户浏览器**（用户 Chrome CDP 当前不可用，见 apps/extension/AGENTS.md）。
6. **零配对**：扩展自动扫端口连上即用，用户不贴任何码（Origin 校验防伪桥）。

## 安装 / 分发

- 用户级技能目录：`~/.workbuddy/skills/edz-eleace/`（跨项目可用）。把本目录拷过去即可。
- MCP 宿主首选：配 `{ "mcpServers": { "edz": { "command": "<edz.exe>", "args": ["mcp"] } } }` 即获 9 个 tools，无需 shell。
- 冒烟：`scripts/e2e/mcp-smoke.mjs`（initialize/tools 9 个/ping/edz_info/probe/validate/未知 method -32601/未知 tool isError，10 pass）。

## 维护

- 技能文本说人话（用户裁决：缩写要解释，grill 过程不进设计文档）。
- 改 CLI 命令面后跑 `node scripts/e2e/mcp-smoke.mjs` 验 MCP 工具面不漂移。
- 中间垃圾任务收尾真删（根 AGENTS.md 铁律）。