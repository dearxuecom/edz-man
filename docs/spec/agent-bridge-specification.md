# Agent ↔ CLI ↔ eleace 桥接设计（v1.2）

> 状态：**M1-M4 已实现并验收**（2026-12-10）。`apps/cli/`（edz.exe：info/probe/extract/convert/validate/bridge/import/doctor/mcp）、
> `apps/skills/edz-eleace/`（SKILL + commands + workflows）、扩展零配对桥客户端 + 四态状态卡均落地。
> 验收：ABB/西门子 convert 与 Node 基准除 exportedAt 逐字段一致；MCP 冒烟 10/0；零配对 headless 7/0；大载荷 24MB 往返 5/0。
> 真机登录态断言（capabilities/login/import/readContext）需 headed 人工登录 eleace 一次（profile 持久化复用）。
> 目标读者：实现者 + desktop agent（WorkBuddy 等）。与 `development.md` 冲突时以实测为准并回写本文。
> 术语：NL=自然语言；MCP=Model Context Protocol（agent 调外部工具的标准接口）；ws=WebSocket；NM=Chrome Native Messaging（扩展↔本地 exe 官方通道，单消息 1MB 上限）。

---

## 1. 愿景与架构

**一句话**：desktop agent 用自然语言下达意图 → skill/MCP 翻译成结构化命令 → `edz` CLI（三平台单文件）完成转换与调度 → Chrome 扩展在 eleace 页面落地 → 结果沿原路返回 agent。

```
用户（自然语言）
  ↕
Desktop Agent（WorkBuddy / Claude Desktop / Cursor …）
  ↕  ① skill（工作流+安全规矩）+ MCP/stdio 或 shell --json
apps/cli —— edz（Rust 单文件，内嵌转换引擎；Win/macOS/Linux）
  │   ├─ 转换：edz → ads（Rust 提取 + 内嵌 mapper，native 档无 WASM 内存顶）
  │   └─ ② 桥接：本地 WebSocket（127.0.0.1）
  ↕
apps/extension —— Chrome MV3（持有 eleace 登录态 + 页面上下文）
  ↕  ③ MAIN world 注入（已有 ea-import.ts 机制）
eleace.cn/design —— 导入弹窗 / AICmd.run(...) / REST 读上下文
```

**角色分工**：agent 是意图之脑，CLI 是转换+调度之手，扩展是页面之手，人是最终确认者。

**双向性**：agent→页面下命令；页面事件（弹窗结果/入库确认/登录态变化）回流 CLI→agent，agent 用自然语言汇报与追问。

### 1.1 三个模块职责边界

| 模块 | 是什么 | 负责 | 绝不负责 |
|---|---|---|---|
| **apps/cli** | 单文件 `edz`（Windows 为 `edz.exe`；Rust，复用现有 crates + 内嵌 mapper dist，三平台 §3.1.1） | **转换（edz→ads，含大文件）**、探测/校验、桥接会话管理、命令路由、结果/事件回传 | 不直连 eleace 服务器；不代用户确认入库；不存用户凭据 |
| **apps/extension** | 现有 MV3 扩展（演进） | 页面侧执行（导入弹窗/AICmd/REST 读）、登录态持有、人工确认 UI、事件上报；WASM 离线转换保留为无 CLI 时的人类兜底 | 不主动连外网；桥未连时离线功能照常 |
| **apps/skills** | 纯文本能力包（SKILL.md + references），装进 WorkBuddy 等 | 教 agent：命令面、工作流、错误处置、安全规矩 | 不含可执行逻辑；不存凭据 |

---

## 2. 设计约束（不可再拆的事实 → 架构推论）

| # | 事实 | 推论 |
|---|---|---|
| F1 | eleace 写入能力（AICmd 29 条命令）**只存在于登录后网页的 JS 上下文**，无对外写 API | 任何写入必须有代码跑在那个页面里 |
| F2 | 登录态（cookie/session）在**用户浏览器**里 | exe 自己发 HTTP 做不到，也不该拿用户凭据 |
| F3 | 往页面注入代码的合法机制只有**浏览器扩展** | 扩展这一跳不可省 |
| F4 | 转换是纯计算，不需登录态/页面；**WASM 有 512MB/3072MB 内存顶，大文件必须 native** | 转换放本地 exe（native 档 2GB），扩展 WASM 只作离线兜底 |
| F5 | desktop agent 能调本地程序（shell/MCP），**不能直接操作用户浏览器页面** | agent 与页面之间必须有本地中间人。**解法就是桥**：CLI `bridge serve` 监听 127.0.0.1（默认 47632，§4.1），扩展 service worker 作为 ws **客户端主动外连**（扩展连本地回环是 Chrome 允许的标准能力，无需 NM/注册表/调试端口）；agent↔CLI 走 shell/MCP。两段接起来 = agent↔扩展全链双向（§4） |
| F6 | 入库是**不可逆写操作** | 最终确认必须是人，任何自动化不得替代 |
| F7 | ADS 包可达 10MB+ | 扩展↔exe 通道必须能过大载荷 → NM 1MB 上限不够，用本地 ws + 临时 http 端点 |
| F8 | eleace 是**无契约保证的第三方页面**：AICmd/全局随 bundle 更新可能变（api-map 只是 2026-12-05 快照）；登录态会过期 | 能力**运行时探测**（§4.5）；先决条件**每次写链前检查**（§4.4） |

**由事实推出的最短链**：F1+F2+F3 ⇒ 必须有扩展；F5 ⇒ 必须有本地中间人；F4 ⇒ 中间人承担转换（大文件唯一活路）；F6 ⇒ 终点是"弹窗+人工点确定"；F7 ⇒ ws+http 端点；F8 ⇒ 先决条件层+能力协商层（全只读）。

`agent → edz → 扩展 → 页面弹窗 → 人`，每一跳都有不可删的理由。CDP 调试端口直操浏览器权限过大且不稳定，只作开发调试，不作产品通道。

---

