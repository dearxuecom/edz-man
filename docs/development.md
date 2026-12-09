# 开发指南 — EDZ → ADS 转换器（monorepo）

> 工作目录：`D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws`（唯一仓库，2026-12-09 起 server/CLI/web/extension 全在此）  
> 本文档以 **2026-12-07 实测通过的真链** 为准，路径已更新为 monorepo 布局。旧文档（`spec/*-legacy.md`）中与本文冲突的部分以本文为准。

---

## 1. 项目是什么

把 EPLAN Data Portal 的 **EDZ 数据包**（.edz，ZIP/7z 容器）转换成 eleace.cn 部件库可导入的 **ADS 文件**（`ea-part-ads` 1.0，gzip JSON）。

```
.edz ──[Rust: openecraft-edz 引擎]──> 中间模型 JSON ──[TS: ads-mapper]──> .ads
         WASM（浏览器）或 native（CLI/HTTP 服务）        浏览器安全，插件可复用
```

- **解析引擎不是自写的**：`crates/vendor/openecraft/` 是 OpenECraft 上游 6 个 crate 的本地副本（MIT/Apache-2.0），与线上 <https://openecraft.org/tools/edz-viewer/> 同一 `openecraft_edz::import/read` 入口。 (<https://github.com/nilres/OpenECraft/blob/master/crates/openecraft-edz/Cargo.toml> original source code from)
- **不再依赖任何外部目录**。`edz-man/references-archive/OpenECraft` 只是历史来源，构建路径零引用。
- ADS 结构唯一权威：`packages/ads-mapper/src/types/ads-schema.ts`（`docs/spec/ea-part-structure.types.ts` 逐字副本）。

## 2. 目录结构

```
cursor-ws/                      # pnpm monorepo（packages/* + apps/*）
├── crates/
│   ├── vendor/openecraft/      # OpenECraft 引擎本地副本（只读，勿改；升级=整体替换）
│   │   ├── crates/openecraft-{edz,parts,core,base,i18n,query}
│   │   └── LICENSE-APACHE / LICENSE-MIT
│   ├── edz-worker/             # Rust：提取引擎 + 双出口
│   │   ├── src/lib.rs          #   WASM 入口（convert_edz / convert_edz_with_profile / probe_edz …）
│   │   ├── src/extractor.rs    #   EDZ → 中间模型 + AssetStore（内容去重/双预算/跳过原因）
│   │   ├── src/limits.rs       #   资源分档：wasm 512MB / native 2GB / meta 仅元数据（含 3D 子预算）
│   │   ├── src/main.rs         #   native HTTP 服务（axum，端口 3000）
│   │   ├── examples/convert.rs #   CLI：真实 EDZ → 中间 JSON
│   │   ├── examples/probe.rs   #   CLI：快速探测容器/预算
│   │   ├── examples/partxml.rs #   CLI：直读归档原始 EPLAN XML（功能模板归属取证）
│   │   ├── tests/integration_test.rs # 8 集成用例（含去重/预算/悬空引用回归）
│   │   └── pkg/                #   wasm-pack 产物（build:wasm 生成）
│   └── samples/                # 测试样本 .edz（gitignored，来源见 samples/README.md）
├── packages/ads-mapper/        # TS：中间模型 → ADS（浏览器安全，无 Node Buffer/fs）
│   ├── src/mapper.ts           #   主映射 + 诊断 + 无声明时的按名合成
│   ├── src/geometry.ts         #   2D 拟合（保长宽比，实际 bbox 定 offset）
│   ├── src/feature-map*.ts     #   功能树匹配（56 kinds + 16 关键词类，数据驱动自线上实测树）
│   ├── src/pin-codes.ts        #   IEC 连接点语义（13/14=NO 21/22=NC A1/A2=线圈）
│   ├── src/macro-map*.ts       #   Phase 2b：宏功能目标 203 / 符号选择 / 极数细化
│   ├── src/macro-content.ts    #   宏 content 构造（symbol 引用 + mm 坐标）
│   ├── src/name-override.ts    #   名称覆盖厂商模板（5ST3 系列）
│   ├── src/report.ts           #   转换报告 facts/losses + 扩展备注 edzImport
│   ├── src/packager.ts         #   gzip 打包/解包/validateAds（pako）
│   ├── src/types/ads-schema.ts #   ★ ADS 权威 schema
│   ├── src/mapper.test.ts      #   vitest（Phase 1）
│   └── src/macro.test.ts       #   vitest（Phase 2b 宏）
├── apps/
│   ├── web/                    # Vite 单页 UI（@edz/web）
│   │   ├── index.html          #   上传/通道选择/结果渲染 + 待补数据区块
│   │   └── src/main.ts         #   WASM/server 双通道 + ads-mapper + 下载 + 待补 CSV + 诊断折叠
│   └── extension/              # Chrome MV3 侧栏扩展（@edz/extension，见 architecture-extension.md）
├── scripts/
│   ├── dev.bat / build-all.bat / test-all.bat / package-extension.bat  # 双击入口
│   ├── sync-wasm.mjs           #   pkg → extension/public/wasm 同步（sha256 校验）
│   ├── package-extension.mjs   #   build + bsdtar 打分享 zip → dist-release/
│   └── e2e/                    #   端到端/冒烟脚本 + baselines/（回归基准）
├── docs/                       # 全部文档（本文 = development.md）
├── package.json                # 根：pnpm scripts 总入口
└── pnpm-workspace.yaml
```

