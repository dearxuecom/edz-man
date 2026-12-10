# Agent ↔ CLI ↔ eleace 桥接架构规格（v0.3）

> 状态：**规格草案，未实现**（2026-12-10 v0.3：v0.2 第一性原理拷问 + 本版补先决条件链 §4.4 / AICmd 完整度 §4.5 / 可扩展性 §4.6，新增事实 F8）。对应新目录 `apps/cli/`、`apps/skills/`（当前为空）。
> 目标读者：实现者 + desktop agent（WorkBuddy 等）。与 `development.md` 冲突时以实测为准并回写本文。
> **术语约定（全文说人话）**：NL=自然语言（用户打字说的人话）；NM=Native Messaging（Chrome 官方的扩展↔本地 exe 通话机制，单消息 1MB 上限）；MCP=Model Context Protocol（agent 调外部工具的标准接口）；ws=WebSocket（本地网络连接）。

---

## 0. 第一性原理论证（这条链为什么长这样）

### 0.1 不可再拆的事实（物理约束，不是设计偏好）

| # | 事实 | 推论 |
|---|---|---|
| F1 | eleace 的写入能力（AICmd 29 条命令）**只存在于登录后网页的 JS 上下文里**，没有对外写 API | 任何写入必须有一段代码跑在那个页面里。没有第二条路 |
| F2 | 登录态（cookie/session）在**用户的浏览器**里 | 谁要写，谁就得借用浏览器；exe 自己发 HTTP 做不到（也不该拿用户凭据） |
| F3 | 能往页面注入代码的合法机制只有**浏览器扩展**（content script / executeScript） | "页面之手"只能是扩展。这一跳**不可省** |
| F4 | 转换（edz→ads）是纯计算，**不需要登录态、不需要页面** | 转换可以在任何地方跑：浏览器 WASM / 本地 exe / 服务器。它与桥接是**两个独立问题** |
| F5 | desktop agent（WorkBuddy 等）能调本地程序（shell/MCP），**不能直接操作用户浏览器页面** | agent 与页面之间必须有中间人 |
| F6 | 入库是**不可逆写操作**（写进用户私库） | 最终确认必须是人。任何自动化都不得替代这一步 |
| F7 | ADS 包可达 10MB+ | 扩展↔本地程序的通道必须能过大载荷 → NM 的 1MB 上限不够用 |
| F8 | eleace 是**无契约保证的第三方页面**：AICmd/全局随 bundle 更新可能变（api-map 只是 2026-12-05 快照）；登录态会过期 | 能力必须**运行时探测**（§4.5）；先决条件必须**每次写链前检查**（§4.4），不能假设上次能用这次也能用 |

### 0.2 由事实推出最小链路

- F1+F2+F3 ⇒ 必须有扩展（页面之手）。
- F5 ⇒ agent 不能直连扩展 ⇒ 需要本地中间人。
- F4 ⇒ 转换与桥接解耦：转换主链留在扩展 WASM（已验证），中间人负责把 agent 的"转换+导入"意图路由过去；exe native 转换是可选增强（见 §0.3 第 4 条拷问）。
- F6 ⇒ 链路终点是"弹窗+人工点确定"，不是"自动入库"。
- F7 ⇒ 中间人↔扩展用本地 ws，不用 NM。
- F8 ⇒ 链路带先决条件检查层 + 能力协商层，且这两层全只读。

**结论：`agent → 本地 exe → 扩展 → 页面弹窗 → 人` 是满足全部事实的最短链，每一跳都有不可删的理由。**

### 0.3 拷问记录（grill：每个"能不能砍/能不能换"都问过）