## 3. apps/cli 规格

### 3.1 形态与转换引擎

- **单文件可执行**：独立 `apps/cli` crate（根 Cargo workspace 成员），path 依赖 `crates/edz-worker`。名称 `edz`（Windows `edz.exe`），解压即用，无安装器；三平台构建见 §3.1.1。
- **转换引擎内嵌，真单 exe**：
  - Rust 侧：`edz-worker` native 档解包/提取（≤2GB，无 WASM 内存顶）。
  - mapper 侧：`packages/ads-mapper` dist 用 esbuild 打成**单文件 IIFE**（pako/zod/uuid 全内联，纯计算无 Node API），`include_bytes!` 进 exe，用**内嵌 QuickJS（rquickjs）**执行。
  - **同一份 mapper dist** 供 exe 与扩展 WASM 链使用，构建期 sync 脚本校验一致 → 无第二份实现漂移。
  - 不依赖本机 Node；不嵌 V8/deno 级重型运行时（QuickJS ~1MB 级，mapper 是 JSON 变换，性能足够；验收以 baselines 逐字段一致 + ABB/西门子真样本跑通为准）。
- 大文件是 exe 转换的**存在理由**（F4）：超 WASM 预算的 edz 只有 native 通道能转，`edz convert` 是核心命令不是增强。

### 3.1.1 平台策略：**Windows 优先**，macOS/Linux 后置

- **本期（M1-M4）只做 Windows**：开发、真机验证、分发全在 Windows（现有环境）。mac/Linux 不发版、不验收、skill 不写其指引。
- 架构不锁死平台（见下），后置时只加构建/分发/脚本层，不动命令面/协议/产物契约。

**全链无平台锁定点**（后置可行性依据，非本期承诺）：Rust crates（edz-worker 仅 wasm32/not-wasm32 两档 cfg，无 Windows 专属依赖）、QuickJS（rquickjs，纯 C，三平台可编译）、mapper dist（纯 JS）、ws 回环 + http 端点（各 OS 行为一致）、Chrome 扩展（同一份 zip 三平台通用）。桥协议不用 NM → **零注册表/零系统安装步骤**，这正是选 ws 的红利之一。

