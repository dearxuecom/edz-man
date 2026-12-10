# AGENTS.md — EDZ → ADS monorepo（根）

给在本仓库工作的 AI agent / 开发者的操作手册。模块级细节见各目录 `AGENTS.md`。

## 这是什么

把 EPLAN Data Portal 的 **EDZ 部件库**（.edz，ZIP/7z 容器）转换成 eleace.cn 可导入的 **ADS 包**（`ea-part-ads` 1.0，gzip JSON）。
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
| `apps/web/` | 网页版 | Vite 单页，WASM/server 双通道（`@edz/web`） |
| `apps/extension/` | Chrome 扩展 | MV3 侧栏，转换 + 一键导入 eleace 弹窗（`@edz/extension`） |
| `scripts/` | 工具脚本 | bat 入口 / sync-wasm / package-extension / e2e |
| `docs/` | 文档 | development.md 为权威；spec/*-legacy.md 是史料勿照做 |

## 命令（全部在根目录跑）

```bash
pnpm install          # 唯一锁文件 pnpm-lock.yaml（根）；勿用 npm/yarn
pnpm dev              # server(:3000) + web(:5173) 并行
pnpm build            # 全链：wasm → mapper → sync-wasm → web → extension
pnpm test             # cargo test + vitest（303 用例）
pnpm package:ext      # 扩展分发 zip → dist-release/
```

细分：`dev:server` / `dev:web` / `dev:ext` / `build:wasm` / `build:mapper` / `sync:wasm` / `build:web` / `build:ext` / `test:rust` / `test:mapper`。
Windows 双击等价物：`scripts\{dev,build-all,test-all,package-extension}.bat`。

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
3. **删除后必须复核回收站**：本机 rm 可能被 safe-delete shim 转进回收站，exit 0 ≠ 磁盘释放。批量删除后审计 `D:\$Recycle.Bin` 的 `$I` 元数据 → 确认全是自己的产物 → `Clear-RecycleBin -DriveLetter D -Force` → du 复核 ~0。
4. **D 盘常年紧张**：cargo 全量编译前查余量（>5GB）；链接报 LNK1102/1180 = 内存/磁盘不足，用 `CARGO_INCREMENTAL=0` + `-j 2` 重试，先清 stale target。
5. **cargo test 防假绿**：样本缺失时集成测试静默跳过。验收必看 `SAMPLES DIR =` 行 + 耗时非 0（真跑 ~170s）。可用 `EDZ_SAMPLES_DIR` 显式指定。
6. **vendor 只读**：修 bug 优先在 `edz-worker/src/extractor.rs` 适配层或 mapper 侧；确需改引擎 → 改 vendor 副本并记 changelog diff。
7. **eleace 写操作**：扩展只开导入弹窗，**入库确认永远由用户人工点**。任何 agent 不得代点「确定」。
8. **不动用户的浏览器进程**：CDP 自动化只关自己开的标签；禁止按映像名杀 chrome/node。
9. **单位纪律**：mapper 全程 mm 输出（平台导入器统一 ×5）；EPLAN 与 ADS 表达类型编号 2/4 对调，必须过 `representation.ts` 换算。
10. **zip 分发用 bsdtar**（`C:/Windows/System32/tar.exe -a -cf`），勿用 Compress-Archive（反斜杠路径 Chrome 不认）。
11. **extension 的 vite 锁 ^8.4.2**：vite 5.x 下 wxt download 插件 filter 失效 → 构建报 `fetch failed`。勿降级。

## 文档索引

| 文件 | 用途 |
|---|---|
| `docs/development.md` | **权威开发指南**（环境/CLI/测试/构建/15 条约定/诚实边界），冲突以它为准 |
| `docs/architecture.md` | 系统架构总览 |
| `docs/architecture-extension.md` | 扩展架构 + mermaid（数据流/时序/monorepo 依赖） |
| `docs/api-map.md` | eleace REST + AICmd 逆向地图（导入侧依据） |
| `docs/wasm-guide.md` | WASM 构建/API/部署 |
| `docs/changelog.md` | 变更史（0.8.0 = monorepo 收敛） |
| `docs/spec/` | ADS 规格 + `ea-part-structure.types.ts`（结构权威副本）+ gen-1 史料 |

## 回归基准

`scripts/e2e/baselines/final-{abb,sie}.ads` 已入库。UI/CLI 产物与基准**除 exportedAt 外逐字段一致**才算过（gzip 时间戳致 ±1B 正常）。
e2e 用法见 `scripts/AGENTS.md` 与 development.md §5-6。
