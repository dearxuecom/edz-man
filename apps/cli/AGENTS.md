# AGENTS.md — apps/cli（edz 单文件 CLI，Rust）

desktop agent（WorkBuddy 等）自然语言 → **edz.exe** → 本地桥 → Chrome 扩展 → eleace 导入弹窗。
设计契约：`docs/spec/agent-bridge-specification.md`。Windows 优先（mac/linux 后续）。

## 文件

| 文件 | 职责 |
|---|---|
| `src/main.rs` | 命令分发、独立 .ema 自动启用窗口宏、转换时可选的本地 ADS 引脚模型、项目地址表和目标属性字典（各最多 4 MiB）和 stdout JSON 契约（`{ok,data}` / `{ok:false,error:{code,message}}`）；退出码 0/1/2/3/4/5 |
| `src/embed.rs` | 内嵌 mapper（QuickJS）执行层：convert / validate / unpack。**大载荷分段序列化**（见下） |
| `src/bridge/desktop.rs` | EDZ Studio 的内嵌服务、已有服务复用与勾选 ADS 发送。只报告弹窗状态，入库由用户确认。 |
| `src/bridge.rs` | M2 桥：serve/status/send/put_payload。**零配对 Origin 校验**（见下） |
| `src/doctor.rs` | D1-D13 全链体检；`--fix` 只修自有组件（拉起 serve / 装宿主技能薄壳），绝不碰浏览器/PATH/用户文件 |
| `src/mcp.rs` | stdio MCP server（M3）：命令面暴露为 **11 个 tools**（含 `edz_skills`/`edz_audit`），newline-delimited JSON-RPC |
| `src/skills.rs` | 内嵌 agent 指令（薄壳化）：`skills list/get/install`；只 `include_str!`，不复制指令文本 |
| `src/audit.rs` | 本地审计（spec §6.4）：`%LOCALAPPDATA%\edz\audit.log` JSONL，1MB 滚动留一代；cmd 由 main 统一出口留痕，result/event 由 serve 留痕；白名单小元数据，**无 ads 全文与凭据**；`EDZ_AUDIT_DIR` 可重定向（e2e 隔离） |
| `embed/mapper.iife.js` | **构建产物勿手改**：`scripts/build-mapper-iife.mjs` 从 `packages/ads-mapper/dist` 打包，`--check` 验 sha256 |
| `embed/mapper.iife.sha256` | 同源校验和（`edz info` 回显） |
| `embed/skills/*.md` | **构建产物勿手改**：`scripts/build-skill-embed.mjs` 从 `apps/skills/edz-eleace/**` 派生，`--check` 验 sha256 |
| `embed/skills/skills.sha256` | skill 整包指纹（`edz info` 回显 `skills.bundle`） |

## 命令（stdout 一律 JSON，人读走 stderr）

```bash
edz info                          # 版本/能力/protocol/mapper sha
edz probe <file.edz>              # 元数据档：容器/部件数/预算判定（不内联资产）
edz extract <file.edz> [-o out.json]  # 完整中间模型（native 档 2GB）
edz convert <file.edz> [-o out.ads] [--macros] [--name-wins] [--remark|--no-remark] [--supply-modes modes.json] [--wire-models pins.json] [--plc-map addresses.json] [--plc-attributes attributes.json] [--keep-plc-symbols]
edz validate <file.ads>           # ADS 结构校验（内嵌 zod 同源 schema）
edz skills list|get <name> [--full] [--raw]   # 内嵌 agent 指令（core/commands/workflows）
edz skills install [--dir D] [--force]        # 装分发薄壳到宿主 skills 目录（只写一个文件，不删东西）
edz audit [--tail N]              # 本地审计留痕（cmd + 桥事件；无 ads 全文与凭据）
edz bridge serve [--daemon] [--port N]  # 桥服务（默认 47632，占用顺延 47632-47641；--daemon 后台守护无窗口、幂等，日志 %LOCALAPPDATA%\edz\serve.log）
edz bridge stop                   # 停自家 serve（核实 pid 命令行后按 pid 杀，绝不按映像名）
edz bridge status                 # 快照（bridge/ext.ok/hello/capabilities）
edz bridge send <cmd> [--args JSON] [--wait]   # 白名单 getStatus/importAds/readContext
edz import <file.edz|.ads> [--wait]  # convert(若 edz)+过桥开导入弹窗（入库人工点）
edz doctor [--json] [--fix]       # D1-D13 体检
edz audit [--tail N]                # 读本地审计日志（JSONL，不含 ads 全文与凭据）
# 安装位置约定（分发/新手装机）：release exe 复制到 %LOCALAPPDATA%\edz\bin\edz.exe，
# 并把该目录**追加**到用户 PATH（不动系统 PATH，幂等，绝对路径）。doctor D12 会验这一条。
edz mcp                           # stdio MCP server（11 tools）
```

**审计纪律（audit.rs）**：新增命令出口必须经 `ok/fail/emit`（统一登记 exit/error/meta 供留痕）；
非 JSON 出口（如 `skills get --raw`、help）手工 `audit::set_result_raw`。绕过统一出口 = 该命令不留痕。

构建：`cargo build -p edz-cli`（debug）/ `cargo build -p edz-cli --release`。
纯转换瘦身：`--no-default-features`（去 bridge）。`scripts\bridge.bat` 双击起 serve（优先 release）。

## 零配对桥（傻瓜式，2026-12-10 用户裁决）