| 项 | 约定 |
|---|---|
| 构建目标 | `x86_64-pc-windows-msvc` → `edz.exe`；`aarch64-apple-darwin` + `x86_64-apple-darwin` → `edz`（或 lipo universal）；`x86_64-unknown-linux-gnu`（musl 静态可选）→ `edz` |
| 产物命名 | `edz-<version>-<target>.{zip,tar.gz}`，解压即用；skill 里 `edz info` 自检不区分平台 |
| 路径 | CLI 内部一律 `std::path`，禁手写 `\`/`/` 拼接；edz/ads 路径参数接受两分隔符（Windows）；临时 http 端点落盘文件用系统 temp 目录 API |
| 拉起 serve | Windows：`scripts\bridge.bat`；macOS/Linux：`scripts/bridge.sh`；agent 拉起方式三平台同（后台进程 + `--json`） |
| macOS 签名 | 未签名二进制有 Gatekeeper quarantine：分发说明写明 `xattr -d com.apple.quarantine edz` 或右键打开；正式分发再上签名+公证（本期不做） |
| 回环端口 | 127.0.0.1 默认 47632（候选段 47632-47641，§4.1）跨平台一致；Linux 无防火墙弹窗，Windows 首次监听可能弹防火墙授权（仅回环通常不弹，文档备注） |
| CI 验收 | 本期 Windows 单平台验收；mac/Linux 解锁时再加 CI matrix（各平台 ABB 产物与 baselines 一致才发版） |

**平台差异只允许出现在**：构建/分发/拉起脚本层。命令面、协议、产物契约、安全模型跨平台**完全一致**，skill 一份通吃（后置零重写）。

### 3.2 命令面（stdout JSON，exit code 语义化）

```
edz probe <file.edz>                  # 容器/部件数/预算判定（M1）
edz extract <file.edz> -o inter.json  # Rust 提取中间模型（M1）
edz convert <file.edz> [-o out.ads]   # 完整转换，内嵌 mapper（M1 核心）
edz validate <file.ads>               # ADS 结构校验，内嵌 zod schema（M1）
edz info                              # 版本/能力/protocol + mapper/skill 指纹（agent 自检，M1）
edz skills list                       # 内嵌 agent 指令清单 + bundle 指纹（薄壳化，§5.1）
edz skills get <core|commands|workflows> [--full] [--raw]  # 现吐与 exe 同版本的指令正文
edz skills install [--dir D] [--force]  # 装分发薄壳到宿主 skills 目录（只写一个文件，不删东西）
edz audit [--tail N]                  # 本地审计留痕查询（§6.4；默认 20 条，上限 1000）
edz doctor [--json] [--fix]           # 环境体检：全链逐层检查+诊断+可修项自动修（M2，§3.3）
edz import <file.edz|file.ads> [--wait]  # 编排：必要时 convert → 桥发 importAds → 等弹窗结果（M2）
edz bridge serve [--daemon] [--port 47632]  # 起桥接服务（--daemon 后台守护无窗口；占用自动顺延，§4.1）
edz bridge stop                       # 停自家 serve（核实 pid 命令行后按 pid 终止，绝不按映像名杀）
edz bridge status                     # P2-P6 全快照（M2，§4.4）
edz bridge send <command> [--args JSON] [--wait]  # 向扩展发命令（调试/脚本用，M2）
edz mcp                               # stdio MCP server，命令面暴露为 tools（M3）
```

- 所有命令支持 `--json`：`{ok, data, error:{code,message}}`。
- 退出码：0 成功 / 1 业务失败（校验不过等）/ 2 用法错 / 3 桥接不可达 / 4 用户拒绝确认 / 5 先决条件不满足（`error.code` 细分，§4.4）。
- **MCP 是 agent 首选接入**：任何 MCP 宿主配一条即接入；不支持 MCP 的宿主走 skill + shell `--json`。skill 与 MCP 并存：MCP 给结构化工具面，skill 给工作流知识+安全规矩（薄纯文本层）。
- **stdout JSON 的唯一例外**：`skills get --raw` 直出 markdown（给人读/存文件），与 `doctor` 缺省人读表格同一惯例。要机器解析就别加 `--raw`。

### 3.3 doctor（环境体检，M2）

**定位**：`getStatus` 是写链前的快速快照（只查过桥必需项）；`doctor` 是**全链诊断**——用户说"不工作了"/agent 排障时跑，逐项给 ✅/❌ + 原因 + 下一步。skill 与 CLI 共用同一套检查（skill 教 agent 调 `edz doctor`，不自己发明检查步骤）。

**检查清单（顺序执行，每项独立报告，不因前项失败跳过后续可查项）**：

| # | 检查 | 怎么查 | ❌ 时的报告与指引 |
|---|---|---|---|
| D1 CLI 自身 | 版本/protocol/内嵌 mapper dist hash 与扩展侧声明一致性 | `edz info` 内部 | 版本漂移 → 指引更新哪一侧 |
| D2 端口/serve | 发现文件 `bridge.json` 存在？端口在听？**hello 握手成功**（防假桥）；被别的进程占用则识别 PID | 读发现文件 + ws 试连握手 | `--fix` 可拉起 serve；他人占 port → serve 自动顺延候选段（§4.1），全占则报 PID |
| D3 浏览器进程 | Chrome/Edge 是否在跑（Windows：进程枚举，只读） | 进程表 | 指引开浏览器 |
| D4 扩展连接 | ws 握手完成？心跳新鲜（<60s）？extVersion？ | serve 会话表 | 未连 → 指引检查扩展已启用/重载扩展；已连但心跳旧 → MV3 休眠，alarms 自愈或点侧栏唤醒 |
| D5 扩展身份 | 握手 Origin 校验通过（chrome-extension://，零配对） | 握手记录 | 失败 → 指引重载扩展/确认扩展来源 |
| D6 eleace 登录 | 只读 REST 探针（同 P4） | 扩展执行 | **只提醒用户登录，绝不代登录**；附登录页 URL |
| D7 design 页 | 可见 design 标签清单 + 页面 JS 就绪（同 P5） | 扩展查 tabs+探针 | 列出已开标签；无 → 指引打开目标页 |
| D8 能力完整 | capabilities vs 命令白名单依赖表（同 P6/§4.5）；bundle 指纹 vs 上次快照 | hello 数据+细探 | 缺失清单 + bundle 变了则明示"页面已更新，X 命令暂禁用" |
| D9 转换引擎自检 | 内嵌 QuickJS 跑 mapper 冒烟（内置微型样本，秒级） | 本地 | 引擎坏 → 报告 exe 损坏，指引重新下载 |
| D10 工作目录可写 | `%LOCALAPPDATA%\edz\work`（`EDZ_WORK_DIR` 可重定向）可写；**绝不在调用方 cwd 建目录**（agent 可能从用户主目录调 edz） | 本地写删探针 | 不可写 → 报路径 + 指引查权限/余量 |
| D11 宿主技能安装 | `~/.workbuddy/skills/edz-eleace/SKILL.md` 存在且与本 exe 内嵌薄壳逐字同源（版本漂移检测） | 本地读文件比对 | 未装 → `--fix` 可代装（只写一个文件，不删任何东西）；不同源 → 只指引 `edz skills install --force`，不自动覆盖 |
| D12 exe 可达性 | 当前 exe 是否在 `PATH`（宿主 agent 能否直接调 `edz`） | 本地 PATH 扫描 | 不在 → 只报 exe 目录 + 指引加 PATH；**绝不自动改用户环境变量** |
| D13 磁盘余量 | 工作目录所在盘可用空间（Win32 `GetDiskFreeSpaceExW` / `df -Pk`） | 本地 | <512MB → ❌ 指引先清盘；<2GB → ⚠️ 提醒大文件转换前留空间 |

**输出**：人读表格（默认）或 `--json`：`{ok, checks:[{id, name, status:"pass|fail|warn|skip", detail, remedy, fixable}], summary}`。exit 0 全过 / 1 有 fail / 5 仅先决条件类 fail（与 §4.4 语义一致）。

**`--fix` 边界（硬）**：只自动修**本机自有组件**——拉起 serve（D2）、装宿主技能薄壳（D11，只写一个文件）。**绝不**：代登录（D6）、替用户开/关浏览器或标签（D3/D7 只指引）、改扩展设置（D5 只指引重载）、碰用户文件。写操作相关修复一律停在"指引"，与三级闸门一致。

### 3.4 转换基线与引擎路由

- native 档限额：解包 ≤2GB、内联 ≤256MB（3D ≤128MB）、单资产 ≤8MB/3D ≤24MB。
- **产物契约唯一**：与 `scripts/e2e/baselines/` 除 exportedAt 逐字段一致 = 回归通过。诊断/报告/待补清单语义不变（FEATURE_APPROX、NAME_OVERRIDE、edzImport 留证）。
- **agent 链一律 exe 转换**（单一路径，大文件天然覆盖）；扩展 WASM 链保留给无 CLI 场景的人类离线使用，两侧产物契约相同。
- **无 CLI 时的大文件（人类离线场景，不留死路）——已实现（`ads-import-e2e` headed 13/0）**：扩展侧栏 `probe` 判定超 WASM 预算 → **不硬转**（OOM 假死是最差体验），文案给人话三条活路：① 调高解包上限再试（≤3072MB 硬顶）② 对 AI 助手说「用 edz 把这个文件转成 ads」（本机转，多大都行）③ 拿到 .ads 拖回侧栏直接导入；**禁止出现 bat/命令/端口/仓库路径等开发者黑话**。侧栏拖放区同时收 `.edz/.ads`：`.ads` 只走 `unpackAds + validateAds`（**不经 WASM 转换**，故无 3GB 解包顶），校验通过 → 复用同一 `importAdsToEleace` 弹窗链；解压失败/校验不过如实报错并禁导。入库仍人工点确定。
- `edz import` 内部路由：入参是 .edz → 先 convert；是 .ads → 直接过桥。ads 载荷两段（§4.2 实测）：CLI→桥 putPayload 走 ws 单帧（base64，帧上限 256MiB）；桥→扩展走临时 http 端点（一次性 URL，取后即焚）。

**大文件全链闭环（每一跳的预算与超限处置，不留断头路）**：

```
大 edz（超 WASM 512MB/3072MB 顶）
 → ① edz convert：native 档 2GB，无 WASM 顶（CLI 本地，M1）
 → ② ads 产物（可达 10MB+，甚至更大）：CLI 临时 http 端点，扩展 fetch（③）
 → ③ 扩展下载 ads：service worker fetch 到内存/IndexedDB，不经页面 JS 堆
 → ④ 导入弹窗：ea-import 在页面内构建弹窗（现有机制，ABB 276 材料已真机验证）
 → ⑤ 人点确定 → eleace 服务端入库（页面自身上传链，扩展不代传）
