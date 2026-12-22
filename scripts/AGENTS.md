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
| `build-plc-check.mjs` | `pnpm build:plc-check` | 以已构建的 WASM 解析独立测试图，打包专用核对扩展到 dist-release/eleace-plc-check |
| `build-offline.mjs` | `pnpm build:offline` | 通过 build:web 生成 Vite 产物后将含 WASM 的脚本内联到 edz-offline.html。保留常规网页入口 |
| `build-mapper-iife.mjs` | `pnpm build:mapper-iife` | mapper dist 真源 → `apps/cli/embed/mapper.iife.js` + sha256（QuickJS polyfill banner）；`--check` 只验同源 |
| `build-skill-embed.mjs` | `pnpm build:skill-embed` | **skill 薄壳化**：`apps/skills/edz-eleace/**` 真源 → `apps/cli/embed/skills/*.md` + sha256 **和** 分发薄壳 `apps/skills/dist/edz-eleace/SKILL.md`；`--check` 只验同源 |
| （两个 --check 串联） | `pnpm check:embed` | CI/构建前置：mapper + skill 内嵌是否都与真源同源（过期退出码 1） |
| `clean-build-cache.mjs` | `pnpm clean:cache` | **磁盘止血**：cargo 按 feature×产物类型攒副本永不回收 → 按 crate×类型分组各留最新 N 份（默认 1），不触发全量重编。`--dry-run` 只报告；⚠️ 删完**立刻**审计+清空回收站+du/df 复核 |

⚠️ zip 必须 bsdtar（Windows `C:/Windows/System32/tar.exe -a -cf`，正斜杠）。**勿用 Compress-Archive**（反斜杠条目 Chrome 不认）。校验：`unzip -l` 见 manifest.json 在根。

## e2e/（端到端与冒烟）

