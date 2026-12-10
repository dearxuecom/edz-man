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

### 桥接/CLI 真机 e2e（M1-M4，2026-12-10 收编）

公共环境 `e2e/lib/bridge-env.mjs`：路径相对仓库根推导、CLI/扩展/chromium 前置检查、profile 迁移、F2 凭据键集合。
chromium 可用 `EDZ_E2E_CHROME` 覆盖；样本可用 `EDZ_E2E_SAMPLE` 覆盖。**绝不碰用户自己的 Chrome。**

| 脚本 | 用法（根目录） | 前置 | 断言 |
|---|---|---|---|
| `bridge-e2e.mjs` | `node scripts/e2e/bridge-e2e.mjs --headless` | CLI+扩展已构建、`edz bridge serve` 在跑 | 零配对自动连/状态卡/重入守卫/CLI 交叉验证/非白名单拒（5/0，无需登录） |
| `bridge-e2e.mjs` | `node scripts/e2e/bridge-e2e.mjs` | 同上；**首跑人工登录 eleace**（最多等 300s，profile 持久化复用） | 上述 + getStatus/import 开弹窗/readContext/F2 |
| `bridge-login-e2e.mjs` | `node scripts/e2e/bridge-login-e2e.mjs` | 已 headed 登录过一次 | **全新 profile + 迁登录态**，验当前构建真生效（11/0） |
| `import-confirm-e2e.mjs` | `node scripts/e2e/import-confirm-e2e.mjs` | 同上 | M4 取消路径：观察器 arm → 真实点「取 消」→ `import.confirmed{ok:false,reason:cancelled}`（6/0）。**绝不点入库确定** |
| `bridge-payload-e2e.mjs` | `node scripts/e2e/bridge-payload-e2e.mjs` | serve 在跑（不需浏览器） | 24MB base64 单帧 putPayload → http 取回字节一致 → 取后即焚 404（5/0） |
| `mcp-smoke.mjs` | `node scripts/e2e/mcp-smoke.mjs [x.ads]` | CLI 已构建（省略 ads 会自动转 ABB，约 40s） | MCP 协议面 + 9 tools + 未知 method/tool（10/0） |
| `ads-compare.mjs` | `node scripts/e2e/ads-compare.mjs <a.ads> <b.ads>` | — | 除 exportedAt 逐字段语义比对，输出 IDENTICAL / DIFFS=n |

⚠️ **`baselines/final-*.ads` 是 0.8.0 期基准**，与当前 mapper（0.9.0 宏链/功能映射改动后）产物**不再逐字段一致**。
CLI 回归应与**同版本 Node 通道现产**的 ads 比对（`wasm-e2e.mjs` / `ads-e2e.mjs` 现跑现比），别拿旧基准判失败。

- 通过标准：`validate valid=true errors=0` + `roundTrip=true`；UI 下载与基准**除 exportedAt 外逐字段一致** + page errors=0。
- `baselines/final-abb.ads`（37KB）/ `final-sie.ads`（10.5MB）**已入库**（.gitignore 例外 `!scripts/e2e/baselines/*.ads`）。gzip 时间戳致 ±1B 正常。
- ui-smoke 用根 devDeps 的 playwright-core + 本地 Chromium（`C:/Users/admin/AppData/Local/ms-playwright/chromium-1243/...`，`--no-sandbox`）；profile/下载/截图全落 `.scratch/`，每用例独立 profile（复用会 download.saveAs 报 browser closed）。
- 样本在 `crates/samples/`（gitignored，缺失见该目录 AGENTS.md）。

## 规矩

1. 脚本内路径一律 `fileURLToPath(import.meta.url)` 相对推导，**勿写死绝对工作区路径**（历史坑：eleace-MCP 硬编码）。
2. e2e 输出产物写 `.scratch/`，勿污染仓库根。
3. 新增脚本：Node .mjs 优先；bat 只做双击转发，逻辑不进 bat。