```

| 跳 | 预算/风险 | 超限处置（必须实现，不是"以后再说"） |
|---|---|---|
| ① edz→ads | native 解包 ≤2GB；超 2GB 的 edz | `probe` 预判 → exit 1 `input.tooLarge`，报告实际大小与上限，**不进转换** |
| ② ads 过桥 | ws 帧上限 256MiB（putPayload base64 单帧）+ http 端点无 NM 1MB 限；内存（payload 全量驻桥内存 HashMap） | doctor D10 预检；西门子级 gzip ~15MB→base64 ~20MB 在限内；24MB 合成往返实测 5/0。超大包（>256MiB base64）需分块（当前样本未触及） |
| ③ 扩展取 ads | service worker 内存（Chrome 无硬顶但几百 MB 级会卡）；**页面 JS 堆才是真瓶颈** | 扩展侧 `probe` 报告 ads 字节数；>50MB 走 IndexedDB 暂存分块读；弹窗构建按需流式，不整包 JSON.parse 驻页面堆 |
| ④ 弹窗渲染 | 材料数极大时 DOM 卡顿（现有弹窗为数百材料设计） | 材料数 >2000 → 弹窗分页/虚拟列表（M2 实测 ABB 276 无虞；上限阈值实现期实测定） |
| ⑤ 入库上传 | eleace 服务端自身的请求体上限（**未知，第三方黑盒**） | 实测探明（用递增样本试到拒绝为止，只读性质试探不算写）；探明前 `importAds` 对超限 ads 先警告；服务端拒 → 如实报错，不重试轰炸 |

- **原则：每跳先 probe 后执行**。`edz probe` 报 edz 大小/预算判定；`importAds` 前扩展报 ads 大小/材料数判定。任何一跳超限 → 明确 exit code + 哪一跳 + 实际上限，**绝不静默截断或假成功**。
- ⑤ 是外部黑盒，上限探明前列为 M2 验收项（ABB/西门子真样本全链含入库成功 = 已知范围内闭环成立）。

---

## 4. 桥接通道（CLI ↔ 扩展）

### 4.1 传输：本地 WebSocket

CLI `bridge serve` 监听 `127.0.0.1`，**默认端口 47632**（端口策略见下），扩展 background/service worker 连接。理由：ADS 载荷 10MB+ 超 NM 1MB 上限；ws 双向天然、支持多客户端（未来 EPLAN 适配器同接）、免注册表。NM 与混合方案不取（分片复杂度/注册表安装/生命周期绑扩展）。

**端口策略（v1.1 裁决）**：
- **不用 8765**：虽非 IANA 知名服务，但它是本地开发工具的"顺手默认值"重灾区（Home Assistant 旧版、各类 ws demo/教程/脚手架），开发机上撞车概率不低。
- **默认 47632**：>32768 的高位注册段、无知名服务绑定、非常见教程默认值。**本机实测** Windows 临时端口范围 1024 起（`netsh int ipv4 show dynamicport tcp`），任何固定端口都可能被出站连接临时占用 → 端口"特别"只降低撞车概率，**不能消除**，必须配下面的机制。
- **绑定失败自动让位**：serve 启动若 47632 被占 → 顺延尝试 47633…47641（10 个候选）→ 实际端口写入发现文件 `%LOCALAPPDATA%\edz\bridge.json`（`{port, pid, protocol}`，原子写）。全被占 → exit 1 `bridge.portExhausted`，doctor 报占用者 PID。
- **扩展发现机制（连接状态探测的根，零配对傻瓜式）**：扩展不硬编码端口、**不需要用户贴任何配对码**——启动/唤醒自动按候选段 47632-47641 逐个短探（每端口 ws 试连 + hello，超时 500ms），命中即锁定并记 `chrome.storage.local`。CLI 换端口后扩展最迟一轮重连周期内自动跟上新端口，全程无用户操作。
- **身份验证防假桥（Origin 校验，替代配对码）**：端口可能被**别的进程**占着监听。扩展连上后必须完成 hello 握手（protocol 匹配 + Origin 校验）才认定是 edz 桥；握手失败 → 视为未找到，继续探下一候选。doctor D2 同样以"握手成功"为准，不是"端口有人听"就算过。
  - **extension 角色**：Origin 必须是 `chrome-extension://`（或 `moz-extension://`）。Origin 是浏览器对 ws 强制携带的真实来源头，**网页 JS 无法伪造**——恶意网站的 Origin 是 http(s)://，一律拒。这比人工贴码更安全（无码可泄露）且零操作。
  - **cli 角色**：必须**无 Origin**（本机非浏览器进程才可发无 Origin 的 ws；浏览器页面一律带 Origin）。
  - 入库永远人工点确定（L3 闸门）不变——即使连接被冒用，也写不进任何数据。

