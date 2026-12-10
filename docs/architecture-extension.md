# EDZ → ADS 浏览器扩展 — 架构与库引用

> 对象：`apps/extension/`（Chrome MV3 侧栏扩展「EDZ 转 ADS 助手」v0.1.0）。  
> 状态：2026-12-09 真机端到端验证通过（ABB 19MB .edz → 转换 4.8s → 导入弹窗渲染）；  
> 同日迁入 cursor-ws monorepo，vendor 复制废除 → pnpm workspace 真依赖。  
> 分享包：`pnpm package:ext` → `dist-release/edz-ads-extension-v0.1.0-chrome.zip`。



---

## 1. 运行时数据流

```mermaid
flowchart TD
    EDZ[".edz 文件<br/>(EPLAN Data Portal 归档, ZIP/7z)"] -->|拖入侧栏| UI

    subgraph EXT["Chrome 扩展 apps/extension — 全本地, 零上传, 零 LLM"]
        UI["sidepanel/main.ts<br/>UI 编排"]
        UI -->|"1. validate_edz(bytes)"| WASM
        UI -->|"2. probe_edz(bytes, name)<br/>估 expandedBytes → 判预算"| WASM
        UI -->|"3. convert_edz_with_limit(bytes, name, budgetMb)"| WASM
        WASM["public/wasm/edz_worker<br/>Rust → WASM, 17.7MB"]
        WASM -->|"IntermediatePackage<br/>(JSON 字符串 → parse)"| MAPPER
        UI -->|"4. convertToAdsResult(intermediate, opts)"| MAPPER
        MAPPER["ads-mapper (workspace:*)<br/>映射 → AdsPackage → 校验 → pako gzip"]
        MAPPER -->|"ConvertResult<br/>{bytes, ads, diagnostics, validation, report}"| UI
        UI -->|5a. 下载| DL[".ads / report.json / 中间 JSON"]
        UI -->|"5b. 导入按钮<br/>(validation.valid 才放行)"| BRIDGE
        BRIDGE["lib/ea-import.ts<br/>findEleaceTab: visibilityState=visible 优先<br/>executeScript world:'MAIN'"]
    end

    BRIDGE -->|"JSON.stringify(ads)<br/>注入 MAIN world"| PAGE

    subgraph ELEACE["eleace.cn/design 页面 (用户已登录)"]
        PAGE["AICmd.run('importAds', adsJsonString)"]
        PAGE --> IWE["iWe: JSON.parse"]
        IWE --> BDE["Bde/Tde: 校验 format/version<br/>+ 转内部格式 elecmap-part-adz"]
        BDE --> MODAL["hi().openAdzImportModal(pkg)<br/>弹窗 .adz-import-modal 渲染"]
        MODAL -->|"用户勾选 + 点「确定」"| DB[("入库<br/>(人工确认, 扩展不代点)")]
    end
```

**关键约束**：扩展只打开导入弹窗，**入库确认永远由用户人工点**（写操作逐次确认）。

### 导入时序（含重试/诊断分支）

```mermaid
sequenceDiagram
    participant U as 用户
    participant SP as 侧栏 main.ts
    participant BR as ea-import.ts
    participant TAB as eleace design 标签 (MAIN world)

    U->>SP: 点「导入到 eleace 私库」
    SP->>SP: validation.valid? 否 → 拒绝
    SP->>BR: findEleaceTab()
    BR->>TAB: executeScript 问 visibilityState (逐标签)
    BR-->>SP: visible 标签 (无则新开 design 页等 complete)
    SP->>BR: importAdsToEleace(tabId, JSON.stringify(ads))
    BR->>TAB: executeScript world:'MAIN' func=mainWorldImportAds
    TAB->>TAB: AICmd.run('importAds', adsJson)
    alt AICmd 未就绪
        TAB-->>SP: {ok:false, error:'AICmd 未就绪'}
        SP->>BR: 轮询重试, 最长 30s
    end
    TAB->>TAB: 轮询 .adz-import-modal 最长 6s<br/>getComputedStyle + rect 判真可见
    TAB-->>SP: {modalFound, href, diag}
    alt modalFound=true
        SP-->>U: 状态行 ok「弹窗已打开(N 个材料)」
        U->>TAB: 勾选部件 + 点「确定」→ 入库
    else 弹窗未渲染
        SP-->>U: 状态行 bad + 诊断串<br/>(modalInDom/wrapDisplay/rect/ModalHost/canvas)
    end
```

---

## 2. Monorepo 引用地图（源码在哪、怎么流到扩展）

