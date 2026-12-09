# AGENTS.md — apps/extension（Chrome MV3 侧栏扩展 @edz/extension）

「EDZ 转 ADS 助手」：侧栏本地转换 .edz → .ads + 一键导入 eleace 私库**弹窗**。零上传、零 LLM。
架构全文（4 个 mermaid）：`docs/architecture-extension.md`。

## 文件

| 文件 | 职责 |
|---|---|
| `wxt.config.ts` | manifest：permissions `sidePanel/storage/tabs/scripting`，host `https://*.eleace.cn/*`，CSP **`script-src 'self' 'wasm-unsafe-eval'`**（缺 wasm-unsafe-eval 则 WASM 被拦） |
| `entrypoints/background.ts` | 仅 `setPanelBehavior(openPanelOnActionClick)` |
| `entrypoints/sidepanel/main.ts` | 417 行编排：ensureWasm / probe 判预算 / convert_edz_with_limit / convertToAdsResult / 下载三件套 / 导入按钮（validation.valid 才放行，AICmd 未就绪轮询重试 30s，状态行 busy/ok/bad） |
| `entrypoints/sidepanel/index.html` | DOM id：`engine/drop/file/fileinfo/convert/progress/error/result/banner/stats/dl-ads/dl-report/dl-json/import-eleace/open-eleace/import-status/opt-{macros,remark,name,budget}` |
| `lib/ea-import.ts` | 导入桥（130 行，lib 下唯一文件）：`findEleaceTab()` 逐标签问 `document.visibilityState` **visible 优先**；`importAdsToEleace()` executeScript world:'MAIN' |
| `public/wasm/` | **sync-wasm 同步产物勿手改**（`pnpm sync:wasm`，--check 验一致性） |
| `.output/chrome-mv3/` | wxt build 产物（18MB，加载/打包对象，gitignored） |

## 依赖

- `ads-mapper: workspace:*`（vite 直接 bundle dist；pako/zod/uuid 一并打进产物，零裸 import）
- devDeps：wxt ^0.20.6、typescript ^5.7、**vite ^8.4.2（必须，勿降）**——vite 5.x 下 wxt download 插件 `filter:{id:/^url:/}` 失效，把本地路径当 URL fetch → `ERROR fetch failed`
- 无 junction、无 vendor 副本、无 pako-shim（2026-12-09 全废除）

## 导入链（页面侧，取证见 docs/api-map.md）

```
AICmd.run('importAds', adsJsonString)   // 必须 JSON 字符串非对象
→ JSON.parse → format ∈ ['ea-part-ads','ea-part-adz'] → version/materials 深校验
→ hi().openAdzImportModal(pkg)          // 只开弹窗 .adz-import-modal
→ 用户勾选 + 点「确定」才入库（扩展/agent 永不代点）
```

- MAIN world 注入函数必须**完全自包含**（序列化注入，不能 import/引模块变量）。
- 弹窗判定：轮询 6s + getComputedStyle + rect 判真可见；失败返回 diag（modalInDom/wrapDisplay/rect/ModalHost/canvas）。
- 教训：用户开两个 design 标签时，按 active/lastAccessed 选会命中 hidden 后台标签 → 弹窗渲染了但看不见。必须 visibilityState。
- 弹窗需 eleace **登录态 + design 页**（无需先打开项目）。

## 命令

```bash
pnpm dev:ext        # wxt dev（根目录）
pnpm build:ext      # → .output/chrome-mv3/
pnpm package:ext    # build + bsdtar zip → dist-release/edz-ads-extension-v<ver>-chrome.zip
```

改 Rust 引擎后：`pnpm build:wasm && pnpm sync:wasm && pnpm build:ext`。

## 限额

- 解包预算默认 512MB，侧栏可调至 **3072MB 硬顶**（storage.local 持久化 `budgetMb`）。
- 内联资产 48MB 不随档变；超限提示走 `pnpm dev:server` / CLI。

## 真机验证方式（CDP）

用户 Chrome 开 CDP 时读 `DevToolsActivePort` 直连 browser WS（`/json/*` HTTP 端点新版 Chrome 校验 Host 头会拒绝）。
`Extensions.loadUnpacked` / `chrome.developerPrivate.reload(extId)` 加载重载；只关自己开的标签，**禁杀用户浏览器进程**。
冒烟参考：`.scratch/ext-smoke.mjs`（2026-12-09 全绿：引擎就绪 → ABB 13.3s errors=0 → 弹窗 1500×775 → console 0 错误 0 弃用）。
