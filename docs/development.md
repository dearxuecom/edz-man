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

Windows / macOS 桌面端的 [构建和回归指南](../apps/desktop/README.md) 包含试用步骤。`eframe` 使用 egui 和 Glow，`worker.rs` 在后台读取部件包、解码当前部件并处理导出。`drawing.rs` 直接绘制 `openecraft_core::symbols::Prim`，`model.rs` 将 `openecraft_parts::Mesh3d` 上传到 OpenGL，旋转和缩放时复用缓冲区。`apps/desktop/src/catalog.rs` 读取 7z 清单和部件 XML，`openecraft-parts` 提供部件属性。预览和 ADS 转换按勾选范围在内存中生成子包，经 `edz-worker` 调用 `openecraft-edz`。ADS 复用 `edz_cli::embed`，EDZ 拆包直接复制所选部件的清单记录和资源。命令行转换流程不变。桌面和 CLI 共用 `edz_cli::bridge`。`bridge/desktop.rs` 负责启动、复用、状态与一次性传输。桌面请求和手动 ADS 导出共用 `export::convert_ads`。扩展收到校验后的 ADS 后只打开当前设计页的导入弹窗，入库由用户操作。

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
│   ├── desktop/                # EDZ Studio，Windows / macOS 原生浏览与选择性导出
│   ├── cli/                    # CLI 与桌面共用内嵌 ADS 映射入口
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

### 离线单文件版

已构建 WASM 和 mapper 后运行 `pnpm build:offline`，直接用现代浏览器打开 `apps/web/dist/edz-offline.html`。该文件内嵌转换脚本、映射表和 WASM，关闭本地服务探测，内容安全策略只允许读取嵌入的数据。浏览器档解包上限 512 MB，超出时使用原生 CLI。常规 `dist/index.html` 仍依赖 `dist/assets`，支持服务通道。

保留「扩展备注」选项即可在结果中选择路径，核对两端的源对象、槽位、材料功能行及经过的候选段。绿色高亮所选路径，红色虚线表示断点阻止的段。未保存扩展备注时只显示统计。图示仅绘制连接段，不能用于计算布线下料长度。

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

### 跨厂商 EDZ 转换核验

[第四阶段报告](ads-90/phase4.md) 提供依赖、样本哈希与复现命令。先运行 `scripts/e2e/edz-coverage.mjs` 生成并校验 ADS，再用 `scripts/e2e/edz-coverage.py` 独立读取 EDZ 中的 XML、宏变体和原图，逐文件对照落盘的 ADS。按来源哈希核对两份日志。读取失败或分母未知的文件必须保留为待核验。功能行候选、备注留存、原始图片和视图匹配分别计数。

19 个 EPLAN 导出包共 94 个材料。另有 49 个模拟器生成包和一个 DEMO 测试包单列。下方 v8 历史口径含 DEMO，不能直接与此处的导出包作比例比较。

[第五阶段](ads-90/phase5.md) 对相同来源重新解包核验。395 个原理图变体中，319 个独立窗口视图含符号，1 个原有绑定宏含符号，75 个仅保留图形。84 个布局资源含 86 个面板变体。核验脚本在 `details[].matched_views` 中区分 `window`、`bound`、`drawing`、`layout`，无符号且无标记的宏单列为 `unclassified`。视图有内容不代表电气语义或视觉效果一致。[ADS 演进建议](ads-90/ads-evolution.md) 单列格式与导入侧的改进，不改变当前 1.0 结构契约。

CLI 的中间模型和 ADS 校验数据由 QuickJS 直接解析 UTF-8 JSON，输出仍按资源分段。F11、F17、F18、F19 的视图明细与 WASM 一致。可运行 `node scripts/e2e/edz-panel-verify.mjs .scratch/ads F17.edz F18.edz` 核对两个面板样本的坐标与文字。

### 功能模板留存检查

对同一文件运行 `edz extract input.edz -o .scratch/input.json` 和 `edz convert input.edz -o .scratch/output.ads`。
完整提取时，`parts[].eplan_source` 按 `part` 和可选的 `variant` 分开记录 XML 属性和直接子元素 `functiontemplate` 的属性。
每组属性为有序的名称和值对。默认可在 ADS 材料的 `otherAttributes` JSON 字符串中读取 `edzImport.eplanSource`。
这会携带厂商自定义字段，分享前可用 `--no-remark` 关闭全部扩展备注。元数据探测不收集这些字段。

转换报告的 `parts[].facts` 可分别核对以下计数。

- `sourceTemplateCount` 统计变体声明的模板。变体没有模板时按父部件统计，共用父模板可能被多个变体计入。
- `parsedTemplateCount` 统计 OpenECraft 读出的功能、端子模板和适配层识别的无代号设备盒（`deviceBoxTemplateCount`）。`noteFieldCount` 统计按行识别的备注键值对。
- `featureRowCount` 统计映射后的 ADS 行，可能含推断或合成的行。
- `sourcePreserved` 表示源属性是否已写入备注。备注不产生可用功能行，以上数量不能直接换算为语义覆盖率。

`metadata.file_count`、`expanded_bytes` 按归档中的实际文件统计，排除目录。附件引用次数见 `metadata.archive.attachment_references`。完整提取时，`metadata.archive.manifest` 统计部件包、清单项及未唯一匹配的引用。`eplan_source` 另存单位、清单角色、无代号设备盒与备注键值对。清单指定的原始 JPEG 或 PNG 唯一可用时优先用作主图，否则沿用缩略图优先的选择规则。

源属性经过 XML 解码，不保留命名空间前缀、注释或完整 XML。适配层需要再次读取归档。
单份 XML 和累计留存的序列化属性分别限制为 16 MiB。超限、读取失败或部件顺序不一致时，整包跳过属性留存并记录 `SOURCE_XML_SKIPPED`，常规映射继续。

### 物料参考图和双制式电源

[23 份复核](ads-90/reference-views/README.md) 使用 `edz-score.py --reference-views`。严格通过 475/497。保留全部 461 个源面板，按原始字母顺序之后的空位追加 77 幅参考图。参考图尺寸不参与安装尺寸计算，也不计入电气符号数。

`edz convert --supply-modes modes.json` 读取非空数组，每项包含 `materialNo`、`plug` 和 `mode`（`AC` 或 `DC`）。应用前核对同一变体的 L/+ 和 N/- 配对。默认保留双制式，PE/FE 冲突保留原信号和复核标记。安装电源选择不改变接地定义。

### 无端子图稿及可变功能

[28 份复核](ads-90/pinless-review/README.md) 使用 `edz-score.py --pinless-review`。每个适用组仍须达到 90%。无端子插图不计电气符号。

- `ema-graphics.ts` 和 `content.ts` 对无端子窗口和独立符号使用同一参考点，计算边界时含外侧文字。窗口放置点为 px，符号偏移为 mm，两者满足 `offset = -designPointPosition / 5`。保留外部参考点，禁止补造 DCP。
- `ema-pin-data.ts` 仅在同一 1302/99/1 对象的 A161/A163 记录完整互指、实际引脚可逐一匹配时，将槽位换成整个符号内的引脚 ID。`pins[].transfer` 存放电位传递目标，不增设导线。双制式信号和 FE 仅写入原位置核实过的引脚，继续保留复核标记。
- `device-points.ts` 分开检查功能行和独立窗口。可变设备连接点需完整原生分组和库符号引脚。700/99/1 需有 G 标识的 DC 及所属 DCP 才使用唯一的电压源分类。801/99/1 仅在双语机箱描述、型号、底盘说明、安装图归属和三组四端子均可核实时选用箱柜系统，其余保留说明。

### 设备标识、双端角色和复核

按[34 份复核](ads-90/strict-gaps/README.md)运行 `edz-score.py --strict-gaps`。在原有严格口径下，逐项检查源文件哈希、模板位置、功能行、绘图对象和设备标识。只比较 ADS 文件，尚未验证在线导入后行为。

