# AGENTS.md — apps/extension（Chrome MV3 侧栏扩展 @edz/extension）

「EDZ 转 ADS 助手」：侧栏本地转换 .edz / .ema → .ads + 一键导入 eleace 私库**弹窗**。零上传、零 LLM。
架构全文（4 个 mermaid）：`docs/architecture-extension.md`。

独立 .ema 跳过 EDZ 归档魔数快检，走 probe 和带预算的转换。保留占位物料提示与分项覆盖统计。

侧栏的「PLC 原生地址与盒子」可选择本地项目地址表及保留原端点符号。用户点击「读取目标属性」后，设计页只读查询属性字典，侧栏仅保留匹配到的一项定义，可导出供离线版使用。无需更改桥命令或权限。

## 文件

| 文件 | 职责 |
|---|---|
| `wxt.config.ts` | manifest：permissions `sidePanel/storage/tabs/scripting`，host `https://*.eleace.cn/*`，CSP **`script-src 'self' 'wasm-unsafe-eval'`**（缺 wasm-unsafe-eval 则 WASM 被拦） |
| `entrypoints/background.ts` | MV3 桥宿主（144 行）：onCommand 白名单 getStatus/importAds/readContext；ensureBridge + alarms 25s 保活重连；M4 pollConfirm 观察 import.confirmed；侧栏消息 bridge-reconnect/bridge-status |
| `entrypoints/sidepanel/main.ts` | 编排：ensureWasm / probe 判预算 / convert_edz_with_limit / convertToAdsResult / 下载三件套 / 导入按钮（validation.valid 才放行，AICmd 未就绪轮询重试 30s）+ **M2 桥状态卡**（四态，参照 WorkBuddy 官方扩展 UI：圆点+粗体状态+一句人话+刷新按钮。**文案铁律：只说「转换助手」，禁止 bat/命令/端口/仓库路径**——断连指引是「对 AI 助手说启动 edz 桥」，不是让用户找脚本）+ **.ads 直接导入**（`loadAds`：unpackAds+validateAds，**不经 WASM**，与转换链共用 `openImportModal(ads, btn, setStatus, showBanner)`；坏包如实报错禁导；超预算文案三条活路无黑话） |
| `entrypoints/sidepanel/index.html` | DOM id：`engine/drop/file/fileinfo/convert/progress/error/result/banner/stats/dl-ads/dl-report/dl-json/import-eleace/open-eleace/import-status/opt-{macros,remark,name,budget}` + 桥卡 `bridge-box/bridge-lamp/bridge-text/bridge-hint/bridge-reconnect` + ads 直导 `ads-box/ads-info/ads-import/ads-clear/ads-status`（file input accept=`.edz,.ads`） |
| `lib/bridge.ts` | M2 桥客户端（225 行）：**零配对**自动扫候选段 47632-47641，Origin 由浏览器强制带（chrome-extension://）；四态 disconnected/handshaking/connected/stale；**connect() 重入守卫**（connecting promise 合并，防并发扫描互踢）；kicked/onclose 只处理仍是当前 socket（防旧 socket 覆盖新状态）；指数退避 1s→30s + 心跳 25s/stale 60s |
| `lib/capabilities.ts` | AICmd 能力探测（80 行）：executeScript MAIN world 探 `window.AICmd`/bundle/globals |
| `lib/ea-import.ts` | 导入桥（257 行）：`findEleaceTab()` 逐标签问 `document.visibilityState` **visible 优先**；`importAdsToEleace()` executeScript world:'MAIN'；`takeConfirmObservation()` M4 取确认观察 |
| `lib/ea-read.ts` | M4 只读与侧栏专用的 `readPlcDictionary()`：`probeLogin()` / `readContext(key)`（READ_CONTEXT_KEYS 白名单，L1 免确认） |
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
- 内联资产 48MB 不随档变；超预算提示是人话三条活路（调高上限／让 AI 助手用 edz 本机转／.ads 拖回侧栏直导），**禁开发者黑话**。
- `.ads` 直导不受解包预算约束（不经 WASM）；只受导入弹窗链自身校验约束。

