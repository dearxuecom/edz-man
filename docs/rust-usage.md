# Rust 层使用手册

> 本文是 **Rust 部分的操作手册**：怎么编、怎么跑、三通道 API 怎么用、命令速查、测试规程、排障。
> 设计与架构（为什么这样做）见 `rust-architecture.md`；环境/开发约定/诚实边界以 `development.md` 为准。
> 所有命令默认在 **monorepo 根目录**（`cursor-ws/`）执行，标注「本目录内」的除外。

---

## 1. 环境前置

| 依赖 | 版本 | 什么时候需要 |
|---|---|---|
| Rust stable + `wasm32-unknown-unknown` target | ≥ 1.82 | 编 native / WASM |
| wasm-pack | 最新 | **仅重建 WASM 时**（`pnpm build:wasm`） |
| Node | ≥ 20 | embed 构建产物脚本 / e2e / 磁盘回收脚本 |
| pnpm | ≥ 10（根 `package.json` 已钉 `packageManager`） | 全链命令入口 |

```bash
rustup target add wasm32-unknown-unknown   # 只编 native CLI 不需要
cargo install wasm-pack                    # 同上
```

**编译前必查两条**（根 AGENTS.md 铁律）：

1. **磁盘余量 > 5 GB**（D 盘常年紧张；Rust 缓存会自己长胖，见 §9）。
2. **exe 未被占用**：serve/convert/validate 进程锁着 `target/debug/edz.exe` 时
   cargo 报 `failed to remove edz.exe (os error 5)`。按 **PID** 停自家 serve
   （`edz bridge stop`），**绝不按映像名杀进程**。

首次全量编译约 **5–12 min** 属正常（vendor `openecraft-core` 7 万行）。

---

## 2. 构建命令矩阵

| 目标 | 命令 | 产物 |
|---|---|---|
| CLI（debug，日常开发） | `cargo build -p edz-cli` | `target/debug/edz.exe` |
| CLI（release，分发/大文件） | `cargo build -p edz-cli --release` | `target/release/edz.exe` |
| CLI 纯转换瘦身版 | `cargo build -p edz-cli --no-default-features` | 去掉 bridge/tokio/tungstenite 依赖树（M1 场景：只转换不过桥） |
| HTTP server（debug 跑） | `pnpm dev:server`（= `cargo run --release --bin edz-worker`） | 监听 `127.0.0.1:3000` |
| WASM | `pnpm build:wasm` | `crates/edz-worker/pkg/`（wasm-pack `--target web --release -- --no-default-features`） |
| WASM 同步到前端 | `pnpm sync:wasm` | `pkg → apps/extension/public/wasm`（**改 WASM 后必跑**，勿手改目标目录） |
| CLI 内嵌 mapper/skill | `pnpm build:mapper-iife` + `pnpm build:skill-embed` | `apps/cli/embed/**`（**构建产物勿手改**） |
| embed 同源校验 | `pnpm check:embed` | sha256 比对，CI 闸门；「过期」= 改了真源没重跑脚本 |

⚠️ **顺序敏感**：改 `packages/ads-mapper/src` 或 `apps/skills/**` 真源后，
必须重跑对应 embed 脚本 **再重编 CLI**，否则 exe 吐旧正文。
改 `crates/edz-worker/src` 后：WASM 通道要 `build:wasm && sync:wasm`；server 通道重启进程；CLI 通道重编。

Windows 双击等价物：`scripts\{dev,build-all,test-all,bridge}.bat`。

---

## 3. 通道一：WASM（浏览器 / 扩展 / Node）

构建产物在 `crates/edz-worker/pkg/`（`--target web`，ESM）。

```js
import init, {
  convert_edz, convert_edz_with_profile, convert_edz_with_limit,
  validate_edz, probe_edz, summarize_edz, get_version,
} from "./pkg/edz_worker.js";

// ★ init 必须传对象参数（旧位置参数已弃用）
await init({ module_or_path: new URL("./pkg/edz_worker_bg.wasm", import.meta.url) });

const bytes = new Uint8Array(await file.arrayBuffer());

if (!validate_edz(bytes)) throw new Error("不是合法 EDZ");

// 转换前探测：判该走哪一档
const probe = JSON.parse(probe_edz(bytes, file.name));
// probe.wasmProfileOk / probe.nativeProfileOk / probe.expandedBytes

const json = probe.wasmProfileOk
  ? convert_edz(bytes, file.name)                       // 浏览器 UI 默认档
  : convert_edz_with_profile(bytes, file.name, "native"); // Node/后台大归档档
const pkg = JSON.parse(json); // IntermediatePackage
```

