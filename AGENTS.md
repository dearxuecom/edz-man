# AGENTS.md — EDZ → ADS monorepo（根）

给在本仓库工作的 AI agent / 开发者的操作手册。模块级细节见各目录 `AGENTS.md`。

## 这是什么

把 EPLAN Data Portal 的 **EDZ 部件库**（.edz，ZIP/7z 容器）转换成 eleace.cn 可导入的 **ADS 包**（`ea-part-ads` 1.0，gzip JSON）。
当前目标是单向 EDZ → ADS 部件库转换，优先处理源数据提取、字段和资源映射、输出校验及损失报告。参见 [转换范围](docs/ads-90/README.md)。
独立 .ema 与早期 PLC 测试保留兼容。项目地址分配、自动接线和编辑器功能不属于转换目标。详见开发指南 §5。
转换全链本地：零上传、零 LLM、零遥测。

```
.edz ──[Rust openecraft-edz 引擎]──> IntermediatePackage JSON ──[TS ads-mapper]──> .ads
        WASM（浏览器）或 native（server/CLI）        浏览器安全，三端共用
```

## 模块地图（各有自己的 AGENTS.md）

| 目录 | 模块 | 一句话职责 |
|---|---|---|
| `crates/edz-worker/` | Rust 引擎 | EDZ 解包提取 → 中间模型。WASM / HTTP server / CLI 三出口 |
| `crates/vendor/openecraft/` | 上游副本 | OpenECraft 6 crate 闭包，**只读勿改** |
| `crates/samples/` | 测试样本 | .edz 大文件，gitignored |
| `packages/ads-mapper/` | TS 映射库 | 中间模型 → ADS：映射/zod 校验/pako gzip/审计报告 |
| [`apps/desktop/`](apps/desktop/README.md) | Windows 离线桌面 | EDZ 部件筛选、图片、EMA 与 3D 预览，按选择转换 ADS 或拆分、合并 EDZ |
| `apps/web/` | 网页版 | Vite 单页，WASM/server 双通道（`@edz/web`） |
| `apps/extension/` | Chrome 扩展 | MV3 侧栏，转换 + 一键导入 eleace 弹窗 + M2 桥客户端（`@edz/extension`） |
| `apps/cli/` | edz 单文件 CLI | Rust exe：info/probe/extract/convert/validate/skills/bridge/import/doctor/mcp（agent 桥接核心） |
| `apps/skills/` | desktop agent 技能 | `edz-eleace` **真源**：自然语言→CLI 指令；正文内嵌进 exe，分发只发薄壳（`dist/`） |
| `scripts/` | 工具脚本 | bat 入口 / sync-wasm / package-extension / e2e / bridge.bat |
| `docs/` | 文档 | development.md 为权威；spec/*-legacy.md 是史料勿照做 |

## 命令（全部在根目录跑）

```bash
pnpm install          # 唯一锁文件 pnpm-lock.yaml（根）；勿用 npm/yarn
pnpm dev              # server(:3000) + web(:5173) 并行
pnpm build            # 全链：wasm → mapper → sync-wasm → web → extension
pnpm test             # cargo test + vitest（392 用例）
pnpm build:offline    # 已构建 WASM 和 mapper 后，生成 apps/web/dist/edz-offline.html
pnpm package:ext      # 扩展分发 zip → dist-release/
```

细分：`dev:server` / `dev:web` / `dev:ext` / `build:wasm` / `build:mapper` / `sync:wasm` / `build:web` / `build:ext` / `test:rust` / `test:mapper`。
Windows 双击等价物：`scripts\{dev,build-all,test-all,package-extension,bridge}.bat`。

CLI（agent 桥接核心，详见 `apps/cli/AGENTS.md`）：
```bash
cargo build -p edz-cli            # → target/debug/edz.exe（release 加 --release）
edz convert <file.edz|file.ema> -o out.ads # 大文件照转（QuickJS 分段序列化，西门子 131MB 不 OOM）
edz bridge serve --daemon         # 零配对桥（47632-47641）后台守护无窗口；stop 停自家 serve
edz doctor --json                 # D1-D13 全链体检
edz skills get core               # 内嵌 agent 指令（与 exe 同版本，薄壳化）；install 装薄壳到宿主
edz audit --tail 20               # 本地审计留痕（cmd + 桥事件；无 ads 全文与凭据）
edz mcp                           # stdio MCP server（11 tools，含 edz_skills/edz_audit）
```

前置：Node ≥20、pnpm ≥10、Rust stable + wasm32 target + wasm-pack（仅重建 WASM 需要）。

## 依赖流向（改哪层走哪条）

```
crates/vendor/openecraft ──Cargo path──> crates/edz-worker
crates/edz-worker/pkg ──scripts/sync-wasm.mjs──> apps/extension/public/wasm
                      └──相对 import──> apps/web
packages/ads-mapper ──pnpm workspace:*──> apps/web + apps/extension
```

- **改映射逻辑**：`packages/ads-mapper/src` → `pnpm build:mapper` → 两端生效。
- **改解包逻辑**：`crates/edz-worker/src` → `pnpm build:wasm && pnpm sync:wasm`；server 通道需重启进程。
- ⚠️ 顺序敏感：apps 消费的是 **dist/pkg 编译产物**，改源码不 build = UI 跑旧代码。
- ⚠️ `apps/extension/public/wasm/` 是同步产物，**勿手改**。

## 硬规矩（违反必出错）

1. **临时文件只进仓内 `.scratch/`**（gitignored）。不落 C 盘、不落系统 TEMP。
2. **中间产物任务收尾必须真删（铁律，2026-12-10 用户明令）**：probe/extract 中间 JSON、一次性脚本、日志、临时 ads 副本等中间垃圾，任务结束时**硬删（rm），不进回收站、不留仓**。唯一例外：**加速用构建缓存**（`target/`、`node_modules/`、wasm pkg）可保留。用户自己的文件不适用本条（仍走警告+确认+备份）。
3. **删除 → 立刻清回收站（铁律，顺序不可换）**：本机 rm 被 safe-delete shim 静默转进回收站，**exit 0 ≠ 磁盘释放**。
   删完**当场**走完四步再做任何别的事（尤其别接着跑长构建，那会让垃圾在站里躺几十分钟）：
   ① 审计 `D:\$Recycle.Bin` 的 `$I` 元数据（Node 读二进制：+8 原始大小 u64，+28 UTF-16LE 原路径）→ 确认全是自己的产物；
   ② `Clear-RecycleBin -DriveLetter D -Force`（偶报「系统找不到指定的文件」但实际已清，以复核为准）；
   ③ `du -sb` 复核 ≈ 0（实测空站 129 B）；④ `df -h` 复核余量真涨。
   **未复核不得声称「已释放 X GB」**。2026-12-10 一天内因此被用户骂三次（649MB / 2.65GB / 9.3GB / 2.8GB 躺在站里）。
4. **D 盘常年紧张 + Rust 缓存会自己长胖**：编译前查余量（>5GB）；链接报 LNK1102/1180 或 `no space on device` = 磁盘/内存不足，用 `CARGO_INCREMENTAL=0` + `-j 2` 重试。
   **cargo 按「feature 组合 × 产物类型」各存一份 build 副本，旧组合永不自动回收**：切一次 `--no-default-features`、跑一次 `cargo test` 就多一份。
   实测 `openecraft-core` 攒 4 份 = 4.3GB、整仓 target 涨到 11GB。回收用 `node scripts/clean-build-cache.mjs [--dry-run]`（按 crate×产物类型分组，各留最新一份 → 不触发全量重编）。
   止血配置已在根 `Cargo.toml`：vendor 六 crate **逐个指名** `debug = false`（它们是 workspace 成员，`[profile.dev.package."*"]` 对它们无效，实测体积不降）。
5. **cargo test 防假绿**：样本缺失时集成测试静默跳过。验收必看 `SAMPLES DIR =` 行 + 耗时非 0（真跑 ~170s）。可用 `EDZ_SAMPLES_DIR` 显式指定。
6. **vendor 只读**：修 bug 优先在 `edz-worker/src/extractor.rs` 适配层或 mapper 侧；确需改引擎 → 改 vendor 副本并记 changelog diff。
   **既有先例（2026-12-11，commit 5136bd5，唯一一处）**：`openecraft-i18n` 加下游 feature `no-catalog`，
   改 `Cargo.toml`（+feature 声明）与 `src/catalog.rs`（+`#[cfg(feature)]` 版 `required_files!`）。
   **必须照这个模式**：`#[cfg(feature = "…")]` **纯新增**块 + 原代码体**逐字不动** + 上下包
   `DOWNSTREAM ADDITION (edz-man)` 注释标记 → 上游同步时 diff 是纯新增、零冲突，且默认 feature 路径下
   vendor 自身行为与其测试完全不变。**禁止直接改 vendor 现有行**（每次升级都冲突）。
   启用只在 `crates/edz-worker/Cargo.toml` 的依赖声明里；⚠️ cargo feature **全局合并**，
   `apps/cli` 经 `edz-worker` 依赖也会带上，改完必须 `cargo check -p edz-cli` + `cargo test -p edz-cli` 复验。
   ⚠️ **既存失败基线（别再查第二遍）**：`cargo test -p openecraft-i18n` 恒有 **4 个失败**
   （`scan::tests::{members_map_to_areas,the_workspace_is_scanned}`、
   `translate::tests::{all_texts_used_in_the_sources_are_in_the_catalog,texts_are_in_the_file_of_their_area}`），
   全部 panic 在 `scan.rs:48` 读 `crates/vendor/openecraft/Cargo.toml` → `NotFound`：
   **该根 manifest vendor 化时未带入**，与任何 catalog/翻译改动无关。默认路径 25 通过/4 失败 = 正常基线。
   CI 只 `cargo build`、不跑 vendor 测试，不阻塞发布。
   ⚠️ **stash 做对照实验的坑**：只 stash vendor 不够 —— `edz-worker/Cargo.toml` 仍请求新 feature，
   基线 vendor 没有 → cargo 报 `failed to select a version for openecraft-i18n`，测试输出**全空白**
   （极易误读成「基线也失败」）。要么连请求方一起 stash，要么直接读 panic 原文归因（更快更准）。
   实验后**立刻**还原并 `git status crates/vendor/` 确认零残留。
7. **eleace 写操作**：扩展只开导入弹窗，**入库确认永远由用户人工点**。任何 agent 不得代点「确定」。
8. **不动用户的浏览器进程**：CDP 自动化只关自己开的标签；禁止按映像名杀 chrome/node。**用户 Chrome 的 CDP 当前不可用**（Chrome 158 `/json/*` 全 404；ws 带 Origin→403、无 Origin→静默挂起，需用户重启加 `--remote-allow-origins=*`）。真机验证用 **playwright 独立 chromium**（`ms-playwright/chromium-1243`，headless 全新 profile / headed 持久 profile 复用登录态），别反复试用户 Chrome CDP。详见 `apps/extension/AGENTS.md`。
9. **单位纪律**：EA 精简图元和预览使用 mm，布局的产品格式图元使用 px（见 `product-shapes.ts`）；EPLAN 与 ADS 表达类型编号 2/4 对调，必须过 `representation.ts` 换算。
10. **zip 分发用 bsdtar**（`C:/Windows/System32/tar.exe -a -cf`），勿用 Compress-Archive（反斜杠路径 Chrome 不认）。
11. **extension 的 vite 锁 ^8.4.2**：vite 5.x 下 wxt download 插件 filter 失效 → 构建报 `fetch failed`。勿降级。
12. **孤儿依赖必挂 CI（2026-12-11 踩过）**：脚本里 `import` 的包**必须**在对应 `package.json` 的
    `dependencies`/`devDependencies` 声明。⚠️ `pnpm.onlyBuiltDependencies` / `resolutions` / `overrides`
    **都不是依赖声明**（前者只是「允许跑安装脚本」的白名单）。
    本机 `node_modules/<pkg>` 可能是历史遗留的孤儿真实目录 → 本地一直能过，
    而 CI 的 `pnpm install --frozen-lockfile` 不装孤儿包 → `ERR_MODULE_NOT_FOUND`。
    排查手法：`pnpm why <pkg>` 查无来源 + `ls -la node_modules/<pkg>` 是**真实目录**而非 pnpm 符号链接 = 孤儿。
    加依赖时**必须想到跨平台 job**：esbuild/swc 这类带 per-platform 可选二进制的包，
    要确认 lockfile 里 `darwin-arm64`/`darwin-x64` 等都登记了（`cli` job 在 macOS 上也会跑 `check:embed`）。
    ⚠️ 凡产物已入库且被 sha256 同源校验（`pnpm check:embed` 校验 mapper IIFE / skill bundle）的构建工具，
    **版本必须精确钉死不用 `^`** —— 升级会改变 bundle 字节而误判「过期」。esbuild 钉 `0.21.5`（实测 bundle hash `df93ccdd2d0c`）。
13. **入库产物 + sha256 校验 → 必须有 `.gitattributes` 锁行尾（2026-12-11 踩过）**：
    `apps/cli/embed/mapper.iife.js`、`apps/cli/embed/skills/*.md` 是**入库的构建产物**，
    由 `pnpm check:embed` 做 sha256 同源校验。此前仓库**没有 `.gitattributes`** 且本机
    `core.autocrlf=true` → Windows/CI 检出时 LF→CRLF → 字节变了 → 校验报
    「mapper IIFE 过期，需重建 ✗」，**但产物其实是最新的，纯行尾假阳性**。
    取证：git blob（LF）822,060 B / sha `ab1ca85e…` == 记录值；Windows 检出（CRLF）852,884 B /
    sha `757478da…` != 记录值。本地 `rm + git checkout --` 重检出即可复现。
    **判据**：`git show HEAD:<file> | sha256sum` 与记录值一致、但工作树文件不一致 = 行尾问题，不是产物过期。
    已修：根 `.gitattributes`（`* text=auto eol=lf`；`*.bat/*.cmd/*.ps1 eol=crlf`；
    `*.ads/*.oec/*.wasm/*.zip` 等显式 `binary` —— `.ads` 是 gzip `1f 8b`、`.oec` 是 EDZ 夹具）
    + `packages/ads-mapper/tsconfig.json` 加 `"newLine": "lf"`（CI 在 Windows 现跑 tsc 生成 dist，
    若按平台输出 CRLF 会与 `source-dist` 记录值对不上）。
    ⚠️ **改 `.gitattributes` 前必须先量 index 行尾**：
    `git ls-files --eol | awk '{print $1}' | sort | uniq -c`。本仓实测 **1155 个 `i/lf`、0 个 `i/crlf`**
    → 新属性只改**检出行为**、零 index 重写（加完 `git status` 干净）。
    若 index 里已有 CRLF blob，则会触发大面积重写，必须先 `git add --renormalize .` 单独提交。

## 文档索引

| 文件 | 用途 |
|---|---|
| `docs/development.md` | **权威开发指南**（环境/CLI/测试/构建/15 条约定/诚实边界），冲突以它为准 |
| `docs/architecture.md` | 系统架构总览 |
| `docs/architecture-extension.md` | 扩展架构 + mermaid（数据流/时序/monorepo 依赖） |
| `docs/api-map.md` | eleace REST + AICmd 逆向地图（导入侧依据） |
| `docs/wasm-guide.md` | WASM 构建/API/部署 |
| `docs/changelog.md` | 变更史（0.8.0 = monorepo 收敛） |
| `docs/spec/agent-bridge-specification.md` | **agent 桥接设计契约**（CLI/桥/扩展/skill 的权威规格，零配对 Origin 校验） |
| `docs/spec/` | ADS 规格 + `ea-part-structure.types.ts`（结构权威副本）+ gen-1 史料 |

## 回归基准

`scripts/e2e/baselines/final-{abb,sie}.ads` 已入库，但它们是 **0.8.0 期快照**；0.9.0 宏链/功能映射改动后与现产产物**不再逐字段一致**。
**回归口径**：CLI/WASM 产物与**同版本 Node 通道现产**的 ads 比对（`node scripts/e2e/ads-compare.mjs a.ads b.ads` → IDENTICAL），
外加 `validate valid=true errors=0` + `roundTrip=true`（gzip 时间戳致 ±1B 正常）。别拿旧基准判失败。

桥接真机 e2e（`bridge-e2e` / `bridge-login-e2e` / `import-confirm-e2e` / `bridge-payload-e2e` / `mcp-smoke`）用法与前置见 `scripts/AGENTS.md`；
**入库确定永远人工点，e2e 只走取消路径**。e2e 其余用法见 development.md §5-6。