**为什么这不算"agent 直操浏览器"**：连接方向是**扩展主动外连本地回环**（Chrome 对扩展连 localhost ws 无特殊限制，标准 Web API），不是外部进程注入浏览器。agent 始终只跟 CLI 说话，浏览器控制权没有外泄。
**实现注意**：现 `wxt.config.ts` host_permissions 仅 `https://*.eleace.cn/*`；M2 需加 `http://127.0.0.1/*`（service worker fetch 临时 http 端点受 host 权限约束；ws 连接不受此限）。

### 4.2 协议（JSON 帧，ws text message）

```jsonc
// 握手（扩展→CLI）；身份靠浏览器强制的 Origin 头（零配对，无 token 字段）
// capabilities 由扩展连上后补发（type:"capabilities" 帧）
{"type":"hello","role":"extension","extVersion":"0.2.0","protocol":1}
// CLI→扩展 命令
{"type":"cmd","id":"c1","cmd":"importAds","args":{"adsUrl":"http://127.0.0.1:.../one-shot-token"},"requireConfirm":true}
// 扩展→CLI 结果
{"type":"result","id":"c1","ok":true,"data":{"modalFound":true,"materialCount":276}}
// 扩展→CLI 事件（主动上报）
{"type":"event","event":"import.result","data":{"modalFound":true,"materialCount":276}}   // M2
{"type":"event","event":"import.confirmed","data":{"ok":true,"materialCount":276,"pageId":"..."}} // M4 入库成功
{"type":"event","event":"import.confirmed","data":{"ok":false,"reason":"cancelled","materialCount":276,"cancelledAt":1796879682758}} // M4 用户点取消
{"type":"event","event":"login.changed","data":{"ok":false}}
{"type":"event","event":"tab.visible","data":{"url":"https://www.eleace.cn/design/..."}}
// 心跳
{"type":"ping"} / {"type":"pong"}
```

- `id` 关联请求/响应；超时默认 30s。
- **大载荷（实测两段）**：CLI→桥 `putPayload` 把 ads gzip base64 作**单条 ws 文本帧**上传（`ws_config()` 帧上限放宽到 256MiB，默认 16MiB 会拒西门子级 ~20MB；serve 接收侧与 cli 发送侧同配），桥存内存 HashMap 回一次性 token URL；桥→扩展 `importAds` 帧里只传 URL，扩展 fetch 临时 http 端点（同端口 `/payload/<token>`）取，**取后即焚**。`serve_payload` 写完半关写侧（FIN）+ drain 到 EOF，防大响应体被 RST 截断。
- **命令白名单（M2）**：`getStatus`、`importAds`（开弹窗）。`readContext`（REST 只读）M4 进。**AICmd 其余写入命令不开放**，逐条评审后加（每条过 §6 确认策略）。转换不在白名单——它在 exe 本地完成（§3.4），桥只传产物与控制。
- 事件面：M2 只回 `import.result`（弹窗开成功/失败+材料数）；`import.confirmed` M4 —— MAIN world 观察器跟踪弹窗按钮，`reason` 取值 `cancelled`（用户点取消）/ `modalClosed`（弹窗自行消失且此前已点确定）；成功入库时 `ok:true` + 入库数。**agent 收到 `cancelled` 如实转告，绝不重发导入**。
  - 实现注意（实测踩坑）：Ant Design 两汉字按钮文案带空格（「确 定」「取 消」），匹配前必须 `textContent.replace(/\s+/g,'')`；观察器必须**分别**记录 `clicked` 与 `cancelled` 两个标志，否则「点取消」被当成「什么都没发生」而永不上报。

### 4.3 连接生命周期

- **谁拉起 serve**：agent 按需拉起（skill 写明：bridge status 报不可达 → `edz bridge serve --daemon`）；或用户双击 `scripts\bridge.bat`（它也是拉守护即退，**不留黑窗口**）。不做开机自启、不做系统服务/注册表。
  - **守护实现（用户裁决：黑窗口留着别关会坑新手）**：`--daemon` = detached 无窗口子进程（Windows `DETACHED_PROCESS|CREATE_NEW_PROCESS_GROUP|CREATE_NO_WINDOW`；unix `process_group(0)`），父进程/控制台退出不影响；**幂等**（发现文件在且 TCP 可达 → 直接返回现有 pid）；等就绪（≤5s）后回报实际端口；日志追加 `%LOCALAPPDATA%\edz\serve.log`（>4MB 截半滚动）。
  - **停止**：`edz bridge stop` 先用 CIM/`/proc` 核实该 pid 命令行确实是 edz bridge serve（防 pid 复用误杀），再按 pid 终止并清发现文件。**绝不按映像名杀。**
- 扩展 background 启动即试连，指数退避重连（1s→30s 封顶）；MV3 worker 休眠用 `chrome.alarms` 周期唤醒保活。
- CLI 未起 → 扩展静默重试，离线转换不受影响（**桥接是增量不是前置**）。
- **扩展侧连接状态探测（侧栏常显状态灯，四态）**：
  | 态 | 判定 | 侧栏显示 + 动作 |
  |---|---|---|
  | `disconnected` | 候选段全探失败 | 红「转换助手未启动」+「对你的 AI 助手说『启动 edz 桥』即可」（不影响离线转换） |
  | `handshaking` | ws 通但 hello 未完成 | 黄「连接中…」；握手失败 → 继续探下一候选端口 |
  | `connected` | 握手完成 + 心跳新鲜 | 绿「转换助手已连接」+「转换与导入就绪」 |
  | `stale` | 心跳 >60s 未回 | 黄「连接不稳定」→ 主动 ping 一次，失败即转 disconnected 重探 |
  **文案铁律（用户裁决）**：用户不知道 CLI/桥/端口/仓库路径是什么。状态卡只说「转换助手」+ 一句人话动作；
  **禁止出现 `bridge.bat`、`edz bridge serve`、端口号、仓库相对路径**。启动助手的正路 = 用户对 agent 说一句话（agent 走 `--daemon`），
  不是让用户去找脚本。技术细节留给 `edz doctor`（agent/开发者用）。
  状态变化写 `chrome.storage.local` 供侧栏/doctor 读取；MV3 worker 被 alarms 唤醒时先刷新状态再干活。