单仓库：`D:/Aaron/workspace/projects/2026/opc/edz-man/cursor-ws/`。  
历史两工作区（eleace-MCP + cursor-ws）/ vendor 复制 / NTFS junction / pako-shim 手补丁 **已于 2026-12-09 全部废除**。

```mermaid
flowchart LR
    subgraph RS["crates/ — Rust 侧"]
        direction TB
        CR["vendor/openecraft/crates/<br/>6 crate 闭包 (复制自 OpenECraft)<br/>edz / parts / core / base / i18n / query"]
        SRC["edz-worker/src/*.rs<br/>解包提取器 Rust 源"]
        PKG["edz-worker/pkg/<br/>wasm-pack 产物"]
        CR -->|"Cargo.toml path 依赖<br/>../vendor/openecraft/crates/…"| SRC
        SRC -->|"pnpm build:wasm<br/>wasm-pack --no-default-features"| PKG
    end

    subgraph TS["packages/ — TS 侧"]
        direction TB
        MS["ads-mapper/src/*.ts<br/>映射器 TS 源 (22 模块 + 测试)"]
        MD["ads-mapper/dist/<br/>tsc 产物 (pnpm build:mapper)"]
        MS --> MD
    end

    subgraph APPS["apps/ — 应用侧"]
        direction TB
        subgraph EXT["extension/ — 扩展本体"]
            VW["public/wasm/<br/>sync-wasm 同步产物"]
            NM2["node_modules<br/>pnpm 正常安装"]
            OUT[".output/chrome-mv3/<br/>wxt build 产物 18MB"]
            VW --> OUT
            NM2 -->|"wxt/vite/tsc"| OUT
        end
        WEB["web/ — 本地网页版<br/>(直接 import crates/…/pkg)"]
    end

    PKG ==>|"node scripts/sync-wasm.mjs<br/>sha256 逐文件校验"| VW
    MD ==>|"pnpm workspace:*<br/>import 'ads-mapper' 直接解析"| OUT
    MD ==>|"workspace:*"| WEB
    SAMP["crates/samples/<br/>ABB / 西门子 .edz 测试样本"] -.->|真机/冒烟测试输入| OUT

    style VW fill:#d4edda,stroke:#28a745
```

**引用机制三种，性质不同：**

| 机制                                                       | 方向                      | 性质                                                   | 断链后果                               |
| -------------------------------------------------------- | ----------------------- | ---------------------------------------------------- | ---------------------------------- |
| **pnpm workspace 依赖**（`"ads-mapper": "workspace:*"`）     | packages → apps         | 源码级真依赖，vite 直接 bundle dist；pako/zod/uuid 由 pnpm 正常解析 | `pnpm install` 即修复；**不再需要任何手补丁**   |
| **sync-wasm 脚本**（pkg → public/wasm）                      | crates → apps/extension | 构建期同步（WASM 是静态资产，wxt public 目录约定），`--check` 验一致性     | `pnpm sync:wasm` 即修复；扩展产物仍自包含可独立分发 |
| **Cargo path 依赖**（edz-worker → crates/vendor/openecraft） | crates 内部               | 源码级，6 crate 独立闭包                                     | 无外部引用——OpenECraft 原仓库不需要在场         |

### 位置速查

| 位置                                 | 角色                                            |
| ---------------------------------- | --------------------------------------------- |
| `apps/extension/`                  | **扩展本体**（WXT + sidepanel + ea-import 桥）       |
| `apps/web/`                        | 本地网页版（同源 WASM，直连 pkg）                         |
| `crates/edz-worker/`               | Rust 解包提取器源码 + wasm-pack 产物 `pkg/`            |
| `crates/vendor/openecraft/crates/` | OpenECraft Rust crate 闭包（6 个，独立可构建）           |
| `crates/samples/`                  | 测试样本（ABB / 西门子 5SY .edz）                      |
| `packages/ads-mapper/`             | TS 映射器源码 `src/` + tsc 产物 `dist/`              |
| `scripts/`                         | sync-wasm / package-extension + 4 个 .bat 双击入口 |
| `docs/api-map.md`                  | eleace REST + AICmd 逆向地图（导入侧依据）               |
| `docs/spec/symbol-macro-ads.md`    | 符号宏 → ADS 语义说明                                |

### 扩展目录