| 拷问 | 回答 | 裁决 |
|---|---|---|
| **砍掉 exe，agent 直接指挥扩展？** | agent 没有浏览器通道（F5）。理论上可让 agent 走 CDP 调试端口直操浏览器——但那要用户常开调试端口、agent 拿到整个浏览器控制权，权限过大且不稳定 | 砍不掉中间人；CDP 只作开发调试用，不作产品通道 |
| **砍掉扩展，exe 直接发 HTTP 给 eleace？** | 写入无对外 API（F1），且要 exe 持有用户 cookie（违反 F2 推论：凭据零经手） | 不可行 |
| **砍掉 exe，转换留在扩展 WASM，agent 只发"导入"指令？** | 可行！这是**最小可行版**：扩展已有完整转换+导入。但 agent 仍需一个本地入口跟扩展说话（F5），且 WASM 有 512MB/3072MB 内存顶，大文件必须 native | exe 保留，但**转换不是它存在的理由，桥接才是**；WASM 链保留为无 exe 时的兜底 |
| **exe 里塞 JS 运行时跑 TS mapper，值得吗？** | 这是 v0.1 最大的过度设计。mapper 已在扩展 WASM 链里跑通；exe 再嵌一个 JS 引擎 = 体积+复杂度+第二份 mapper 副本漂移风险 | **推翻 v0.1 Q1-A**。M1 的 exe 只做 Rust 侧（probe/extract/info，桥 M2）；"转换+导入"默认走扩展已有链；exe 内 native 转换（Rust 提取 + 调本机 Node 跑 mapper，或未来 mapper Rust 化）列为 M4+ 可选增强，**不阻塞主链** |
| **skill 和 MCP 是不是重复？** | 不重复但可精简：MCP 给"能调什么"（工具面），skill 给"该怎么用+什么不能干"（工作流+安全）。只要 exe 有 `--json` 和 `edz mcp`，skill 可以很薄 | 并存，skill 保持纯文本薄层 |
| **ws 服务常驻，谁拉起？崩了谁管？** | v0.1 没说清。若 exe 常驻由用户手动起，体验差 | 明确：`edz bridge serve` 由 agent 按需拉起（skill 里写明），或用户双击 bat；扩展侧指数退避重连，CLI 不在也不影响扩展离线功能 |
| **token 配对是不是过度安全？** | 只绑 127.0.0.1 时，本机任何进程都能连。恶意本地进程可借扩展之手开弹窗（虽不能入库）。风险低但非零 | 保留首次配对码（6 位，一次性），成本极低；不做更重的证书体系 |
| **事件回流是不是伪需求？** | 不是：agent 说"导入吧"之后必须知道结果才能汇报，否则只能说"我发了"。但 v1 只需一个事件：弹窗打开成功/失败 + 用户确认后的入库数 | M2 只做 `import.result`；`import.confirmed`（需要页面侧监听确定按钮）放 M4 |
| **未来 EPLAN 桥是不是画饼？** | 是占位。但命名空间预留零成本，且 ws 多客户端架构天然支持 | 保留占位，不进 M1-M4 验收 |

### 0.4 拷问后的架构修正（v0.1 → v0.2）

1. **exe 瘦身**：放弃"内嵌 JS 运行时单 exe 全转换"（原 Q1-A）。exe 核心 = 桥 + Rust 原生能力（probe/extract；validate 随 M4 native 转换）。转换主链继续走扩展 WASM（已验证）；exe native 转换是增强不是前提。
2. **"单 exe 接受 edz 产出 ads"降级为 M4 可选目标**，实现路径改为"Rust 提取 + 本机 Node mapper"或"mapper Rust 化"，不再嵌 JS 引擎。
3. **事件面收窄**：M2 只回 `import.result`；入库数事件 M4。
4. **桥的生命周期写死**：agent/用户拉起 serve，扩展自动重连，互不阻塞。
5. 其余（ws 选型、三级闸门、凭据零经手、skill+MCP 并存）经拷问维持。

---

## 1. 愿景与定位

**一句话**：desktop agent 用自然语言下达意图 → skill 翻译成结构化命令 → CLI（单一可执行文件）执行转换/桥接 → Chrome 扩展在 eleace 页面落地 → 结果沿原路返回 agent。