**用户不贴任何配对码**。扩展自动扫候选段 47632-47641，握手即连。身份靠**浏览器强制的 Origin 头**：
- `extension` 角色：Origin 必须 `chrome-extension://`（或 `moz-extension://`）。网页 JS 无法伪造 Origin → 恶意站点（http(s)://）连不进。
- `cli` 角色：必须**无 Origin**（本机非浏览器进程；浏览器页面一律带 Origin）。
- 外加 `protocol` 匹配（防假桥/旧版混连）。
- 入库永远人工点确定（L3），任何 agent 不得代点。

实现要点（`bridge.rs`）：
- `accept_hdr_async_with_config` 捕获握手 Origin；`ws_config()` 放宽帧上限到 **256MiB**（putPayload 整包 ads gzip base64 单帧，西门子 ~20MB 超默认 16MiB）。cli 侧 `connect_async_with_config` 同配。
- `NEXT_EXT_ID` 会话唯一 id：新扩展顶掉旧会话发 `kicked`；清理**只清自己**（防旧连接滞后 close 清掉新会话）。
- 大载荷：同端口 `GET /payload/<one-shot-token>`，**取后即焚**。
- 发现文件 `%LOCALAPPDATA%\edz\bridge.json`（原子写 `{port,pid,protocol}`，**无 token/pairingCode**）。

## QuickJS 大载荷内存策略（西门子 131MB ads 两次 OOM 的教训）

`embed.rs` 分阶段压峰值，**绝不整包 stringify**：
- 入：QuickJS `Ctx::json_parse` 直接解析 UTF-8 中间模型与配置 JSON，避免在 JS 侧逐字符拼接大型图纸。
- 出：**分段序列化** `serialize_ads_chunked`。粒度按体量阈值 `CHUNK_THRESHOLD=64KB`：
  - 小值（`approx_size` ≤ 64KB）整体一次 `Ctx::json_stringify` 取出并转为 UTF-8。
  - 大数组逐条、大对象逐键递归。西门子 FFI 次数 ≈ 资源总数（~800），峰值 JS 堆增量 = 最大单条 layout（~915KB）。
  - **不能逐标量**：11k 字符串 + 10k 键 ≈ 4 万次 FFI，debug 档分钟级（第一版踩坑）。
- gzip 在 **Rust 侧**（flate2/zlib-rs，level 6 = pako 默认）；ads 对象树序列化后 `drop(ads)+run_gc` 再压缩。
- 结果只回小对象（materialCount/diagnostics/validation/report），131MB ads 全文不进 Rust serde。
- `rt.set_memory_limit(2GB)`、`set_max_stack_size(8MB)`。
- ⚠️ `validate <大.ads>` 会把整包重新 JSON.parse 进 QuickJS 做 zod 全量遍历，debug 档**分钟级**（西门子实测 >3min）。convert 内嵌的 validateAds 才是快路径（ads 树已在内存）。

## 硬规矩

1. **scratch 只进仓内 `.scratch/`**（绝不落 C: 系统 temp）。**注意**：exe 作为分发物给新手用时工作目录不可假设在仓内，故 doctor D10 与大载荷落盘一律用 `%LOCALAPPDATA%\edz\work`（`EDZ_WORK_DIR` 可重定向），**绝不在调用方 cwd 建目录**。
2. **重编前查 exe 锁**：serve/convert/validate 进程占用 `target/debug/edz.exe` 时 cargo 报 `failed to remove edz.exe (os error 5)`。按 **PID** `taskkill //PID <pid> //F`（绝不按映像名杀），停 serve 再编。
2b. **重编前查磁盘**（根 AGENTS.md 铁律 4）：`no space on device` / LNK1102 = 缓存把盘吃满。
   回收 `node scripts/clean-build-cache.mjs [--dry-run]`，**删完立刻审计+清空回收站并 du/df 复核**（shim 会把 rm 转进回收站）。
   vendor 六 crate 已在根 Cargo.toml 逐个 `debug = false`（rlib 1.16GB → 448MB）；别改回 `"*"`，对 workspace 成员无效。
3. **同源（两条，都不许手抄）**：
   - mapper：改逻辑走 `packages/ads-mapper` → `build-mapper-iife.mjs --check`，不在 embed.rs 复制 mapper 逻辑。
   - skill：改指令走 `apps/skills/edz-eleace/**`（真源）→ `build-skill-embed.mjs --check`，不在 skills.rs 复制指令文本。
     该脚本同时派生**分发薄壳** `apps/skills/dist/edz-eleace/SKILL.md`（`include_str!` 进 exe 供 `skills install`）。
     改真源后**必须重跑脚本 + 重编**，否则 exe 吐旧正文。冒烟 `node scripts/e2e/skills-smoke.mjs`（24 pass）。
4. 回归口径：CLI 产物与**同版本 Node 通道现产**的 ads 用 `node scripts/e2e/ads-compare.mjs a.ads b.ads` 比对，须 IDENTICAL（除 exportedAt）。
   `scripts/e2e/baselines/final-*.ads` 是 0.8.0 快照，0.9.0 mapper 改动后已不逐字段一致，**别拿它判失败**。
5. 桥接/CLI 真机 e2e 已收编 `scripts/e2e/`（bridge-e2e / bridge-login-e2e / import-confirm-e2e / bridge-payload-e2e / mcp-smoke），用法见 `scripts/AGENTS.md`。