```
apps/extension/
├── wxt.config.ts            # WXT 配置：manifest 权限 + CSP wasm-unsafe-eval
├── package.json             # deps: ads-mapper workspace:*；devDeps: wxt/vite^8/typescript
├── node_modules             # pnpm 正常安装（junction 已废除）
├── entrypoints/
│   ├── background.ts        # 仅 setPanelBehavior(openPanelOnActionClick)
│   └── sidepanel/
│       ├── index.html       # UI 骨架（drop/convert/result/import 区）
│       ├── main.ts          # 416 行，全部编排逻辑（import 'ads-mapper'）
│       └── style.css
├── lib/
│   └── ea-import.ts         # eleace 导入桥（130 行）——lib 下唯一文件
├── public/wasm/             # sync-wasm 同步产物（与 crates/edz-worker/pkg 逐字节一致）
└── .output/chrome-mv3/      # 构建产物（加载/打包对象，18MB）
```

---

## 3. 组件与 API

### 3.1 WASM 引擎（`public/wasm/edz_worker.js` + `.wasm`）

Rust crate `edz-worker`，wasm-bindgen 导出：

| 导出                                         | 签名                                           | 用途                              |
| ------------------------------------------ | -------------------------------------------- | ------------------------------- |
| `default(init)`                            | `({ module_or_path: URL }) => Promise`       | **必须对象参数**（新胶水；旧位置参数已弃用）        |
| `validate_edz`                             | `(Uint8Array) => boolean`                    | ZIP/7z 魔数快检                     |
| `probe_edz`                                | `(Uint8Array, filename) => string(JSON)`     | 不解全包估 expandedBytes / 文件数，判预算   |
| `convert_edz_with_limit`                   | `(Uint8Array, filename, mb) => string(JSON)` | 解包提取 → IntermediatePackage JSON |
| `convert_edz` / `convert_edz_with_profile` | 同上，默认 512MB / 命名档                            | 兼容旧调用                           |
| `summarize_edz`                            | `(Uint8Array, filename) => string`           | 快速清单                            |
| `get_version`                              | `() => string`                               | 引擎版本（侧栏显示「引擎就绪 v0.1.0」）         |

初始化（main.ts）：

```ts
const mod = await import(chrome.runtime.getURL('wasm/edz_worker.js'));
await mod.default({ module_or_path: new URL(chrome.runtime.getURL('wasm/edz_worker_bg.wasm')) });
```

**限额（`crates/edz-worker/src/limits.rs`）**：

- 默认 wasm 档：解包 512MB、压缩包 64MB、5000 文件、120s、内联资产 48MB（单附件 2MB / 单网格 4MB / 3D 子预算 24MB）、压缩比 ≤100:1 防炸弹。
- `wasm_with_expanded_mb(mb)`：解包档可调，**硬顶 3072MB**（wasm32 线性内存 4GB，JSON 峰值翻倍）；随档放宽压缩包 500MB / 10000 文件 / 300s。**内联资产 48MB 不随档变**——超出只登记元数据 + INLINE_BUDGET 诊断。
- 超预算 → 如实报错，提示调档或走本地服务/CLI，不静默失败。

### 3.2 ADS Mapper（`packages/ads-mapper/`，22 模块，workspace 依赖）

主入口 API（`index.d.ts`）：

```ts
convertToAdsResult(intermediate: IntermediatePackage, options?: MapOptions): ConvertResult
// ConvertResult = { bytes: Uint8Array(gzip), ads: AdsPackage,
//                   diagnostics: MapDiagnostic[], validation: {valid,errors,warnings},
//                   report: ConvertReport }
// 校验失败不 throw —— bytes 照常返回供诊断下载；UI 据 validation.valid 决定是否允许导入。
convertToAds(intermediate, options?): Uint8Array   // 严格版，校验失败即 throw
```

`MapOptions`（侧栏实际传 3 项，其余用默认）：

| 选项                                             | 默认                  | 侧栏 UI                          |
| ---------------------------------------------- | ------------------- | ------------------------------ |
| `emitMacros`                                   | false               | 「生成 2D 宏」checkbox（默认勾）         |
| `emitExtensionRemark`                          | true                | 「扩展备注留证」checkbox（默认勾）          |
| `nameOverride`                                 | 'off'               | 「名称覆盖模板」checkbox → 'name-wins' |
| `rootFolder`                                   | 'EDZ 导入'            | —                              |
| `emitSymbols` / `emitLayouts` / `emitPictures` | true                | —                              |
| `allowUnmappedFeatures`                        | false               | —                              |
| `macroSymbolPolicy`                            | 'shortest'          | —                              |
| `macroPinPolicy`                               | 'override-verified' | —                              |

模块职责（源码 `packages/ads-mapper/src/`）：