```
用户（自然语言）
  ↕
Desktop Agent（WorkBuddy / Claude Desktop / Cursor …）
  ↕  ① skill（SKILL.md 教 agent 怎么用 CLI）+ MCP/stdio 或 shell
apps/cli —— edz 单一可执行（Rust，无 JS 引擎）
  │   ├─ 本地能力：probe / extract（复用 crates/edz-worker native 档）
  │   └─ ② 桥接通道（本地 WebSocket，127.0.0.1）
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
| **apps/cli** | 单一可执行 `edz.exe`（Rust，复用现有 crates） | 探测/提取（probe/extract）、桥接会话管理、命令路由、结果/事件回传；native 转换为 M4 可选 | 不直连 eleace 服务器；不代用户确认入库；不存用户密码；不内嵌 JS 引擎 |
| **apps/extension** | 现有 MV3 扩展（演进） | **转换主链（WASM，已验证）** + 页面侧执行（AICmd/REST 读）、登录态持有、人工确认 UI、事件上报 | 不主动连外网；桥未连时离线转换照常 |

**未来 EPLAN 桥**（占位，见 §8）：同一 CLI 增加 EPLAN 侧适配器（EPLAN API / eplan-scripting），形成 EPLAN ↔ EDZ/ADS ↔ eleace 双向管道。本期不实现，只在命令面预留命名空间。

---

## 3. apps/cli 规格

### 3.1 形态

- **单一可执行**：Rust bin，独立 `apps/cli` crate 引 crates path 依赖（保持 monorepo 依赖流向不变）。
- 名称暂定 `edz`（`edz.exe`）。无安装器：解压即用；skills 里写明获取方式。
- **v0.2 裁决（拷问后，见 §0.3）**：exe 核心 = **桥 + Rust 原生能力**（probe/validate/extract）。
  **不内嵌 JS 运行时**。mapper 是 TS，转换主链继续走扩展 WASM（已真机验证）；
  "exe 自己完成 edz→ads" 是 **M4+ 可选增强**，路径二选一：
  - Rust 提取 + 调本机 Node 跑 mapper dist（需 Node 在场，非真单 exe，但零新代码）；
  - mapper 核心逐步 Rust 化（长期，真单 exe）。
  理由：嵌 JS 引擎 = 体积+复杂度+第二份 mapper 漂移风险，而它解决的问题（大文件 native 转换）已有扩展调档 3072MB + 现有 native server 两条活路。**不为假想的完美形态阻塞主链。**

### 3.2 命令面（一次性命令，stdout JSON，exit code 语义化）

```
edz probe <file.edz>                 # 容器/部件数/预算判定（Rust，M1）
edz extract <file.edz> -o inter.json # Rust 提取中间模型（M1，native 档 2GB）
edz validate <file.ads>              # ADS 结构校验（M4 随 native 转换一起做；M1 不含）
edz info                             # 版本/能力清单（agent 自描述用，M1）
edz bridge serve [--port 8765]       # 起桥接服务（常驻，M2，见 §4）
edz bridge status                    # 扩展连接状态/登录态/可见 design 标签（M2）
edz bridge send <command> [--args JSON] [--wait]   # 向扩展发命令（M2）
edz convert <file.edz> [-o out.ads]  # M4+ 可选增强（见 §3.1 裁决），M1 不做
```

- 所有命令支持 `--json`：机器可读输出 `{ok, data, error:{code,message}, events?}`。
- 退出码：0 成功 / 1 业务失败（校验不过等）/ 2 用法错 / 3 桥接不可达 / 4 用户拒绝确认 / **5 先决条件不满足**（未登录/无 design 标签/能力缺失，`error.code` 细分，见 §4.4）。
- **MCP 模式**（agent 首选接入）：`edz mcp` 以 stdio 起 MCP server，把上述命令面暴露为 tools。WorkBuddy/Claude Desktop 配一条 MCP 即接入，无需 skill 解析 stdout。skill 与 MCP 并存：MCP 给结构化工具，skill 给工作流知识与安全规矩。

### 3.3 转换能力基线（继承现有，不重造）

- native 档：解包 ≤2GB、内联 ≤256MB（3D ≤128MB）、单资产 ≤8MB/3D ≤24MB。
- 产物与现有链一致：与 `scripts/e2e/baselines/` 除 exportedAt 逐字段一致 = 回归通过。
- 诊断/报告/待补清单语义不变（FEATURE_APPROX、NAME_OVERRIDE、edzImport 留证）。

---

## 4. 桥接通道规格（CLI ↔ 扩展）

### 4.1 传输选型（已裁决：本地 ws，见 §9-Q2）

| 方案 | 机制 | 优点 | 缺点 |
|---|---|---|---|
| **A. 本地 WebSocket**（✅ 已裁决） | CLI `bridge serve` 监听 `127.0.0.1:8765`；扩展 background/service worker 连 ws | 实现简单；双向天然；CLI 可多客户端（未来 EPLAN 适配器同接） | MV3 service worker 休眠断连需心跳重连；端口占用处理 |
| B. Chrome Native Messaging | 扩展 `connectNative` 直连 CLI 进程（注册表/host manifest） | Chrome 原生、无端口、随扩展拉起 CLI | 每消息 1MB 上限（ADS 包可达 10MB+，需分片）；Windows 注册表安装步骤；CLI 生命周期绑扩展 |
| C. 两者混合 | NM 做控制面 + ws 做大载荷 | 兼顾 | 复杂度最高，本期不取 |

**取 A**，理由：ADS 载荷大（西门子 10.5MB）、未来多端接入、免注册表。NM 留作备选。

### 4.2 协议（JSON 帧，ws text message）

```jsonc
// 握手（扩展→CLI）；capabilities 为运行时探测结果（见 §4.5）
{"type":"hello","role":"extension","extVersion":"0.2.0","protocol":1,
 "capabilities":{"aicmd":true,"globals":["showCurrentPage","showAiFeed","..."],"bundle":"index.94cfaf92.js"}}
