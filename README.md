# EDZ → ADS monorepo

把 EPLAN Data Portal 的 **EDZ 部件库**（.edz）转换成 eleace.cn 可导入的 **ADS 包**（`ea-part-ads` 1.0，gzip JSON）。
一个仓库，四个模块，三种出口（浏览器扩展 / 网页 / 本地服务+CLI）。转换全链本地，零上传、零 LLM。

```
.edz ──[Rust openecraft-edz 引擎]──> 中间模型 JSON ──[TS ads-mapper]──> .ads
        WASM（浏览器）或 native（server/CLI）      浏览器安全，三端共用
```

## ADS 如何覆盖 90% 以上的 EDZ 工程能力

[差距分析与 ADS 改进建议](docs/ads-90/README.md) · [分阶段路线图与 36 项验收标准](docs/ads-90/roadmap.md) · [下载 Excel 验收表](docs/ads-90/EDZ-ADS-90-scorecard.xlsx?raw=true)

90% 是建议的验收目标，尚未通过 Eleace 实测。报告分别核对源数据留存、ADS 原生表达、导入后的编辑行为及再次导出的结果。

## Eleace PLC 导入自测

**直接下载，无需编译**　[Chrome 核对扩展](downloads/plc-v11/Eleace-PLC-check.zip?raw=true) · [三个 Siemens ADS 样本和地址模板](downloads/plc-v11/PLC-v11-samples.zip?raw=true) · [本地测试目录、解压命令和验收清单](downloads/plc-v11/README.md)

解压扩展后，直接按照下方第 1 步操作。测试原生地址和自动接线时，请使用扩展从当前 Eleace 环境生成的测试包。三个 Siemens 样本只用于核对盒子和端点。

<details>
<summary>从源码构建并运行离线检查</summary>

在仓库根目录使用 Node.js 22+、pnpm 10、Rust 和 wasm-pack。首次构建运行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm build:wasm
pnpm build:plc-check
node scripts/e2e/plc-check-verify.mjs
```

最后一条命令使用模拟属性与引脚进行离线检查。

</details>

实际导入请使用测试库。

1. 在 Chrome 的 `chrome://extensions` 选择「加载已解压的扩展程序」，选中含 `manifest.json` 的目录。自行构建时选择 `dist-release/eleace-plc-check`。
2. 登录 [Eleace 设计中心](https://www.eleace.cn/design/)，打开扩展并点「读取并生成」。扩展使用目标属性和引脚为测试图生成带独立编号的 ADS。
3. 点击「打开弹窗」，核对测试编号和目标库，再手动确认入库。如有覆盖提示，请取消。
4. 在同一标签页重新打开扩展，点「回读测试宏」。请核对两个多线盒子和一个单线盒子、X1.2 的 `%Q0.3`、X2.1 的 `%I4.0` 及两端之间的一条导线。编辑器中的显示与拖动效果需另行确认。

详见[测试说明](scripts/eleace-plc-check/README.txt)。扩展仅在点击时访问当前设计页。入库操作会在所选库中保留测试物料和宏。

## 模块地图

| 目录 | 模块 | 职责 |
|---|---|---|
| `crates/edz-worker/` | Rust 引擎 | EDZ 解包提取 → 中间模型。三出口：WASM（`src/lib.rs`）、HTTP server（`src/main.rs`，axum :3000，`--features server`）、CLI（`examples/convert.rs` 等） |
| `crates/vendor/openecraft/` | 上游引擎副本 | OpenECraft 6 crate 闭包（MIT/Apache-2.0），path 依赖，只读勿改 |
| `crates/samples/` | 测试样本 | ABB / 西门子 / ACS510 .edz（gitignore，来源见下） |
| `packages/ads-mapper/` | TS 映射库 | 中间模型 → ADS：映射/校验(zod)/gzip(pako)/审计报告。npm 包 `ads-mapper`，三端 workspace 共用 |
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