历史镜像 `eleace-MCP/edz-ads/draft/` 已废弃（2026-12-09 monorepo 收敛后不再同步）。**唯一权威 = 本仓库**。

## 3. 环境准备

| 工具            | 版本要求                                       | 用途                |
| ------------- | ------------------------------------------ | ----------------- |
| Node.js       | ≥ 20（实测 22.x）                              | web / mapper / 测试 |
| pnpm          | 10.x（`packageManager` 锁定）                  | workspace 依赖      |
| Rust          | stable（rustup）                             | 引擎编译              |
| wasm32 target | `rustup target add wasm32-unknown-unknown` | WASM 构建           |
| wasm-pack     | `cargo install wasm-pack`                  | pkg 产物            |

```bat
cd /d D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws
pnpm install
```

首次 Rust 编译较慢（release 全量 ~12 min，WASM ~20 min；之后增量秒级）。**磁盘注意**：`target/` 可达数 GB，D 盘紧张时先 `cargo clean` 旧产物。

## 4. 跑起来（用户视角）

### 方式 A：一键（推荐）

```bat
scripts\dev.bat      REM 等价 pnpm dev（根目录）
```

起两个服务：

- Web UI → **<http://localhost:5173>**
- Rust native 服务 → <http://127.0.0.1:3000（大文件通道）>