| 函数 | 档位 | 什么时候用 |
|---|---|---|
| `convert_edz(bytes, filename)` | wasm（512 MB 解包 / 48 MB 内联） | 浏览器 UI 主入口，防低配机 OOM |
| `convert_edz_with_profile(bytes, filename, profile)` | `"wasm"` \| `"native"`（2 GB/256 MB）\| `"meta"` | Node/插件后台处理大归档（西门子 5SY 解包 1039 MB，wasm 档会拒绝） |
| `convert_edz_with_limit(bytes, filename, mb)` | 自定义解包档，**硬顶 3072** | 大内存机放宽解包；内联预算不变（48 MB） |
| `validate_edz(bytes)` | — | 选文件后快速反馈（魔数/中央目录，不解包） |
| `probe_edz(bytes, filename)` | meta | 秒级回容器/体量/部件数 + 两档判定 |
| `summarize_edz(bytes, filename)` | wasm | 摘要 + 前 50 部件预览 |
| `get_version()` | — | 引擎版本 |

**两条硬坑**（详见 `rust-architecture.md` §4）：

1. Rust 侧**不能导出名为 `init` 的函数**——会顶掉 wasm-bindgen 胶水的模块加载器
   （panic hook 用 `#[wasm_bindgen(start)] __wasm_start()` 自动执行）。
2. JS `init` 必须对象参数 `{ module_or_path }`。

---

## 4. 通道二：HTTP server（大文件服务端）

```bash
pnpm dev:server                     # release 档跑，监听 127.0.0.1:3000
EDZ_WORKER_PORT=8080 pnpm dev:server  # 换端口
```

只绑回环，不对外。三条路由：

```bash
curl http://127.0.0.1:3000/                        # 健康检查（纯文本）

curl -X POST http://127.0.0.1:3000/convert \
  -F "file=@samples/ABB.2CSA255908R9135.edz"       # → 完整 IntermediatePackage JSON

curl -X POST http://127.0.0.1:3000/summary \
  -F "file=@samples/ABB.2CSA255908R9135.edz"       # → 轻量摘要（无资产字节与图元）
```

- 上传体超 `max_compressed_size` → `413`；解析失败 → `{error: message}` + 恰当状态码。
- 解析跑在 `spawn_blocking`，不阻塞 runtime。
- Web 前端的 server 通道（`apps/web`）对接的就是这三条路由。

---

## 5. 通道三：CLI（`edz` 单文件 exe）

```bash
cargo build -p edz-cli          # → target/debug/edz.exe
```

分发/装机约定：release exe 复制到 `%LOCALAPPDATA%\edz\bin\edz.exe`，
该目录**追加**进用户 PATH（不动系统 PATH；doctor D12 验证这条）。

**契约**：stdout 一律 JSON —— `{ok:true, data}` 或 `{ok:false, error:{code, message}}`；
人读信息走 stderr。唯一例外：`skills get --raw`（直出 markdown）、`doctor` 缺省人读表格（机器解析加 `--json`）。

**退出码**（宿主 agent 靠它判补救路径）：

| 码 | 含义 |
|---|---|
| 0 | 成功 |
| 1 | 业务失败（解析/映射/校验不过/写盘失败） |
| 2 | 用法错（未知命令/缺参/多余参/非法 JSON） |
| 3 | 桥不可达（`bridge.down` / `bridge.payloadFailed` / `bridge.sendFailed`） |
| 4 | 用户拒绝确认 |
| 5 | 先决条件不满足（`ext.offline`；`eleace.*` / `design.*` / `cap.*`） |

### 5.1 命令速查（12 个入口）