| 脚本 | 用法（根目录） | 前置 |
|---|---|---|
| `plc-link-verify.mjs` | `node scripts/e2e/plc-link-verify.mjs` | 使用 fixtures/plc-link.ema 和模拟引脚及属性字典回归双盒子、源地址、原生属性、接线及拒绝路径，需已构建 WASM 和 mapper |
| `plc-check-verify.mjs` | `node scripts/e2e/plc-check-verify.mjs` | 用模拟数据验证专用扩展的宏回读比对，不连接平台 |
| `plc-verify.mjs` | `node scripts/e2e/plc-verify.mjs <file.ads> [more.ads ...]` | 含扩展备注的 PLC 窗口宏，逐点核对对象、位置、方向、编号、功能行、盒子基准点、原生地址及隐藏断点 |
| `ema-polyline.mjs` | 由 `ema-verify.mjs` 调用 | 仅折线采样坐标留出 0.001 mm 浮点容差，端点等其他数据严格比较 |
| `ema-verify.mjs` | `node scripts/e2e/ema-verify.mjs <file.ema> [file.ads]` | 直读独立 EMA，核对资产、编号、端点和可选 CLI 输出 |
| `acs510-verify.mjs` | `node scripts/e2e/acs510-verify.mjs <ACS510.edz>` | 原始样本及最新 WASM、mapper 构建产物，核对归档、清单、原图、品牌系列、材料规格、原生设备盒、端点、材料行、76 处重复 PE 的跨视图行号、面板、虚线和文字。另测关闭备注 |
| `edz-coverage.mjs` | `node scripts/e2e/edz-coverage.mjs .scratch/ads a.edz b.edz` | 逐文件运行 WASM 和 mapper，开启宏和备注，解包校验，拒绝覆盖旧文件，输出 JSON Lines |
| `edz-panel-verify.mjs` | `node scripts/e2e/edz-panel-verify.mjs .scratch/ads F17.edz F18.edz` | 对照两个双面板样本的 A、B 变体，独立核对等比拟合、端点、顶点和文字 |
| [23 份复核](../docs/ads-90/reference-views/README.md) | `edz-score.py --reference-views` 核对 77 幅参考图和 27 行功能。`edz-supply-verify.mjs` 单独验证两种供电模式。 |
| [28 份复核](../docs/ads-90/pinless-review/README.md) | `python3 scripts/e2e/edz-score.py --pinless-review .scratch/pinless-report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl` | 核对 77 个源参考点和 48 行功能模板，检查分组、电位传递和引脚说明。 |
| [34 份复核](../docs/ads-90/strict-gaps/README.md) | `python3 scripts/e2e/edz-score.py --strict-gaps .scratch/gaps-report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl` | 严格核验并按源记录追踪 53 个设备标识、63 行功能及 77 个无端子视图。 |
| [严格原生核验](../docs/ads-90/strict-native/README.md) | `python3 scripts/e2e/edz-score.py --strict-native .scratch/strict-report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl` | 对照 77 个编组和 36 个附图关联，逐文件判断严格覆盖。`edz-coverage.mjs --check-without-remarks` 另核对关闭备注的结果。 |
| [二维符号核验](../docs/ads-90/native-2d/README.md) | `python3 scripts/e2e/edz-score.py --native-2d .scratch/native-report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl` | `edz_native.py` 核对源几何和图元，另列 535 个视图、122 个引用 |
| [497 份分组核验](../docs/ads-90/coverage.md) | `python3 scripts/e2e/edz-score.py .scratch/report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl` | 对照源清单与摘要后写四份 CSV。加 `--require-90` 时，任一文件的适用组低于 90% 返回 2 |
| [第十六阶段及收尾](../docs/ads-90/phase16.md) | `python3 scripts/e2e/edz-coverage.py --check-hirschmann --check-pictures --require-variants .scratch/ads .scratch/hir/*.edz` | 核对天线、可变设备点、箱体、电源、端子、来源证据及图片，TIFF 校验需 Pillow。单独的 `--check-functions` 继续拒绝所有近似行 |
| [第十五阶段实测](../docs/ads-90/phase15.md) | `python3 scripts/e2e/edz-coverage.py --require-power-points .scratch/power-ads .scratch/power/*.edz` | 检查三类电源行的源索引、类型、插头、编号、信号、顺序、近似标志及复核提示。至少须有一条目标记录，多线图证据另计 |
| [第十四阶段实测](../docs/ads-90/phase14.md) | `python3 scripts/e2e/edz-coverage.py --require-cables --check-functions .scratch/cable-ads .scratch/cables/*.edz` | 核验电缆主行、芯线顺序、颜色、截面积、单位、原始模板及宏绑定。输入集必须包含电缆定义和芯线 |
| [第十三阶段实测](../docs/ads-90/phase13.md) | `python3 scripts/e2e/edz-coverage.py --require-switch-ports .scratch/phase13-ads .scratch/hir/*.edz` | 要求存在 `300/4/5`，逐行核对开关端口的定义、编号、说明、顺序、宏绑定和原模板。多线与总览图的一致性独立统计，其他功能族允许存在缺口 |
| [第十二阶段实测](../docs/ads-90/phase12.md) | `python3 scripts/e2e/edz-coverage.py --require-connectors --require-variants .scratch/connector-ads .scratch/connectors/*.edz` | 对 135 份多变体包核对插头主功能、插针符号、PE 叶名、代号、顺序和空变体 |
| [第十一阶段实测](../docs/ads-90/phase11.md) | `python3 scripts/e2e/edz-coverage.py --check-earth --check-functions .scratch/ads F10.edz F11.edz F15.edz` | 运行 `python3 scripts/e2e/test_edz_coverage.py` 可离线回归。检查端子位置和 PE/FE 冲突。Hirschmann 拆分包单独用 `--require-variants` 检查每个变体的身份、字段和原始模板，组件数量另用 `--require-quantities` |
| `edz-coverage.py` | `python3 scripts/e2e/edz-coverage.py .scratch/ads a.edz b.edz` | 用 libarchive 及 requirements-coverage.txt 从原始 EDZ 对照 ADS。[第五阶段](../docs/ads-90/phase5.md) 逐视图区分有符号的窗口、绑定宏、纯图形与布局，校验图形标记和缺口。[第六阶段](../docs/ads-90/phase6.md) 核对每个有效模板的材料行或主盒子，分别统计带号槽和仅有插头的槽。[第七阶段](../docs/ads-90/phase7.md) 逐项核对变体规格、原图哈希、附件目标和来源位置。[第八阶段](../docs/ads-90/phase8.md) 加 `--check-catalog` 校验嵌套属性、语言、定义、子件身份和数量。[第九阶段](../docs/ads-90/phase9.md) 对厂家原件加 `--check-functions` 核对模板、端子、O17、功能定义及复核标记。[第十阶段](../docs/ads-90/phase10.md) 追加 `--check-details`。用 `--require-variants` 及 `--require-quantities` 对独立样本集检查多变体和组件数量 |
| `edz-phase8-fixture.py` | `python3 scripts/e2e/edz-phase8-fixture.py F69.edz F70.edz .scratch/D02.edz` | 从两个公开单一变体输入生成明确标注的组件测试包，依赖同上，勿计入厂商覆盖率 |
| `ads-routes-verify.mjs` | `node scripts/e2e/ads-routes-verify.mjs [--wire-models pins.json] <file.ads> [another.ads ...]` | 使用带扩展备注的新版 ADS。按段顺序检查路径连续性、转向规则、断点、材料行、双端宏的槽位与导线引用。有模型时逐端核对 ID、方向、列位置及 T 形通路 |
| `ads-svg-verify.py` | `python3 scripts/e2e/ads-svg-verify.py <file.ads> [another.ads ...]` | Python 3 标准库。逐个解析宏、符号、布局和图片中的 SVG 片段，发现无效 XML 时退出码非零 |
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
| `doctor-smoke.mjs` | `node scripts/e2e/doctor-smoke.mjs` | CLI 已构建 | doctor D1-D13 项齐 + `--json` 结构 + 工作目录不污染 cwd（**只读，不跑 `--fix`**：那会动用户 skills 目录与守护进程）（13/0） |
| `mcp-smoke.mjs` | `node scripts/e2e/mcp-smoke.mjs [x.ads]` | CLI 已构建（省略 ads 会自动转 ABB，约 40s） | MCP 协议面 + **11 tools**（含 edz_skills/edz_audit）+ 未知 method/tool（10/0） |
| `audit-smoke.mjs` | `node scripts/e2e/audit-smoke.mjs` | CLI 已构建 | **审计留痕**（spec §6.4）：cmd/失败/元数据/args 摘要/**无 ads 全文与凭据**/滚动/跨代 tail/MCP edz_audit（**20/0**，含一次 convert 约 40s）。`EDZ_AUDIT_DIR` 隔离到 .scratch，不碰真日志 |
| `skills-smoke.mjs` | `node scripts/e2e/skills-smoke.mjs` | CLI 已构建 + `build-skill-embed.mjs` 跑过 | **薄壳化**：exe 吐的正文与真源逐字同源 / --full/--raw / 薄壳 frontmatter+硬规矩 / install 幂等与拒覆盖与不删用户文件 / info.bundle / MCP edz_skills（**24/0**，秒级，不需桥与浏览器） |
| `ads-import-e2e.mjs` | `node scripts/e2e/ads-import-e2e.mjs [--headless]` | CLI+扩展已构建；headed 需登录态 | 侧栏 **.ads 直导**（spec §3.4）：accept/面板/**未进 WASM 链**（convert 禁用+无进度条）/解压校验/坏包禁导/超预算三条活路无黑话；headed 真开弹窗**只点取消**（headless 10/0，headed 13/0）。收尾自删临时产物——**删后立刻回收站四步复核** |
| `ads-compare.mjs` | `node scripts/e2e/ads-compare.mjs <a.ads> <b.ads>` | — | 除 exportedAt 逐字段语义比对，输出 IDENTICAL / DIFFS=n |

⚠️ **`baselines/final-*.ads` 是 0.8.0 期基准**，与当前 mapper（0.9.0 宏链/功能映射改动后）产物**不再逐字段一致**。
CLI 回归应与**同版本 Node 通道现产**的 ads 比对（`wasm-e2e.mjs` / `ads-e2e.mjs` 现跑现比），别拿旧基准判失败。

- 通过标准：`validate valid=true errors=0` + `roundTrip=true`；UI 下载与基准**除 exportedAt 外逐字段一致** + page errors=0。
- `baselines/final-abb.ads`（37KB）/ `final-sie.ads`（10.5MB）**已入库**（.gitignore 例外 `!scripts/e2e/baselines/*.ads`）。gzip 时间戳致 ±1B 正常。
- ui-smoke 用根 devDeps 的 playwright-core + 本地 Chromium（`C:/Users/admin/AppData/Local/ms-playwright/chromium-1243/...`，`--no-sandbox`）；profile/下载/截图全落 `.scratch/`，每用例独立 profile（复用会 download.saveAs 报 browser closed）。
- 样本在 `crates/samples/`（gitignored，缺失见该目录 AGENTS.md）。

## 规矩

1. 脚本内路径一律 `fileURLToPath(import.meta.url)` 相对推导，**勿写死绝对工作区路径**（历史坑：eleace-MCP 硬编码）。
2. e2e 输出产物写 `.scratch/`，勿污染仓库根；收尾真删，**删完立刻清回收站并复核**（根 AGENTS.md 铁律 2/3）。
3. 新增脚本：Node .mjs 优先；bat 只做双击转发，逻辑不进 bat。
4. **派生产物勿手改**：`apps/cli/embed/**`、`apps/skills/dist/**`、`apps/extension/public/wasm/**` 全由脚本生成，改真源后重跑脚本。
5. Bash 里**别写多行 `node -e`**（本机 heredoc/引号会被改写，`catch{}` 报 SyntaxError）；超过两行的探针写进 `.scratch/*.mjs` 再执行。
6. PowerShell 复杂管道（含 `$I*`/`$_`）易 parser timeout；读回收站 `$I` 二进制用 Node。`Clear-RecycleBin` 偶报「系统找不到指定的文件」但实际已清，**以 du 复核为准**。
