# AGENTS.md — scripts/（工具脚本与 e2e）

全部脚本从**仓库根目录**执行（bat 自带 `cd /d "%~dp0.."`）。临时产物只进仓内 `.scratch/`。

## 入口

| 文件 | 等价命令 | 用途 |
|---|---|---|
| `dev.bat` | `pnpm dev` | server(:3000) + web(:5173) 并行 |
| `build-all.bat` | `pnpm build` | wasm → mapper → sync → web → ext 全链 |
| `test-all.bat` | `pnpm test` | cargo test + vitest |
| `package-extension.bat` | `pnpm package:ext` | 扩展分发 zip |
| `sync-wasm.mjs` | `pnpm sync:wasm` | `crates/edz-worker/pkg` → `apps/extension/public/wasm`，sha256 逐文件比对；`--check` 只验不写（CI 退出码 1） |
| `package-extension.mjs` | `pnpm package:ext` | wxt build → **bsdtar** 打 zip → `dist-release/edz-ads-extension-v<ver>-chrome.zip`；`--skip-build` 跳过构建 |

⚠️ zip 必须 bsdtar（Windows `C:/Windows/System32/tar.exe -a -cf`，正斜杠）。**勿用 Compress-Archive**（反斜杠条目 Chrome 不认）。校验：`unzip -l` 见 manifest.json 在根。

## e2e/（端到端与冒烟）

| 脚本 | 用法（根目录） | 前置 |
|---|---|---|
| `ads-e2e.mjs` | `node scripts/e2e/ads-e2e.mjs <intermediate.json> <out.ads>` | `pnpm build:mapper` |
| `wasm-e2e.mjs` | `node scripts/e2e/wasm-e2e.mjs <file.edz> <out.ads>` | `pnpm build:wasm && pnpm build:mapper` |
| `server-verify.mjs` | `node scripts/e2e/server-verify.mjs <file.edz> [前缀] [port=3000]` | `pnpm dev:server`；统计内联/去重/悬空引用/功能覆盖 |
| `ui-smoke.mjs` | `node scripts/e2e/ui-smoke.mjs` | `pnpm dev`（双服务）；headless Chromium 双用例：ABB(wasm) + 西门子(server 自动降级) |

- 通过标准：`validate valid=true errors=0` + `roundTrip=true`；UI 下载与基准**除 exportedAt 外逐字段一致** + page errors=0。
- `baselines/final-abb.ads`（37KB）/ `final-sie.ads`（10.5MB）**已入库**（.gitignore 例外 `!scripts/e2e/baselines/*.ads`）。gzip 时间戳致 ±1B 正常。
- ui-smoke 用根 devDeps 的 playwright-core + 本地 Chromium（`C:/Users/admin/AppData/Local/ms-playwright/chromium-1243/...`，`--no-sandbox`）；profile/下载/截图全落 `.scratch/`，每用例独立 profile（复用会 download.saveAs 报 browser closed）。
- 样本在 `crates/samples/`（gitignored，缺失见该目录 AGENTS.md）。

## 规矩

1. 脚本内路径一律 `fileURLToPath(import.meta.url)` 相对推导，**勿写死绝对工作区路径**（历史坑：eleace-MCP 硬编码）。
2. e2e 输出产物写 `.scratch/`，勿污染仓库根。
3. 新增脚本：Node .mjs 优先；bat 只做双击转发，逻辑不进 bat。