```bash
edz info                    # 版本/命令面/protocol/mapper sha/skills bundle/限额/审计路径
edz probe <file.edz>        # 元数据档探测：容器/部件数/expandedBytes/wasmProfileOk/nativeProfileOk（不支持 -o）
edz extract <file.edz> [-o out.json]
                            # 完整中间模型（native 档 2 GB）；缺省直出 stdout
edz convert <file.edz> [-o out.ads] [--macros|--no-macros] [--unlinked-device-macros] [--name-wins] [--remark|--no-remark]
                            # edz→ads 全链（内嵌 QuickJS mapper）；缺省输出 <输入名>.ads
edz validate <file.ads>     # ADS 结构校验（内嵌 zod 同源 schema）
edz skills list             # 内嵌 agent 指令清单
edz skills get <core|commands|workflows> [--full] [--raw]
edz skills install [--dir D] [--force]   # 装分发薄壳到宿主 skills 目录（只写一个文件，不删东西）
edz audit [--tail N]        # 本地审计留痕（JSONL；cmd + 桥事件；无 ads 全文与凭据）
edz bridge serve [--daemon] [--port N]   # 桥服务（默认 47632，占用顺延至 47641）
edz bridge status           # 快照：bridge/ext.ok/hello/capabilities
edz bridge send <cmd> [--args JSON] [--wait]   # 白名单 getStatus/importAds/readContext
edz bridge stop             # 只停自家 serve（核实 pid 命令行后按 pid 杀）
edz import <file.edz|.ads> [--wait]   # convert(若 edz) → 过桥开 eleace 导入弹窗（★入库永远人工点确定）
edz doctor [--json] [--fix]           # D1–D13 全链体检；--fix 只修自有组件（拉 serve/装技能薄壳）
edz mcp                     # stdio MCP server（11 tools，复用子进程自身 exe）
edz help                    # 用法（exit 2）
```

### 5.2 典型工作流

```bash
# ① 纯转换（无浏览器、无桥）
edz probe 西门子5SY.edz          # 先看规模与档位判定
edz convert 西门子5SY.edz -o out.ads
edz validate out.ads             # ⚠️ 大 ads 是慢路径，见 §8 排障

# ② 过桥导入 eleace（Windows 优先）
edz doctor --json                # D1-D13 先体检；有 fail 按 remedy 修
edz bridge serve --daemon        # 后台守护（无窗口、关终端不死、幂等）
edz import out.ads --wait        # 开导入弹窗 → 去浏览器人工勾选并点确定（L3）
edz audit --tail 20              # 对账：import.result / import.confirmed 事件
edz bridge stop                  # 收工停桥
```

### 5.3 convert 的 mapper 选项

| flag | 选项 | 默认 | 语义 |
|---|---|---|---|
| `--macros` / `--no-macros` | `emitMacros` | true | 输出二维宏。独立 EMA 和显式 PLC、供电或引脚映射需要宏。 |
| `--unlinked-device-macros` | `linkDeviceMacros` | true | 指定后关闭设备窗口宏关联，保留独立宏并让 Eleace 直接读取功能行。 |
| `--name-wins` | `nameOverride` | `"off"` | 名称覆盖策略 |
| `--remark` / `--no-remark` | `emitExtensionRemark` | true | 扩展备注字段 |

`convert` 校验不过时：**产物仍落盘**供诊断，但 `exit 1` + `error.code=validation.failed`
（与 mapper 语义一致：不 throw，交调用方裁决）。

### 5.4 落盘位置约定

| 内容 | 位置 | 环境变量重定向 |
|---|---|---|
| 桥发现文件 / serve 日志 | `<data_local>/edz/bridge.json`、`serve.log` | — |
| 审计日志 | `<data_local>/edz/audit.log`（1 MB 滚动留一代） | `EDZ_AUDIT_DIR` |
| 大载荷工作目录 | `<data_local>/edz/work` | `EDZ_WORK_DIR` |
| 测试样本 | `crates/samples/`（gitignored） | `EDZ_SAMPLES_DIR` |

`<data_local>` = Win `%LOCALAPPDATA%` / mac `~/Library/Application Support` / 其余 `$XDG_DATA_HOME` 或 `~/.local/share`。
**exe 绝不在调用方 cwd 建目录**（agent 可能从用户主目录调用，会污染 C 盘）。

---

## 6. 取证工具（examples，7 个）

在 `crates/edz-worker/` 目录内跑（或根目录加 `--manifest-path crates/edz-worker/Cargo.toml`）：