- **零配对（v1.2 裁决，傻瓜式）**：没有任何配对码/token 交换。扩展启动即自动扫候选段，hello 握手（Origin 校验 + protocol 匹配）通过即连。身份安全靠浏览器强制的 Origin 头（§4.1）：extension 必须 chrome-extension://，cli 必须无 Origin；恶意网页无法伪造 Origin，连不进来。只绑 127.0.0.1，不开放局域网。入库永远人工点确定（L3）是最后一道闸。
- **崩溃恢复**：serve 崩溃 → agent 下次 bridge status 发现不可达 → 重新拉起；扩展自动重连。无守护进程。

### 4.4 先决条件链（每层可检、失败可指引，M2 起强制）

命令执行前逐层检查，**任何一层不过 → 立即返回 exit 5 + 机器可读 error.code + 人话补救指引**，不盲发不静默等：

| 层 | 检查项 | 怎么检 | 失败 code | agent/用户补救 |
|---|---|---|---|---|
| P1 CLI 在场 | `edz info` 可执行 | agent 本地跑 | `cli.missing` | skill 指引下载/解压路径 |
| P2 桥可达 | serve 在监听 | `edz bridge status`（TCP 探测） | `bridge.down` | agent 拉起 `edz bridge serve --daemon` |
| P3 扩展在线 | ws 已握手 + 心跳新鲜（<60s） | serve 会话表 | `ext.offline` | 指引用户开浏览器/启用扩展；MV3 休眠由 alarms 自愈 |
| P4 **eleace 已登录** | 扩展对 eleace 发只读 REST 探针（轻量列表端点），401/跳登录页 = 未登录 | 扩展侧执行，结果进 `getStatus` | `eleace.loggedOut` | **agent 只提醒用户去登录，绝不代登录、不碰凭据**（F2） |
| P5 design 页就绪 | 存在可见 `eleace.cn/design/*` 标签且页面 JS 上下文可用 | 扩展查 tabs + 注入探针 | `design.notOpen` / `design.notReady` | 指引用户打开目标 design 页（导入弹窗需要页面舞台） |
| P6 能力完整 | 该命令依赖的 AICmd/全局在**当前运行时**存在（§4.5） | hello 携带的 capabilities + 命令级细探 | `cap.missing` | 报告缺哪条、bundle 版本，降级或终止 |

- `getStatus` 返回完整快照：`{bridge, ext, login:{ok,orgId?}, designTabs:[{id,url,visible}], capabilities, bundle}`。**agent 每次写链前先调它**，一次拿全 P2-P6，不逐层试错。
- 登录探针**只读**（L1），失败不重试轰炸；session 过期发生在命令执行中途 → 扩展回 `error.code=eleace.loggedOut`，agent 停下汇报，不自动重发写命令。
- P4/P5 状态变化经事件上报（`login.changed` / `tab.visible`），agent 可主动提醒"登录掉了"。
- `edz convert/probe/validate` 是纯本地命令，只需 P1；P2-P6 只约束过桥命令。

### 4.5 AICmd 完整度（运行时探测，不信文档快照）

**事实依据（api-map.md，2026-12-05 实测）**：写入唯一入口 `window.AICmd.run`，29 条命令；另有 29 个 `window.*` 全局（读 10+ / 写若干），其中 3 个仅 `isPlatformUser` 挂载（实测当前账号不存在）；`create` 无 macro 类型，宏落图走独立链（api-map.md §7.4）；平台 action-plan 协议 cmd 仍限 29 条白名单。

**风险（F8）**：bundle 一更新（当前快照 `index.94cfaf92.js`），命令名/参数/全局都可能变。api-map 是历史快照不是承诺 → 完整度必须运行时验。

设计：

1. **能力探测三层**（扩展侧，注入 MAIN world 只读执行）：
   - L-a 入口存在：`typeof window.AICmd?.run === 'function'`；
   - L-b 命令面：AICmd 内部命令表可枚举则枚举（源码级 `eG` 白名单）；不可枚举则按 api-map 29 条名单逐条探存在性（不执行写命令）；
   - L-c 关键全局：`showCurrentPage / showAiFeed / showProjectExtensions / collectAndSaveUsedParts` 等按白名单需要探。
2. **结果进 hello.capabilities**（§4.2），含 bundle 指纹（script src hash）。CLI 缓存；bundle 变了 → 重探 + 事件 `cap.changed`。
3. **命令↔能力映射表**（CLI 内置）：`importAds` 依赖导入链全局；未来画布命令逐条声明依赖。缺依赖 → exit 5 `cap.missing`，附缺失清单。
4. **漂移处置**：名单外新命令 → 只记录不上白名单（白名单是安全边界不是能力边界，§6）；已知命令消失 → 该命令自动禁用 + agent 收到明确降级报告。**绝不"试一发看看"来探测写命令**。
5. 探测全只读（L1），登录前后都可跑（登录前探入口存在性，登录后探完整面）。

### 4.6 可扩展性（加东西不改骨架）

| 扩展轴 | 机制 |
|---|---|
| **新页面命令**（AICmd 逐步开放） | 白名单 = 数据表（cmd → 依赖能力 → 确认级别 L1/L2/L3 → 参数 schema），CLI 与扩展共享同一份 JSON 定义；加命令 = 加一行 + 过 §6 评审，不改协议 |
| **新客户端角色**（EPLAN 适配器、第二浏览器、CI） | hello.role 区分（extension/eplan/…）；serve 按 role 路由；写锁全局唯一（同刻只一个写命令） |
| **新 agent 宿主** | MCP stdio 标准面，任何 MCP 宿主零适配；不支持 MCP 的走 skill+shell `--json` |
| **协议演进** | hello.protocol 整数版本；CLI 拒绝高于自身支持的版本并回报范围；未知帧 type 一律忽略（前向兼容）；能力协商代替硬编码假设 |
| **新 skill** | `apps/skills/` 目录即包，互相独立共享 CLI（§5.3） |
| **mapper 演进** | dist 单源（exe 内嵌与扩展 WASM 共用），升级 = 换 dist + baselines 回归，两侧同步生效 |

