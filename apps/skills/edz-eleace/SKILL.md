---
name: edz-eleace
description: EDZ/EPLAN 部件库 → ADS 转换与 eleace 私库导入。用户提到 EDZ、EPLAN 部件库、转 ADS、导入 eleace、私库导入、部件库迁移时触发。全链本地 exe 转换（大文件照转）+ 本地桥 + Chrome 扩展开导入弹窗；入库永远人工点确定。
---

# edz-eleace：EDZ → ADS → eleace 私库

desktop agent 用自然语言驱动 `edz` CLI（单文件 exe）完成 EDZ→ADS 转换，经本地桥让 Chrome 扩展在 eleace 页面开导入弹窗。**转换全本地，凭据零经手，入库永远人工。**

设计契约：`docs/spec/agent-bridge-specification.md`（本 skill 是其 §5 的实现）。

## 0. 硬规矩（不可妥协）

1. **入库确认永远人工**：`edz import` 只开弹窗（L2）。弹窗里的「确定」必须用户自己点，agent 绝不代点、绝不模拟点击、绝不绕过弹窗直接调写接口。
2. **凭据零经手**：不接触 eleace cookie/密码/JWT 明文。登录态只在用户浏览器；未登录只提醒用户去登录，**绝不代登录**。
3. **写链前先查先决条件**：任何导入前必调 `edz bridge status`（或 MCP `edz_bridge_status`），不满足先补救再发令，不盲发。
4. **失败如实报错**：不静默重试写操作；校验不过展示诊断让用户裁决。
5. **排障走 doctor**：用户说「不工作/连不上/导入没反应」→ 第一步 `edz doctor --json`，按 checks 逐项汇报 ✅/❌ 与 remedy。不自己发明检查步骤、不用 CDP 探查用户浏览器。

## 1. CLI 获取与自检（P1）

```
edz info
```
- 可执行 → 记下 version/protocol/mapper.sha256/skills.bundle。
- 不可执行 → 指引用户：exe 在 `apps/cli` 构建产物（`target/release/edz.exe`）或分发包 `edz-<version>-windows-x64.zip`，解压即用，无需安装器/Node。把 exe 所在目录加进 PATH 或用绝对路径。
- **MCP 宿主优先**：配一条 `edz mcp`（stdio）即获得全部 tools（见 §6）；不支持 MCP 的宿主走本 skill + shell。

### 本文档自己也是 exe 吐的（薄壳化）

装进宿主的 `SKILL.md` 只是**发现用薄壳**；正文由 exe 现吐，**与你装的 exe 同版本**，不会教旧命令面。

```
edz skills list                    # 本机 exe 内嵌的全部指令文档 + bundle 指纹
edz skills get core                # 本文（工作流/错误处置/先决条件/安全模型）
edz skills get commands            # 命令面速查 + 错误码全表
edz skills get workflows           # 端到端场景示例
edz skills get core --full         # 一次拿全部（约 3 倍体量）
edz skills get core --raw          # 直出 markdown（给人看/存文件）
edz skills install [--dir D] [--force]   # 把薄壳装进宿主 skills 目录（只写一个文件，不删东西）
```
拿不准命令面时**先 get，别凭记忆猜**。`info.skills.bundle` 变了 = 指令更新过，重读 core。

## 2. 工作流（人话 → 命令）

### 「把这个 edz 转成 ads」
```
edz probe <file.edz>            # 先判预算（秒级）：超 2GB 直接报 input.tooLarge，不硬转
edz convert <file.edz> -o <out.ads> [--macros] [--name-wins]
```
汇报：材料数、校验 valid/errors/warnings、诊断摘要、待补数据清单。大文件（超浏览器 WASM 顶）照转——这正是 exe 的存在意义。

### 「转换并导入我的 eleace 私库」
```
edz bridge status               # P2-P6 全快照，一次拿全
edz import <file.edz|.ads> --wait
```
- `bridge status` 报 `bridge.down` → 拉起 `edz bridge serve --daemon`（后台守护，无窗口，关终端不影响；幂等。或让用户双击 `scripts\bridge.bat`，它也是拉守护即退）。
- 报 `ext.offline` → 指引用户开浏览器、启用扩展（扩展会自动重连，MV3 休眠由 alarms 自愈）。
- 报未登录 → **提醒用户去 eleace 登录**，绝不代登录。
- 无 design 页 → 指引用户打开 `https://www.eleace.cn/design` 并进入项目编辑器。
- `import --wait` 返回 `modalFound:true, materialCount:N` → **必须提醒用户**：「弹窗已开，N 个材料待确认，请去浏览器勾选并点确定」。
- 收到 `import.confirmed` 事件（M4）→ 汇报「已入库 N 个」。