// CLI→扩展 命令
{"type":"cmd","id":"c1","cmd":"importAds","args":{"adsJson":"..."},"requireConfirm":true}
// 扩展→CLI 结果
{"type":"result","id":"c1","ok":true,"data":{"modalFound":true,"materialCount":276}}
// 扩展→CLI 事件（主动上报）
{"type":"event","event":"import.result","data":{"modalFound":true,"materialCount":276}}   // M2
{"type":"event","event":"import.confirmed","data":{"materialCount":276,"pageId":"..."}} // M4
{"type":"event","event":"tab.visible","data":{"url":"https://www.eleace.cn/design/..."}}
// 心跳
{"type":"ping"} / {"type":"pong"}
```

- `id` 关联请求/响应；超时默认 30s（转换类 300s）。
- **大载荷（Q6 已裁决）**：>1MB 的 args（如 adsJson）不走 ws 分片——CLI 起临时 http 端点（127.0.0.1，一次性 token URL），帧里只传 URL，扩展 fetch 取，**取后即焚**。
- 命令白名单（v1，M2）：`getStatus`、`convertFile`（扩展 WASM 转换，产物回传）、`importAds`（开弹窗）、`convertAndImport`（前两者组合）。`readContext`（REST 只读）M4 进。**AICmd 其余 27 条写入命令 v1 不开放**，逐条评审后加（每条都要过 §6 确认策略）。
- 事件面收窄（v0.2）：M2 只回 `import.result`（弹窗开成功/失败+材料数）；`import.confirmed`（入库数，需页面监听确定按钮）M4 再做。

### 4.3 连接生命周期（v0.2 写死）

- **谁拉起 serve**：agent 按需拉起（skill 写明：bridge status 报不可达 → 起 `edz bridge serve` 后台进程）；或用户双击 `scripts\bridge.bat`。不做开机自启、不做系统服务（过度设计）。
- 扩展 background 启动即试连 `ws://127.0.0.1:8765`，指数退避重连（1s→30s 封顶）；MV3 worker 休眠用 `chrome.alarms` 周期唤醒保活。
- CLI 未起 → 扩展静默重试，侧栏显示「CLI 未连接」（不影响现有本地转换功能，**桥接是增量不是前置**）。
- **配对（Q3 已裁决）**：首次 `edz bridge serve` 打印 6 位配对码 → 用户贴进扩展侧栏设置 → 换长效 token 存 `chrome.storage.local`；此后握手带 token。只绑 127.0.0.1，拒绝无 token/错 token 连接。
- **崩溃恢复**：serve 崩溃 → agent 下次 bridge status 发现不可达 → 重新拉起；扩展自动重连。无守护进程。

### 4.4 先决条件链（每层可检、失败可指引，M2 起强制）

命令执行前逐层检查，**任何一层不过 → 立即返回 exit 5 + 机器可读 error.code + 人话补救指引**，不盲发不静默等：

