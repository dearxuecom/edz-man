# Agent ↔ CLI ↔ eleace 桥接架构规格（v0.1 草案）

> 状态：**规格草案，未实现**（2026-12-10）。对应新目录 `apps/cli/`、`apps/skills/`（当前为空）。
> 目标读者：实现者 + desktop agent（WorkBuddy 等）。与 `development.md` 冲突时以实测为准并回写本文。

---

## 1. 愿景与定位

**一句话**：desktop agent 用自然语言下达意图 → skill 翻译成结构化命令 → CLI（单一可执行文件）执行转换/桥接 → Chrome 扩展在 eleace 页面落地 → 结果沿原路返回 agent。

```
用户（自然语言）
  ↕
Desktop Agent（WorkBuddy / Claude Desktop / Cursor …）
  ↕  ① skill（SKILL.md 教 agent 怎么用 CLI）+ MCP/stdio 或 shell
apps/cli —— edz 单一可执行（Rust）
  │   ├─ 本地能力：EDZ→ADS 转换（复用 crates/edz-worker + ads-mapper 逻辑）
  │   └─ ② 桥接通道（WebSocket / Native Messaging）
  ↕
apps/extension —— Chrome MV3（已存在，持有 eleace 登录态 + 页面上下文）
  ↕  ③ MAIN world 注入（已有 ea-import.ts 机制）
eleace.cn/design —— AICmd.run(...) / REST 读上下文
```

**关键洞察：为什么必须有扩展这一跳**
- eleace 的写操作（AICmd 29 条命令）**只存在于登录后的页面 JS 上下文**，无对外 API；登录态（cookie/session）在用户浏览器里。
- CLI 不持有也不应持有用户凭据。**扩展是唯一的"页面之手"**，CLI 是"调度之手"，agent 是"意图之脑"。
- 这与现有安全边界一致：转换全本地、写操作逐次人工确认。

**双向性**：不只是 agent→页面 下命令；页面事件（导入完成/弹窗状态/画布变更）也回流 CLI→agent，agent 可用自然语言汇报与追问。

---

## 2. 三个角色职责边界

| 角色 | 是什么 | 负责 | 绝不负责 |
|---|---|---|---|
| **apps/skills** | 纯文本能力包（SKILL.md + 参考文档），可安装进 WorkBuddy 等 | 教 agent：CLI 命令面、参数、典型工作流、错误处置、安全规矩 | 不含可执行逻辑；不存凭据 |
| **apps/cli** | 单一可执行 `edz.exe`（Rust，复用现有 crates） | 转换（edz→ads）、探测/校验、桥接会话管理、命令路由、结果/事件回传 | 不直连 eleace 服务器；不代用户确认入库；不存用户密码 |
| **apps/extension** | 现有 MV3 扩展（演进） | 页面侧执行（AICmd/REST 读）、登录态持有、人工确认 UI、事件上报 | 不做转换重活（已有 WASM 可保留为离线兜底）；不主动连外网 |

**未来 EPLAN 桥**（占位，见 §8）：同一 CLI 增加 EPLAN 侧适配器（EPLAN API / eplan-scripting），形成 EPLAN ↔ EDZ/ADS ↔ eleace 双向管道。本期不实现，只在命令面预留命名空间。

---

## 3. apps/cli 规格

### 3.1 形态

- **单一可执行**：Rust bin（新 crate 或 edz-worker 加 bin target，倾向独立 `apps/cli` 引 crates path 依赖，保持 monorepo 依赖流向不变）。
- 名称暂定 `edz`（`edz.exe`）。无安装器：解压即用；skills 里写明获取方式。
- 复用：`crates/edz-worker`（native 档 2GB 解包，无 WASM 512MB 限制）+ ads-mapper 逻辑。
  ⚠️ **mapper 是 TS**，Rust 单 exe 不能直接引。两条路线（需裁决，见 §9-Q1）：
  - **A. 内嵌 JS 运行时**（boa/deno_core 类）跑 mapper dist —— 单 exe 真自包含，体积/复杂度上升。
  - **B. CLI 只做 Rust 侧 + 桥接，映射仍走扩展 WASM 或 Node 侧**——exe 小，但"单 exe 完成转换"不成立。
  - **C. mapper 核心逐步 Rust 化**（长期），过渡期 A。
  - 草案倾向 **A（内嵌运行时 + 打包 mapper dist 进 exe）**，兑现"single executable accept edz → ads"。