| 模块                                             | 职责                                                              |
| ---------------------------------------------- | --------------------------------------------------------------- |
| `mapper.ts`                                    | 主编排：IntermediatePackage → AdsPackage（材料/资源/属性白名单）               |
| `packager.ts`                                  | 校验 + gzip 打包（`import * as pako from 'pako'`，pnpm 正常解析，shim 已废除） |
| `refkeys.ts`                                   | refKey 生成（`mat::` / 资源键，导入去重依据）                                 |
| `content.ts`                                   | 主图/图片内容（`_de(uuid)` 固定 offset、800×800）                          |
| `geometry.ts`                                  | 2D 几何 → 占位 SVG（黑盒/PLC 盒矩形）                                      |
| `feature-map.ts` + `feature-map-data.ts`       | 功能定义映射表（EPLAN → eleace 功能路径）                                    |
| `macro-map.ts` + `macro-map-data.ts`           | 宏内符号白名单（203 目标 / 740 符号引用）                                      |
| `macro-content.ts` / `macro-category.ts`       | 宏变量 content JSON / WINDOW vs SYMBOL 分类                          |
| `symbol-rename.ts` / `symbol-number.ts` + data | 符号库名归一（IEC_symbol→IEC_SYS_Symbol）/ 连接点编号                        |
| `pin-codes.ts`                                 | 连接点代号策略（仅实测 pin 数符号覆盖）                                          |
| `representation.ts` / `connection-fold.ts`     | 表示类型 / 连接折叠                                                     |
| `product-shapes.ts` / `name-override.ts`       | 产品形状 / 名称覆盖裁决                                                   |
| `report.ts`                                    | 逐部件 facts/losses/notes 审计报告                                     |
| `types/`                                       | `intermediate.ts`（Rust 出参契约）/ `ads.ts` + `ads-schema.ts`（zod）   |


### 3.3 eleace 导入桥（`lib/ea-import.ts`）

```ts
findEleaceTab(): Promise<chrome.tabs.Tab | null>
// 逐个 executeScript 问 document.visibilityState → visible 优先；
// 全 hidden 才退回 active/lastAccessed。
// 教训：用户开两个 design 标签时旧逻辑选中后台标签 → 弹窗渲染了但看不见。

importAdsToEleace(tabId, adsJson: string): Promise<ImportResult>
// chrome.scripting.executeScript({ world:'MAIN', func: mainWorldImportAds, args:[adsJson] })
// MAIN world 函数必须完全自包含（序列化注入，不能 import/引模块变量）。
// 内部：AICmd.run('importAds', adsJson) → 轮询 .adz-import-modal 最长 6s
//       → getComputedStyle + rect 判真可见 → 返回 {modalFound, href, diag}
```

页面侧命令链（线上 bundle `index.467c482e.js` 取证，详见 `docs/api-map.md`）：

```
AICmd.run('importAds', adsJson)   // 参数必须 JSON 字符串，非对象
→ iWe: JSON.parse（失败 throw「JSON 解析失败」；null → 「需传 ads json 内容」）
→ Bde: format ∈ ['ea-part-ads','ea-part-adz']
→ Tde: version='1.0' + materials 数组 + hVe/pVe/dVe 深校验
→ hi().openAdzImportModal(pkg)    // 只开弹窗，不入库
→ 返回 { materialCount, sourceFormat }
```

侧栏导入流程（main.ts）：校验未过禁导入 → findEleaceTab（无则新开 design 页等 complete）→ `JSON.stringify(ads)` 注入 → AICmd 未就绪轮询重试 30s → 状态行三态（busy/ok/bad），失败附完整诊断（modalInDom/wrapDisplay/rect/hasModalHost/hasCanvas）。

---

## 4. 依赖关系（monorepo 内）

### 4.1 扩展运行时依赖

| 库 | 版本 | 来源 | 落地方式 |
|---|---|---|---|
| edz_worker（Rust WASM） | 0.1.0 | `crates/edz-worker/pkg/` | `pnpm sync:wasm` 同步到 `public/wasm/`，sha256 逐文件一致 |
| ads-mapper（TS） | 0.1.0 | `packages/ads-mapper`（`workspace:*`） | vite 构建期直接 bundle `dist/`，**无复制、无补丁** |
| pako / zod / uuid | 2.1.0 / 3.x / 9.x | npm（ads-mapper 声明的 dependencies） | pnpm 正常解析，vite 一并 bundle 进产物；产物零裸 import |

扩展**构建产物仍完全自包含**（18MB，含 WASM + mapper + pako），加载/分发不需要 node_modules。

### 4.2 构建依赖