| 层 | 检查项 | 怎么检 | 失败 code | agent/用户补救 |
|---|---|---|---|---|
| P1 CLI 在场 | `edz info` 可执行 | agent 本地跑 | `cli.missing` | skill 指引下载/解压路径 |
| P2 桥可达 | serve 在监听 | `edz bridge status`（TCP 探测） | `bridge.down` | agent 拉起 `edz bridge serve` |
| P3 扩展在线 | ws 已握手 + 心跳新鲜（<60s） | serve 会话表 | `ext.offline` | 指引用户开浏览器/启用扩展；MV3 休眠由 alarms 自愈 |
| P4 **eleace 已登录** | 扩展对 eleace 发只读 REST 探针（如轻量列表端点），401/跳登录页 = 未登录 | 扩展侧执行，结果进 `getStatus` | `eleace.loggedOut` | **agent 只提醒用户去登录，绝不代登录、不碰凭据**（F2） |
| P5 design 页就绪 | 存在可见 `eleace.cn/design/*` 标签且页面 JS 上下文可用 | 扩展查 tabs + 注入探针 | `design.notOpen` / `design.notReady` | 指引用户打开目标 design 页（导入弹窗需要页面舞台） |
| P6 能力完整 | 该命令依赖的 AICmd/全局在**当前运行时**存在（§4.5） | hello 携带的 capabilities + 命令级细探 | `cap.missing` | 报告缺哪条、bundle 版本，降级或终止 |

- `getStatus` 返回完整快照：`{bridge, ext, login:{ok,orgId?}, designTabs:[{id,url,visible}], capabilities, bundle}`。**agent 每次写链前先调它**，一次拿全 P2-P6，不逐层试错。
- 登录探针**只读**（L1），失败不重试轰炸；session 过期发生在命令执行中途 → 扩展回 `error.code=eleace.loggedOut`，agent 停下汇报，不自动重发写命令。
- P4/P5 状态变化经事件上报（`login.changed` / `tab.visible`），agent 可主动提醒"登录掉了"。

### 4.5 AICmd 完整度（运行时探测，不信文档快照）

**事实依据（api-map.md，2026-12-05 实测）**：写入唯一入口 `window.AICmd.run`，29 条命令；另有 29 个 `window.*` 全局（读 10+ / 写若干），其中 3 个仅 `isPlatformUser` 挂载（实测当前账号不存在）；`create` 无 macro 类型，宏落图走独立链（api-map.md §7.4）；平台 action-plan 协议 cmd 仍限 29 条白名单。

**风险**：eleace 是无契约保证的第三方页面。bundle 一更新（当前快照 `index.94cfaf92.js`），命令名/参数/全局都可能变。**api-map 是历史快照不是承诺** → 完整度必须运行时验，不能只在文档里数 29。

设计：

1. **能力探测三层**（扩展侧，注入 MAIN world 只读执行）：
   - L-a 入口存在：`typeof window.AICmd?.run === 'function'`；
   - L-b 命令面：AICmd 内部命令表可枚举则枚举（源码级 `eG` 白名单）；不可枚举则按 api-map 29 条名单逐条 `typeof` 探（不执行写命令，只探存在性）；
   - L-c 关键全局：`showCurrentPage / showAiFeed / showProjectExtensions / collectAndSaveUsedParts` 等按白名单需要探。
2. **结果进 hello.capabilities**（§4.2），含 bundle 指纹（script src hash）。CLI 缓存；bundle 变了 → 重探 + 事件 `cap.changed`。
3. **命令↔能力映射表**（CLI 内置）：`importAds` 依赖导入链全局；`convertFile` 只依赖扩展自身 WASM（**不依赖 AICmd**，故 P6 对它恒过）；未来画布命令逐条声明依赖。缺依赖 → exit 5 `cap.missing`，附缺失清单。
4. **漂移处置**：探测发现名单外新命令 → 只记录不上白名单（白名单是安全边界不是能力边界，§6）；已知命令消失 → 该命令自动禁用 + agent 收到明确降级报告。**绝不"试一发看看"来探测写命令**。
5. 探测本身全只读（L1），登录前后都可跑（登录前探入口存在性，登录后探完整面）。