### 「我私库里有哪些符号库/项目/材料」
```
edz bridge send readContext --args '{"key":"symbolLibraries"}' --wait
```
只读白名单 key：`loginInfo / organizations / folderTree / recentProjects / symbolLibraries / pageTypes / materials`（materials 可带 `{"body":{"pageIndex":1,"pageSize":50}}`）。L1 免确认。

### 「体检/排障」
```
edz doctor --json [--fix]
```
`--fix` 只自动修 serve/临时文件；登录/开页/扩展设置永远只指引用户自己做。

## 3. 错误处置表（exit code → 动作）

| exit | error.code | agent 动作 |
|---|---|---|
| 3 | `bridge.down` | 拉起 `edz bridge serve --daemon`，重试一次 |
| 5 | `ext.offline` | 指引开浏览器/启用扩展；等 alarms 自愈（≤30s）再查 |
| 5 | `eleace.loggedOut` | **提醒用户登录，绝不代登录**；停下不重发写命令 |
| 5 | `design.notOpen` / `design.notReady` | 指引打开/等待 design 页加载完 |
| 5 | `cap.missing` | 报告缺失能力 + bundle 版本，降级或终止，不硬试 |
| 1 | `validation.failed` | 展示诊断/待补清单，让用户裁决是否仍导入 |
| 1 | `input.tooLarge` | 报告实际大小与上限（native 2GB），不静默截断 |
| 1 | `cmd.notWhitelisted` | 该命令不在白名单——不尝试绕过，报告用户 |
| 2 | 用法错 | 检查参数（`edz help`） |

## 4. 先决条件链（P1-P6，写链强制）

P1 CLI 在场 → P2 桥可达 → P3 扩展在线（心跳<60s）→ P4 eleace 已登录 → P5 design 页就绪 → P6 能力完整。
`bridge status` / `getStatus` 一次返回全快照；任何一层不过 → exit 5 + 机器码 + 人话补救，不盲发。
bundle 漂移（capabilities.bundle 变了）→ 如实告知用户能力变化，重探后再决定。

## 5. 安全模型速记

- 三级闸门：L1 只读（probe/convert/validate/readContext）agent 自主；L2 开弹窗（importAds）agent 可发起；L3 入库/删除/覆盖永远人工。
- 桥只绑 127.0.0.1 + Origin 校验握手（零配对：扩展自动扫端口连上即用，用户不贴任何码；网页伪造 Origin 连不进）。
- 大载荷两段：CLI→桥的 putPayload 走 ws 单帧（base64，帧上限放宽到 256MiB 容西门子级）；桥→扩展走同端口临时 http 端点（一次性 URL，取后即焚）。

## 6. MCP 接入（首选）

宿主 MCP 配置加一条（stdio）：
```json
{ "mcpServers": { "edz": { "command": "<edz.exe 绝对路径>", "args": ["mcp"] } } }
```
tools（11 个）：`edz_info / edz_skills / edz_probe / edz_convert / edz_validate / edz_doctor / edz_bridge_status / edz_bridge_serve / edz_import / edz_audit / edz_read_context`。
每个 tool 返回 CLI 的 `{ok,data|error}` JSON；`isError:true` 时读 error.code 走 §3 处置表。
**`edz_skills`**：`{name:"core"}` 取本文（等价 `edz skills get core`）；省略 name 列清单；`full:true` 一次拿全部。
任何工作流前先 `edz_skills(core)` —— 它保证你读的规矩与当前 exe 同版本。
**`edz_audit`**：`{tail:20}` 查本地留痕（命令/桥事件，含用户取消/入库确认）。汇报须引用真实结果，对账用它；留痕不含 ads 全文与凭据。

## 7. 参考（一律从 exe 取，别读仓里的副本）

| 取法 | 内容 |
|---|---|
| `edz skills get commands` | 命令面速查 + 退出码 + JSON 契约 + 错误码全表 |
| `edz skills get workflows` | 端到端示例（大文件 / 断连自愈 / 未登录处置 / MCP 宿主） |
| `edz skills get core --full` | 本文 + 上面两份，一次拿全 |

仓库内文档（只在开发/改代码时看，运行时不依赖）：
- 设计规格：`docs/spec/agent-bridge-specification.md`（§5 是本 skill 的契约）
- eleace API 契约：`docs/api-map.md`（历史快照，**运行时探测为准**）