**不变量护栏**：白名单、三级闸门、凭据零经手、127.0.0.1 绑定，任何扩展不得绕过；协议加字段可以，改安全语义必须升 protocol 版本 + 重评审。

---

## 5. apps/skills 规格

### 5.1 形态：**薄壳 + exe 自吐正文**（2026-12-10 用户裁决）

**问题**：skill 文本与 exe 分头分发 → 改了命令面忘同步 skill，agent 照旧文档发旧命令（版本漂移）。
**解法**：正文内嵌进 exe，分发出去的 SKILL.md 只是**发现用薄壳（discovery stub）**。

```
apps/skills/edz-eleace/**                      ← 唯一真源（人手改这里）
   │ node scripts/build-skill-embed.mjs [--check]
   ├─→ apps/cli/embed/skills/*.md + skills.sha256   ← include_str!；`edz skills get` 现吐
   └─→ apps/skills/dist/edz-eleace/SKILL.md         ← 分发薄壳；`edz skills install` 装它
```

- **真源**：`SKILL.md`（frontmatter: name/description/触发词）+ `references/`（命令面速查、错误码表、工作流示例）。
- **内嵌**：`skills.rs` 只 `include_str!`，**不复制任何指令文本**（与 embed.rs 对 mapper 同一规矩）。
  归一化只做两件事：CRLF→LF（Windows git autocrlf 会误报漂移）、剥 frontmatter（宿主发现用，薄壳已抄一份）。
- **薄壳必含**：① frontmatter **抄真源**（触发词是宿主发现技能的唯一依据）；② 指向 `edz skills get core` 的引导；
  ③ **内联 §0 硬规矩**——宿主可能先动手再读文档，安全底线必须在发现阶段就在场，不能等 agent 去 get。
- **指纹**：`skills.sha256` 的 `bundle` 行（整包 sha256）由 `edz info` 回显 → agent 可判指令是否更新过。
- **install 边界（硬）**：只写 `<skills 根>/edz-eleace/SKILL.md` **一个文件**；已存在且内容不同 → 需 `--force`；
  **绝不删除任何东西**（同目录用户文件实测不受影响）。不依赖仓库/网络，解压 exe 即可装。
- 兼容 WorkBuddy skill 目录约定（`~/.workbuddy/skills/` 或项目 `.workbuddy/skills/`），亦兼容 Claude 式 SKILL.md 生态。**纯文本，无二进制**。
- 分发双轨（已批准，薄壳化之后做）：zip 给无 Node 的工程师 / npm 平台子包给 agent 玩家，**同一个 exe**。
- **维护纪律**：改命令面 → 改真源 + 改 CLI + 改本规格 → **跑同步脚本** → 重编 → `skills-smoke`（24 pass）验逐字同源。
  只改真源不跑脚本 = exe 吐旧正文；只重编不跑脚本 = 内嵌仍旧快照。**两步都要做。**

### 5.2 SKILL.md 必含内容

1. **何时触发**：用户提到 EDZ/EPLAN 部件库/转 ADS/导入 eleace/私库。
2. **CLI 获取与自检**：`edz info` 验证可用；不可用时的指引。
2b. **排障入口**：用户说"不工作/连不上/导入没反应" → 第一步 `edz doctor --json`（§3.3），按 checks 逐项汇报 ✅/❌ 与 remedy；可修项征得用户同意后 `--fix`（只修 serve/临时文件，**登录/开页永远指引用户自己做**）。不自己发明检查步骤、不用 CDP 探查用户浏览器。
3. **工作流**（人话→命令映射）：
   - 「把这个 edz 转成 ads」→ `edz convert x.edz -o x.ads --json`（本地，大文件照转）→ 汇报材料数/诊断/待补。
   - 「转换并导入我的 eleace 私库」→ `edz bridge status`（P2-P6 全快照）→ `edz import x.edz --wait`（exe 转换+过桥开弹窗）→ **提醒用户去浏览器勾选并点确定** → 收 `import.result` → 汇报「弹窗已开，N 个材料待确认」。
   - 「我私库里有哪些符号库」→ `bridge send readContext`（只读，免确认，M4）。
4. **安全规矩（硬）**：入库确认永远人工；agent 不得代点；写命令必须 `requireConfirm:true`；失败如实报错不静默重试写操作。
5. **错误处置表**：exit 3 = 拉起 `edz bridge serve --daemon`；exit 5 按 error.code 走 §4.4 补救列（`eleace.loggedOut` = **提醒用户登录，绝不代登录**；`design.notOpen` = 指引开 design 页；`cap.missing` = 报告缺失能力并降级）；校验不过 = 展示诊断让用户裁决。
6. **写链前置纪律**：任何写链第一步必调 `getStatus`（§4.4），不满足先补救再发令；bundle 漂移（`cap.changed`）时如实告知用户能力变化，不硬试。

### 5.3 未来 skill 族（占位）

`edz-eleace`（本期）→ `eplan-bridge`（EPLAN 侧）→ `parts-curation`（部件库治理/查重/属性补全）。各自独立包，共享 CLI。

---

## 6. 安全与确认模型（不可妥协项）

1. **写操作三级闸门**：
   - L1 只读（readContext/probe/validate/convert 本地产物）：agent 可自主。
   - L2 开弹窗（importAds）：agent 可发起，但**只开弹窗不入库**。
   - L3 入库/删除/覆盖：页面弹窗内**用户人工点确定**；CLI/agent 永远不模拟点击。未来任何 L3 自动化需用户逐次显式授权且默认关闭。