### 4.6 可扩展性（加东西不改骨架）

| 扩展轴 | 机制 | 成本 |
|---|---|---|
| **新页面命令**（AICmd 29 条逐步开放） | 白名单 = 数据表（cmd → 依赖能力 → 确认级别 L1/L2/L3 → 参数 schema），CLI 与扩展共享同一份 JSON 定义；加命令 = 加一行 + 过 §6 评审，不改协议 | 低 |
| **新客户端角色**（EPLAN 适配器、第二浏览器、CI） | hello.role 区分（extension/eplan/…）；serve 按 role 路由；写锁全局唯一（同刻只一个写命令） | 中，M5 |
| **新 agent 宿主**（WorkBuddy/Claude Desktop/Cursor） | MCP stdio 是标准面，任何 MCP 宿主零适配；不支持 MCP 的走 skill+shell `--json` | 零 |
| **协议演进** | hello.protocol 整数版本；CLI 拒绝高于自身支持的版本并回报范围；帧 type 未知一律忽略（前向兼容）；能力协商代替硬编码假设 | 低 |
| **新 skill** | `apps/skills/` 目录即包，互相独立共享 CLI（§5.3 族） | 零 |
| **转换引擎演进**（mapper Rust 化 / native 档） | `convertFile` 的 engine 参数（wasm/native），能力表声明哪个引擎可用；产物契约不变（baselines 回归） | M4 |

**反扩展性护栏**：白名单、三级闸门、凭据零经手、127.0.0.1 绑定是**不变量**，任何扩展不得绕过；协议加字段可以，改安全语义必须升 protocol 版本 + 重评审。

---

## 5. apps/skills 规格

### 5.1 形态

- 目录即 skill 包：`apps/skills/edz-eleace/`（首个），内含 `SKILL.md`（frontmatter: name/description/触发词）+ `references/`（命令面速查、错误码表、工作流示例）。
- 兼容 WorkBuddy skill 目录约定（`~/.workbuddy/skills/` 或项目 `.workbuddy/skills/`），亦兼容 Claude 式 SKILL.md 生态。**纯文本 + 少量示例，无二进制**。
- 分发：zip / git 子目录复制 / 未来 marketplace。版本与 CLI `edz info` 的 protocol 版本对齐。

### 5.2 SKILL.md 必含内容

1. **何时触发**：用户提到 EDZ/EPLAN 部件库/转 ADS/导入 eleace/私库。
2. **CLI 获取与自检**：`edz info` 验证可用；不可用时的指引。
3. **工作流**（人话→命令映射示例，v0.2 主链走扩展转换）：
   - 「把这个 edz 转成 ads」→ `edz bridge send convertFile`（扩展 WASM 链，文件路径过桥）→ 汇报材料数/诊断/待补。无桥时指引用户直接用扩展侧栏。
   - 「转换并导入我的 eleace 私库」→ `edz bridge status`（确认扩展在线+登录）→ `bridge send convertAndImport`（扩展内转换+开弹窗）→ **提醒用户去浏览器勾选并点确定** → 收 `import.result` → 汇报「弹窗已开，N 个材料待确认」。
   - 「我私库里有哪些符号库」→ `bridge send readContext`（只读，免确认，M4）。