## 真机验证方式（CDP 真相，2026-12-10 实测修正）

**用户 Chrome 的 CDP 当前不可用**，别浪费时间反复试：
- Chrome 158 的 `/json/*` HTTP 端点一律 **404**（裸 TCP `GET /json/version` 也 404，但证明端口活着）。
- browser WS 握手：带任何 `Origin` 头 → **403**（提示需 `--remote-allow-origins`）；无 Origin → **静默挂起**（多次重试全 TIMEOUT，偶发 OPEN 不可复现）。
- 结论：要用用户 Chrome 的 CDP，须用户**重启 Chrome 加 `--remote-allow-origins=*`**。我不能杀用户浏览器 → 不强行。

**可靠替代：playwright 独立 chromium**（脚本已收编 `scripts/e2e/`：`bridge-e2e.mjs` 零配对 / `bridge-login-e2e.mjs` 登录态全断言 /
`import-confirm-e2e.mjs` M4 取消路径 / `bridge-payload-e2e.mjs` 大载荷 / `ads-import-e2e.mjs` .ads 直导（headed 13/0，**只点取消**） / `mcp-smoke.mjs` / `ads-compare.mjs` 产物逐字段比对）：
`launchPersistentContext(profile, {executablePath: ms-playwright/chromium-1243, args:['--no-sandbox','--disable-extensions-except=EXT','--load-extension=EXT']})`。
零配对断言全绿（自动连接 connected / 状态卡 is-connected / 重连重入不破坏 / CLI 交叉验证 / getStatus / 非白名单拒）。

### profile 三条硬教训（2026-12-10 实测，别再踩）

1. **验证新构建必须用全新 profile**。持久 profile 的 MV3 service worker 会继续跑**旧注册代码**：
   `sw.evaluate(fetch('background.js'))` 读到的是磁盘新文件（看着已更新），但运行实例仍是旧的 → 修复"没生效"是假象。
   `chrome.runtime.reload()` 会连带重载扩展页导致 `ERR_BLOCKED_BY_CLIENT`，reload 后 SW 懒启动、`waitForEvent('serviceworker')` 必超时。
   **唯一可靠办法：删掉 profile 目录重建**（headless 每次重建；headed 见第 2 条迁登录态）。
2. **eleace 的 JWT 在 `localStorage.Authorization`，不是 cookie**。profile 迁移只拷 Cookies 会得到
   「页面看着已登录但 `hasToken=false` / `eleace.loggedOut`」。必须同时拷：
   `Default/Network/Cookies{,-journal}`、`Local State`、**`Default/Local Storage/leveldb/*`（跳过 LOCK 文件）**。
3. **点 Ant Design 按钮要用 Playwright 真实点击**，`page.evaluate(el.click())` 弹窗不关（React 合成事件链不完整）。
   两汉字按钮文案带空格（「确 定」「取 消」），选择器用 `.ant-modal-wrap button` + `filter({hasText:'取'})` + `filter({hasText:'消'})`。

### connect() 重入竞态（状态卡永远灰的真因，已修）

MV3 SW 启动 `ensureBridge()` 调 `connect()`，`probePort` 未 resolve 时 `ws` 仍 null，侧栏重连再调 `connect()`
→ 两个并发扫描各连一次 → 桥对第二会话发 `kicked` 顶掉第一个 → **旧 socket 的 `onclose` 把全局 `ws=null` 并 setState('disconnected')，覆盖新会话的 connected**。
表现为 CLI `ext.ok=true` 但侧栏 storage/state 是 disconnected。双保险修法：
① `connecting: Promise<void>|null` 重入合并；② `kicked`/`onclose` 加 `if (ws !== sock) return;` 守卫。**改 bridge.ts 时不得移除这两处。**

**developerPrivate 真实 API**（踩坑修正）：重载用 `chrome.developerPrivate.reload(extensionId)`；
改配置的真名是 `updateExtensionConfiguration`（不是 `updateExtensionConfig`），且**只收 `extensionId` 不收 `path`/`id`**。
unpacked 扩展改盘上文件后直接 `reload` 即生效，无需改 path。
只关自己开的标签，**禁杀用户浏览器进程**。