浏览器打开 5173：拖入 .edz → 选通道 → 开始转换 → 看摘要/材料表/资源清单/分类树/诊断/**待补数据** → 下载 `.ads`（gzip）或 `.ads.json`（调试），待补清单可单独导出 CSV。

**自动降级**：选 WASM 但归档解包超 512 MB 时，UI 先 `probe_edz` 探测，若本地服务在线则自动切 server 通道并在摘要里说明；服务没起才报错，不再让用户手动重选。

### 方式 B：分开起

```bat
pnpm dev:server       REM 终端 1：native 服务（首次编译久）
pnpm dev:web          REM 终端 2：Vite
```

### 通道怎么选

| 通道           | 适用                      | 限制                                                                          |
| ------------ | ----------------------- | --------------------------------------------------------------------------- |
| 浏览器 WASM（默认） | 中小文件，零部署                | 解包 ≤512 MB、单资产 ≤2 MB / 3D ≤4 MB、内联总量 ≤48 MB（其中 3D ≤24 MB）                   |
| 本地服务         | 大文件（如西门子 5SY 解包 991 MB） | 需 pnpm dev:server；解包 ≤2 GB、单资产 ≤8 MB / 3D ≤24 MB、内联总量 ≤256 MB（其中 3D ≤128 MB） |

超限只跳过该资产并记 WARNING（带**具体原因 + 阈值 + 该调哪个参数**），不让整次转换失败。

UI 每 15 s 探测服务在线状态；服务没起时「本地服务」选项自动置灰。

### 资源预算参数（`crates/edz-worker/src/limits.rs`）

| 字段                       | wasm   | native（default） | 作用                       |
| ------------------------ | ------ | --------------- | ------------------------ |
| `max_expanded_size`      | 512 MB | 2 GB            | 解包总量红线（压缩炸弹防护）           |
| `max_inline_asset_bytes` | 48 MB  | 256 MB          | 中间 JSON 内联资产**总**预算      |
| `max_inline_mesh_bytes`  | 24 MB  | 128 MB          | 3D **子**预算，防 3D 宏挤掉图片/布局 |
| `max_asset_bytes`        | 2 MB   | 8 MB            | 单个非 3D 附件上限              |
| `max_mesh_bytes`         | 4 MB   | 24 MB           | 单个 3D 网格/宏上限             |

`metadata_only()` 把上述内联项全设 1，用于超大归档只出清单。

### 样本文件

- `crates\samples\ABB.2CSA255908R9135.edz`（1 部件，19 MB，WASM 可跑）
- `crates\samples\西门子5SY小型断路器_3D大学.edz`（276 部件，**必须走本地服务通道**）

## 5. CLI（无浏览器验证 / 批处理）

```bat
cd crates\edz-worker

REM 探测（容器/部件数/预算是否够）
cargo run --example probe -- "D:\...\ABB.2CSA255908R9135.edz"

REM 提取 → 中间 JSON（--summary 只出轻量摘要；--profile native|wasm|meta）
cargo run --release --example convert -- "D:\...\ABB.2CSA255908R9135.edz" -o out.json

REM 取证：直读归档原始 EPLAN partxml，看功能模板挂在 variant 还是父 part
cargo run --release --example partxml -- "D:\...\西门子5SY小型断路器_3D大学.edz"

REM HTTP 服务（与 pnpm dev:server 等价）
cargo run --release --bin edz-worker
curl -F "file=@D:\...\ABB.2CSA255908R9135.edz" http://127.0.0.1:3000/convert
```

`partxml` 用于判定「功能行不对」到底是引擎丢数据还是厂商源数据本身如此 —— 它绕开引擎，直接解 7z 取 `*.xml` 原文，输出每个 variant 的 `VARIANT / PARENT(shared) / NONE` 归属统计。

端到端脚本已收进本仓库 `scripts/e2e/`（根目录执行）：

```bat
node scripts\e2e\ads-e2e.mjs <intermediate.json> <out.ads>
node scripts\e2e\wasm-e2e.mjs <file.edz> <out.ads>   REM WASM 通道同链
```

看 `validate === valid=true errors=0 warnings=0` + `roundTrip=true` 即通过。

## 6. 测试

```bat
pnpm test            REM = test:rust + test:mapper
pnpm test:rust       REM cargo test（引擎 3 + 集成 8）
pnpm test:mapper     REM vitest run（303 用例 / 9 文件，含 0.7.0 新增 85 + #36 + #45 边界 17）
pnpm --filter @edz/web exec tsc --noEmit   REM web 类型检查
```

（`pnpm test:mapper` 用 `--filter ads-mapper` 定位包，不会命中别处的旧配置；draft 已废弃。）

⚠️ **集成测试假绿陷阱（已修）**：样本缺失时测试会静默 `return`，8 个用例在 0.00s 内「全过」其实一个都没跑。  
现在 `samples_dir()` 按 5 个候选路径查找并打印 `SAMPLES DIR = ...`，缺样本时打印 `SAMPLE MISSING`。  
**验收必须用 `cargo test -- --nocapture` 确认耗时非 0**（西门子+ABB 真实解析约 30 s）。  
可用环境变量 `EDZ_SAMPLES_DIR` 显式指定样本目录。

UI 冒烟（headless Chromium，playwright-core 已入根 devDeps；先 `pnpm dev` 起双服务）：

```bat
node scripts\e2e\ui-smoke.mjs    REM ★ 双用例全链：ABB(wasm) + 西门子(server 自动降级)
```

冒烟断言点：`#result.success`、通道符合预期、校验横幅 errors=0、材料/资源表行数、缩略图、下载 .ads gzip 解包后与 CLI 产物**除 exportedAt 外逐字段一致**、待补区块与 CSV、诊断折叠组数、page errors=0。

CLI 侧验收工具（走 native `/convert`，统计内联/去重/悬空引用/功能覆盖；先起 `pnpm dev:server`）：

```bat
node scripts\e2e\server-verify.mjs crates\samples\西门子5SY小型断路器_3D大学.edz
```

**基准产物**（回归比对用，已入库 `scripts/e2e/baselines/`）：

- `scripts\e2e\baselines\final-abb.ads`（37063 B，gzip 时间戳致 ±1 B 正常）
- `scripts\e2e\baselines\final-sie.ads`（10535664 B 上下）

## 7. 构建

```bat
pnpm build:wasm      REM wasm-pack --release --no-default-features（关 server 依赖树）
pnpm build:mapper    REM tsc → packages/ads-mapper/dist（apps 通过 workspace 引用 dist）
pnpm sync:wasm       REM pkg → apps/extension/public/wasm（sha256 校验；--check 只验不写）
pnpm build:web       REM vite build → apps/web/dist
pnpm build:ext       REM wxt build → apps/extension/.output/chrome-mv3
pnpm build           REM 全链串联：wasm → mapper → sync → web → ext
```

⚠️ 顺序敏感：apps 引用 `ads-mapper/dist` 与 `edz-worker/pkg`，**改了 mapper/引擎源码必须先 build 对应产物**，否则 UI 跑的还是旧代码。Vite dev 对 mapper 源码无 HMR 直连（走 dist）。

## 8. 开发约定

1. **crates/vendor/openecraft 只读**。修 bug 优先在 `crates/edz-worker/src/extractor.rs`（适配层）或 mapper 侧解决；确需改引擎 → 改 vendor 副本并在 changelog 记录 diff，勿回写 `edz-man/references-archive`。
2. **单位纪律**：mapper 全程 **mm** 输出，不做 px 换算（平台导入器统一 ×5）。字号 mm→px 系数 7.5。见 `types/ads.ts` 头注释。
3. **EA 精简图元**：`shapes[]` 内不可混用精简/产品格式；白名单 14 种；判据 `typeof svg === 'string'`。  
   |  |  |  |  
   | --- | --- | --- |
4. **refKey 规则**：`::` 拼接、trim、空段丢弃；资源末段必须 `Number()` 可化；材料 `mat::{materialNo||id}`。改规则必须同步 `refkeys.ts` + 测试。
5. **资产字节**：中间 JSON 里一律 base64 字符串（`b64.rs`），禁止 `number[]`（4x 膨胀曾写爆磁盘）。
6. **浏览器内存红线**：WASM 档 512 MB 不放宽；大文件走 native。新增内联资产必须走 `AssetStore::register`，不要直接 push 到 `pkg.assets`（绕过去重与预算）。
7. **资产去重是硬约束**：`by_content` 键为 `(len, fnv1a64)`，**命中后仍逐字节比对**才复用 id（防哈希碰撞误合并）；复用方在 `metadata.sharedBy` 追加归属。部件引用必须回填 `register` 返回的 **effective id**，否则产生悬空引用（集成测试有断言）。
8. **3D 走子预算**：`register(..., is3d=true)` 先过 `max_inline_mesh_bytes` 再过总预算。`.ema` 文件名含 `3d`（不区分大小写）→ `Macro3d`，否则 `Macro2d`；判错会套错单文件上限。
9. **跳过原因三态**：`Skip::{TooLarge, TotalBudget, MeshBudget}`，文案必须说清是哪一种 + 具体阈值 + 该调哪个参数。禁止写「A 或 B」式二义文案。
10. **功能映射优先级**：FnKind 直表（非 Generic）→ 连接点代号语义 → 名称关键词 → 放弃。关键词表**顺序即优先级**，具体词（分励/欠电压/汇流排/手柄锁定）必须先于泛词（断路器/端子），否则被抢走。
11. **功能行两条合成路径**：①厂商明示 `nNO+mNC` → 造标准代号，记 warning；②无声明但名称可判类别 → **只写 featureDefinition，不造代号**（`linkPointIndex: null`，EDZ 无该数据）。近似匹配标 `FEATURE_APPROX`。
12. **导入器硬约束**：eleace 侧 `qHe` 全树精确匹配 featureDefinition，0 命中或 >1 命中均 throw。线上 1419 节点中 200 个重名 → **重名名不可入包**，选 kind 时必须避开。
13. **诊断不 throw**：映射校验失败仍返回 bytes + validation，由 UI 决定是否放行下载（导入器会再校验）。
14. **临时文件只进 `.scratch/`**（gitignored），不落 C 盘、不落系统 TEMP。
15. ~~改动同步到 draft~~ **已废除**（2026-12-09）：唯一权威 = 本 monorepo，无镜像副本。

## 9. 已知边界（诚实清单）

### 9.1 已实测通过

ABB（1 部件）+ 西门子（276 部件）断路器类；属性/图片/2D 布局/功能匹配/IEC 语义；CLI、WASM、HTTP、UI 四路产物一致。

西门子样本 2026-12-07 优化前后对比（同一 .edz，native 通道）：

| 指标                                                 | 优化前        | 优化后                                     |
| -------------------------------------------------- | ---------- | --------------------------------------- |
| 中间资产数                                              | 1255       | **55**（内容去重命中 1200 次，省 1,076,142,068 B） |
| 内联总字节                                              | 256 MB（撞顶） | **20.74 MB**（21,750,531 B）              |
| 空数据资产                                              | 856        | **0**                                   |
| `ASSET_SKIPPED` / `MESH_SKIPPED` / `INLINE_BUDGET` | 大量         | **0**                                   |
| 悬空资产引用                                             | —          | **0**                                   |
| 功能行覆盖                                              | 235/276    | **276/276**（共 291 行）                    |
| validateAds                                        | errors=0   | errors=0 warnings=0                     |

内联构成：image 40 份 164,259 B / macro2d 5 份 896,338 B / macro3d 10 份 20,689,934 B。

最终 featureDefinition 用量：

```
断路器 220 | 并联相间母线 27 | 常开触点,辅助触点 15 | 常闭触点,辅助触点 15
欠压脱扣,2 个连接点 6 | 系统附件 3 | 过压脱扣,2 个连接点 3 | 线圈,主回路分断 2
```


### 9.2 厂商源数据问题（已裁决）

**A. 34 条 `FEATURE_APPROX`（名称类别近似匹配，非精确）**

引擎侧这些部件无功能模板声明，mapper 按名称关键词推断类别，只写 `featureDefinition`，**不造连接点代号**（`linkPointIndex: null`，EDZ 里确实没有这个数据）。导入前需确认：

| 数量 | 落到 | 实际是什么 | 风险 |
|---|---|---|---|
| 27 | `并联相间母线` | 汇流排（16mm²/10mm²，1相/2相/3相…）及触摸保护套 | 「母线」是**定义节点**，未必等同物理汇流排；保护套（5ST3 655）更是附件不是母线 |
| 3 | `系统附件` | 挂锁/锁定机构、手柄锁定装置、旋转操作手柄 | 分类节点，语义最粗，等于「未分类」 |
| 2 | `过压脱扣,2 个连接点` | **过欠压一体式**脱扣器(OU) 5ST3 816/817 | **丢了欠压语义**，线上无「过欠压一体」节点 |
| 2 | `线圈,主回路分断` | 分励脱扣器(ST) 5ST3 030/031 | 分励本质是线圈驱动脱扣，映射方向对但节点偏主回路 |

明细可用 `verify.mjs` 的 `FEATURE_APPROX` 诊断导出。

**B. 厂商源数据自相矛盾（非引擎 bug，已取证）**

`5ST3 011-0CC / 011-2`（名称 **2NO**）与 `5ST3 012-0CC / 012-2`（名称 **2NC**）在 EDZ 原始 partxml 里**都自带 `13 14` + `21 22` 两组功能模板**，四个部件的模板完全一样。`014-2`（2NO）/`015-2`（2NC）同理。

取证命令：`cargo run --release --example partxml -- <西门子.edz>`，输出：

```
SIE.5ST3 011-0CC | VARIANT | own=13 14 / 21 22 | desc=辅助触点(AS)，2NO
SIE.5ST3 012-0CC | VARIANT | own=13 14 / 21 22 | desc=辅助触点(AS)，2NC
（全库 variant_own=229 shared_parent=0 no_tpl=47）
```

**已裁决并实现（Phase 2b）**：以名称为准覆盖模板，开关 `nameOverride: 'name-wins'`（UI「名称覆盖厂商模板」，默认开）。
实现见 `packages/ads-mapper/src/name-override.ts`，触发条件保守三条：① 名称有 `nNO`/`mNC` 声明；② 与模板类型错配；
③ **触点总数相等**（数量不等属模板缺行，交给 `synthesizeFeatures`，本模块不动）。
覆盖同时改 `featureDefinition` / `symbolName` / `linkPointIndex`，并把每次改动记入
转换报告 `NAME_OVERRIDE` 与扩展备注 `otherAttributes.edzImport.overrides`。
实测西门子包命中 **6 个部件 / 21 处改动**（011-0CC、011-2、012-0CC、012-2、014-2、015-2）。

### 9.3 Phase 2b：2D 宏已实现（默认开）

`emitMacros: true` 时，**功能行全部可解析**的部件额外产一个 `SYMBOL_MACRO`，材料挂 `macroRefKey`。
实测：西门子 **273/276**（3 个「系统附件」回落）、ABB **1/1**，ADS 校验 0 error 0 warning。

新增模块：

| 文件 | 职责 |
|---|---|
| `macro-map-data.ts` | 203 个宏功能目标 / 740 符号引用（脚本生成，勿手改） |
| `macro-map.ts` | 极数细化 + 符号选择（白名单 23 条 + 最短名兜底）+ pin 策略 + 逐部件闸门 |
| `macro-content.ts` | 宏 `content` 构造（symbol 引用 + mm 坐标 + 可选 pins） |
| `name-override.ts` | 名称覆盖厂商模板（裁决 4） |
| `report.ts` | 转换报告（facts/losses 分离）+ 扩展备注 `edzImport` |
| `representation.ts` | EPLAN ft ↔ ADS 符号码 ↔ 宏级字符串换算（**2/4 对调**，见下）|
| `symbol-rename.ts` | SPECIAL 改名 + PLC 族变量压缩 + DCP2 近邻断开→DCP |
| `symbol-number.ts` / `-data.ts` | **ADS 平台**`库;号[;变量]` → symbolId（762 条实测，5 组歧义键强制消歧）；`parseEdzSymbolAttr` 只拆 EDZ 四段结构不解析 |

**★★ 两套符号编号不同源：EDZ `symbol` 属性的号 ≠ ADS 号**（本轮实测反证，已加 17 项断言钉死）

EDZ `functiontemplate@symbol` 真实是**四段** `库;?;号;变量`，不是指南第 99 行字面的三段：

| 样本 | 属性原值 | connectionDesignation | category/group/id | 语义 |
|---|---|---|---|---|
| SIE | `IEC_symbol;1;1;0` | `13` `14` | 201/1/2 | 常开辅助 → ADS **S** |
| SIE | `IEC_symbol;1;2;0` | `21` `22` | 202/1/2 | 常闭辅助 → ADS **O** |
| ABB | `IEC_symbol;1;1139;0` | `1/2 2/1 N N.` | 504/1/1 | 断路器 |

第三段当 ADS number 查 → `IEC;1` / `IEC;2` / `IEC;1139` **全 NONE**。
ADS 实际 S=`IEC;181`(id396)、O=`IEC;202`(id419)；IEC number 值域 **32..811**（725 条）⇒ 平台自增序号。
**第二段（样本恒为 `1`）含义未确证，原样保留不猜。**

SPECIAL 库尤其危险，同号语义逐项冲突（左 EPLAN / 右 ADS）：
`13` PLC连接点/DCP2 · `22` 双端触点/SH · `5` 屏蔽/CRST · `4` 电缆定义/TLRU-TS ·
`2` 结构盒/BP-COST · `45` 连接定义点/ACBP · `8` 中断点/TLRO · `12` 2D部件放置/DCP。

处置：`resolveSymbolRef` 遇四段返回 `SYMBOL_REF_EDZ_FOUR_SEGMENT` **显式拒绝**（不静默误判）；
`parseEdzSymbolAttr` 只拆结构留证；原值经 `SYMBOL_ATTR_UNRESOLVED` 进 **report + 扩展备注两处**（裁决 2）。
符号仍由功能定义 + 极数推断，**不被 EPLAN 号带偏**（已有对照断言）。

补齐这条链的三方案（尚无权威数据源）：
- **A 治本**：EPLAN 项目导出 PXF `O20` 的 `A242` 号 / `A241` 名 → 建权威映射。**需用户提供导出**。
- **B 绕道**：`functiondefcategory/group/id` 三元组 → ADS 功能定义 → 符号。缺表（`feature-map-data.ts` 只有 `KEYWORD_TARGETS`/`KIND_TARGETS`）。
- **C 保守（现状）**：功能定义 + 极数推断，原值留证。

**★ 表达类型三套编号，EPLAN 与 ADS 的 2/4 恰好对调**（两个官方来源交叉确证：
EPLAN API 属性 #23007 `MACROBOX_REPRESENTATION_TYPE` + ADS 字典接口
`list-symbol-representation-type-brief`）：

| 语义 | EPLAN `MacroFuncType` | ADS 符号码 | ADS 宏级字符串 |
|---|---|---|---|
| 多线 | 1 | 1 | `Multi-line` |
| 单线 | **2** | **4** | `Single-line` |
| 总览 | **4** | **2** | `Overview` |
| 安装板布局(2D 面板) | 6 | 10 | `D2_layout` |
| 3D 安装布局 | 10 | — | — |

⇒ 判「是否原理图源」用 EPLAN 侧 **1/2/4**（`isSchematicMacroSource`），
写 ADS 时必须过 `representation.ts` 换算，**绝不能把两侧数字直接互用**。
bundle 里 `mHe` 那张把 2 标成「单线」的表是 UI 显示映射，写数据路径不经它，不是契约。

**关键取证结论**（写代码前必须知道，逐字来自 `eleace_index.js`）：

1. `GHe` 里 **`rHe` 先于 `cHe`** ⇒ 宏内基元可直接写 **EA 精简 svg（mm）**，与 symbols/layouts 同一条换算链。
2. `nHe` 三分支：有 `svg` → mm→px 升格；无 svg 但有 `transform` → **px 原样透传不缩放**；两者皆无且非文本 → **throw**。
3. symbol 图元只写 `symbolInfo{库名,符号名,变体名}` + `position`(mm)，**几何/defs/featureInfo 由 `EHe` 重建**。
4. **不写 `offset`** —— `EHe` 取系统变体 `content.offset`，实测它**不是**包围盒中心（O 的 bbox 中心 [5,20] 而 offset [0,-20]）。
5. `fHe` 的 `param.pins` **逐位覆盖**系统 pins，超出系统 pin 数的部分**静默丢弃** ⇒ 默认策略 `override-verified` 只对已实测 pin 数的 **12 个符号**（K/S/O/KUB/KUN/FA1=2、QL3/Q1/FA3=6、FA2=4、FA4=8、PHSDL=0）且数量相等时覆盖。
6. `Kk` 只认 `Multi-line` 变体；主功能 = `Wk` 排序后首图元 ⇒ `planMacro` 把主功能移到首位。
7. `dynamicText` 必须写 **EA 码 22001/22002/22003**（`$de` 白名单），写平台码 3401/3406/3411 会被丢弃。
8. 宏含盒子（DC/SC/PLCC/PAN）且无 DCP/PCP → `sHe` **throw** ⇒ 数据表生成期已剔除盒子。
9. 宏变体表达类型**允许异构**（`cvt` 只用首变体定宏 rep）⇒ packager 单开 `checkMacros`，不套用 symbols 的「仅 10/11 互补」规则。

**⚠️ ADS 侧已知损失（12 项，走宏必然发生，非本转换器缺陷）**

`QHe` 用 `Kk(macroVariants)` **完全覆盖** `otherAttributes.features`，而 `Kk` 只输出 18 字段：

| 丢失字段 | 码 | 原因 |
|---|---|---|
| `isMainFunction` | 4004 | `Kk` 不输出，主功能改由图元排序表达 |
| `featureDesc` | 4003 | `Kk` 硬写 `""` |
| `featureSafety` | 4015 | 仅无宏路径 `ZHe` 补 |
| `intrinsicallySafety` | 4008 | 同上 |
| `terminalLevel` / `channelCode` / `cableColor` / `cabDiameter` / `cabUnit` | 3107/3308/3205/3206/3207 | `YHe` camelCase→码映射只在 `ZHe` 尾部执行 |
| `plugLocationAuto` | 3316 | `Kk` 从 `attributeRecord` 取，功能行上的值不生效 |
| `shieldedFrom` / `potentialType` | — | **ADS 无任何映射，两条路径都丢** |

另：`linkPointIndex` 分隔符由空格变 `¶`（`fHe` 的 `join("¶")`，属平台修正非损失）。

**应对（裁决 2）**：原值全部写进 `otherAttributes.edzImport`（顶层自定义键，已逐字确证
`PHe`/`zHe`/`QHe`/`bvt`/`Fvt` 全链不删顶层未知键，可活到服务器），同时进**转换报告**
（UI「转换报告」区块 + `下载转换报告 JSON`）。

**⚠️ 另一条 ADS 缺陷（与宏无关）**：`yvt` 按**数字** `featureId`/`symbolId` 过滤
`resources.features` 与 `resources.symbols`。schema 明令功能行不写这些 id ⇒ 这两类自定义资源
**整体不会被导入**。pictures/layouts/macros 走 refKey，正常。当前选择：保留产出（向前兼容）并记入报告。

**原离线取证缺口已关闭（0.7.0）**：FA1/FA2/FA3/FA4/KUB/KUN/PHSDL 的系统 pin 数
已在线实测补齐（平台 `cad/api/symbol/list-variant-content`，7/7 命中，8 变体逐一核对一致）：

| 符号 | symbolId | pin 数 | offset | 极间距 |
|---|---|---|---|---|
| FA1 | 510 | 2 | [-36.815,-20] | — |
| FA2 | 514 | 4 | [-36.815,-20] | 80mm |
| FA3 | 522 | 6 | [-36.815,-20] | 40mm |
| FA4 | 520 | 8 | [-36.815,-20] | 40mm |
| KUB | 659 | 2 | [-20,-20] | — |
| KUN | 660 | 2 | [-20,-20] | — |
| PHSDL | 191 | **0** | [0,0] | — |

`VERIFIED_PIN_COUNT` 现共 12 条（原 K/S/O/QL3/Q1 五条 + 新七条）。
`PHSDL: 0` 必须记 0 不能省略 —— 省略会被 `verified == null` 判成「未取到」而误报
`MACRO_PINS_SYSTEM_DEFAULT`；记 0 后 EDZ 若给代号则正确报 `COUNT_MISMATCH`。

实测收益：西门子 `MACRO_PINS_SYSTEM_DEFAULT` **220 → 0**、`LOSS_PIN` **220 → 73**，
**147 行**真正写上 `param.pins`；剩 73 行是 EDZ 带 N/N. 的 4/8 极写法与系统 2/6 极不等，
报 `MACRO_PINS_COUNT_MISMATCH` 且**不覆盖不截断**。ABB 1 行也覆盖成功。
零回归：非 macros 部分 131,201,552 字符逐字节全等，273 宏中 147 仅 pins 变化、其它字段差异 0。

### 9.4 仍未覆盖

- ⚠️ **3D 宏对 ADS 产物无贡献**：`.ema` 3D 只作为中间资产透传。3D 那 20.7 MB 目前只是「带着走」，导入后不会被用到。
- ⚠️ 原理图宏（ft1/2/4）：**双样本 ft 分布实测为零**（西门子 ft6×235 + ft10×235；ABB ft6×1 + ft10×1），
  `symbols=0`。`representation` / `symbol-rename` / `symbol-number` 三个纯规则模块已就绪（102 项单测），
  但「真坐标真引脚 / 盒子宽高取连接点包围矩形 / 功能模板优先 / 施耐德 ERDE 对齐」**未被真实数据穿过**，
  需用户提供含原理图宏的 EDZ 才能接线验证。
- ⚠️ 指南「DCPNG→DCP 按变量方向挪基准点」的**挪动量未给** ⇒ 只产改名与方向，不编造偏移。
- ⚠️ **EPLAN 符号号 → ADS 符号名无权威映射**（见上「两套符号编号不同源」）。Rust 已补读并透传
  `functiontemplate@symbol`（`FunctionTemplate.symbol` → `properties.symbol`），但**只留证不解析**。
  要打通需用户给 EPLAN 项目导出（方案 A），或新建三元组索引表（方案 B）。

### Rust 侧回归的两个预存在失败（与符号改动无关，已定性）

| 失败 | 根因 | 性质 |
|---|---|---|
| `changelog::tests::the_changelog_of_the_repository_has_the_version_of_the_workspace` | 读 `CARGO_MANIFEST_DIR/../../CHANGELOG.md`，vendor 化时未带入该文件（`vendor/CHANGELOG.md` 不存在）| **预存在**，vendor 化边界问题 |
| `openecraft-core` 编译 `STATUS_ACCESS_VIOLATION` | `rustc-LLVM ERROR: IO failure on output stream: no space on device` —— D 盘 98% 满 | **环境问题**，非代码 |

处置：清掉自建增量编译缓存回收 **3.6G**（10G→6.4G），改 `CARGO_INCREMENTAL=0` 重跑。
`openecraft-parts` 除上述 changelog 外 **263 passed / 0 failed**（含本轮新增
`function_template_symbol_attribute_is_preserved_verbatim`）。
- ⚠️ 超大单体资产仍会跳过：ABB 的 162 MB `_3D.ema` 超 native 单文件 24 MB 上限，记 1 条 `ASSET_SKIPPED`（原因明确：`single-file inline limit exceeded`，limit=25165824）。这是**有意的保护**，不是缺陷。
  ABB 走 **WASM** 档时还会多一条 `MESH_SKIPPED`（mesh.json 6.97 MB > wasm 单网格 4 MB），同样属预期；要完整 3D 走 native。
- ⚠️ 待补数据（EDZ 源就没有，非转换缺陷）：西门子 8 个部件缺外形尺寸、1 个无主图。UI 有独立区块 + CSV 导出。
- ❌ Rittal 配置器 ZIP-EDZ（STEP 3D）：vendor 时剥离 openecraft-step，不支持。
- ✅ **eleace 导入已打通（2026-12-09，浏览器扩展）**：`apps/extension` 经 `AICmd.run('importAds', adsJson)` 打开导入弹窗，真机端到端验证通过（ABB → 弹窗渲染）；**入库确认永远由用户人工点**。详见 `architecture-extension.md` 与 `api-map.md`。
- ⚠️ 退化几何已在源头剔除：`prim2dToEaShapes` 对长度 ≤ `MIN_LINE_MM`(0.1mm) 的线不产图元（平台 `l9=0.5px / Fx=5`，宏编辑器保存时会弹「是否删除图形」）。实测西门子 95265 条线中 74 条零长、10257 条短线被剔除。

## 10. 故障排查

| 症状 | 原因 / 处置 |
|---|---|
| UI「本地服务」置灰 | pnpm dev:server 没起或首次编译中；等 `EDZ Worker 服务启动于 http://127.0.0.1:3000` |
| WASM 转换报内存/超限 | 文件解包 >512 MB → 服务在线会自动降级；服务没起才需手动切 |
| 改了 mapper 但 UI 无变化 | 忘了 `pnpm build:mapper`（web 走 dist） |
| 改了 Rust 但 UI 无变化 | 忘了 `pnpm build:wasm`；server 通道需**重启进程**（3000 上可能跑着旧二进制，先确认 PID 启动时间） |
| `cargo test` 卡很久 | 首次全量编译正常（~5-12 min）；确保 D 盘余量 >5 GB |
| `cargo test` 8 passed 但 0.00s | **假绿**：样本没找到全跳过。`--nocapture` 看 `SAMPLES DIR`，或设 `EDZ_SAMPLES_DIR` |
| vitest 跑到别的用例 | 用 `pnpm test:mapper`（--filter ads-mapper 定位）；勿在别处裸跑 vitest |
| wxt build 报 `ERROR fetch failed` | vite 版本过旧（5.x）致 wxt download 插件 filter 失效；extension 已显式锁 `vite ^8.4.2`，`pnpm install` 即修复 |
| 下载 .ads 打不开 | .ads = gzip JSON；`node -e "zlib.gunzipSync(...)"` 或改后缀 .gz 解压查看 |
| 404 favicon | 已内联 data URL 修复；若复现查 index.html `<link rel="icon">` |
| 功能行「不对」 | 先跑 `--example partxml` 看厂商原文；很多是源数据本身如此（见 §9.2 B） |
| 大量同类诊断刷屏 | UI 已按 (severity, code) 折叠，展开 `<details>` 看全部（上限 300 条） |
| 同一条诊断出现两遍 | 曾因 mapper 加 `ENGINE_` 前缀逃过去重，已修（保留原 code，来源进 `context.source`） |
| ABB 走 WASM 报 `MESH_SKIPPED` | **预期**：wasm 档单网格上限 4 MB，ABB mesh.json 6.97 MB。要完整 3D 走 native（24 MB） |

## 11. 关键文件速查

| 要改什么 | 去哪 |
|---|---|
| EDZ 解析/资产提取 | `crates/edz-worker/src/extractor.rs` |
| 去重/预算/跳过原因 | `crates/edz-worker/src/extractor.rs` 的 `AssetStore` / `Skip`；阈值在 `limits.rs` |
| ADS 字段映射/refKey/功能行 | `packages/ads-mapper/src/mapper.ts`、`refkeys.ts` |
| 无声明时按名合成功能行 | `mapper.ts` 的 `synthesizeByKeyword` |
| 2D 几何拟合 | `packages/ads-mapper/src/geometry.ts`、`content.ts` |
| 功能树匹配规则 | `packages/ads-mapper/src/feature-map.ts` + `feature-map-data.ts`（脚本生成，勿手改） |
| 关键词优先级/新类别 | 生成脚本的 `KW` 表（**顺序即优先级**）→ 重跑 emit |
| IEC 引脚语义 | `packages/ads-mapper/src/pin-codes.ts` |
| 打包/校验 | `packages/ads-mapper/src/packager.ts` |
| Web UI 交互/渲染/待补 CSV | `apps/web/src/main.ts`、`apps/web/index.html` |
| 扩展侧栏/导入桥 | `apps/extension/entrypoints/sidepanel/main.ts`、`apps/extension/lib/ea-import.ts` |
| HTTP 路由 | `crates/edz-worker/src/main.rs` |
| ADS schema（权威，勿轻改） | `packages/ads-mapper/src/types/ads-schema.ts` |