- `ema_topology.rs` 核对 P144、P150、A145、S53x5 及其 R7 所属对象。`ema-graphics.ts` 以局部毫米坐标双向唯一匹配 P20010，原样保留问号和计数器前导零。源默认值写入可编辑文字，项目编号不会自动同步。无端子编组的 `designPointPosition` 随图元乘 5，允许位于图外。
- `device-points.ts` 仅在独立窗口有双端几何证据时将 PE、N、SH 功能行改为唯一名称。折叠端需另有库符号的两个独立引脚。关闭宏或证据不足时回退到 DCP2 和说明。可变连接点按原对象编组，保留有序 DCP，不创建导线。
- `supplyPairs` 要求两个模板及同一多线变体的对象在同一插头内逐一吻合。AC/DC 选项及 PE/FE 冲突的原生提示在关闭备注时仍存在。

### 附图变体和无端子编组

按[严格原生核验](ads-90/strict-native/README.md)运行 `edz-coverage.mjs --check-without-remarks` 复核关闭备注的结果，再用 `edz-score.py --strict-native` 对照历史输入、图纸和附图。497 份中有 463 份通过严格口径。以下各节保留历史基线。

- 每个部件的原主图引用键、A 变体和功能行保持不变。已核对清单和文件绑定的附图按文档编号排列为 B、C 等变体。原有独立附图和可选备注链接保留。原生分子只计从 `pictureRefKey` 可达、说明和字节都与 EDZ 一致的附图。
- 原理图没有端子且图形能一一对应时，按含外侧文字的边界做等比例单位转换。整幅窗口使用产品图元，坐标和线宽乘 5，字号乘 7.5。`group.children` 存有序图元 ID，组变换为单位矩阵。独立符号仍可保留。编组不增加端点和电气符号数。

### 独立窗口宏的原生二维符号

[本次核验](ads-90/native-2d/README.md) 使用同一组输入。在原核验命令的 `edz-score.py` 后加 `--native-2d`，另写视图和引用两张表。新结果为 480 份通过、17 份待核。要求原理图符号且只认原生图片关联时为 445 份通过。下节保留上次基线。

- `ema.rs` 与 `ema_topology.rs` 从 EDZ 内的 EMA 提取直接放置位置，按参考点归一化，转为向下的 Y 轴。缺失边框时仅用经过选择范围校验的 `SPECIAL/14` 包围框重建虚线轮廓。
- `ema-editable.ts` 仅处理尚未生成原生宏的独立视图。位置、方向、库变体和端点须有依据。`content.extra.edzGraphic.bindings` 按源对象定位图元。无端子的图纸用 `artwork` 关联独立符号，不创建虚构的端点和连线。附加符号最后分配引用键，避免更改旧资源的编号。
- `edz_native.py` 对照原始 XML、重开的 ADS、系统符号清单和绘制坐标。122 个已处理引用可在启用备注时通过 `edzImport.emaConnections[].resolvedReferences` 回查。未在 Eleace 中验证编辑和回存。

### 497 份 EDZ 的分组核验

