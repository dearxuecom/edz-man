# EDZ → ADS monorepo

把 EPLAN Data Portal 的 **EDZ 部件库**（.edz）转换成 eleace.cn 可导入的 **ADS 包**（`ea-part-ads` 1.0，gzip JSON）。
支持 Windows / macOS 桌面、浏览器扩展、网页、本地服务与 CLI。EDZ 解析和 ADS 转换在本机完成。

## 下载 EDZ Studio

[Windows x64 ZIP](https://github.com/dearxuecom/edz-man/releases/download/v0.3.2/edz-studio-windows-x64-v0.3.2.zip) · [macOS 通用 ZIP](https://github.com/dearxuecom/edz-man/releases/download/v0.3.2/edz-studio-macos-universal-v0.3.2.zip) · [全部发行版本](https://github.com/dearxuecom/edz-man/releases)

解压后运行 `edz-desktop.exe` 或 `EDZ Studio.app`。手动导出 ADS 可直接使用。要在 Eleace 里打开导入弹窗，请在 `chrome://extensions` 开启开发者模式，加载解压后的 `extension` 文件夹。登录 Eleace 并打开设计页，勾选部件后点击 **导入 Eleace**。最终入库由用户在浏览器中确认。详见 [桌面使用说明](apps/desktop/README.md)。

```
.edz ──[Rust openecraft-edz 引擎]──> 中间模型 JSON ──[TS ads-mapper]──> .ads
        WASM（浏览器）或 native（桌面/server/CLI）     共用转换器
```

## 转换目标

核心流程是 **EDZ 部件库 → ADS 文件**。在本地读取部件、变体、属性、功能模板、端子、图片、二维宏及部件关系，生成并校验 ADS，列出近似映射和缺失项。无需安装 EPLAN。

**Windows / macOS 桌面** 可用 [EDZ Studio](apps/desktop/README.md) 先查看产品图、EMA 图纸和三维模型，勾选需要的部件后导出 ADS。也可保留原格式，按部件拆分或将当前包中的勾选项合成一个 EDZ。

已安装 [CLI](docs/rust-usage.md) 时可直接转换并校验。将 `input.edz` 换成自己的文件。

```sh
edz convert input.edz -o output.ads
edz validate output.ads
```

桌面和 CLI 默认导出二维宏。只有设备盒和连接点能完整对应功能行时，才把该设备窗口宏关联到物料。Eleace 导入时会根据关联宏重建功能行。若要直接使用源功能行，可取消 **关联已核对的设备窗口宏** 或使用 `--unlinked-device-macros`。`--no-macros` 可跳过 EDZ 宏导出。

[转换差距与 ADS 建议](docs/ads-90/README.md) · [后续计划](docs/ads-90/roadmap.md) · [下载单文件转换核对表](docs/ads-90/EDZ-ADS-90-scorecard.xlsx?raw=true)

90% 是各类源数据正确映射到 ADS 的建议目标。仅存入备注的值和近似映射单独统计。当前尚未验证整体达标。

## 模块地图

| 目录 | 模块 | 职责 |
|---|---|---|
| `crates/edz-worker/` | Rust 引擎 | EDZ 解包提取 → 中间模型。三出口：WASM（`src/lib.rs`）、HTTP server（`src/main.rs`，axum :3000，`--features server`）、CLI（`examples/convert.rs` 等） |
| `crates/vendor/openecraft/` | 上游引擎副本 | OpenECraft 6 crate 闭包（MIT/Apache-2.0），path 依赖，只读勿改 |
| `crates/samples/` | 测试样本 | ABB / 西门子 / ACS510 .edz（gitignore，来源见下） |
| `packages/ads-mapper/` | TS 映射库 | 中间模型 → ADS：映射/校验(zod)/gzip(pako)/审计报告。npm 包 `ads-mapper`，三端 workspace 共用 |
| [`apps/desktop/`](apps/desktop/README.md) | egui 原生桌面 | EDZ 部件筛选、图片、EMA 与 3D 预览，按选择转换 ADS 或拆分、合并 EDZ |
| `apps/web/` | 网页版 | Vite 单页，WASM / 本地服务双通道（`@edz/web`） |
| `apps/extension/` | Chrome 扩展 | MV3 侧栏「EDZ 转 ADS 助手」（`@edz/extension`），转换 + 一键导入 eleace 私库弹窗 |
| `scripts/` | 工具脚本 | sync-wasm / package-extension + 4 个 bat 入口 |
| `docs/` | 全部文档 | 见下 |

## 快速开始

```bash
pnpm install            # 唯一锁文件 pnpm-lock.yaml（根）
pnpm build              # 全链：wasm → mapper → sync-wasm → web → extension
pnpm test               # cargo test + vitest（382 用例）
pnpm dev                # server(:3000) + web 并行
pnpm package:ext        # 扩展分发 zip → dist-release/
```

Windows 双击等价物：`scripts/dev.bat` / `build-all.bat` / `test-all.bat` / `package-extension.bat`。

前置：Node ≥20、pnpm ≥10、Rust stable + `wasm-pack`（仅重建 WASM 需要）。

## 依赖流向（谁引用谁）

```
crates/vendor/openecraft ──Cargo path──> crates/edz-worker
crates/edz-worker/pkg ──scripts/sync-wasm.mjs（字节校验复制）──> apps/extension/public/wasm
                      └──相对 import──> apps/web
packages/ads-mapper ──pnpm workspace:*──> apps/web + apps/extension
```

- **改映射逻辑**：`packages/ads-mapper/src` → `pnpm build:mapper` → 两端自动生效（无手工 vendor）。
- **改解包逻辑**：`crates/edz-worker/src` → `pnpm build:wasm && pnpm sync:wasm`。
- WASM init 用对象参数 `mod.default({ module_or_path: url })`（旧位置参数已弃用）。
- 扩展 vite 固定 **^8.4.2**：wxt download 插件的 `filter:{id:/^url:/}` 在 vite 5.4 会误把本地路径当 URL fetch（构建报 `fetch failed`），vite 8 正常。

## 限额（防炸弹 / 防 OOM）

- WASM 默认解包 512MB，扩展侧栏可调至 **3072MB 硬顶**（wasm32 线性内存 4GB，JSON 峰值翻倍）。
- 内联资产 48MB 不随档变，超出登记元数据 + INLINE_BUDGET 诊断。
- 超预算如实报错 → 走 native server / CLI（无此限制）。

## 文档（docs/）

| 文件 | 内容 |
|---|---|
| `development.md` | **权威开发指南**（真链实测为准，与其他文档冲突以它为准；含环境/CLI/测试/构建/约定/边界） |
| `architecture.md` | 系统架构总览（Rust worker + mapper + 前端） |
| `architecture-extension.md` | 扩展架构 + mermaid 数据流/时序/monorepo 依赖图 |
| `api-map.md` | eleace REST + AICmd 逆向地图（导入侧依据） |
| `wasm-guide.md` | WASM 构建/API/部署指南 |
| `changelog.md` | 变更史 |
| `spec/` | 规格/计划 + `ea-part-structure.types.ts`（ADS 结构权威副本）+ `*-legacy.md`（gen-1 史料，API 已删勿照做） |

`scripts/e2e/`：端到端与 UI 冒烟脚本 + `baselines/` 回归基准（用法见 development.md §5-6）。

## 样本

`crates/samples/` 大文件不入库（.gitignore `*.edz`）。当前本地：ABB.2CSA255908R9135（19MB）、西门子5SY（2.5MB）、ACS510（0.5MB）。
Rust 集成测试按 `EDZ_SAMPLES_DIR` → `crates/samples` 顺序查找；缺失自动跳过——**验收必看 `SAMPLES DIR =` 行防假绿**。

## 边界

- 导入 eleace 只打开弹窗，**入库确认永远人工点**（写操作逐次确认）。
- 3D 宏（ARTICLE_MACRO）不导出，只导原理图符号宏。
- `crates/vendor/` 只读；升级 = 整体替换 + 全链回归。

## 历史测试资料

[早期 PLC 测试工具与样例](downloads/plc-v11/README.md) 保留供复查。常规转换及覆盖率核对均无需该工具。