### 3.2 命令面（一次性命令，stdout JSON，exit code 语义化）

```
edz convert <file.edz> [-o out.ads] [--profile native|wasm|meta] [--macros] [--name-wins] [--json]
edz probe <file.edz>                 # 容器/部件数/预算判定
edz validate <file.ads>              # ADS 结构校验
edz info                             # 版本/能力清单（agent 自描述用）
edz bridge serve [--port 8765]       # 起桥接服务（常驻，见 §4）
edz bridge status                    # 扩展连接状态/登录态/可见 design 标签
edz bridge send <command> [--args JSON] [--wait]   # 向扩展发命令（调试/脚本用）
```

- 所有命令支持 `--json`：机器可读输出 `{ok, data, error:{code,message}, events?}`。
- 退出码：0 成功 / 1 业务失败（校验不过等）/ 2 用法错 / 3 桥接不可达 / 4 用户拒绝确认。
- **MCP 模式**（agent 首选接入）：`edz mcp` 以 stdio 起 MCP server，把上述命令面暴露为 tools。WorkBuddy/Claude Desktop 配一条 MCP 即接入，无需 skill 解析 stdout。skill 与 MCP 并存：MCP 给结构化工具，skill 给工作流知识与安全规矩。

### 3.3 转换能力基线（继承现有，不重造）

- native 档：解包 ≤2GB、内联 ≤256MB（3D ≤128MB）、单资产 ≤8MB/3D ≤24MB。
- 产物与现有链一致：与 `scripts/e2e/baselines/` 除 exportedAt 逐字段一致 = 回归通过。
- 诊断/报告/待补清单语义不变（FEATURE_APPROX、NAME_OVERRIDE、edzImport 留证）。

---

## 4. 桥接通道规格（CLI ↔ 扩展）

### 4.1 传输选型（需裁决，§9-Q2）

| 方案 | 机制 | 优点 | 缺点 |
|---|---|---|---|
| **A. 本地 WebSocket**（草案倾向） | CLI `bridge serve` 监听 `127.0.0.1:8765`；扩展 background/service worker 连 ws | 实现简单；双向天然；CLI 可多客户端（未来 EPLAN 适配器同接） | MV3 service worker 休眠断连需心跳重连；端口占用处理 |
| B. Chrome Native Messaging | 扩展 `connectNative` 直连 CLI 进程（注册表/host manifest） | Chrome 原生、无端口、随扩展拉起 CLI | 每消息 1MB 上限（ADS 包可达 10MB+，需分片）；Windows 注册表安装步骤；CLI 生命周期绑扩展 |
| C. 两者混合 | NM 做控制面 + ws 做大载荷 | 兼顾 | 复杂度最高，本期不取 |

**草案取 A**，理由：ADS 载荷大（西门子 10.5MB）、未来多端接入、免注册表。NM 留作备选。

### 4.2 协议（JSON 帧，ws text message）

```jsonc
// 握手（扩展→CLI）
{"type":"hello","role":"extension","extVersion":"0.2.0","protocol":1}
// CLI→扩展 命令
{"type":"cmd","id":"c1","cmd":"importAds","args":{"adsJson":"..."},"requireConfirm":true}
// 扩展→CLI 结果
{"type":"result","id":"c1","ok":true,"data":{"modalFound":true,"materialCount":276}}
// 扩展→CLI 事件（主动上报）
{"type":"event","event":"import.confirmed","data":{"materialCount":276,"pageId":"..."}}
{"type":"event","event":"tab.visible","data":{"url":"https://www.eleace.cn/design/..."}}
// 心跳
{"type":"ping"} / {"type":"pong"}
```