4. **安全规矩（硬）**：入库确认永远人工；agent 不得代点；写命令必须 `requireConfirm:true`；失败如实报错不静默重试写操作。
5. **错误处置表**：exit 3 = 拉起 `edz bridge serve`；exit 5 按 error.code 走 §4.4 补救列（`eleace.loggedOut` = **提醒用户登录，绝不代登录**；`design.notOpen` = 指引开 design 页；`cap.missing` = 报告缺失能力并降级）；校验不过 = 展示诊断让用户裁决。
6. **写链前置纪律**：任何写链第一步必调 `getStatus` 拿 P2-P6 全快照（§4.4），不满足先补救再发令；bundle 漂移（`cap.changed`）时如实告知用户能力变化，不硬试。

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
| **M1 CLI 骨架** | `edz probe/extract/info --json` 单 exe（纯 Rust，无 JS 引擎）+ 独立 crate | probe/extract 与现有 native 链产物一致；exe 无外部依赖跑通 |
| **M2 桥接最小环** | `bridge serve/status/send` + 扩展 ws 客户端 + `getStatus/convertFile/importAds/convertAndImport` + 配对码 + 心跳重连 + `import.result` + **先决条件链 P1-P6（§4.4）+ AICmd 运行时探测（§4.5）** | agent 经 CLI 让扩展转换 ABB 并开弹窗成功；断连自愈；错 token 被拒；**未登录/无 design 页时 exit 5 + 正确指引，不盲发**；capabilities 与实测 29 条一致 |
| **M3 skill + MCP** | `apps/skills/edz-eleace/` + `edz mcp` stdio server | WorkBuddy 装 skill/配 MCP 后，人话「转换并导入」全链走通（入库人工点） |
| **M4 增强** | `import.confirmed` 事件 + readContext 白名单 + **可选** exe native 转换（Rust 提取+Node mapper 或 Rust 化） | agent 能汇报「已入库 N 个」；能答私库上下文；大文件 exe 通道产物与 baselines 一致 |
| **M5（未来）EPLAN 桥** | EPLAN 适配器接同一桥；`eplan-bridge` skill | EPLAN 项目 → EDZ → ADS → eleace 全链人话驱动 |

每期独立可用、向后兼容；M1 不依赖桥，M2 不依赖 skill，扩展离线功能全程不受影响。

---

## 8. 未来扩展位（本期只留命名空间）

- **EPLAN 侧**：EPLAN API（.NET/脚本）适配器作为桥的第二客户端（role:"eplan"），命令面 `eplan.*`（导出 EDZ/读项目部件/回写属性）。参考 `references-archive/eplan-scripting-skill`。
- **更多页面命令**：AICmd 29 条中画布写入类（create/place/save 等）逐条评审进白名单，每条带确认级别。
- **多 agent 并发**：桥支持多 CLI 客户端会话隔离；同一扩展同一时刻只接受一个写命令（队列+锁）。
- **自然语言直达页面**：远期 agent 意图 → 结构化 AICmd 参数（api-map.md 已是契约基础），但 L3 闸门不变。

---

## 9. 裁决记录（v0.2 经 §0.3 拷问后全部落定）

| # | 问题 | 裁决 | 依据 |
|---|---|---|---|
| Q1 | mapper(TS) 如何进单 exe | **不嵌 JS 引擎**。转换主链走扩展 WASM；exe native 转换 = M4 可选（Node mapper 或 Rust 化） | F4 转换与桥接独立；嵌引擎是过度设计，已有两条活路 |
| Q2 | 桥传输 | **本地 ws**（127.0.0.1:8765） | F7 载荷 10MB+ 超 NM 1MB 限；多端接入；免注册表 |
| Q3 | token 分发 | **首次配对码**：CLI 打印 6 位码 → 用户贴进扩展侧栏 → 换长效 token | 扩展读不到本地文件；配对成本一次性且极低 |
| Q4 | CLI crate 位置 | **apps/cli 独立 crate**，根 Cargo workspace 收编 | 依赖流向不变，edz-worker 保持纯引擎 |
| Q5 | MCP 与 skill 谁主 | **并存**：MCP 给工具面，skill 给工作流+安全规矩（薄） | 二者职责不重叠 |
| Q6 | 大载荷过桥 | **CLI 临时 http 端点**（127.0.0.1，一次性 token URL，取后即焚） | ws 分片复杂度高；http fetch 扩展原生支持 |

---

## 10. 与现有资产的关系（不重造清单）

| 现有 | 在新架构中的角色 |
|---|---|
| `crates/edz-worker` native 档 | CLI probe/extract 直接复用；M4 可选 native 转换的引擎 |
| `packages/ads-mapper` + 扩展 WASM 链 | **转换主链**（已真机验证），桥只是给它加一个 agent 入口 |
| `apps/extension` ea-import.ts | 桥的页面执行端，MAIN world 机制原样复用 |
| `docs/api-map.md` | readContext/未来写命令的契约唯一依据 |
| `scripts/e2e/baselines/` | 各期产物回归基准 |
| `apps/web` | 不动；人类 GUI 通道与 agent 通道并存 |