```bash
cargo run --release --example convert -- <file.edz> -o out.json [--summary] [--pretty]
cargo run --release --example probe -- <file.edz>        # 引擎解析内容探针
cargo run --release --example partxml -- <file.edz>      # 绕开引擎直读 7z 内原始 EPLAN XML
cargo run --release --example macroassets -- <file.edz>  # .ems/.ema 清单 + 宏引用命中
cargo run --release --example macroinspect -- <file.edz> # 2D 宏 ema::decode 逐变体属性
cargo run --release --example macrogeom -- <file.edz>    # 宏 XML 原始图元坐标（判 y 方向）
cargo run --release --example layoutaudit -- <file.edz>  # ft6 面板宏几何保真审计
```

典型用途（详见 `rust-architecture.md` §3.7）：功能行不对时用 `partxml` 直读原始 XML，
判「厂商源数据问题」vs「引擎丢数据」。

---

## 7. 测试规程

### 7.1 Rust 侧 23 个用例

| 命令 | 覆盖 | 预期 |
|---|---|---|
| `pnpm test:rust`（= `cargo test --manifest-path crates/edz-worker/Cargo.toml`） | b64 单测 3 + 真样本集成 8 | 集成**真跑约 150–170 s**（2026-12-12 实测 148.20 s） |
| `cargo test -p edz-cli` | audit 4 + doctor 4 + skills 4 | 12 passed，秒级 |
| `pnpm test` | 上面 + mapper vitest | 全链 |

### 7.2 防假绿（铁律）

样本缺失时集成测试**静默跳过**（CI 无大文件环境仍能通过）。本地验收必须：

```bash
cd crates/edz-worker
cargo test -- --nocapture --test-threads=1
```

1. 输出里找到 **`SAMPLES DIR = ...\crates\edz-worker\../samples`** 一行（确认样本被找到）；
2. 集成测试**耗时非 0**——全在 0.00 s 内「8 passed」= 全跳过的假绿；
3. 样本不在默认位置时用 `EDZ_SAMPLES_DIR=<dir>` 显式指定。

样本三个：`ABB.2CSA255908R9135.edz`(19.9 MB) / `西门子5SY小型断路器_3D大学.edz`(2.6 MB) / `ACS510_电气CAD论坛.edz`(480 KB)。

### 7.3 vendor 既存失败基线（别再查第二遍）

`cargo test -p openecraft-i18n` 恒有 **4 个失败**（`scan::tests` ×2 + `translate::tests` ×2），
全部 panic 在读 `crates/vendor/openecraft/Cargo.toml` → NotFound（vendor 化时根 manifest 未带入），
与任何改动无关。**25 通过 / 4 失败 = 正常基线**。CI 只 `cargo build`、不跑 vendor 测试。

### 7.4 回归口径（产物一致性）

CLI/WASM 产物与**同版本 Node 通道现产**的 ads 比对：

```bash
node scripts/e2e/ads-compare.mjs a.ads b.ads    # 须 IDENTICAL（除 exportedAt；gzip 时间戳致 ±1B 正常）
edz validate out.ads                             # valid=true errors=0
```

⚠️ `scripts/e2e/baselines/final-*.ads` 是 0.8.0 快照，0.9.0 mapper 改动后**不逐字段一致，别拿它判失败**。
桥接真机 e2e（`bridge-e2e` / `import-confirm-e2e` / `mcp-smoke` 等）用法见 `scripts/AGENTS.md`；**入库确定永远人工点，e2e 只走取消路径**。

---

## 8. 排障速查