- `id` 关联请求/响应；超时默认 30s（转换类 300s）。
- **大载荷**：>1MB 的 args（如 adsJson）走分片帧 `{"type":"chunk","id","seq","total","data"}` 或 CLI 落临时文件传路径（扩展 fetch 本地 http 端点取）。细节实现期定。
- 命令白名单（v1）：`importAds`（开弹窗）、`readContext`（REST 读：页列表/特征树/符号库）、`getStatus`。**AICmd 其余 27 条写入命令 v1 不开放**，逐条评审后加（每条都要过 §6 确认策略）。

### 4.3 连接生命周期

- 扩展 background 启动即试连 `ws://127.0.0.1:8765`，指数退避重连（1s→30s 封顶）；MV3 worker 休眠用 `chrome.alarms` 周期唤醒保活。
- CLI 未起 → 扩展静默重试，侧栏显示「CLI 未连接」（不影响现有本地转换功能，**桥接是增量不是前置**）。
- 只绑 127.0.0.1；握手带一次性 token（CLI 启动时生成，写入用户目录约定文件，扩展经 native 侧或用户粘贴获取——token 分发细节 §9-Q3）。拒绝非扩展 origin。

---

## 5. apps/skills 规格

### 5.1 形态

- 目录即 skill 包：`apps/skills/edz-eleace/`（首个），内含 `SKILL.md`（frontmatter: name/description/触发词）+ `references/`（命令面速查、错误码表、工作流示例）。
- 兼容 WorkBuddy skill 目录约定（`~/.workbuddy/skills/` 或项目 `.workbuddy/skills/`），亦兼容 Claude 式 SKILL.md 生态。**纯文本 + 少量示例，无二进制**。
- 分发：zip / git 子目录复制 / 未来 marketplace。版本与 CLI `edz info` 的 protocol 版本对齐。

### 5.2 SKILL.md 必含内容

1. **何时触发**：用户提到 EDZ/EPLAN 部件库/转 ADS/导入 eleace/私库。
2. **CLI 获取与自检**：`edz info` 验证可用；不可用时的指引。
3. **工作流**（自然语言→命令映射示例）：
   - 「把这个 edz 转成 ads」→ `edz convert x.edz -o x.ads --json` → 汇报材料数/诊断/待补。
   - 「转换并导入我的 eleace 私库」→ convert → `edz bridge status`（确认扩展在线+登录）→ `edz bridge send importAds` → **提醒用户去浏览器勾选并点确定** → 监听 `import.confirmed` 事件 → 汇报入库数。
   - 「我私库里有哪些符号库」→ `bridge send readContext`（只读，免确认）。
4. **安全规矩（硬）**：入库确认永远人工；agent 不得代点；写命令必须 `requireConfirm:true`；失败如实报错不静默重试写操作。
5. **错误处置表**：exit 3 = 让用户起 `edz bridge serve` 并打开 design 页；校验不过 = 展示诊断让用户裁决；等等。

### 5.3 未来 skill 族（占位）

`edz-eleace`（本期）→ `eplan-bridge`（EPLAN 侧）→ `parts-curation`（部件库治理/查重/属性补全）。各自独立包，共享 CLI。

---

## 6. 安全与确认模型（不可妥协项）

1. **写操作三级闸门**：
   - L1 只读（readContext/probe/validate）：agent 可自主。
   - L2 开弹窗（importAds）：agent 可发起，但**只开弹窗不入库**（现状即如此）。
   - L3 入库/删除/覆盖：页面弹窗内**用户人工点确定**；CLI/agent 永远不模拟点击。未来任何 L3 自动化需用户逐次显式授权且默认关闭。
2. **凭据零经手**：CLI/skill/agent 不接触 eleace cookie/密码；登录态只在用户浏览器。
3. **本地回环**：桥只绑 127.0.0.1 + token 握手；不开放局域网。
4. **审计**：CLI 记录每条 cmd/result/confirm 到本地日志（`.scratch/` 或用户目录，含时间/命令/结果，不含 ads 全文）；agent 汇报须引用真实结果。
5. **自然语言≠绕过确认**：NL 只是意图入口，落到 L2/L3 仍走同一闸门。