- `wxt ^0.20.6` + `typescript ^5.7` + `@types/chrome` + **`vite ^8.4.2`（必须显式声明）**。
  ⚠️ vite 5.x 下 wxt download 插件的 `filter: { id: /^url:/ }` 语义失效，会把本地文件路径当远程 URL fetch，报 `ERROR fetch failed`。vite 8 无此问题。
- 根目录 `pnpm install`（workspace 统一安装，junction 已废除）。
- Rust 侧（重建 WASM 才需要）：`wasm-bindgen 0.2` / `serde` / `base64 0.22` + `crates/vendor` 的 6 个 openecraft crate（path 依赖，独立闭包）。native server feature（tokio/axum）WASM 构建不需要。

### 4.3 更新流水线（改哪层走哪条）

```mermaid
flowchart TD
    Q{改哪层?}
    Q -->|映射逻辑| M1["① packages/ads-mapper/src/*.ts"]
    M1 --> M2["pnpm build:mapper (tsc → dist/)"]
    Q -->|解包逻辑| R1["① crates/edz-worker/src/*.rs"]
    R1 --> R2["pnpm build:wasm (wasm-pack → pkg/)"]
    R2 --> R3["pnpm sync:wasm<br/>(sha256 校验; --check 只验不写)"]
    M2 --> B["② pnpm build:ext<br/>→ .output/chrome-mv3/"]
    R3 --> B
    B --> V["验证: 真机/冒烟<br/>(样本: crates/samples/)"]
    V --> Z["pnpm package:ext<br/>bsdtar 打 zip → dist-release/"]
```

一条命令全链：`pnpm build`（wasm → mapper → sync → web → ext）。
⚠️ `public/wasm/` 是同步产物，勿手改——**永远改权威源，走流水线**。

---

## 5. Manifest / 安全边界

```jsonc
permissions: ["sidePanel", "storage", "tabs", "scripting"]
host_permissions: ["https://*.eleace.cn/*"]
content_security_policy.extension_pages:
  "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
```

- **`wasm-unsafe-eval` 必须显式声明**：MV3 默认 CSP 不含它，缺失则 WASM instantiate 被拦。
- WASM 17MB 走扩展内 `chrome.runtime.getURL` fetch，不需要额外 host 权限。
- `storage` 仅存解包预算档位（`budgetMb`）。
- 零网络上传：转换全链本地；唯一页面交互 = 向 eleace 标签注入 importAds（用户点按钮触发）。
- 无 LLM / 无 BYOK / 无遥测。

---

## 6. 构建 / 打包 / 分发

```bash
# monorepo 根目录（cursor-ws/）
pnpm install          # 一次装全 workspace
pnpm build:ext        # → apps/extension/.output/chrome-mv3/（18MB）
pnpm package:ext      # build + bsdtar 打 zip → dist-release/edz-ads-extension-v0.1.0-chrome.zip
# （Windows 双击等价入口：scripts\package-extension.bat）
# ⚠️ 勿用 PowerShell Compress-Archive：反斜杠路径 Chrome 不认；脚本已用 bsdtar
```

测试者安装：解压 → `chrome://extensions` 开发者模式 → 「加载已解压的扩展程序」选解压目录。

---

## 7. 已验证事实（2026-12-09）

| 验证 | 结果 |
|---|---|
| 产物 ↔ API 设计对齐 | 10/10（MAIN world / importAds / visibilityState / 6s 轮询 / diag / 对象参数 init / 30s 重试…） |
| 真机全 UI 端到端（用户 Chrome + CDP） | ABB 19MB .edz → 转换 4.8s errors=0 → 导入状态 ok → 弹窗 1500×775 渲染 |
| 载荷 ↔ 页面校验器 | 从线上 bundle 提取真实校验链跑 mapper 输出 → ACCEPTED |
| public/wasm ↔ crates/edz-worker/pkg | sha256 逐文件一致（sync-wasm --check：5 一致 0 差异） |
| 弃用警告 | 0（对象参数 init 修复后） |
| 大文件 | 西门子 5SY @2048MB 档 → 276 部件 valid=true（Node 2.5min；浏览器建议 ≥16GB 内存） |

## 8. 已知边界

- 弹窗渲染需 eleace **登录态 + design 页**（无需先打开项目——实测推翻早期推断）。
- 解包 >3072MB：WASM 硬顶拒绝，走本地服务/CLI（`crates/edz-worker` native bin）。
- 3D 宏（ARTICLE_MACRO）不导出；只导原理图符号宏（见 `docs/spec/symbol-macro-ads.md`）。
- `emitMacros` 开启后平台会用宏内容覆盖 features，丢失原值留证在 `otherAttributes.edzImport`。
- 开发者模式分发：Chrome 重启可能提示禁用，重新启用即可。