2. **凭据零经手**：CLI/skill/agent 不接触 eleace cookie/密码；登录态只在用户浏览器。
   **实测补充（M4）**：只读端点自身的响应体也可能夹带凭据 —— `query-login-info` 的 data 里带 `token` 明文。
   `readContext` 返回前必须递归剔除凭据键（`token/authorization/accessToken/refreshToken/jwt/password/secret/sessionToken`，大小写不敏感），
   否则「只读白名单」会把凭据顺着桥送到 agent。真机断言：返回 22 个业务键，凭据键 0 个。
3. **本地回环**：桥只绑 127.0.0.1 + Origin 校验握手（零配对）；不开放局域网。
4. **审计（已实现，`audit.rs` + `edz audit`，冒烟 20/0）**：CLI 记录每条 cmd/result/confirm 到本地日志
   `%LOCALAPPDATA%\edz\audit.log`（JSONL，1MB 滚动只留一代 `audit.log.1`）。
   - **cmd**：main 统一出口（ok/fail/emit）登记后留痕——时间/命令/参数摘要（路径只留文件名、内联 JSON 记 `<json>`）/exit/error.code/耗时/关键元数据。
   - **result/confirm**：serve 守护进程收到扩展的 `result`/`event` 帧时留痕（`import.result`/`import.confirmed` 等）——取消/入库确认这类事后事件只有 serve 看得到。
   - **脱敏（硬）**：结果只按白名单键抽小标量（材料数/字节数/modalFound 等，深度 ≤3、≤24 项、字符串截断），凭据键整棵子树剔除；**绝不写 ads 全文**。
   - best-effort：写失败绝不影响命令结果；`EDZ_AUDIT_DIR`/`EDZ_AUDIT_MAX_BYTES` 可重定向（e2e 隔离）。agent 汇报须引用真实结果，对账用 `edz audit --tail N`（MCP `edz_audit`）。
5. **自然语言≠绕过确认**：NL 只是意图入口，落到 L2/L3 仍走同一闸门。

---

## 7. 分期实施

| 期 | 交付 | 验收 |
|---|---|---|
| **M1 单 exe 转换** | `edz probe/extract/convert/validate/info --json`（Rust + 内嵌 QuickJS mapper dist）+ 独立 crate | ABB/西门子产物与 baselines 逐字段一致（除 exportedAt）；超 WASM 预算样本 native 跑通；exe 无外部依赖（无 Node/无安装器） |
| **M2 桥接最小环** | `bridge serve/status/send` + `edz import` 编排 + 扩展 ws 客户端 + `getStatus/importAds` + 零配对自动发现 + 心跳重连 + `import.result` + 先决条件链 P1-P6（§4.4）+ 能力探测（§4.5）+ **`edz doctor`（§3.3，D1-D10）** | agent 经 CLI 转换 ABB 并开弹窗成功；断连自愈；伪造 Origin（网页来源）被拒；未登录/无 design 页时 exit 5 + 正确指引，不盲发；capabilities 与实测一致；**doctor 对断桥/扩展未连/未登录/无 design 页各场景给出正确 ❌+remedy，`--fix` 只动 serve/临时文件**；**端口被占时 serve 自动顺延+扩展自动发现新端口（人为占 47632 实测）；假桥（他进程占端口）被握手拒绝；全程零用户配对操作** |
| **M3 skill + MCP** | `apps/skills/edz-eleace/` + `edz mcp` stdio server | WorkBuddy 装 skill/配 MCP 后，人话「转换并导入」全链走通（入库人工点） |
| **M4 事件与上下文** | `import.confirmed` 事件 + `readContext` 白名单 | agent 能汇报「已入库 N 个」；能答「私库有哪些页/符号库」。**实测**：readContext 真机 4 个符号库 + loginInfo org 正确 + 凭据键 0 个；`import.confirmed` 取消路径实测 6/0（观察器 arm → 弹窗在 DOM → 真实点击取消 → 弹窗消失 → 事件 `ok:false reason:cancelled`）。成功入库路径属不可逆写，按 L3 不做自动化触发（代码已评审） |
| **M5（未来）EPLAN 桥** | EPLAN 适配器接同一桥；`eplan-bridge` skill | EPLAN 项目 → EDZ → ADS → eleace 全链人话驱动 |

每期独立可用、向后兼容；M1 不依赖桥，M2 不依赖 skill，扩展离线功能全程不受影响。

---

## 8. 未来扩展位（本期只留命名空间）

- **EPLAN 侧**：EPLAN API（.NET/脚本）适配器作为桥的第二客户端（role:"eplan"），命令面 `eplan.*`（导出 EDZ/读项目部件/回写属性）。参考 `references-archive/eplan-scripting-skill`。
- **更多页面命令**：AICmd 29 条中画布写入类（create/place/save 等）逐条评审进白名单，每条带确认级别。
- **多 agent 并发**：桥支持多客户端会话隔离；同一扩展同一时刻只接受一个写命令（队列+锁）。
- **自然语言直达页面**：远期 agent 意图 → 结构化 AICmd 参数（api-map.md 是契约基础），L3 闸门不变。

---

## 9. 与现有资产的关系（不重造清单）

| 现有 | 在本架构中的角色 |
|---|---|
| `crates/edz-worker` native 档 | exe 解包/提取引擎（probe/extract/convert 的 Rust 侧） |
| `packages/ads-mapper` dist | **单源双用**：esbuild IIFE 内嵌 exe（QuickJS 执行）+ 扩展 WASM 链（离线兜底），sync 校验一致 |
| `apps/extension` ea-import.ts | 桥的页面执行端，MAIN world 机制原样复用 |
| `docs/api-map.md` | readContext/未来写命令的契约依据（历史快照，运行时探测为准，§4.5） |
| `scripts/e2e/baselines/` | 各期产物回归基准 |
| `apps/web` | 不动；人类 GUI 通道与 agent 通道并存 |