按[本地复现流程](ads-90/coverage.md#reproduce-locally)重建 WASM 和映射库，逐份转换并解压 ADS。`scripts/e2e/edz-score.py` 对照 `completion-files.csv` 的输入摘要和源清单，核对转换与复查日志中的 ADS 摘要，输出[逐文件结果](ads-90/coverage-files.csv)、分类汇总、属性清单和异常明细。`--require-90` 要求每个文件的每个适用组都达到 90%，任一组不足时写完报告后返回 2。输入缺失或证据不一致会单独报错。

- 842 条物料均能唯一配对，466 份通过，31 份待核。计入有明确标签的规格值和文档地址，单独保留在备注中的原始值不计入属性命中。图形可用与存在符号对象分开核对。要求原理图带符号且图片有原生关联时，282 份通过。
- 解析 `IS_ACCESSORY` 和 `ISACCESSORY`。按名称唯一匹配的端子、安装偏移和钻孔位置保留在可选源数据中。`edzImport.documentPictures` 关联附图，主图保持不变。文档地址仅作为文字保存，转换时不访问网址。
- `content.extra.edzGraphic` 记录实测端点及动态字段位置，缺少项目值时不生成标签文字。通过文件核验不代表已验证 Eleace 在线导入。ADS 结构建议单列在[演进文档](ads-90/ads-evolution.md)。

### 变体属性、清单图片与附件引用

[第七阶段](ads-90/phase7.md) 按当前变体的 13 种已知 XML 属性扩充 `specification`，保留原始单位、小数和换行。空值、字面量 0、未知字段保留在原始作用域中。同源部件下多个变体编号明确且不重复时，材料键追加 `::variant::{编号}`，资源名追加变体编号，PE 引用使用同一材料键，物料号和订货号不变。

- `extractor.rs` 按文件签名确定 PNG / JPEG 类型，清单文件名保留用于关联。`picture.rs` 对单页、正向、8 位 RGB / RGBA TIFF 产品图执行有界无损 PNG 转码，保留分辨率和 ICC 配置。仅限边长至 8192、像素数至 16 × 1024²，输入及输出均受图片预算约束。`PICTURE_TRANSCODED` 单列该情况，不计入字节一致原图。`P_ARTICLE_MOUNTINGSPACE` 在毫米制下优先于宽高乘积。
- WASM 档在图片角色、类型和文件签名一致时允许单个 PNG 或 JPEG 原图至 10 MiB，其他普通附件仍为 2 MiB，内联总量仍为 48 MiB。按字节去重后 `picture_files` 保留本部件文件名和生效资产 ID。清单未唯一命中时报告 `PICTURE_FALLBACK`。
- `source_xml.rs` 分别读取部件及变体下的 `accessoryposition`，同一目标的不同位置保留独立行。只有唯一的包内目标且变体匹配时才写本地物料号，否则 `accessoryItems` 写来源完整部件号，不造私库 ID。默认的 `edzImport.accessoryRows` 通过 `clientId` 关联 `eplanSource` 下的作用域和位置下标。关闭扩展备注后保留目标号，丢失位置、必选标记、目标变体等限定信息。
- 汇总的 `specificationValues` 包括备注、变体规格和嵌套属性标签，`variantValues` 仅计变体规格。图片计数反映清单选择，字节一致性另用独立核对脚本验证。

### 子件、嵌套属性和多语言

[第八阶段](ads-90/phase8.md) 保持 [OpenECraft 归档与部件模型](ads-90/openecraft.md) 为入口。先按 XML 部件、变体顺序与来源部件号核对，再在适配层补充以下信息。

- `assemblyposition` 和 `componentposition` 按文档顺序写入各作用域的 `component_positions`。材料用 `componentGroup` 和 `componentGroupItems`。扩展 `componentRows` 用 `clientId`、作用域与下标回指原文，只有目标唯一时写 `targetRefKey`。明确的 `quantity` 或 `count` 写规格和扩展，保留零和小数逗号。两个非空值不一致时保留原文并报告冲突，缺值不补 1。
- `properties` 保留同层的 `userproperty` 与 `freeproperty`。用 `P_ARTICLE_FREE_DATA_IDENTNAME` 匹配全包唯一的 `propertydefinition.identname`，保留原始类型码和显示名。重复位置独立保留。标签和值写入规格文本。
- `localized` 分字段保留 DESCR1–3 和 NOTE 的语言条目。名称 2 和 3 分别取 DESCR2 和 DESCR3 的首选文本。以变体的有效值优先。关闭备注仍有规格和名称，无法恢复所有语言和位置限定。
- `edz-coverage.py --check-catalog` 从 XML 独立核对原始属性顺序、定义、语言字段、名称、数量文本和目标变体。在相同物料号下核对每个位置，拒绝重复消费同一行。

### 系列、规格与设备盒

转换器从 `note_fields` 识别明确标注的产品系列，按品牌去重并同时写入 `seriesName`、`seriesRefKey` 和 `resources.brands[].series`。系列标签冲突时不猜。输入电压、额定容量、输出电流、相位和防护等级按原始顺序、语言与单位合并为材料 `specification` 文本。其他备注不自动转成规格。ACS510 的 19 个系列引用与 95 个规格值在关闭扩展备注时仍可用，五项额定值共用一个文本字段。

生成二维宏时，单个无代号的 `1303/1/1` 模板可对应窗口宏内的 `SPECIAL/DC` A 变体。逐视图核对原始 O17、S89x5 边框、唯一匹配的矩形及 DCP 上下边缘位置，再用原图元 ID 替换边框，以 `boxGraph` 记录归属。边框证据不足时保留轮廓。材料不写重名的「黑盒」功能行。设备窗口宏的关联条件见下文。报告的 `nativeDeviceBoxes` 仅按主视图计数，`nativeDeviceBoxViews` 包括每个变体。ACS510 分别为 19 和 57。

### 连接点、信号与独立窗口宏

`packages/ads-mapper/src/device-points.ts` 按 OpenECraft 的顺序核对带号模板的索引、位置、代号及端子前缀，再按 XML 中的 `functiondefcategory/functiondefgroup/functiondefid` 匹配。未命中的常规模板仍按原有规则推断。明确的点号占位、设备连接点代号冲突不会用部件名称猜测。

- `1302/1/1` 对应「设备连接点，常规」。`1302/1/2` 和 `1302/1/3` 分别核对 PE 和 N。同名 PE 不合并。
- `1302/2/1` 在模板索引、唯一位置及三元组一致时，单个代号、同名双槽或空尾槽按 `SPECIAL/DCP2` 输出，两个已给代号各带插头前缀。不同代号的两端不自动合并。缺少索引证据时保留原近似路径。双端 PE、N、SH 与唯一 SPECIAL 22 的定义及槽位一致时用 `SPECIAL/DCP2` 加 `featureDesc`，保留源代号。证据不足时仍标注单端类型近似。
- `300/1` 支持常规、数字与模拟输入输出、多功能。电源 L/M/N 同时核对说明，FE 不推断为 PE。有编号的 `300/4/1` 要求索引、插头及物理端子佐证，否则标近似。`300/99/0` 核对主多线视图的插头、代号和说明后使用可变 PLC 定义。`300/2/4` 和 `300/3/4` 对照各多线视图中唯一的 SPECIAL 13。原始定义是 PE 而说明是 FE 时，保留两者，并报告 `FEATURE_SIGNAL_CONFLICT`。
- `201/1/6` 和 `202/1/6` 在原始索引及触点对一致时分别使用 SOV、OOV。`700/99/1` 仅在首个无号主功能与 SPECIAL 0 的原始部件号一致时写入 `SPECIAL/DC` 及电压源说明。
- [第十六阶段](ads-90/phase16.md) 按 `IEC_SYS_Symbol/ANT` 写天线。可变设备点按主视图完整槽组核对，双槽用 `SPECIAL/DCP2`，四槽用常规设备点，两者均以 `featureDesc` 和 `functionDetails` 保留类型及数量。`--check-hirschmann` 仅允许经核验的双用途供电端子保留近似标志，`--check-functions` 仍拒绝所有近似行。`--check-pictures` 遇 TIFF 转 PNG 时需 Pillow。
- [第十五阶段](ads-90/phase15.md) 用 `--require-power-points` 对照 `300/2/7`、`300/2/1` 和 `300/3/7` 的 XML 模板和已保存的 ADS 行。`linkPointDesc` 保留 `connectiondescription`。卡电源与电源分开匹配，`N/-` 用未定义卡电源、`featureDesc` 提示及 `approximateRowIds`。`power_match` 包含这些通过字段核验的近似行，`power_multiline` 单列多线图 `SPECIAL/34` 证据。
- [第十四阶段](ads-90/phase14.md) 识别 `400/1/1` 电缆定义和 `4/1/4` 芯线组，核对芯线数量及源模板索引。`connectionDesignation` 写入 `cableColor`，`terminalNr` 与电缆截面积和规格一致时写入 `cabDiameter` 和 `cabUnit`。未声明尺寸时两列都省略。`SPECIAL/CABDL` 和 `SPECIAL/CDP` 以原生功能行输出，避免合成宏覆盖电缆列。
- [第十三阶段](ads-90/phase13.md) 对 `300/4/5` 使用开关连接点唯一叶名，`300/4/1` 仍使用常规网络连接点。`terminalNr` 写入 `plugLocationAuto`，厂商给出连接点代号时才写入带插头前缀的 `linkPointIndex`。无编号端口按原始模板顺序插入，保留空值。`--require-switch-ports` 独立核对所有开关端口，另计多线和总览图的同名对象。
- [第十二阶段](ads-90/phase12.md) 对缺少 `connectionDesignation` 的完整连接器组，按 `103/1` 定义核对 `101/2` 插针类型。此处 `terminalNr` 是插针自身代号，写入 `linkPointIndex`。普通插针用 `IEC_SYS_Symbol` 的 `XBS`、`XSD`、`XBD`，避免重名叶节点。PE 插针及插头定义用唯一功能名。`--require-connectors` 检查实际功能行并要求样本中存在插头定义和插针，配合 `--require-variants` 校验变体。
- [第十一阶段](ads-90/phase11.md) 加强 `--check-catalog` 和 `--require-variants` 对每个同部件变体的属性、键、规格标签和原始模板的核对。`--check-earth` 对带 PE 定义和 FE 信号的物料检查命名端子图、位置、多线图和总览图，含 `--check-details`。只能证明端子位置和复核标记，不能据此决定接地类别。
- [第十阶段](ads-90/phase10.md) 在 `edzImport.functionDetails` 按 `rowId` 和 `templateIndex` 记录源定义码、多线视图号和 O17。`devicePoint` 区分单个代号、显式空尾槽和同名双槽。`voltageSource` 使用可变连接数和空代号数组。`plcPower` 分开保留声明 PE 与信号 FE，标准 `featureDesc` 也提示复核。`--check-details` 与 `--check-functions` 同用。`--require-variants` 和 `--require-quantities` 分别检查样本集是否实际包含同部件的不同变体和有效组件数量。

- [第九阶段](ads-90/phase9.md) 扩展按 `describedRowIds`、`signalConflictRowIds`、`approximateRowIds` 分别记录符号加说明、定义与信号冲突、近似回退。`edz-coverage.py --check-functions` 对照原始 XML 和 EMA，检查行号、插头、代号、信号、符号、功能说明及复核标记。
- [第六阶段](ads-90/phase6.md) 按有效变体模板另查未编号功能。插头独立写入 `plugLocationAuto`，`linkPointIndex` 为空，点号不当成编号。仅在没有对应原生主盒子时追加 `SPECIAL/DC` 或 `SPECIAL/PLCC` 功能行。无号行在窗口匹配后追加。扩展 `edzImport.templateRows` 记录有效模板下标（从 0 开始）和材料内行号（从 1 开始），导入器对材料行插头的限制见下文。
- `crates/edz-worker/src/ema.rs` 针对同一部件的唯一同名 EMA 和视图类型与变体编号读取多线、单线和总览中的 O17 对象。元数据档、单文件超限或变体重复时跳过。每包附加的 O17 记录、库引用和拓扑元数据共用 16 MiB 预算。
- `ema-connections.ts` 仅在 A 变体端子及功能定义逐项匹配、代号唯一且其他变体说明无冲突时，使用 A186 补空的 `linkPointDesc`。材料原始说明优先。默认将对象、端点、断点、传递状态和未解析引用写入 `edzImport.emaConnections`。电位桥的两个索引从 0 起算，指向所属符号自己的 `pins` 数组。电位关系、虚线和断点不生成物理导线。
- 生成二维宏时，`ema-window.ts` 检查同一 EMA 内单盒子、单端设备连接点、端子位置和方向。SPECIAL/17 还需检查成对的圆环与短线，A 变体必须覆盖所有功能行。纯 SPECIAL/391 需核对源对象、槽位和上下 4 mm 的偏移，A 变体必须覆盖全部设备连接点，其他继电器触点保留在材料中。后续变体允许为子集。用原始轮廓、文字和 SPECIAL/DCP 的 A 或 C 变体生成 `WINDOW_MACRO`，保留 3003 和 3004，不覆盖系统 pins。任一视图校验失败时整组放弃。EMA 多线局部坐标已由 OpenECraft 转为 y 向下。
- 桌面导出、直接导入、CLI 和 MCP 默认启用宏。CLI 使用 `--no-macros` 跳过 EDZ 宏。直接调用 TS 库时仍需指定 `emitMacros: true`。源 `.ema` 是窗口宏，`.ems` 是符号宏。
- 设备窗口宏仅在各视图均有原生设备盒，主视图覆盖所有行，各接点与主视图和功能行一一对应且无定义冲突时写入 `material.macroRefKey`。主视图的 `SPECIAL/DCP` 变体和代号写入 `edzImport.features`。即使关闭备注，原生宏关联、设备标识和 `otherAttributes.features` 仍在。Eleace 导入关联宏会重建功能行。可用 `linkDeviceMacros: false` 或 CLI 的 `--unlinked-device-macros` 保留独立宏。报告分别统计 `withMacro` 和 `standaloneWindowMacros`。
- `ema_artwork.rs` 从同变体唯一匹配的 O91 和 ExternalFile 恢复嵌入位图，不访问外部路径。以图元坐标核对旧版 A413=250 连续线型和 O89 旋转。`node scripts/e2e/acs510-verify.mjs <ACS510.edz>` 复核每个原生链接、设备标识、接点及嵌入图的位置。

ACS510 实测 21 个材料，19 台变频器各 42 条连接点，另两个控制盘无模板。817 条模板中，798 条写入功能行，19 条无代号的设备盒单独写入 `edzImport.eplanSource.device_boxes`。同名 PE 保留源位置 5 和 9。19 个原始宏文件均引用 ACS550，须核对 `MACRO_SERIES_MISMATCH` 提示。19 个已关联的窗口宏各含 3 个多线变体，另有 19 个布局资源。`edzImport.sourceViews` 保留视图参考点、选区和面板放置对象。共核对 1,596 个端点、608 条材料信号和 75 个自动连接断点。ACS510-01-03A3-4 的 C 变体只有 1 个断点。

### EMA 库引用的定位与核对

`crates/edz-worker/src/ema_anchors.rs` 只处理首次解码后仍在 `unresolved` 中的引用。按库名、符号号和变体号精确匹配已测槽位，复用 OpenECraft 解码器处理插入位置、父变换和电位传递。既有端子必须按原顺序保留，每对原有电位桥必须能映射到新的索引。遇到混合设备、槽数不符或无法核对的对象，回退到原结果。SPECIAL/66/0 仅处理无旋转、对象唯一且层级明确的 T 形节点。SPECIAL/22 用端点间的直线表达双端子。转换不依赖 EPLAN 运行时或外部库文件，未重建库符号原图。

默认 ADS 扩展 `edzImport.emaConnections` 内的 `libraryAnchors` 保留原引用、首次失败原因和库槽位。库坐标为 mm、Y 向上，局部放置坐标 Y 向下。`applied` 表示端点或节点已定位。端点的 `object` 和从 1 开始的 `slot` 指向原对象与槽位。`unnamed` 端点只记录位置，不生成带编号的 ADS 引脚。单线和总览中多个代号共用一个图形锚点时，`groupedPorts` 仅在同文件内的多线端口、代号顺序、说明、插头和唯一的 300/4/1 功能模板均吻合时关联。此类记录仍计入 `unresolvedReferences`。可从报告读取 `summary.recoveredReferences`、`summary.unresolvedReferences`、`summary.unnamedAnchors` 和每部件 `facts.groupedPortCount`。

**库数据依据**来自[公开工程的固定版本](https://github.com/wacenhong-art/eplan-pickling-machine/tree/18ca46ddf3785fb63116667b9e5bdff53b079e9c/新建文件夹/五台电机控制线路.edb)。此版本的 Symbol 记录长 901 字节，Variant 记录长 635 字节。按父记录标识与变体号定位，读取原始或 zlib 解压后的 S48x823，按 A861 排序，提取 A862 偏移和 A863 方向位（上 1、右 2、下 4、左 8）。核对了表中两个库的 45 种布局，其他版本须重新核对。下表给出 Git blob 标识。

| 库目录 | Symbol.eod | Variant.eod |
|---|---|---|
| SPECIAL.sdb | `fb053932d29369fb8a12fad52b1cecebdf518e92` | `92287a58d509363d588c899751a0e1164d8da59f` |
| IEC_symbol.sdb | `2521eebd20c65fdf07cd309162661f0b5d6167db` | `bc653dd6e16ace411ccc95c38004751122d8e1c6` |

**公开样本回归**使用 9 个 EDZ 和 4 个以最小 EDZ 封装的独立 EMA，开启 `--name-wins --macros`。13 个包均通过 WASM 转换、ADS 结构校验和解包回读。

| 核对项 | 结果 |
|---|---|
| 首次未解析的 210 条引用 | 203 条定位，包括 136 个有代号对象、49 个无代号对象、14 个拐角和 4 个 T 形节点。合计 163 个有代号端点和 70 个无代号端点 |
| 7 条未确定几何关系 | 6 条关联到 X29、X30、X31 的多线端子组，另 1 条为点号占位符 |
| 独立窗口宏 | 共 22 个。18 个单端窗口宏有 107 个端点，4 个含双端设备的窗口宏有 113 个可见端点。750 330 模板不匹配，跳过独立窗口宏 |
| 端子逻辑与传递 | 209 条 S16x1062 记录逐属性核对。86 条传递记录全部定位，56 条组成 28 对电位桥，其他 30 条保留原状态 |
| 几何候选 | 51 段待核，另 2 段被断点阻止。按所有端点对独立复算，结果与逐轴扫描相符 |
| 部件模板 | 351 条已解析模板生成 347 行，含 76 行近似，4 条仅有点号占位。补充 99 条信号说明 |

以上样本也用于建立布局表。引用定位率和功能行写入率只衡量相应对象数量，不能外推为所有 EDZ 的数据转换率。未验证 eleace 在线导入、放置或接线。

### EMA 的端子与连接关系

`crates/edz-worker/src/ema_topology.rs` 按源对象 ID 和槽位核对原始插入位置、已解码端点和引出方向。内置 SPECIAL 接点使用 OpenECraft 的接点长度和朝向，已补齐的库端点使用对应 A863 方向。只有可以核对所有端点的视图才写入中间模型的 `variants[].topology`。存在未解析对象、多设备拆分、不支持的变换、未识别标记或中断点时跳过方向分析。保留既有解析结果和来源记录。

完整转换默认将以下字段写入材料的 `otherAttributes.edzImport.emaConnections[]`。所有索引都在本视图内从 0 开始，原始对象内的 `slot` 从 1 开始。使用 `--no-remark` 可以省略扩展记录。

| 字段 | 含义 |
|---|---|
| `objects[].logic` | 有 S16x1062 子行时记录 S61x183 属性及各行属性。A161 为源槽位，A163 可能含多个目标 |
| `pins[]` | `object`、`slot` 和 `direction` 标识原对象、槽位和局部引出方向。坐标单位 mm，Y 向下 |
| `topology.transferPins` | 三元组依次索引 `transfers`、源 `pins`、目标 `pins`。仅定位同对象、无引号的数字槽位。仍以原传递状态为准，只有 `bridges` 表示已确认电位桥 |
| `topology.junctionLinks` | 按 `connections.junctions` 顺序列出 OpenECraft 的 `Junction::links()` 方向对 |
| `topology.candidates` | 两端各为 `{pin: i}` 或 `{junction: i}`，分别指向端点或转向节点。顺序按坐标递增，与电流方向无关 |
| `topology.blocked` | 前两项同上，第三项为阻断该段的 `markers` 索引数组，包含与端点重合的断点 |
| `topology.routes` | 每条记录的 `from` 和 `to` 是端点索引，`segments` 是按行进顺序排列的 `candidates` 索引。同一段可供多个分支共用 |
| `topology.untraced` | 未能组成路径的连通分量，含 `segments` 和原因 `reason`。路径和未成路径的数组为空时省略 |
| `pins[].featureRowId` | 参与路径的端点在对象、模板、代号和最终功能行均可唯一匹配时记录。双端子的功能近似仍按 `approximateRowIds` 标识 |
| `windowPins` | 独立窗口宏的 `graphId` 对应本变体符号图元，双端符号的两个槽位共用一个 `graphId`，`pin` 对应当前端点。能唯一核对时，`primaryPin` 指向同文件多线 A 变体端点，`featureRowId` 指向最终材料功能行的 `id`，`matchingRowCount` 为匹配行数 |

**几何筛选**按两轴分别排序，按 0.0001 mm 取整，仅保留同轴相向的相邻端点或节点。跳过重合端点、同一对象两端及距离不在 (0.01, 400] mm 内的组合。候选段默认仅供复核，始终与电位桥分开。报告汇总中 `candidateSegments` 和 `blockedSegments` 分开计数，`addressedTransfers` 只统计找到源和目标槽位的记录。

**ACS510 回归**共 1,596 个窗口宏端点都能追溯到主视图和材料行。原有 1,520 个关联不变。19 台变频器各有两个独立 PE，分别出现在 A、B 变体，共 76 处。C 变体没有 PE。本样本没有内部候选段。

`pe-groups.ts` 仅处理可由三相端子组交叉验证的重复 PE。核对有效 XML 模板的连续位置、功能定义和最终材料行，再按同一设备盒边缘上的坐标检查等间距的 U、V、W、PE 四个端点。主视图和至少一个其他视图须一致，任一包含 PE 的视图证据不足或冲突时保留歧义。ACS510 的 U1/V1/W1 组对应 XML 位置 5、材料行 4，U2/V2/W2 组对应位置 9、行 8。程序不按图元出现顺序或上下方向分配行号。

上述关联由源数据推断。窗口宏的 `content.extra.peRowLinks` 扩展保留 `graphId`、`materialRefKey` 和 `featureRowId`，关闭备注时仍可读取。默认备注中的 `windowPins[].peGroup` 另记 `sourcePosition` 和 `phases`，报告的 `peGroupMatches` 按视图出现次数统计。校验器重新检查图元与材料行，拒绝互换的 PE 引用。两个 PE 的原始代号均不变。该扩展尚未验证 Eleace 导入行为。

### 自动连接的端点路径

`ema_topology/routes.rs` 只遍历未被阻止的候选连接段。每个转向节点必须接齐全部方向，经过该节点时仅可走 OpenECraft `Junction::links()` 指定的一对方向。两个分支之间不自动直连。路径在端点停止，不穿过电位桥、触点或传递记录。索引较小的端点排在前面，顺序不表示电流方向。

逐个连通分量检查，缺少支路记为 `open`，几何环记为 `cycle`。转向产生额外配对、配对不足或绕回原对象时记为 `ambiguous`。每个分量最多访问其段数 8 倍的有向线段，超出记为 `limit`。失败时放弃该分量所有配对，保留原段，其他分量照常处理。报告中的 `candidateRoutes`、`untracedSegments`、`routePinsWithUniqueRow` 分别统计候选路径、未成路径的段及关联到功能行的路径端点。重复经过同一端点只计一次。

用下列命令从带扩展备注的 ADS 回读检查。脚本核对段的连续性、端点方向、转向对、断点和功能行代号。没有可核对的记录时各项计数为零。

```bash
node scripts/e2e/ads-routes-verify.mjs path/to/file.ads
```

公开样本中只有以下 4 个含候选段。共 51 段组成 33 条端点间路径，覆盖 22 对节点转向，另 2 段被断点阻止。21 个端点唯一匹配到双端子近似功能行。默认不写入 ADS 的 `wires`，随仓库提供的目录缺少 DCP2 的实测系统引脚 ID。

| 部件或独立 EMA | 候选段 | 路径 | 关联功能行的端点 | 阻断段 |
|---|---:|---:|---:|---:|
| 6EP13225BA10 | 3 | 1 | 0 | 2 |
| 3SK1211-1BW20 | 15 | 15 | 10 | 0 |
| 6EP3436-8SB00-2AY0 | 30 | 14 | 11 | 0 |
| Suplanus.Sepla 的 Demodata/WindowMacro.ema | 3 | 3 | 0 | 0 |

### 双端设备与实验性导线

`ema-dual.ts` 识别同一 EMA 唯一的多线 A 变体。它要求单个盒子、完整拓扑、唯一对象及一致的端点顺序。原始环和短线必须配套。按库偏移重建的双端连接点和无代号触点须与 O17、库名、方向和插入点一致。轮廓图元和符号一起平移，`windowOriginShift` 记录从源坐标到窗口坐标的平移量，单位为 mm。`3003` 用 `¶` 分隔两个原始槽位，保留尾部空值。未覆盖系统 `param.pins`。不完整的视图保留源信息并跳过窗口宏。

沿内端方向检查距插入点 20 mm 内的同轴自动连接断点。只有断点唯一、第二槽没有候选连接且没有独立代号时才允许将 DCP2 折叠为 DCP。`foldedPins` 记录原内端索引、断点对象与保留的图元 ID。报告分别统计 `dualPoints`、`foldedPoints`、`nativeWires`。

| 来源 | 生成的系统符号 | 可见端点 | 唯一匹配功能行的端点 | 模拟引脚模型下的导线 |
|---|---|---:|---:|---:|
| 6EP13225BA10 | 2 个 DCP2，4 个折叠后的 DCP | 8 | 4 | 3 |
| 3SK1211-1BW20 | 10 个 DCP2，2 个 DCP，8 个常开 S，2 个常闭 O | 42 | 22 | 15 |
| 6EP3436-8SB00-2AY0 | 12 个 DCP2，2 个 DCP，6 个 IEC 元件，2 个网络端口，5 个独立断点 | 45 | 24 | 30 |
| WindowMacro.ema（用最小 EDZ 封装） | 6 个内外代号不同的 DCP2，6 个 DCP | 18 | 0 | 3 |

`ema-components.ts` 逐个核对 O17 记录、功能定义、库槽位、插入点和已定位的引脚。6EP3436 的 47 个端点中，2 个按断点折叠，45 个保留。两个没有端子号且不参与内部连接的 NWBCP 端口采用同功能定义的 SPECIAL/NWB1CPPOJIC 近似表示并报告 `EMA_NETWORK_APPROX`。带占位点号的 XSM 必须在 XML 中存在唯一的对应模板。保留插头文字和原始记录，不生成点号材料行或 ADS 端子代号。另有 5 个断点各对应一个未接线的 IEC 引脚，按源位置放置 ACBP 并记录 `isolatedBreaks`。

#### 本地模型与接线核对

网页的“实验性导线”和 CLI 均读取本地模型。CLI 自动开启宏。输入为最多 4 MiB 的非空 JSON 数组，取自目标平台 `list-variant-content` 的数据行。仅用 `symbolId`、变体名 `name` 及 `content.pins`，`content` 可以是 JSON 字符串或对象。`id` 为同一变体中唯一的正整数，`direction` 为 `up/down/left/right`，`offset` 为有限数值对。模型不随 ADS 一起保存。请使用目标版本的实测值，不要用 EPLAN 的对象编号、槽位或数组下标代替 ADS 引脚 ID。

| 目标符号 | 系统 symbolId | 核对条件 |
|---|---|---|
| DCP2、S、O、F1 | 161、396、419、367 | DCP2 的 A 或 C，其他为 A。竖直上下两脚的横向偏移均为零 |
| W3、VTHY3、G32 | 459、92586、1209 | A 变体。全部引脚的方向、列排序、同列和同行关系必须与源槽位相符 |
| CO | 140 | 以两臂方向唯一确定 A 至 D 中的一个变体，若提供传递关系也要一致 |
| TLRU、TOUR | 141、212 | 同时检查三臂方向、偏移和传递方向对。`transfer` 为目标引脚 ID 列表，允许数字或数字字符串。缺失、额外或不明确的通路均不接线 |

```bash
edz convert input.edz --wire-models pins.json -o output.ads
edz validate output.ads
node scripts/e2e/ads-routes-verify.mjs --wire-models pins.json output.ads
```

`ema-wires.ts` 通过位置关联 O42 转向节点，并核对源符号、槽位、路径连续性、每个节点的方向对和断点。仅在整幅视图均可核对时写入导线和转向图元。已隔离的端点不影响其他路径。缺少模型或验证失败时保留独立设备宏和原候选路径，省略整幅接线。按部件查看 `facts.wireIssues` 或网页中的“查看接线条件和缺少的引脚模型”。

- `windowPins[].adsPinId` 保存已接线的目标引脚。`nativeJunctions` 记录源节点索引、O42 对象、目标图元及各臂引脚。
- `nativeWires[]` 中每条导线只有一项，`wireId` 指向宏内导线。纯直线视图的 `route` 对应唯一的候选路径。含转向的视图另存 `segment` 和所有使用该段的 `routes`，`route` 仅标识首条路径。路径中线段的先后顺序以 `topology.routes[].segments` 为准。
- `summary.sharedSegments` 统计被多条路径使用的唯一候选段。`nativeJunctions` 和 `nativeWires` 仅统计实际写入的图元和导线。启用扩展备注才能使用独立回读脚本。携带模型核对时，未写入任何导线也会报错。

模拟模型下，4 个样本的 33 条路径对应 51 段导线、14 个转角和 4 个 T 形节点。4 段共用线各写一次。独立回读核对了 102 个端点。上述数据验证转换逻辑，目标平台的真实模型、导入及接线效果仍需实测。默认导线数量为零。

### EMA 图形与 SVG 核验

OpenECraft 已将 `user:ema:` 的 Y 轴转换为向下。面板等比拟合时保留该方向，普通库符号仍需翻转 Y 轴。符号预览直接使用已经居中的图元。EA 精简图元与 SVG 预览使用 mm。布局的产品格式图元保存为 px，生成预览时将虚线长度和旋转中心一起换回 mm。

启用 EDZ 的「产出 2D 宏」后，已有电气视图优先。未采用绑定宏时，同一 EMA 中未映射的 ft1、ft2、ft4 视图可按表示类型与原始字母写入独立窗口宏。纯图形不推测端点，`content.extra.edzGraphic` 记录原始类型、编号、平移量、未解引用数和省略的动态字段数。空文字不计为图元损失。ft6 按变体逐个拟合，一个材料共用一个布局引用。`summary.coverage.layouts` 统计资源，`layoutVariants` 统计变体。

已解码的 EDZ 图纸可独立读取 EMA 来源 XML。WASM 常规模式的读取上限为 5 MiB，较高的原生上限沿用。内嵌附件、仅元数据模式及累计预算不变。单线图的 SPECIAL/14/0 只有在 S142x5、O17、插入点及范围一致时恢复边框。插头条未提供 A185 时保留匿名点，有编号时核对原始记录、槽位及已解码代号。

`text-geometry.ts` 将逆时针角度换算为 SVG 顺时针角度。首行保持原锚点，后续行沿旋转后的行进方向排列。行距按字号的 1.25 倍估算，空行保留间距。窗口宏检查按成功渲染的源图元计数，拆出的额外文字行不会掩盖未支持的图元。

`validateAds` 在无 DOM 环境检查重复的 SVG 属性。离线脚本另用 Python 3 标准库按 XML 解析每个片段。统计包含组合预览和单个图元，两者可能引用同一图形。脚本只核验 XML 结构，不检查平台显示效果。

```bash
python3 scripts/e2e/ads-svg-verify.py /path/to/file.ads
```

ACS510 的 1,482 个窗口宏虚线图元均只写入一次 `stroke-dasharray`。修复前有 3,002 个片段无法解析，修复后 13,511 个片段全部通过。下方 ACS510 脚本还核对了 19 个面板的朝向、38 处旋转文字和 114 个新增文字行。连同前述 13 个公开样本，v7 的 14 个包中有 10 个包含待检 SVG，共 44,130 个片段通过解析。

复测前运行 `pnpm build:wasm` 和 `pnpm build:mapper`。下列脚本需要用户的原始样本，缺少文件时直接报错。

```bash
node scripts/e2e/acs510-verify.mjs /path/to/ACS510_电气CAD论坛.edz
```

### 独立 EMA 转换与覆盖率

网页、离线单文件和扩展侧栏可选择 `.ema`。CLI 的 `probe`、`extract`、`convert` 和 `import` 共用同一解析入口。用下面的命令在本地检查原始文件和 ADS，验证不连接目标平台。

```bash
edz probe example.ema
edz extract example.ema -o .scratch/example.json
edz convert example.ema -o .scratch/example.ads
edz validate .scratch/example.ads
node scripts/e2e/ema-verify.mjs example.ema .scratch/example.ads
```

- 解析器按文件名后缀选择入口。独立输入必须是 `EplanPxfRoot` 下的 `WindowMacro`，支持 UTF-8 和带 BOM 的 UTF-16。仍用 `validate_edz` 快检归档，EMA 由 `probe_edz` 和转换入口校验 XML。独立文件不需要构造 manifest 或虚拟部件 XML。
- `standalone.rs` 使用 OpenECraft 解析宏。原始 EMA 按资产预算进入中间 JSON，完整解析复用 O17、库定位和候选连接逻辑。`metadata.source_format` 为 `eplan-ema`。ADS 要求物料与分组，因此使用 `独立窗口宏` 分组、Unknown 品牌和 `EMA-` 加原始字节的 FNV-1a 64 位十六进制值。相同内容改名后编号稳定。它只用于占位，不能作为厂家料号或防碰撞证明。`edzImport.standaloneEma` 标明来源，保留名称与版本，排除源工程路径。
- 独立文件默认启用独立窗口宏，可通过 `emitMacros: false` 关闭。文件没有物料模板，不能按名称补功能行。单端 DCP 仍需核对完整图形、方向和位置。双端 DCP2 保留内外槽位。无电气器件的文字、线条和中断点标签可生成纯图形窗口宏，`EMA_GRAPHIC_ONLY` 提醒没有电气端点。ft6 面板采用原始毫米坐标，图形包围盒不写入物料尺寸。ft10 的内嵌 PNG 可作为预览，ADS 不生成可编辑 3D。
- `ema-window.ts` 处理 DCPM 的分列代号。只有源代号与说明拼接后逐一匹配完整物料端点集合才使用。Pilz 750 330 共 20 个，其中 `X3.GND` 的宏定义为 PE，物料定义为常规连接点。`EMA_POINT_CONFLICT` 保留两处证据，不写接地定义或行号。其他不一致不放宽匹配。
- 验证脚本先核对改名、原始资产、来源标记、生成变体和端点，再可选对照同一输入的 CLI 结果。native 与 WASM 在圆弧采样时存在浮点差异。`ema-polyline.mjs` 仅对宏、符号和面板中的折线采样坐标使用 0.001 mm 容差，严格比较端点位置、点数、样式和其他字段。

#### 统计口径与 v8 样本

`report.summary.coverage` 保留各个分子和分母。原始属性按部件及当前变体计数，属性留存指扩展备注保存了原值。模板计数优先使用变体，未提供时取父部件。功能行只计有模板来源且写入功能定义的行。多线图元只计符号输出，成功绘制一个多行文本只计一次。视图及端点按部件与变体计数，同一文件的多个引用会分别计入。端点分母只覆盖已解码原理图的 `symbol.pins`，未解码内容无法纳入。端点写入不证明导线已连接。

10 个真实 EDZ（ACS510 与 9 个公开 EDZ）共 51 个部件。固定样本开启 2D 宏、名称覆盖和扩展备注。4 个独立公开 EMA 和 4 个回归用封装包另测，不计入下列结果。

| 项目 | 完成 / 分母 | 占比 |
|---|---:|---:|
| 原始属性留存 | 3,495 / 3,495 | 100% |
| 功能模板解析 | 1,149 / 1,202 | 95.6% |
| 写入功能行，含 76 行近似映射 | 1,145 / 1,202 | 95.3% |
| 扣除已标注近似行 | 1,069 / 1,202 | 88.9% |
| 多线符号图元绘制 | 23,177 / 23,244 | 99.7% |
| 原理图视图转为独立窗口宏 | 86 / 114 | 75.4% |
| 已解码端点放入窗口宏 | 1,831 / 2,015 | 90.9% |
| 窗口端点唯一关联物料行 | 1,696 / 1,831 | 92.6% |

ACS510 提供 1,596 个端点，约占端点分母的 79%。10 个包共检查 44,801 个 SVG 片段，30 条候选路径保留供核对，默认无原生导线。独立 EMA 样本中，1 个输出 18 个端点，2 个保留文字与中断点标注，1 个保留 3D 预览。以上均为本地文件核验，未验证目标平台导入结果，各项占比不能合成全格式还原率。

#### PLC 符号映射与 v9 回归（历史基线）

```bat
edz convert plc.edz --macros --name-wins -o .scratch/plc.ads
edz validate .scratch/plc.ads
node scripts/e2e/plc-verify.mjs .scratch/plc.ads
```

校验脚本需要构建后的 mapper 与默认扩展备注。浏览器启用 2D 宏，独立 EMA 默认启用。处理全程无需 EPLAN 运行时。

- `ema-plc.ts` 只合并同一文件的视图。用表示类型和变体编号区分多线 A、单线 A 和总览 A。每种表示必须有通过校验的 A，其他变体不改名。拓扑有连接或图形、槽位无法核对时跳过。IEC_symbol 352/0 和 351/0 分别对应 PLC_CBOX_LEFT 与 PLC_CBOX_CON 的 A，352/6 和 351/2 对应 C。匿名端点保留插头和信号，不补针号。
- `ema-plc-box.ts` 保留封闭轮廓和静态标注。目标端的 PLCC 盒子需要额外基准点，因此不生成原生盒子或设备标识绑定。SPECIAL/13 按外端方向及 4 mm 圆心、3 mm 短线校验。上、左、下、右分别输出 PLCCP 的 A、B、C、D。端子 3003、说明 3004 和插头 3301、3316 分开写入。仅在完整代号、定义、说明与唯一功能行相符时记录行号。
- SPECIAL/236 单槽和 260、264、265 的 5、9、10 个实测槽位近似使用 NWB1CPPOJIC。仅当其他表示的有序端子、说明、模板均能唯一核对时补全省略的插头前缀。多个名称共用一个图符时保留来源和跨图对应，不复制端点。SPECIAL/17 的点号占位不填针号。SPECIAL/38/2 的点号保留匿名位置，只有两侧各 4 mm 的断点均能核对才写入 ACBP。
- 备注 `edzImport.emaConnections` 记录 `plcKind`、`plcOriginShift`、`windowPins` 和可选的 `hiddenPlcPin`。按源位置加平移量核对窗口坐标。报告分列可见、唯一匹配功能行、近似网络和隐藏端点。窗口宏与物料分开保存，不生成 PLC 导线。

| 物料 | 输出视图 / 源视图 | v8 可见端点 | v9 可见 / 已解码 | 匹配行次数 | 网络近似 |
|---|---:|---:|---:|---:|---:|
| 6ES7217-1AG40-0XB0 | 16 / 17 | 13 | 91 / 91 | 64 | 2 |
| 6SL3244-0BB12-1FA0 | 4 / 4 | 0 | 72 / 73 | 64 | 6 |
| 6ES7241-1CA50-0XB0 | 1 / 5 | 0 | 5 / 5 | 5 | 5 |
| 6ES7241-1EA50-0XB0 | 2 / 7 | 0 | 19 / 19 | 19 | 19 |

共 187 个可见端点，另有 1 个隐藏 XMMC。跨视图的 152 次匹配对应 106 条不同物料功能行。跳过 5 个仅含盒子的视图和 5 个共用插入点的成组接口视图。相同来源的 4 个独立 EMA 输出相同数量的可见端点，没有物料行。

同一批 10 个 EDZ 的窗口视图增至 102 / 114，已解码端点写入 2,005 / 2,016，唯一关联 1,848 / 2,005。新增的隐藏槽位使端点分母增加 1。功能行仍为 1,145 / 1,202，含 76 行近似映射。共校验 46,156 个 SVG 片段。上述计数来自本地文件校验，未覆盖目标平台实际导入和电气行为。

#### 原生 PLC 盒子、地址表与自动接线（v10 历史基线）

```bat
edz convert plc.edz --macros -o .scratch/plc.ads
edz convert plc.edz --plc-map addresses.json --wire-models pins.json -o .scratch/project.ads
edz validate .scratch/project.ads
node scripts/e2e/plc-verify.mjs .scratch/project.ads
node scripts/e2e/plc-link-verify.mjs
```

**原生盒子**　`ema_topology.rs` 用 S40x1201、ReferencePoint 和 S89x5 的 A1651/A1652 保存本地毫米边界。仅接受 R7 对应源 O17、边界与唯一已解码矩形一致、端点归属无歧义的盒子。每个盒子必须有本盒的 DCP 基准点。符合条件时以 SPECIAL/PLCC A 替换该矩形，保留左上角、宽高、原有标识字母和 In/Out 方向，成员的 `boxGraph` 指向盒子图元。其余矩形按原图输出，PLCCP 独自不能充当 DCP。未生成额外基准端子。扩展备注的 `plcFrames` 提供来源、图元、成员及原生状态。

**项目地址表**　打开网页的 2D 宏选项，转换后下载 PLC 地址表 JSON，填写 `address`，选择该文件再转换。命令行可用 `--plc-map`，映射器可传 `plcAddresses`。地址表及引脚模型各限 4 MiB，CLI 为任一选项自动开启宏。简化示例如下，地址仅供测试。

```json
[
  {"materialNo":"6ES7217-1AG40-0XB0","terminal":"X10.7","address":"%I0.0"},
  {"materialNo":"6ES7217-1AG40-0XB0","terminal":"X10.8","address":"%I0.1"}
]
```

- 按物料号及完整端子代号匹配，不跨物料或按排列顺序分配。允许 I/Q、E/A 和可选 % 前缀，位号范围为 0 到 7。数字量用位地址，模拟量用 B/W/D 地址。通用 IO 由项目指定方向。空白地址不分配，格式错误、表内同一物料的重复端子或重复地址会报错。未使用的行报告 `PLC_MAP_UNUSED`。此表面向物料宏，不区分项目中同一物料的多个实例。
- P20400 为源地址，P20405 为数据类型，P20407 为通道号。相同端子的不同视图须在方向、通道、数据类型和地址上一致。源与项目不一致时保留源记录并报告冲突，暂停该端子地址写入。其他端点仍保留。地址和来源写入窗口宏 `content.extra.plcPoints`，同时使用图元属性 4000 显示为功能文本。未验证目标平台专用 PLC 地址字段或地址报表联动。3003 针号与 3004 信号保留。关闭扩展备注仍可读取宏地址。
- 自动接线只处理多线图中的已编号 PLCCP（系统 ID 310）和 DCP（160）。目标 A、B、C、D 变体的实测模型需提供一个引脚，方向须与源槽位一致，偏移 [0,0]，ID 为正整数。路径及转向节点沿用 `planWires` 全图校验。无模型、占位端子、方向错误或路径不完整均不写入该图导线。跨图同名、相同地址与电位传递均不建立导线。使用实测引脚时可运行 `node scripts/e2e/ads-routes-verify.mjs --wire-models pins.json .scratch/project.ads` 核对实际导线和引脚。

**实测范围**　3 个 PLC 样本共 23 个窗口视图，187 个可见端点。12 个盒子中仅 SINAMICS 多线 A 有合格基准点，原生盒子绑定 37 个可见端点。64 个端点位置带通道号。S7-1200 和 SINAMICS 分别导出 36、20 个可填写地址的端子。样本没有绝对项目地址或 PLC 候选接线路径。两条项目示例地址仅用于回填测试。独立测试夹具 `scripts/e2e/fixtures/plc-link.ema` 含两个原生盒子、两个源地址和一条候选路径，使用模拟模型生成一条导线，八种负例均未接线。未在目标平台执行入库或电气核验。

#### PLC 原生地址与缺少 DCP 的盒子（v11）

**目标属性**　在已登录的 Eleace 设计页打开扩展侧栏，展开「PLC 原生地址与盒子」，点击「读取目标属性」。侧栏只请求一次 `/cad/api/attribute/list-attribute-info`，请求体为 `{}`。本地保留唯一匹配的可写属性定义。选择项目地址表后可直接转换，也可点击「导出属性 JSON」供网页的「目标属性字典」或 CLI 使用。网页需启用 2D 宏。没有源地址时，可先下载项目地址表，按工程实际值填写。

```bat
edz convert plc.edz --plc-attributes eleace-plc-attribute.json --plc-map addresses.json -o .scratch/project.ads
edz validate .scratch/project.ads
node scripts/e2e/plc-verify.mjs .scratch/project.ads
edz convert plc.edz --macros --keep-plc-symbols -o .scratch/original.ads
```

- `plcAttributes` 接受字典数组、成功响应的 `data` 数组或 PLCCP 变体数组。也会检查 `wireModels` 的 PLCCP（310，A–D）文本绑定。按设备或功能的明确属性名匹配 `code`，排除只读项、起始地址和已知的其他属性。显式字典无匹配、码值冲突或多个可选码时停止转换。CLI 与网页的字典文件上限各为 4 MiB。
- 按 v10 规则合并 P20400 与项目表，将地址写入端点的 `attributeRecord[code]`，并在 `content.extra.plcPoints` 记录 `nativeCode` 和来源。未指定字典且无匹配的模型绑定时保留功能文本 4000 和扩展数据，并提示缺少目标定义。没有地址时保持空白。报告按视图端点统计 `plcNativeAddresses` 和 `plcAddresses`。同一物理端子出现在多个视图时会计入多次。
- 每个满足 v10 几何条件的盒子优先使用已有 DCP。缺少时可改用一个本盒的 M 或 GND 公共端，其次是单线图中有插头代号的未编号网络插口。带 PLC 地址、通道、数据类型、候选或阻断路径的端点均排除。保留坐标、方向、代号、说明和物料功能行。该点的图元类型改成通用 DCP，原符号专用行为可能改变。原符号、对象、槽位与可用的原功能定义保存在 `content.extra.plcBasePoints`，转换报告给出 `EMA_PLC_BASE`。选择「保留原端点符号」、传入 `keepPlcSymbols: true` 或使用 `--keep-plc-symbols` 可保留原符号及缺少基准点的盒子轮廓。
- 三个真实样本共导出 23/33 个视图。可逐点核对的 12 个盒子全都写入 PLCC，其中 1 个沿用原 DCP，8 个复用公共端，3 个复用单线网络插口。187 个可见端点中有 152 个能唯一匹配功能行。另有 1 个隐藏端点。三个源包无项目绝对地址，交付样本保留空白。另用临时模拟字典和 56 个测试地址核对 76 次属性写入，其中 S7-1200 有 36 处，SINAMICS 有 40 处。`scripts/e2e/plc-link-verify.mjs` 以模拟字典和引脚核对 2 个源地址及 1 条导线。实际属性码、导入及专用符号行为仍需在目标平台确认。

## 6. 测试

```bat
pnpm test            REM = test:rust + test:mapper
pnpm test:rust       REM cargo test（引擎 16 + 集成 8 + XML 留存 2）
pnpm test:mapper     REM vitest run（392 用例 / 11 文件）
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
pnpm build:offline   REM build:web 后内嵌 JS → apps/web/dist/edz-offline.html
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
4. **refKey 规则**：`::` 拼接、trim、空段丢弃；资源末段必须 `Number()` 可化；材料 `mat::{materialNo||id}`，同源多变体在编号唯一时追加 `::variant::{编号}`。改规则必须同步 `refkeys.ts` + 测试。
5. **资产字节**：中间 JSON 里一律 base64 字符串（`b64.rs`），禁止 `number[]`（4x 膨胀曾写爆磁盘）。
6. **浏览器内存红线**：WASM 档 512 MB 不放宽；大文件走 native。新增内联资产必须走 `AssetStore::register`，不要直接 push 到 `pkg.assets`（绕过去重与预算）。
7. **资产去重是硬约束**：`by_content` 键为 `(len, fnv1a64)`，**命中后仍逐字节比对**才复用 id（防哈希碰撞误合并）；复用方在 `metadata.sharedBy` 追加归属。部件引用必须回填 `register` 返回的 **effective id**，否则产生悬空引用（集成测试有断言）。
8. **3D 走子预算**：`register(..., is3d=true)` 先过 `max_inline_mesh_bytes` 再过总预算。`.ema` 文件名含 `3d`（不区分大小写）→ `Macro3d`，否则 `Macro2d`；判错会套错单文件上限。
9. **跳过原因三态**：`Skip::{TooLarge, TotalBudget, MeshBudget}`，文案必须说清是哪一种 + 具体阈值 + 该调哪个参数。禁止写「A 或 B」式二义文案。
10. **功能映射优先级**：已核对的源模板规则 → FnKind 直表（非 Generic）→ 连接点代号语义 → 名称关键词 → 放弃。关键词表**顺序即优先级**，具体词（分励/欠电压/汇流排/手柄锁定）必须先于泛词（断路器/端子），否则被抢走。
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
- **B 绕道**：`functiondefcategory/group/id` 三元组 → ADS 功能定义 → 符号。目前仅按 §5 的规则识别单设备连接点，不推定对应的系统符号。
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
| 2D 几何拟合 | `packages/ads-mapper/src/geometry.ts`、`text-geometry.ts`、`content.ts`、`product-shapes.ts` |
| 功能树匹配规则 | `packages/ads-mapper/src/feature-map.ts` + `feature-map-data.ts`（脚本生成，勿手改） |
| 关键词优先级/新类别 | 生成脚本的 `KW` 表（**顺序即优先级**）→ 重跑 emit |
| IEC 引脚语义 | `packages/ads-mapper/src/pin-codes.ts` |
| 打包/校验 | `packages/ads-mapper/src/packager.ts` |
| Web UI 交互/渲染/待补 CSV | `apps/web/src/main.ts`、`apps/web/index.html` |
| 扩展侧栏/导入桥 | `apps/extension/entrypoints/sidepanel/main.ts`、`apps/extension/lib/ea-import.ts` |
| HTTP 路由 | `crates/edz-worker/src/main.rs` |
| ADS schema（权威，勿轻改） | `packages/ads-mapper/src/types/ads-schema.ts` |