| 症状 | 根因 | 处置 |
|---|---|---|
| `failed to remove edz.exe (os error 5)` | serve/convert 进程锁着 exe | `edz bridge stop`（按核实过的 pid 杀）再编；绝不按映像名杀 |
| `LNK1102` / `LNK1180` / `no space on device` | 磁盘或内存不足 | 查余量 → `node scripts/clean-build-cache.mjs` 回收 → `CARGO_INCREMENTAL=0` + `-j 2` 重试 |
| `target/` 涨到 8–11 GB | cargo 按 feature×产物类型存副本、永不回收 | §9 磁盘回收 |
| wasm-pack 报 `Fatal: error validating input` / `Bulk memory…` | wasm-opt 缺 target features | 已修：`wasm-opt = ["-O","--all-features"]`（勿改回；根因见 `rust-architecture.md` §7.2） |
| JS 调 `init()` 报 `Cannot read properties of undefined` | Rust 侧导出了同名 `init` 顶掉胶水加载器 | panic hook 用 `#[wasm_bindgen(start)] __wasm_start()` |
| `edz validate <大.ads>` 分钟级 | 整包重新 JSON.parse 进 QuickJS 做 zod 全量遍历（西门子实测 >3 min） | 正常。`convert` 内嵌的 validateAds 才是快路径；`unpack_ads` 只验格式头 |
| 集成测试「8 passed」但 0.00 s | 样本缺失静默跳过（假绿） | §7.2 规程复核 |
| 桥连不上 / 扩展 offline | serve 没起 / 端口段被占 / 扩展未启用 | `edz doctor --json` 看 D2/D4/D5；`bridge.portExhausted` = 47632–47641 全占 |
| macOS `bridge stop` 返回成功但桥还在 | 历史坑：macOS 无 `/proc`，命令行核实恒 false | 已修（BSD `ps -p <pid> -o command=`）；再遇先 `bridge status` 确认 pid |
| `check:embed` 报「过期」但没改过真源 | Windows CRLF 检出改了字节（`.gitattributes` 前的历史坑） | 判据：`git show HEAD:<file> \| sha256sum` 与记录值一致 = 行尾假阳性；现根 `.gitattributes` 已锁 `eol=lf` |
| i18n 相关 4 个测试失败 | vendor 既存基线 | §7.3，勿修 |

---

## 9. 磁盘回收（D 盘常年紧张）

cargo 按「feature 组合 × 产物类型」各存一份 build 副本且**永不自动回收**：
切一次 `--no-default-features`、跑一次 `cargo test` 就多一份（实测 `openecraft-core` 攒 4 份 = 4.3 GB）。

```bash
node scripts/clean-build-cache.mjs --dry-run   # 先看要删什么
node scripts/clean-build-cache.mjs             # 按 crate×产物类型分组，各留最新一份 → 不触发全量重编
```

- `cargo clean gc` 只动全局 registry cache，**不动 target**，别指望它。
- 止血配置已在根 `Cargo.toml`：vendor 六 crate **逐个指名** `debug = false`（rlib 1.16 GB → 448 MB）。
  **别改回 `"*"`** —— `[profile.*.package."*"]` 对 workspace 成员（vendor 经 path 依赖即是）无效。
- ⚠️ 本机 rm 被 safe-delete shim 转进回收站：**删完立刻审计 `$I` 元数据 → `Clear-RecycleBin -DriveLetter D -Force` → `du` 复核 ≈0**，四步走完再做别的事（根 AGENTS.md 铁律 3）。

---

## 10. 环境变量速查

| 变量 | 作用 | 默认 |
|---|---|---|
| `EDZ_WORKER_PORT` | HTTP server 端口 | 3000 |
| `EDZ_SAMPLES_DIR` | 集成测试样本目录 | `crates/samples/` |
| `EDZ_AUDIT_DIR` | 审计日志目录（e2e 隔离用） | `<data_local>/edz/` |
| `EDZ_AUDIT_MAX_BYTES` | 审计滚动上限（测试用） | 1 MB |
| `EDZ_WORK_DIR` | 大载荷工作目录 | `<data_local>/edz/work` |
| `CARGO_INCREMENTAL=0` | 链接失败时降内存重试 | — |

---

## 11. 关联文档

| 文档 | 内容 |
|---|---|
| `rust-architecture.md` | **Rust 层权威详设**（模块设计/中间模型/AssetStore/limits/桥/QuickJS/安全模型/CI/权衡） |
| `development.md` | 权威开发指南（环境、通道选择、开发约定、诚实边界） |
| `wasm-guide.md` | WASM 构建 / 部署 / 故障排除（Web 侧细节） |
| `spec/agent-bridge-specification.md` | 桥接设计契约（CLI/桥/扩展/skill 权威规格） |
| `../AGENTS.md`、`../crates/edz-worker/AGENTS.md`、`../apps/cli/AGENTS.md` | 操作手册与硬规矩（违反必出错） |
| `scripts/AGENTS.md` | e2e 脚本用法 |