---

## 7. 分期实施（建议）

| 期 | 交付 | 验收 |
|---|---|---|
| **M1 CLI 转换** | `edz convert/probe/validate/info --json` 单 exe（含内嵌 mapper，§9-Q1 裁决后定） | ABB/西门子产物与 baselines 一致；单 exe 无外部依赖跑通 |
| **M2 桥接最小环** | `bridge serve/status/send` + 扩展 ws 客户端 + `importAds`/`getStatus` 两命令 + 心跳重连 | agent 经 CLI 开弹窗成功；断连自愈；token 拒绝非法连接 |
| **M3 skill + MCP** | `apps/skills/edz-eleace/` + `edz mcp` stdio server | WorkBuddy 装 skill/配 MCP 后，自然语言「转换并导入」全链走通（入库人工点） |
| **M4 事件回流 + 只读上下文** | `import.confirmed` 等事件 + readContext 白名单 | agent 能汇报「已入库 N 个」；能答「私库有哪些页/符号库」 |
| **M5（未来）EPLAN 桥** | EPLAN 适配器接同一桥；`eplan-bridge` skill | EPLAN 项目 → EDZ → ADS → eleace 全链 NL 驱动 |

每期独立可用、向后兼容；M1 不依赖桥，M2 不依赖 skill。

---

## 8. 未来扩展位（本期只留命名空间）

- **EPLAN 侧**：EPLAN API（.NET/脚本）适配器作为桥的第二客户端（role:"eplan"），命令面 `eplan.*`（导出 EDZ/读项目部件/回写属性）。参考 `references-archive/eplan-scripting-skill`。
- **更多页面命令**：AICmd 29 条中画布写入类（create/place/save 等）逐条评审进白名单，每条带确认级别。
- **多 agent 并发**：桥支持多 CLI 客户端会话隔离；同一扩展同一时刻只接受一个写命令（队列+锁）。
- **自然语言直达页面**：远期 agent 意图 → 结构化 AICmd 参数（api-map.md 已是契约基础），但 L3 闸门不变。

---

## 9. 待裁决问题（实现前必须定）

| # | 问题 | 选项 | 草案倾向 |
|---|---|---|---|
| Q1 | mapper(TS) 如何进单 exe | A 内嵌 JS 运行时 / B 映射留在扩展 / C Rust 化 | A（boa 或 deno_core，打包 dist） |
| Q2 | 桥传输 | A 本地 ws / B Native Messaging / C 混合 | A（大载荷+多端） |
| Q3 | token 分发 | 约定文件（CLI 写、扩展读不到文件→需 NM 或用户粘贴）/ 首次配对码 | 首次配对：CLI 打印 6 位码，用户贴进扩展设置页，换长效 token |
| Q4 | CLI crate 位置 | apps/cli 独立 crate（Cargo workspace 成员）/ edz-worker 加 bin | 独立 crate，根 Cargo workspace 收编 |
| Q5 | MCP 与 skill 谁主 | MCP 主 skill 辅 / skill 主 MCP 辅 | 并存：MCP 给工具，skill 给工作流+安全规矩 |
| Q6 | 大载荷过桥 | 分片帧 / CLI 临时 http 端点供扩展 fetch | 临时端点（127.0.0.1，一次性 token URL，取后即焚） |

---

## 10. 与现有资产的关系（不重造清单）

| 现有 | 在新架构中的角色 |
|---|---|
| `crates/edz-worker` native 档 | CLI 转换引擎直接复用 |
| `packages/ads-mapper` dist | 内嵌进 CLI（Q1-A）；扩展 WASM 链保留为离线兜底 |
| `apps/extension` ea-import.ts | 桥的页面执行端，MAIN world 机制原样复用 |
| `docs/api-map.md` | readContext/未来写命令的契约唯一依据 |
| `scripts/e2e/baselines/` | CLI 产物回归基准 |
| `apps/web` | 不动；人类 GUI 通道与 agent 通道并存 |
