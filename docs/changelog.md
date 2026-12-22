# 变更日志

本文档记录 EDZ to ADS Converter 项目的所有重要变更。
（历史条目中的 `DEV.md` = 现 `development.md`；旧路径 `edz-worker/`、`ads-mapper/`、`web/` = 现 `crates/edz-worker/`、`packages/ads-mapper/`、`apps/web/`。）

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [EDZ Studio 0.3.4](https://github.com/dearxuecom/edz-man/releases/tag/v0.3.4)

- 修复 ABB.2CSA255908R9135 的空制造商引用。桌面和转换引擎均跳过无文件的厂商占位，导出 EDZ 保留原清单标记。已填写的文件名仍需实际匹配。

## EDZ Studio 0.3.3（未发布，改动随 0.3.4 发布）

- 兼容以零字节条目记录的目录，读取和导出时统一处理包内相对路径。清单缺少文件名时定位到具体部件和引用，完整部件仍可单独导出。
- 部件号列和详情区增加复制图标。复制其他行时保留预览和勾选。
- 原生窗口四边增加 1 个物理像素的边线，随屏幕缩放调整。

## [EDZ Studio 0.3.2](https://github.com/dearxuecom/edz-man/releases/tag/v0.3.2)

- 原生无边框窗口，部件号复制，按部件查看、搜索和复制 EMA 原始 XML。
- 恢复 EMA 内嵌图片、连续线型、矩形旋转和设备标识。已绘制的 SPECIAL/17 接点不再叠加第二个圆环。
- 修复物料找不到设备窗口宏的问题。ACS510 共 19 个变频器关联到 19 个窗口宏，合计 57 个多线视图，798 个功能行，1,596 个接点关联。两个控制盘没有原理图宏。CLI 默认导出宏。
- 同步 ADS 模型资源结构，兼容未包含模型集合的旧包。3D 模型仍限本地浏览。

## [EDZ Studio 0.3.1](https://github.com/dearxuecom/edz-man/releases/tag/v0.3.1)

- GitHub Actions 单独构建、打包和上传 Windows x64 与 macOS 通用桌面包。解压运行两端的桌面冒烟测试，核验五个 ZIP 后发布带 SHA-256 清单的下载。
- 修复 Mac 通用包的 `lipo -verify_arch` 参数顺序。0.3.0 标签的 Mac 打包失败，未发布下载。

## [EDZ Studio 0.3.0 源码](https://github.com/dearxuecom/edz-man/tree/v0.3.0)

- 桌面内置 CLI 本机服务，可把勾选的 EDZ 部件转换为 ADS 并传给 Chrome 扩展。导入弹窗由用户确认。保留手动导出和 EDZ 拆分、合并。
- 修正空闲连接心跳和旧会话应答。一次性 ADS 地址增加过期回收。扩展只读取当前服务的本地地址。
- 标签发布新增 Windows x64 和 macOS 通用桌面 ZIP，内含解压好的扩展。CLI 和单独的 Chrome 扩展继续独立分发。

### 此前的本地构建

### Added

- [EDZ Studio 0.2](../apps/desktop/README.md) 使用 egui 原生界面，移除 Wry、Tao 和 WebView2 依赖。新增 Windows 单文件和 macOS 应用打包。支持本地筛选、跨筛选勾选、产品图、EMA 矢量图和三维网格预览。逐个或合并导出 ADS / EDZ，可重读校验。CLI 的内嵌转换器作为 Rust 库复用。

- [EDZ → ADS 23 份复核](ads-90/reference-views/README.md) 为物料增加 77 个参考图变体，核对机箱和 26 个电源端子的原生字段。CLI 支持 `--supply-modes` 按插头指定 AC 或 DC。严格通过 475/497，仍有 22 份低于阈值。

- [EDZ → ADS 28 份复核](ads-90/pinless-review/README.md) 统一 77 个无端子图稿的窗口和符号放置点，保存 68 个引脚电位传递目标，核对 8 个电压源分类和 26 个待复核信号。严格通过数增至 474/497。仍有 23 份未达标、27 行模板待复核。同步修正 ACS510 规格回归测试，分别核验 95 个额定值和 82 个目录值。

- [EDZ → ADS 34 份复核](ads-90/strict-gaps/README.md) 识别 53 个源设备标识默认值，15 行双端连接采用原生角色，13 个可变连接点保留分组，9 个设备盒保留标识字母。6 对双制式电源及 14 个 PE/FE 冲突保留复核提示。严格通过 469/497，仍有 28 份未达标。

- [严格原生覆盖核验](ads-90/strict-native/README.md) 36 个附图关联进入主图资源的后续变体。77 个无端子视图转换为原生编组，含 5,137 个可编辑图元。严格通过数从 445 增至 463，编组不计入电气符号。

- [原生二维符号](ads-90/native-2d/README.md) 为 458 个视图新增 5,124 个系统符号，另有 77 个无端子视图关联独立矢量符号。122 个引用中 106 个指向系统符号，16 个用源范围重建虚线轮廓。497 份本地回归中有 480 份达到各适用组的 90% 门槛，严格口径为 445 份。

- [497 份 EDZ 分组核验](ads-90/coverage.md) 新增六组逐文件评分、字段清单和异常明细。补齐变体与自定义属性、附件标志、文档引用、附图关联、误标为 JPEG 的 127 张 PNG、透明 TIFF 和 16 种实测符号布局。466 份通过各适用组的 90% 门槛，31 份待核。原理图符号和原生图片关联另计。

- [第十六阶段及目录收尾](ads-90/phase16.md) 保留 35 个天线、13 组可变设备连接点与其余 15 条未匹配模板。299 条近似映射中有 287 条获得明确目标，12 条双用途端子保留核对标志。补齐 18 张大图和两份 RSPE 图纸的来源信息，优先采用明确的毫米制安装面积。

- [第十五阶段](ads-90/phase15.md) 为 133 个 Hirschmann 部件新增 297 条原生电源行。保留插头、端子号和信号原文。6 条双用途 `N/-` 带近似标记和核对提示。新增 `--require-power-points` 独立核验。

- [第十四阶段](ads-90/phase14.md) 新增 98 个电缆定义和 294 条芯线的原生 ADS 映射。保留全部颜色与原顺序，291 条芯线保留截面积，余下 3 条不造值。新增 `--require-cables` 核验实际保存的功能行。

- [第十三阶段](ads-90/phase13.md) 把 174 份 Hirschmann 部件的 1,712 条 `300/4/5` 模板写入原生 ADS 开关连接点。保留端口顺序、范围原文、说明和 101 个无编号插头。新增 `--require-switch-ports` 逐行校验，单列 19 条图形差异。

- [第十二阶段](ads-90/phase12.md) 将 135 个 Hirschmann 部件的 270 条插头定义、724 条普通插针和 264 条 PE 插针写入 ADS 原生功能行。保留 988 个代号与 16 条说明，空变体保持为空。新增 `--require-connectors` 核验实际保存的功能行。

- [第十一阶段](ads-90/phase11.md) 实测 474 份 Hirschmann 拆分包，按变体检查物料号、订单号、包内键、属性和模板顺序。单列未指定目标的附件位置。新增 `--check-earth` 交叉核对 13 个接地端子的源模板、多线图、总览图、端子位置和 ADS 行。

- [第十阶段](ads-90/phase10.md) 新增 `functionDetails`，按原始模板和多线 O17 对照 19 个功能类型及 14 个 PE/FE 冲突。关闭扩展时仍显示接地复核说明。新增对变体和组件数量样本的非空检查，单列厂家手册证据。

- [第九阶段](ads-90/phase9.md) 核对 23 份原始导出中的 70 个功能模板。37 行匹配可变 PLC 或断开延时功能定义，19 行使用符号加说明，14 行保留原始 PE 定义与 FE 信号并提示复核。独立检查脚本增加 `--check-functions`。

- [第八阶段](ads-90/phase8.md) 新增四个 Phoenix Contact 导出包和一个按原目录重新打包的 Murrelektronik 样本。分作用域保留用户属性、自由属性、唯一定义与语言条目，映射名称 2 和 3。按子件位置保留数量及目标变体。多变体和组件验证单列为对照组。对照 [OpenECraft 两个 crate](ads-90/openecraft.md) 修正带空格和多行的插头编号。
- [第七阶段](ads-90/phase7.md) 将 299 项变体属性写入规格文本，恢复 5 张原图并保留 6 条外部附件引用。独立核对图片字节、变体标签和附件位置。格式限制单列于 [ADS 演进建议](ads-90/ads-evolution.md)。

- [第六阶段](ads-90/phase6.md) 逐模板核对原始 XML 和解包后的 ADS，支持双端设备连接点、无编号插头及无主视图盒子功能行。19 个厂家包中 141 条未匹配模板和 125 个缺失槽位已找到对应字段，66 条近似映射仍标记复核。导入限制与建议见 [ADS 演进文档](ads-90/ads-evolution.md)。

### Fixed

- CLI 直接调用 QuickJS 解析和分段序列化 JSON，减少大型 EDZ 图纸逐字符转换的时间开销。保留原有资源预算和 UTF-8 内容。
- [第五阶段 EDZ → ADS](ads-90/phase5.md) 补回 217 个原理图变体，其中 142 个使用符号，75 个仅保留图形。修复较大 EMA 缺少定位信息、插头条空编号、单线边框和空文字导致的视图丢失。保留两个原先缺失的 B 面板，区分布局资源和变体数。
- ACS510 的 38 个 PE 端子按 XML 位置和多视图三相端子组关联到材料行，覆盖 A、B 变体共 76 处。保留两个 PE 原名，增加交换行号和错误引用校验。
- 将 ACS510 的系列和额定值写入 ADS 品牌系列与材料规格，保留原始单位。开启 2D 宏后，19 台变频器的 57 个视图使用原生 SPECIAL/DC 设备盒，1,596 个设备连接点按视图归属，798 条材料功能行不变。
- 区分 EDZ 实际文件数与附件引用次数，按清单选择唯一可用的原始产品照片。ACS510 实测 21 个材料的图片与源 JPEG 逐字节一致。
- 保留 XML 单位、清单角色、模板位置、无代号设备盒、结构化备注及 EMA 内部部件号、视图参考点和面板放置记录。解析报告区分设备盒和实际写入 ADS 的功能行。
- 修复 EMA 面板上下翻转、符号预览重复平移和虚线属性重复写入，统一产品图元与 SVG 预览的虚线单位。
- 保留多行文字和旋转方向。窗口宏按源图元核对完整性，避免将拆出的文字行误计为其他图元。

### Added

- [ADS 演进建议](ads-90/ads-evolution.md) 单独记录视图引用、功能行保留、无端子图框及兼容性验证方案。
- [第四阶段 EDZ → ADS 对照测试](ads-90/phase4.md) 覆盖 ABB、Pilz、西门子的 19 个导出包，另列 50 个对照包。新增批量转换、原始 XML 与图片核验脚本和逐文件结果，标出规格、功能、端子、视图、图片与附件关联的缺口。
- [EDZ → ADS 转换报告](ads-90/README.md)、[后续计划](ads-90/roadmap.md) 与 [Excel 核对表](ads-90/EDZ-ADS-90-scorecard.xlsx?raw=true) 聚焦单向部件库转换，按六类源数据分别统计正确映射、近似、仅备注留存和缺失。
- 支持从目标属性字典或 PLCCP 变体识别 PLC 地址属性。侧栏可读取和导出定义，网页和 CLI 可从本地 JSON 载入。报告分列地址数与原生属性数。
- 盒子缺少 DCP 时，可将本盒一个未接线的公共端或单线网络插口改为 DCP，并保留原符号与功能行记录。三个样本的 12 个盒子均导出 PLCC，11 个更改了端点符号。可用 `--keep-plc-symbols` 关闭此行为。

- PLC 盒子在源边框和本盒 DCP 基准点均可核对时输出原生 PLCC A，成员通过 boxGraph 绑定。保留匿名槽位和不具备原生条件的边框。
- 读取 P20400 地址、P20405 数据类型和 P20407 通道号，网页可导出并读取项目地址表，CLI 可用 `--plc-map`。缺少目标属性定义时，地址随窗口宏存入扩展数据和功能文本。
- 按目标端 PLCCP、DCP 引脚模型核对多线图候选路径，补充两个 PLC 盒子、两个源地址和一条导线的可重复测试。

- PLC 插头条支持上下两种方向，PLC 盒子保留源轮廓。按表示类型和变体恢复 PLCCP 端点、网络排针及隐藏插头两侧的断点，报告标明近似、隐藏和跳过的内容。
- 新增 `scripts/e2e/plc-verify.mjs` 核对打包后的符号、源槽位和功能行。3 个真实 EDZ 的 4 个物料共导出 23 个窗口视图、187 个可见端点，比上次多 16 个视图和 174 个端点。

- 独立 EMA 窗口宏支持命令行、网页、离线单文件及侧栏。保留来源、单端和双端设备点、纯图形、面板与可读的缩略图，不推断原厂物料数据。
- 新增 PLC 插头条和 DCPM 分列代号核对，报告标出 GND 与 PE 冲突。真实 EDZ 回归新增 8 个独立窗口视图和 33 个端点。
- 转换报告分开统计属性留存、模板解析与映射、多线图元、窗口视图及端点。新增 `scripts/e2e/ema-verify.mjs` 比较独立 EMA 的 WASM 与 CLI 结果。

- 扩展单盒子设备宏，支持 6EP3436 的多端 IEC 元件、无代号网络端口、占位记录和独立断点。网络端口使用功能近似并报告 `EMA_NETWORK_APPROX`。
- 按实测引脚方向选择 CO 转角，按传递对核对 TLRU 和 TOUR。共用段只写一条导线。网页高亮共用段、显示路径经过的图元和缺失的模型。`ads-routes-verify.mjs --wire-models` 可独立回读核对。

- 支持单盒子多线 A 变体内的 DCP2、DCP、IEC 常开和常闭触点。核对断点后折叠被阻止的内端，并在扩展备注中保留原槽位和断点。
- 网页与 `edz convert --wire-models` 支持读取本地 ADS 引脚模型。实验性导线默认关闭，仅处理整幅可核对的路径。增加符号、引脚、重复导线校验和回读测试。

- 按 EMA 转向规则追踪端点间的候选路径，保留段顺序和未成路径的原因。核对原始对象、端子槽位与材料行。新增 `ads-routes-verify.mjs` 回读检查。
- 网页版支持选择候选路径和阻断段，运行 `pnpm build:offline` 可生成内含 WASM 的单文件离线转换器。
- 在 ADS 校验中检测重复 SVG 属性，增加 `scripts/e2e/ads-svg-verify.py` 独立 XML 检查，并在 ACS510 回归中核对图形与文字。

- 解析多线、单线和总览的原始端子逻辑，按对象槽位关联电位传递，分别记录同轴候选段和断点阻止的路径。候选段仅供核对。
- 为独立窗口宏保留图元、原始端点、主视图与材料功能行的对应关系。重名 PE 保留各自方向，材料行无法唯一确定时省略行号。扩充 ACS510 端到端核验。

- 新增 SPECIAL 和 IEC_symbol 共 29 种端点布局，使用 OpenECraft 重新解析缺失引用。保留原对象、槽位和方向，分别报告已定位引用、未确定引用和无代号端点。
- 支持 DCPM 单盒子继电器的独立窗口宏和 A186 信号说明。为总线端口保留多线、单线与总览的对应关系，不从端口组推断导线。

- 为通过端子与图形核验的单盒子 EMA 生成独立窗口宏。保留材料功能行，报告单独统计未绑定的窗口宏。
- 支持 PLC 输入输出、电源、双端设备连接点及特殊触点。近似行记录序号，点号占位不生成端子。
- 保留 EMA 的 O17 信号、电位桥、传递状态和连接标记。修正多线 EMA 的纵轴重复翻转。新增 ACS510 本地端到端回归脚本。

- 识别 EPLAN 单设备连接点及 PE，保留原始顺序和重复代号。遇到此类行保留功能行并跳过合成宏。
- 增加型号与宏文件系列不一致的提醒，修正混合 EMA 的布局说明和报告中的符号资源计数。

- ZIP 和 7z 完整提取保留部件、变体及功能模板属性。默认写入 ADS 扩展备注 `edzImport.eplanSource`，转换报告区分源模板、解析模板和 ADS 功能行。

### Docs

- 新增 `docs/rust-architecture.md`：**Rust 层权威详设+架构**（11 节）——workspace 结构与依赖图、
  三出口一份解析、edz-worker 模块级设计（解析主流程五道闸门 / 中间模型 / 属性映射 / AssetStore
  去重+双预算 / limits 分档 / examples / HTTP）、WASM 导出面与两条坑、apps/cli 七模块详设
  （stdout JSON 契约与退出码 / QuickJS 分段序列化 / 零配对桥 / 审计隐私 / doctor D1-D13 / MCP / skills 薄壳）、
  安全模型（分层防护 + L1/L2/L3 确认 + vendor 只读与 i18n feature 证据链）、构建配置与磁盘策略、
  CI 发布流水、测试策略（23 用例 + 防假绿）、设计权衡备忘。
- 新增 `docs/rust-usage.md`：**Rust 层使用手册**——环境前置、构建命令矩阵、WASM/HTTP/CLI 三通道
  用法与示例、CLI 12 命令速查与典型工作流、examples 用法、测试规程（防假绿三步 + vendor 4 失败基线 +
  回归口径）、排障速查表（12 症状）、磁盘回收、环境变量速查。
- 注：`docs/architecture.md` 仍为 Stage 1 时代总览（无 CLI/桥/MCP），Rust 侧以 `rust-architecture.md` 为权威。

## [0.10.0] - 2026-12-11

### WASM 瘦身 91% + 双平台分发骨架 + macOS 适配修复

#### wasm 体积：16.87 MB → 1.45 MB（−91.4%），brotli 0.43 MB

用户质疑「后台小应用真的引用这些 i18n 吗」→ 实测证实翻译表是**纯死重**，五层证据链
（写在 `crates/edz-worker/Cargo.toml` 的依赖注释里）：

1. 我们的代码（`edz-worker` / `apps/cli` / `packages` / `apps`）grep `i18n` **零命中**；
2. 全仓无人调 `set_lang()` / `init()` / `install()` → `CURRENT` 恒 0 → `lang()` 恒 `Lang::En`；
3. `translate()` 的 En 分支 `Lang::En => en` 直接返回入参**不查表**（`translate.rs:268`）；
4. `table()` 是 `OnceLock` 懒初始化，只有 De/Fr/Es 分支才碰 → **永不初始化**；
5. 德语探针：`Leitungsschutzschalter` 等 9 词在 wasm 里全能 grep 到，但转换产物
   `.ads` **一个德语字都没有**。

| 档位 | wasm | brotli | 编译 | vendor i18n 测试（默认路径） |
|---|---|---|---|---|
| 原始（20 语言全编入） | 16.87 MB | — | — | 25 通过 / 4 失败 |
| `lazy`（排除 16 种 further） | 3.82 MB | 1.00 MB | 8m10s | 25 / 4 |
| `lazy` + `no-catalog` | **1.45 MB** | **0.43 MB** | **6m18s** | **25 / 4** |

剩余 1.45 MB 已见底：文本块仅 **5 KB（0.3%）**，其余全是真代码（png/jpeg、7z LZMA、
regex、serde、chrono）。

**产物零影响实证**：清空翻译表后重编（1.45 MB）跑真实 `ABB.2CSA255908R9135.edz`，
`ads-compare` 与含表版（3.82 MB）对比 = **IDENTICAL**（解压后仅 `exportedAt` 时间戳不同）。
CLI `cargo check` 通过（1m14s）、`cargo test -p edz-cli` 12/0。

**为何不采「把 `translate()` 改成直通函数」方案**（用户提议）：
- 体积**不保证**下降 —— 改函数体但 `include_str!` 还在，数据仍进产物，只有 LTO/DCE
  恰好杀掉才生效；本方案从源头切 `include_str`，实测与手工清空版 **bit 一致**。
- 会**永久**多挂 5 个 vendor 测试（实测 feature 关 `25/4`、feature 开 `20/9`；
  改函数体让 9 成为所有路径的常态）。
- 改现有行 → 每次 vendor 升级都冲突。本方案是 `#[cfg(feature)]` 纯新增块，
  原始 `macro_rules!` 体**逐字未动**，标 `DOWNSTREAM ADDITION`。

##### vendor 改动记录（铁律 6：改 vendor 副本须记 changelog diff）

改动**仅 2 文件、纯新增、默认不启用**，同步上游时保留 `DOWNSTREAM ADDITION` 标记块即可：

1. `crates/vendor/openecraft/crates/openecraft-i18n/Cargo.toml`
   — 新增 feature `no-catalog = []`（上游只有 `lazy`）。
2. `crates/vendor/openecraft/crates/openecraft-i18n/src/catalog.rs`
   — 新增 `#[cfg(feature = "no-catalog")]` 版 `required_files!`（展开为空串），
   并给原有宏加 `#[cfg(not(feature = "no-catalog"))]`。**原宏体逐字不变。**

启用处只有 `crates/edz-worker/Cargo.toml`：
`openecraft-i18n = { path = "…", features = ["lazy", "no-catalog"] }`。
⚠️ feature 全局合并 → `apps/cli` 经 `edz-worker` 依赖也带上，已验证 CLI 编译与单测无碍；
即使将来有人 `set_lang(De)`，空表 `get` 失败会 `unwrap_or(en)` 回落英文，**不 panic**。

**既存测试失败（非本轮引入）**：`cargo test -p openecraft-i18n` 有 4 个失败
（`scan::tests::members_map_to_areas`、`the_workspace_is_scanned`、
`translate::tests::all_texts_used_in_the_sources_are_in_the_catalog`、
`texts_are_in_the_file_of_their_area`），全部 panic 在 `scan.rs:48`
读 `crates/vendor/openecraft/Cargo.toml` → `NotFound`。**该根 manifest vendor 化时未带入**，
与本条 catalog 改动无关（同 268 行记录的 `changelog::…workspace` 一类问题）。
CI 只 `cargo build`、不跑 vendor 测试，故不阻塞发布。

#### 编译提速：vendor 六 crate 恢复并行（根 `Cargo.toml`）

CI 实测 `openecraft-edz` 仅 13 文件 / 192 KB 却独占 **418s（总 616s 的 68%）**，
期间 4 核机只用 1 核。根因：`[profile.release] codegen-units = 1` 把每个 crate 塞进
单个 LLVM 模块、关掉 crate 内并行；该 crate 依赖 image(png/jpeg) + sevenz-rust2 +
serde derive，泛型展开量大，opt-level=3 单线程优化就是分钟级。

给 vendor 六 crate **逐个指名** `[profile.release.package.openecraft-*] codegen-units = 16`
恢复并行；thin LTO（非 fat）本就支持多 codegen unit 且仍跨 unit 内联，体积损失极小。
⚠️ 必须逐个指名：vendor 经 path 依赖是 workspace 成员，`[profile.*.package."*"]` 对它们无效
（同磁盘止血那次的踩坑）。本仓 `edz-worker`（最终 wasm，体积敏感）/ `edz-cli` 保持 CGU=1。

#### CI：`wasm-opt --all-features`（连挂两轮的根因）

- run `48695639889`：`Bulk memory operations require bulk memory`（memory.copy / memory.fill）；
- run `48699235142`：加了 `--enable-bulk-memory` 后又报 `i32.trunc_sat_f64_u` /
  `i64.trunc_sat_f64_s` → nontrapping-float-to-int。

逐个加 `--enable-*` 是打地鼠。根因是根 `Cargo.toml` 的 `strip = "symbols"` 会移除
`target_features` 自定义段 → wasm-bindgen 探测不到产物启用了哪些 feature → 只能给
wasm-opt 传空集合（构建日志有明确 warning）。改 `--all-features` 一次放开全部，
跨 binaryen 版本/平台都稳（本机 binaryen 130 hash b80e3225 恰好都认、CI hash 24f8fc61 不认，
故曾表现为「本地能过 CI 挂」）。本地实测 17.7 MB 耗时 14.4s。

#### macOS 适配（commit 3b999d1）

- `apps/cli/src/bridge.rs`：`edz bridge stop` 在 macOS **静默失效** —— 原 `#[cfg(unix)]`
  读 `/proc/{pid}/cmdline`，macOS 无 `/proc` → 恒 false。改三路：linux 读 `/proc`；
  macos 用 `ps -p <pid> -o command=`；其余 unix 保守返回 false（宁可不杀不误杀）。
- `apps/cli/src/audit.rs`：审计/桥日志**路径分家** —— 新增 `data_local_dir()` 本地 shim，
  与 `dirs::data_local_dir()` 逐平台对齐（Windows `%LOCALAPPDATA%` / macOS
  `~/Library/Application Support` / 其他 unix `$XDG_DATA_HOME` 缺省 `~/.local/share`）。
  不用 `dirs` crate（它是 bridge feature 的可选依赖，瘦身档也要留痕）。
  验证：`cargo metadata` 合法、单测 12/0、`edz info` 路径未变、三平台分支经 rustc 强制类型检查。

#### 双平台分发骨架（commit 409a3ca）

- `.github/workflows/release.yml`：三 job —— `ext`（扩展 zip，跨平台共用）→ `cli`
  （windows + macos 矩阵，macOS 走 `lipo` 合 universal）→ `release`（仅 `v*` tag 建 draft）。
  触发 = push `v*` tag + `workflow_dispatch`（**推 main 不触发**）。Apple 签名/公证凭据放
  workflow 级 env，未配置则整段跳过。
- `scripts/package-release.mjs`：组平台包（exe + 扩展 zip + install 脚本 + README）。
  版本真源取 `apps/cli/Cargo.toml`；暂存 `.scratch/release-stage/` 打完即删；
  Linux 明确报错（GNU tar 不支持 `-a` 出 zip）。实跑验证 `edz-0.1.0-windows-x64.zip` 12.8 MB、
  条目根级无 `./` 前缀。
- `scripts/release/install.sh`（纯 ASCII）：清 quarantine → 装 `/usr/local/bin` 或
  `~/.local/bin` → `edz skills install`；刻意不重签（ad-hoc codesign 会顶掉有效签名）。
- `scripts/release/install.cmd`（纯 ASCII）：装 `%LOCALAPPDATA%\edz\bin` → 加用户 PATH →
  `edz skills install`。
- **分发形态定论**：技能**不走远程服务器也不走 npm**。`SKILL.md` 是发现用薄壳（3 KB），
  正文 `include_str!` 内嵌进 exe，`edz skills get core` 现吐 → 永远与 exe 同版本；
  上传服务器会断这条版本锁。分发单元 = 单个 zip。扩展 zip 跨平台共用（纯 WASM 无 native）。
- CI 两个坑：`pnpm/action-setup@v4` 不能同时给 `version:` 输入和仓里的 `packageManager`
  字段（报 Multiple versions）；step 的 `if` 读不到同一 step 自己 `env:` 块的值
  （签名凭据原放 step 级 → `if` 恒 false → 静默产出未签名包）。

## [0.9.0] - 2026-12-10

### Agent 桥接架构（apps/cli + apps/skills）：自然语言 → exe → 桥 → 扩展 → eleace 弹窗

设计契约 `docs/spec/agent-bridge-specification.md`。desktop agent（WorkBuddy 等）用自然语言驱动
单文件 `edz.exe` 完成 EDZ→ADS 转换，经本地 ws 桥让 Chrome 扩展在 eleace 开导入弹窗。**入库永远人工点确定。**

#### M1 — CLI 转换核心（apps/cli，Rust）
- `info/probe/extract/convert/validate`：复用 `crates/edz-worker` 引擎 + 内嵌 mapper IIFE（QuickJS）。
  mapper 与扩展/web **同源**（`scripts/build-mapper-iife.mjs` 从 `packages/ads-mapper/dist` 打包，sha256 校验）。
- **西门子 131MB ads 两次 OOM 根治**：QuickJS 整包 `JSON.stringify`（UTF-16 ~232MB）+ encode 副本 + 对象树超 2GB。
  改 **资源级分段序列化**（`approx_size` 估算 + 64KB 阈值：小值整体拷、大数组逐条/大对象逐键递归），
  FFI 次数 ≈ 资源总数（~800，非逐标量的 4 万次），峰值 JS 堆增量 = 最大单条 layout（~915KB）。
  gzip 移 Rust（flate2/zlib-rs，level 6 = pako 默认）；ads 树序列化后 `drop+run_gc` 再压缩；结果只回小元数据。
- **回归**：ABB convert 37s / validate 2s，西门子 convert 产物与 Node 基准**除 exportedAt 逐字段一致**（276 材料/235 布局/275 图片）。
  ⚠️ `validate <大.ads>` 把整包重新 parse 进 QuickJS 做深度 zod 遍历，debug 档分钟级（convert 内嵌 validateAds 才是快路径）。

#### M2 — 零配对桥（傻瓜式，用户裁决：不贴任何配对码）
- **删 6 位配对码 / 40 位 token / token 文件 / 侧栏贴码框**。身份靠**浏览器强制的 Origin 头**：
  extension 角色 Origin 必须 `chrome-extension://`（网页 JS 无法伪造）；cli 角色必须无 Origin；外加 protocol 匹配。
- serve 默认 47632，占用顺延候选段 47632-47641；发现文件 `%LOCALAPPDATA%\edz\bridge.json`（原子写 `{port,pid,protocol}`）。
- 扩展自动扫候选段握手即连；四态状态卡（disconnected/handshaking/connected/stale）**对齐 WorkBuddy 官方扩展 UI**
  （圆点 + 粗体状态 + 一句人话指引 + 刷新按钮）。
- **connect() 重入守卫**（本轮修复）：扫描异步期间再来 connect() 合并同一 promise，杜绝并发扫描互踢；
  kicked/onclose 只处理「仍是当前 socket」，防旧 socket 迟到回调把新会话打回 disconnected。
- **大载荷两处修复**（本轮）：① `ws_config()` 帧上限放宽到 256MiB（putPayload 整包 base64 单帧，默认 16MiB 拒大帧）；
  ② `serve_payload` 写完半关写侧（FIN）+ drain 到 EOF，修大响应体被 RST 截断（fetch terminated）。
  合成 24MB base64 往返测试 5/0（接受/200/字节一致/取后即焚 404）。
- 白名单 v1：`getStatus/importAds/readContext`；大载荷同端口 `GET /payload/<token>` 取后即焚。

#### M3 — skills + MCP
- `apps/skills/edz-eleace`：SKILL.md（硬规矩/人话→命令/错误处置表/先决条件链 P1-P6/安全模型）+ commands.md + workflows.md（端到端场景）。
- `edz mcp`：stdio MCP server，**11 个 tools**（info/**skills**/probe/convert/validate/doctor/bridge_status/bridge_serve/import/**audit**/read_context）。
  冒烟 10/0（initialize/安全提醒/tools 11/ping/未知 method -32601/未知 tool isError）。

#### skill 薄壳化（用户裁决：「走双轨，先动手把 skill 薄壳化」）
- **问题**：skill 文本与 exe 分头分发 → 改命令面忘同步 skill，agent 照旧文档发旧命令（版本漂移）。
- **解法**：正文内嵌进 exe，分发出去的 SKILL.md 只是**发现用薄壳**。参考 `references/agent-browser` 的 `skills get core` 模式。
  ```
  apps/skills/edz-eleace/**（唯一真源）
     │ scripts/build-skill-embed.mjs [--check]
     ├─→ apps/cli/embed/skills/*.md + skills.sha256（include_str!，`edz skills get` 现吐）
     └─→ apps/skills/dist/edz-eleace/SKILL.md（分发薄壳，`edz skills install` 装它）
  ```
- 新命令：`skills list` / `skills get <core|commands|workflows> [--full] [--raw]` / `skills install [--dir D] [--force]`。
  `--raw` 是 stdout JSON 契约的**唯一例外**（直出 markdown 给人读，与 doctor 缺省人读表格同一惯例）。
- `skills.rs` 只 `include_str!`，**不复制任何指令文本**（与 embed.rs 对 mapper 同一规矩）。归一化只做两件事：
  CRLF→LF（Windows git autocrlf 会误报漂移）、剥 frontmatter（宿主发现用，薄壳已抄一份）。
- **薄壳内联 §0 硬规矩**（入库人工/凭据零经手/写链前查先决/失败如实报/排障走 doctor）：宿主可能先动手再读文档，
  安全底线必须在发现阶段就在场。frontmatter 抄真源（触发词是宿主发现技能的唯一依据）。
- `install` 边界：只写一个文件；已存在且内容不同 → 需 `--force`；**绝不删除任何东西**（实测同目录用户文件不受影响）。
  不依赖仓库/网络，解压 exe 即可装；不用 dirs crate，瘦身档（`--no-default-features`）同样可用。
- `edz info` 增 `skills.bundle`（整包 sha256）+ `skillsSubcommands`；MCP `instructions` 引导先读 core。
- **维护规矩改写**：原「三处同步」→「两处手写 + 一步派生」（改真源 + 改 CLI + 改 spec → **跑同步脚本** → 重编 → 冒烟）。
  只改真源不跑脚本 = exe 吐旧正文；只重编不跑脚本 = 内嵌仍旧快照，**两步都要做**。
- 新增 `scripts/e2e/skills-smoke.mjs`（**24/0**，秒级，不需桥/浏览器）：exe 吐的正文与真源**逐字同源** ×3、
  `--full`/`--raw`、薄壳 frontmatter+硬规矩+不含完整命令面、install 幂等/拒覆盖/不删用户文件/`--force`、
  `info.bundle` 一致、MCP `edz_skills` 三态。单元测试 4/0（含中文 UTF-8 字符边界坑：按字节切前缀会 panic）。

#### 侧栏 .ads 直接导入（spec §3.4「不留死路」落地）
- **问题**：WASM 有 3072MB 硬顶，更大的 EDZ 浏览器转不了；用户拿 edz 转好的 .ads 却没有侧栏入口 → 死路。
- **实现**：拖放区/file input 同时收 `.edz/.ads`；`.ads` 只走 `unpackAds + validateAds`（**不经 WASM 转换**，无解包顶），
  校验通过显示材料/资源摘要 → 与转换链**共用** `openImportModal` 弹窗函数（原 importBtn handler 抽出）；
  坏包（非法 gzip/校验不过）如实报错并禁导。入库仍人工点确定。
- **超预算文案重写**（去黑话）：三条活路——调高上限再试（≤3GB）／对 AI 助手说「用 edz 把这个文件转成 ads」／
  .ads 拖回侧栏直导；不再出现 `pnpm dev:server`、bat、端口、仓库路径。
- 新增 `scripts/e2e/ads-import-e2e.mjs`：headless **10/0**（关键断言「未进 WASM 链」= convert 仍禁用 + 无进度条），
  headed **13/0**（真开弹窗、弹窗在 eleace DOM、**只点取消**后关闭）。

#### CLI 审计日志（spec §6.4 落地）
- **问题**：规格写了「CLI 记录每条 cmd/result/confirm」但从未实现——agent 汇报无留痕可对账，用户取消/入库确认事后无据可查。
- **实现**：`apps/cli/src/audit.rs` + `edz audit [--tail N]` + MCP `edz_audit`。
  `%LOCALAPPDATA%\edz\audit.log` JSONL，**1MB 滚动只留一代**（磁盘永不膨胀）。
  - cmd：main 统一出口（ok/fail/**emit**）登记 exit/error/白名单元数据后留痕；参数摘要路径只留文件名、内联 JSON 记 `<json>`。
  - result/confirm：serve 守护进程收扩展 `result`/`event` 帧时留痕（import.result/import.confirmed——事后事件只有 serve 看得到）。
  - **脱敏（硬）**：白名单小标量（深度 ≤3、≤24 项、字符串截断、字符安全），凭据键整棵子树剔除，**绝不写 ads 全文**。
  - best-effort 写失败不影响命令；`EDZ_AUDIT_DIR`/`EDZ_AUDIT_MAX_BYTES` 可重定向（e2e 隔离，不碰真日志）。
- 新增 `scripts/e2e/audit-smoke.mjs`（**20/0**）：留痕/失败留痕/元数据/无 ads 全文特征/无凭据键/滚动/跨代 tail/MCP。
  单元 8/0（含白名单大小写坑：META_KEYS 须全小写；数组不递归是防整包遍历的正确边界）。
  真机验证：import-confirm-e2e 6/0 后 `edz audit` 可见 `import.confirmed{ok:false,reason:cancelled}` 留痕。

#### doctor D11-D13：宿主可达性 + 磁盘余量（并修 D10 污染调用方 cwd）

排查「真 agent 端到端」为什么没验通时发现：doctor 只查桥/浏览器/页面，**查不到宿主 agent 能否真的调起 edz**。
补三项并修一个真 bug：

- **D10 修 bug**：原实现用 `current_dir()/.scratch` —— agent 从用户主目录调 `edz doctor` 会在那儿建目录，
  **直接污染 C 盘**（本轮 C 盘告急的同类问题）。改为 `%LOCALAPPDATA%\edz\work`（与审计日志同基址，
  `EDZ_WORK_DIR` 可重定向），**绝不在调用方 cwd 建目录**。
- **D11 宿主技能安装**：查 `~/.workbuddy/skills/edz-eleace/SKILL.md` 是否存在且与本 exe 内嵌薄壳**逐字同源**。
  未装 → `--fix` 可代装（只写一个文件，不删任何东西）；不同源 → 只指引 `skills install --force`，**不自动覆盖**。
  实测抓到「宿主技能根本没装」——这正是端到端没验通的根因。
- **D12 exe 可达性**：当前 exe 是否在 `PATH`。不在 → 报 exe 所在目录 + 指引；**绝不自动改用户环境变量**。
- **D13 磁盘余量**（补 spec D10 后半句「余量充足」）：Win32 `GetDiskFreeSpaceExW` / `df -Pk`，
  <512MB → ❌ 先清盘；<2GB → ⚠️ 提醒大文件转换前留空间。
- `--fix` 边界不变：**只修自有组件**（拉 serve、装技能薄壳），绝不碰浏览器/PATH/用户文件。
- 新增 `scripts/e2e/doctor-smoke.mjs`（**只读，不跑 `--fix`**：那会动用户 skills 目录与守护进程）**13/0**；
  单元 12/0、skills 24/0、mcp 10/0、audit 20/0 全绿。实机 `--fix` 双修（拉守护 pid 5364 + 装薄壳）已人工验过。

#### M4 — import.confirmed + readContext
- `readContext` 只读白名单（loginInfo/organizations/folderTree/recentProjects/symbolLibraries/pageTypes/materials，L1 免确认）。
- **F2 凭据泄露修复（真机发现的真 bug）**：`query-login-info` 响应 data 夹带 `token` 明文，只读白名单会把凭据顺桥送到 agent。
  新增 `stripCredentials` 递归剔除凭据键（token/authorization/accessToken/refreshToken/jwt/password/secret/sessionToken，大小写不敏感）。
- `import.confirmed` 观察：弹窗开成功后 alarms 周期 pollConfirm，服务端 create-material code 200 → 发事件；失败/取消如实上报。
  **两处真 bug 修复**：① Ant Design 两汉字按钮文案带空格（「确 定」「取 消」），原正则失配 → 匹配前 `replace(/\s+/g,'')`；
  ② 观察器只记 `clicked` 不记取消，点取消被当成「什么都没发生」永不上报 → 新增 `cancelled/cancelledAt` 标志 +
  pollConfirm `reason:'cancelled'` 分支（agent 收到即如实转告，绝不重发导入）。

#### 真机验收（playwright 独立 chromium，headed 人工登录一次）
- **全断言 11 pass / 0 fail**：零配对自动连、capabilities（aicmd bundle=index.745c08ca.js）、login.ok（org=1299）、designTab、
  import ok、modalFound、DOM 弹窗 1280x720、readContext 4 个符号库、loginInfo org 正确、**F2 凭据键 0 个**、非白名单命令被拒。
- **M4 取消路径 6 pass / 0 fail**：观察器 arm → 弹窗在 DOM → Playwright 真实点击「取 消」→ 1s 内弹窗消失 → 收到
  `import.confirmed{ok:false,reason:'cancelled',materialCount:1}`。**全程未点入库确定**（L3 硬规矩）。
- headless 零配对 7/0；24MB 大载荷往返 5/0；MCP 冒烟 10/0；ABB convert 37.076s + validate 2.011s；ABB/西门子双样本与 Node 基准 IDENTICAL。
- **测试脚本坑**：`bridge send` 返回是双层 data（`{ok,data:{type,id,ok,data:<扩展返回值>}}`），断言须走 `gs.data.data`；
  F2 断言不能用 `JSON.stringify().includes('"token"')` 子串匹配（业务字段 `tokenStatus` 会误报），须精确凭据键集合。

#### 桥守护进程化（用户裁决：黑窗口留着别关会坑新手）
- `edz bridge serve --daemon`：detached 无窗口后台守护（Windows `DETACHED_PROCESS|CREATE_NEW_PROCESS_GROUP|CREATE_NO_WINDOW`），
  父进程/控制台退出不影响；**幂等**（已在跑直接返回现有 pid）；等就绪 ≤5s 回报实际端口；
  日志 `%LOCALAPPDATA%\edz\serve.log`（>4MB 截半滚动）。
- `edz bridge stop`：先核实 pid 命令行确实是 edz bridge serve（CIM//proc，防 pid 复用误杀）再按 pid 终止 + 清发现文件。**绝不按映像名杀。**
- `scripts/bridge.bat` 改为拉守护即退（双击 → 显示状态 → 5s 后自动关窗，桥继续在后台跑）。
- doctor `--fix` 与 MCP `edz_bridge_serve` 统一走 daemon 路径。
- 实测：daemon 拉起/幂等/跨命令存活/24MB 载荷 5/0/零配对 headless 5/0/stop 后 bridge.down 全部通过。
- **状态卡文案去技术黑话（用户裁决：「双击 scripts\bridge.bat」对新手是天书）**：
  四态改「转换助手未启动/连接中…/转换助手已连接/连接不稳定」；断连指引改「对你的 AI 助手说『启动 edz 桥』即可」。
  禁止 bat/命令/端口/仓库路径出现在用户 UI；技术细节归 doctor。构建产物已验证无 bridge.bat 残留，headless 5/0。

#### doctor D1-D10 + 文档
- `edz doctor [--json] [--fix]`：D1 CLI/D2 serve/D3 浏览器/D4 扩展 ws/D5 扩展身份（Origin）/D6 登录/D7 design 页/D8 AICmd 能力/D9 QuickJS 冒烟/D10 工作目录可写。
  `--fix` 只修自有组件（拉起 serve/清自有临时文件）。**D10 探针写仓内 `.scratch/`，绝不落 C: 系统 temp**（用户硬规则）。
- **CDP 真相修正**（实测）：用户 Chrome 158 `/json/*` 全 404；ws 带 Origin→403、无 Origin→静默挂起，需重启加 `--remote-allow-origins=*`。
  真机验证改用 **playwright 独立 chromium**（headless 全新 profile / headed 持久 profile 复用登录态）。
  `developerPrivate.reload(extensionId)` 重载；`updateExtensionConfiguration` 只收 extensionId 不收 path。
- 新增 `apps/cli/AGENTS.md`、`apps/skills/AGENTS.md`；根 AGENTS.md 补 cli/skills 模块地图 + CDP 规则；`scripts/bridge.bat` 双击起桥。
- **真机 e2e 收编 `scripts/e2e/`**（原 `.scratch/` 一次性脚本，去硬编码路径改相对推导 + 公共 `lib/bridge-env.mjs`）：
  `bridge-e2e`（headless 5/0 / headed 全断言）、`bridge-login-e2e`（11/0）、`import-confirm-e2e`（6/0）、
  `bridge-payload-e2e`（5/0）、`mcp-smoke`（10/0）、`ads-compare`（逐字段比对）。收编后全部复跑通过。
- **回归口径修正**：`baselines/final-*.ads` 是 0.8.0 快照，0.9.0 宏链/功能映射改动后与现产产物已不逐字段一致；
  回归改为「CLI 产物 vs **同版本 Node 通道现产** ads」比对（ABB/西门子均 IDENTICAL），旧基准不再作判据。

#### 磁盘止血（用户三次追问「什么在吃磁盘 / 为什么又不回收」）
- **真凶不是用户文件，是 Rust 编译缓存的重复副本**：cargo 按「**feature 组合 × 产物类型**」给每个 crate 各存一份
  `target/debug/build/<crate>/<hash>/`，**旧组合永不自动回收**。切一次 `--no-default-features`、跑一次 `cargo test` 就多一份。
  实测 `openecraft-core` 攒 4 份 = 4.3GB（单份 debug rlib **1.4GB**）、`edz-cli` 7 份 = 1.8GB、整仓 `target` **11GB**；
  外加 `crates/edz-worker/target` 3.0GB 是早期独立编译的**第二套死缓存**（根 workspace 早已共享 target）。
- **止血配置**（根 `Cargo.toml`）：vendor 六 crate **逐个指名** `[profile.dev.package.openecraft-*] debug = false`。
  ⚠️ 不能用 `[profile.dev.package."*"]` —— vendor 经 path 依赖**已是 workspace 成员**，`"*"` 只覆盖非成员外部依赖，
  实测体积不降（第一版踩坑）。生效后同 crate rlib **1.16GB → 448MB（−61%）**。本仓 edz-worker/edz-cli 保留完整调试信息。
- **回收脚本** `scripts/clean-build-cache.mjs [--dry-run] [--keep N] [--all-targets]`：按 crate×产物类型分组
  （读 `fingerprint/` 判类型 + `invoked.timestamp` 判新旧），**每种类型留最新 N 份** → 不触发全量重编。
- **回收站铁律顺序修正**：本机 `rm` 被 safe-delete shim 静默转进回收站，**exit 0 ≠ 磁盘释放**。
  本轮四次踩坑（649MB / 2.65GB / 9.3GB / 2.8GB 躺在站里），根因是「删完接着跑长构建，几十分钟后才审计」。
  改为 **删 → 立刻审计 `$I` → `Clear-RecycleBin` → `du`/`df` 复核**，四步走完再做别的事；未复核不得声称已释放。
  写进根 AGENTS.md 铁律 3/4 + apps/cli/AGENTS.md 2b + scripts/AGENTS.md。
- **净效果**：`target` 11GB → 2.8GB，D 盘余量 4.4GB → **15GB**，回收站 **0 条 / 129 B**（每轮均审计确认 0 条外来）。
- 环境坑记录：Bash 里多行 `node -e` 的 `catch{}` 被改写报 SyntaxError → 探针写进 `.scratch/*.mjs` 执行；
  `Clear-RecycleBin` 偶报「系统找不到指定的文件」但实际已清（以 du 复核为准）；回收站条目正被系统清理时读取有竞态，重扫即准。

## [0.8.0] - 2026-12-09

### Monorepo 收敛 + Chrome 扩展导入打通

- **单仓收敛**：EDZ 全部资产收进 `opc/edz-man/cursor-ws`（server / CLI / web / extension 四模块）。
  布局：`crates/{edz-worker,vendor,samples}` + `packages/ads-mapper` + `apps/{web,extension}` + `scripts/` + `docs/`。
- **扩展迁入** `apps/extension/`（原 eleace-MCP/edz-man/ext）：vendor 复制 / NTFS junction / pako-shim 手补丁全部废除，
  改 pnpm `workspace:*` 真依赖 + `scripts/sync-wasm.mjs`（sha256 校验）同步 WASM。
- **eleace 导入端到端验证通过**：`AICmd.run('importAds', adsJson)` → 导入弹窗渲染（ABB 19MB → 4.8s errors=0）。
  修复：visible 标签优先（visibilityState）、WASM init 对象参数（弃用警告清零）。入库确认仍由用户人工点。
- **构建坑修复**：extension 显式锁 `vite ^8.4.2`（vite 5.x 下 wxt download 插件 filter 失效 → `fetch failed`）。
- **文档合并**：三处文档统一进 `docs/`；gen-1 旧文档移入 `docs/spec/*-legacy.md`（API 已删，git 历史保留）。
- **e2e/冒烟脚本收编** `scripts/e2e/`（ads-e2e / wasm-e2e / ui-smoke / server-verify + baselines 回归基准）。
- 死代码（gen-1 src/public）删除，git 历史保留（commit 60aa033 快照）。

## [0.7.1] - 2026-12-08

### 修正虚假完成度：EDZ `symbol` 属性的号 **不是** ADS 号（#44 / #45）

上一版把「符号号→名解析 已就绪 33 测」记成可用能力。核对指南第 99 行
「模板上的符号属性。兼容格式 `库;符号号;变量号` 会到符号库里把符号号换成符号名」
时做原始 XML 取证，**证伪**了这条链的可用性。

#### 实测反证（两条硬证据）

**1. EDZ 真实属性是四段，不是三段。** `partxml` example dump 原始 `functiontemplate`：

| 样本 | `symbol` 属性 | connectionDesignation | category/group/id | 语义 | 出现 |
|---|---|---|---|---|---|
| SIE | `IEC_symbol;1;1;0` | `13` `14` | 201/1/2 | 常开辅助 → ADS **S** | 9 |
| SIE | `IEC_symbol;1;2;0` | `21` `22` | 202/1/2 | 常闭辅助 → ADS **O** | 9 |
| ABB | `IEC_symbol;1;1139;0` | `1/2 2/1 N N.` | 504/1/1 | 断路器 | 1 |

即 `库;?;号;变量`。**第二段（样本恒为 `1`）含义未确证**，原样保留不猜。

**2. 第三段当 ADS number 查，全查不到。**

```
IEC;1 → NONE    IEC;2 → NONE    IEC;1139 → NONE
ADS 实际号：S=IEC;181(id396)  O=IEC;202(id419)
           FA1=IEC;287(id510) FA2=IEC;291(id514)
ADS IEC number 值域 32..811（725 条，28 处间隙）⇒ 平台自增序号
```

**3. SPECIAL 库同号语义逐项冲突**（vendor `ema.rs` 逐字行为 × ADS 表交叉确证）：

| 号 | EPLAN | ADS number |
|---|---|---|
| 13 | PLC 连接点 | DCP2 设备连接点2 (id161) |
| 22 | 双端触点 dual | SH 屏蔽电缆定义 (id185) |
| 5 | 屏蔽连接点 | CRST 4个连接点 (id1547) |
| 4 | 电缆定义线 | TLRU/TS |
| 2 | 结构盒 | BP/COST |
| 45 | 连接定义点 | ACBP (id1991) |
| 8 | 中断点 | TLRO |
| 12 | 2D 部件放置 | DCP (id160) |

若误把 EPLAN 号当 ADS 号，`SPECIAL;13` 会从「PLC 连接点」变成「设备连接点2」——
**错得无声**，这正是要显式拒绝的理由。

#### Rust 侧补读并透传（#44）

`openecraft-parts/src/eplan.rs function_template()` 原先**完全不读** `symbol` 属性，
`FunctionTemplate` 只有 `kind`/`pins`/`description` ⇒ 指南那条链在源头就断了。

- `part.rs`：`FunctionTemplate` 增 `symbol: String`（`#[serde(default)]`，旧数据兼容；
  全仓仅此一处全字段构造，爆炸半径已核）
- `eplan.rs`：`attr(el, "symbol")` trim 后原值存入，**不做任何解码/改号**
- `edz-worker/src/extractor.rs`：非空时写 `properties.symbol`（不给无此属性的行凭空加字段）
- 新增 Rust 测试 `function_template_symbol_attribute_is_preserved_verbatim`：
  四段不得被压成三段、trim、缺省为空、`new()` 默认空、pins/kind 读取不受影响

#### TS 侧边界纠正（#45）

- `symbol-number.ts` 头注释重写为「**ADS 平台**序号」，附上三条实测反证与三方案权衡
- `resolveSymbolRef` 遇 4 段返回**专用错误码** `SYMBOL_REF_EDZ_FOUR_SEGMENT`
  （先于通用格式检查，给可区分原因而非笼统 MALFORMED）
- 新增 `parseEdzSymbolAttr()`：只拆四段结构 + 留证，
  **刻意不含** `symbolId`/`symbolName`/`featureId`（无权威映射，不编造）
- `mapper.ts` 新增 `edzSymbolAttrNotes()`：原值去重后经 `SYMBOL_ATTR_UNRESOLVED`
  进 **converter report + `otherAttributes.edzImport` 两处**（用户裁决 2）；
  不产宏时也记，避免只在有宏时留证

#### 三方案权衡（补齐这条链，尚无权威数据源）

| 方案 | 做法 | 代价 |
|---|---|---|
| **A 治本** | EPLAN 项目导出 PXF `O20` 的 `A242` 号 / `A241` 名 → 建权威映射 | **需用户提供 EPLAN 项目导出** |
| **B 绕道** | `functiondefcategory/group/id` 三元组 → ADS 功能定义 → 符号 | 缺表：`feature-map-data.ts` 只有 `KEYWORD_TARGETS`/`KIND_TARGETS`，无三元组索引 |
| **C 保守（现状）** | 功能定义 + 极数推断，原值留证 | 厂商指定的符号意图未被采纳，但**不会错** |

当前采用 C，并把 A/B 的前置条件写进 DEV.md 与任务卡，等用户裁决。

#### 验收

- vitest **303/303**（9 文件）：`symbol-number` 33→44、`macro` 84→90，新增 17 项
- `tsc --noEmit` 干净
- 关键回归断言：**带/不带 symbol 属性，宏内 symbolInfo 完全一致** ⇒ 新字段不带偏符号选择
- `openecraft-parts` **263 passed / 1 failed**，唯一失败是预存在的
  `changelog::…workspace` 测试（读 `vendor/CHANGELOG.md`，vendor 化时未带入该文件）

#### 环境事故与处置（诚实记录）

`openecraft-core` 编译两次 `STATUS_ACCESS_VIOLATION`，真因是
`rustc-LLVM ERROR: IO failure on output stream: no space on device` —— **磁盘满**，非代码缺陷。
D 盘 98%、C 盘 96%。处置：清自建增量编译缓存回收 **3.6G**（10G→6.4G）、
`cargo clean -p openecraft-core` 回收 **2.4G**，改 `CARGO_INCREMENTAL=0`
+ `debug=0` + `TMPDIR` 指向工作区（避免 rustc 临时文件落 C:）重跑。

## [0.7.0] - 2026-12-08

### ADS 标准对齐：表达类型纠错 + SPECIAL 改名 + 符号号解析 + 7 符号 pin 数在线补齐

#### 关键取证纠正：表达类型三套编号，EPLAN 与 ADS 的 2/4 **恰好对调**

| 语义 | EPLAN `MacroFuncType` | ADS 符号码 | ADS 宏级字符串 |
|---|---|---|---|
| 多线 | 1 | 1 | `Multi-line` |
| 单线 | **2** | **4** | `Single-line` |
| 总览 | **4** | **2** | `Overview` |
| 安装板布局(2D 面板) | 6 | 10 | `D2_layout` |
| 3D 安装布局 | 10 | — | — |

两个独立官方来源交叉确证：EPLAN API 属性 #23007 `MACROBOX_REPRESENTATION_TYPE`
逐字定义，与 ADS 字典接口 `list-symbol-representation-type-brief` 快照。
`types/intermediate.ts` 早期把 4 注释成「单线总览」是错的，已纠正。
平台 bundle 里另有一张**错的显示名表**（`mHe` 把 2 标成「单线」），
但写数据的路径直取系统码不经该表 ⇒ 它只是 UI 显示映射，不是数据契约。

#### 新增模块（`ads-mapper/src/`）

| 文件 | 职责 | 测试 |
|---|---|---|
| `representation.ts` | EPLAN ft ↔ ADS 符号码 ↔ 宏级字符串三方换算；ft10(3D)/未知返回 `null` 不回落 | 22 |
| `symbol-rename.ts` | SPECIAL 库改名（DCPNG→DCP、PLCCPOV→PLCCP）+ PLC 族变量压缩(E–H→A–D) + DCP2 近邻断开→DCP | 30 |
| `symbol-number.ts` + `symbol-number-data.ts` | `库;号[;变量]` → symbolId 解析（762 条实测），5 组歧义键强制消歧 | 33 |

**避免两处真实误伤**（实测取证）：
- ERDE 在 ADS 有 **A–H 全八个**变体 ⇒ 变量压缩只对 PLC 连接点族 + DCP/DCP2 生效，不可全局化。
- `库;号` 复合键**不唯一**：`IEC_SYS_Symbol;50` 同时是 X2_ST(229) 与 LPE(2808)，
  `SPECIAL;1..4` 各撞 2 个 ⇒ 静默取第一个会把 PCP 当 SLST。故歧义必须消歧，
  hint 不匹配仍报 `SYMBOL_NUMBER_AMBIGUOUS`，绝不回落。
- DCP2 **在 ADS 存在**（id161）⇒ 只能条件改名（近邻 ≤20mm 同侧有断开符号），不可无条件改。

#### 7 个符号 pin 数在线补齐（原 0.6.0 已知缺口，现已关闭）

平台 `cad/api/symbol/list-variant-content` 实测，**7/7 命中**，8 个变体逐一核对 pin 数一致：

| 符号 | symbolId | 系统 pin 数 | offset | 极间距 |
|---|---|---|---|---|
| FA1 | 510 | 2 | [-36.815,-20] | — |
| FA2 | 514 | 4 | [-36.815,-20] | 80mm |
| FA3 | 522 | 6 | [-36.815,-20] | 40mm |
| FA4 | 520 | 8 | [-36.815,-20] | 40mm |
| KUB | 659 | 2 | [-20,-20] | — |
| KUN | 660 | 2 | [-20,-20] | — |
| PHSDL | 191 | **0**（无连接点） | [0,0] | — |

`PHSDL: 0` 记 0 而非省略：省略会走 `verified == null` 分支，把「已确认无引脚」
误报成「未取到」。判定用 `== null` 而非真值判断，故 0 不被当缺测。

#### 实测收益（西门子 276 部件 / ABB 1 部件）

- `MACRO_PINS_SYSTEM_DEFAULT` **220 → 0**（西门子）、**1 → 0**（ABB）
- `LOSS_PIN` **220 → 73**（西门子）、**1 → 0**（ABB）
- **147 行**（FA1×37 / FA2×37 / FA3×37 / FA4×36）+ ABB 1 行真正写上 `param.pins`
- 新增 `MACRO_PINS_COUNT_MISMATCH` **73**：FA1 EDZ=4(含 N/N.) vs 系统 2 ×37、
  FA3 EDZ=8 vs 系统 6 ×36 —— 数量不等**不覆盖不截断**，原值进报告 + 扩展备注
- PHSDL 27 处 / KUB 3 / KUN 6：EDZ 本身无代号，正确保持系统默认且**不再误报未取到**

#### 零回归证据（最强形式）

改前/改后 `.ads` 解包比对，归一化 `exportedAt` 与随 pins 合法变化的扩展备注后：
- 非 macros 部分 **131,201,552 字符逐字节全等**（西门子）、667,568 全等（ABB）
- 273 个宏：126 未变 + **147 仅 `param.pins` 变化**，**其它字段差异 0**
- `validateAds` 仍 **0 error 0 warning**；材料 276 / 宏 273 / 布局 235 / 主图 275 不变

#### 验收

- `cd ads-mapper && npx vitest run` → **286/286**（9 文件），tests 454ms
- `npx tsc --noEmit` 干净；`npm run build` 成功
- 差异定位脚本 `.scratch/diff-ads-36.mjs` 退出码 0（双样本）

#### 仍未解决（诚实列出）

- 双样本 ft 分布实测 **零 ft1/2/4**（全 ft6 面板 + ft10 3D）⇒ 厂商原理图宏驱动
  （真坐标真引脚、盒子宽高取连接点包围矩形、功能模板优先、施耐德 ERDE 对齐）
  **需含原理图宏的 EDZ 样本**才能验证，纯规则部分已就绪但未接线。
- 指南「DCPNG→DCP 按变量方向挪基准点」的挪动量未给 ⇒ 只产改名与方向，不编造偏移。

## [0.6.0] - 2026-12-08

### Phase 2b：2D 宏资源落地 + 转换报告 + 名称覆盖（西门子 273/276、ABB 1/1 实测）

#### 新增模块（`ads-mapper/src/`）

| 文件 | 职责 |
|---|---|
| `macro-map.ts` | 极数细化（双记法）+ 符号选择（白名单 23 条 + 最短名兜底）+ pin 策略 + 逐部件闸门 |
| `macro-content.ts` | 宏 `content` 构造：symbol 只写 `symbolInfo` + `position`(mm)，**不写 offset**，`defs` 留空由平台重建 |
| `name-override.ts` | 名称覆盖厂商功能模板（西门子 5ST3 系列），三条保守触发条件 |
| `report.ts` | 转换报告（facts / losses / notes 分离）+ ADS 扩展备注 `otherAttributes.edzImport` |

`macro-map-data.ts`（203 宏功能目标 / 740 符号引用）由脚本生成，与 `feature-map-data.ts` 分离：
无宏路径 `qHe` 按名全树查找、重名即 throw；宏路径功能定义取自 `featureInfo[4]`，可用重名叶节点
（断路器四个极数节点正是靠这点才能表达）。

#### 关键取证纠正

- **`rHe` 先于 `cHe`** ⇒ 宏内基元可直接写 **EA 精简 svg（mm）**，无需产品形态。
- `nHe` 的 `oX` 分支（无 svg 有 transform）**原样透传不缩放** ⇒ 那条路必须写 px，写 mm 会静默缩小 5 倍。
- **系统 `offset` 不是包围盒中心**（实测 O 的 bbox 中心 [5,20] 而 offset [0,-20]）⇒ 省略 offset 交给 `EHe`。
- `fHe` 的 `param.pins` **逐位覆盖**且超长静默丢弃 ⇒ 默认只对已实测 pin 数的 5 个符号（K/S/O=2、QL3/Q1=6）
  且数量相等时覆盖；其余用系统默认代号，EDZ 原值存扩展备注。
- `dynamicText` 必须写 **EA 码 22001/22002/22003**（`$de` 白名单），平台码会被丢弃。
- 宏变体表达类型**允许异构**（`cvt` 只用首变体定宏 rep）⇒ packager 单开 `checkMacros`。

#### 改动

- `mapper.ts`：`MapOptions` 新增 `emitMacros` / `macroSymbolPolicy` / `macroPinPolicy` /
  `nameOverride` / `emitExtensionRemark`；产 `macros` + `folderTrees.macro` + 材料 `macroRefKey`；
  新增 `getReport()`；`buildMaterial` 复用已算功能行避免重复诊断。
- `packager.ts`：新增 `checkMacros`（symbolInfo 完整性 / position 可数值化 / 盒子无 DCP 报错 /
  基元 svg-or-transform / dynamicText 码白名单 / 无 Multi-line 告警）。
- `geometry.ts`：新增 `MIN_LINE_MM = 0.1`，`line` 分支剔除退化线（平台 `l9=0.5px / Fx=5`）。
  实测西门子 95265 条线中 74 条零长、10257 条短线被剔除。
- `index.ts`：导出 4 新模块；`ConvertResult` 新增 `report`。
- `web/`：三个映射开关（产宏 / 名称覆盖 / 扩展备注，默认全开）+「转换报告」区块 +
  `下载转换报告 JSON` 按钮。

#### ⚠️ ADS 侧已知损失（12 项，走宏必然发生）

`QHe` 用 `Kk(macroVariants)` 完全覆盖 `features`，`Kk` 只输出 18 字段 ⇒
`isMainFunction` / `featureDesc` / `featureSafety` / `intrinsicallySafety` /
`terminalLevel` / `channelCode` / `cableColor` / `cabDiameter` / `cabUnit` / `plugLocationAuto` 丢失；
`shieldedFrom` / `potentialType` **ADS 无映射，两条路径都丢**。

应对：原值写进 `otherAttributes.edzImport`（顶层自定义键，已确证全链存活）+ 转换报告。

另发现：`yvt` 按**数字** `featureId`/`symbolId` 过滤 `resources.features` 与 `resources.symbols`，
而 schema 明令不写这些 id ⇒ 这两类自定义资源整体不导入。当前保留产出并记报告。

#### 验收

- `cd ads-mapper && npx vitest run` → **109/109**（37 Phase 1 + 72 新增），tests 184ms
- 西门子 **273/276 宏**（3 个「系统附件」回落）、ABB **1/1**，`validateAds` **0 error 0 warning**
- 名称覆盖命中 **6 部件 / 21 处**；扩展备注覆盖 **276/276** 材料
- UI 全链冒烟（`.scratch/ui-smoke-macro.mjs`）**0 失败**，含关闭开关回退 Phase 1 的对照

#### 已知缺口

FA1/FA2/FA3/FA4/KUN/KUB/PHSDL 的系统 pin 数与 offset **离线未取到**（在线 CDP 通道超时）。
这些符号一律用系统默认代号（西门子 220 行属此情形），EDZ 原值存扩展备注。

> **已在 0.7.0 关闭**：用户登录后在线抓取成功，7/7 补齐，147 行真正覆盖 pins。

## [0.5.0] - 2026-12-07

### 大归档不再丢资产 + 功能行全覆盖（西门子 276 部件实测）

#### 资产内容去重（P0）

`edz-worker/src/extractor.rs` 新增 `AssetStore`：

- 一级键 `(len, fnv1a64(bytes))`，**命中后逐字节比对**才复用 id —— 防哈希碰撞误合并。
- 复用方在既有资产 `metadata.sharedBy` 追加归属；部件引用回填 `register()` 返回的 effective id。
- 新增 `ASSET_DEDUP` Info 诊断（命中次数 + 省下字节）。

西门子样本效果：资产 **1255 → 55**，内联 **256 MB → 20.74 MB**，空数据资产 **856 → 0**，
去重命中 1200 次省下 **1,076,142,068 B**，`ASSET_SKIPPED / MESH_SKIPPED / INLINE_BUDGET` 全部归零，悬空引用 0。

#### 3D 独立子预算（P1）

`limits.rs` 新增 `max_inline_mesh_bytes`（wasm 24 MB / native 128 MB / meta 1）。
3D 先过子预算再过总预算，避免 3D 宏把 ADS 真正需要的主图/布局挤掉。

同时修 `.ema` 分类：文件名含 `3d`（不区分大小写）→ `Macro3d`，否则 `Macro2d`。
此前 ABB 的 162 MB `_3D.ema` 被误判 macro2d，套了 8 MB 上限。

#### 跳过原因三态化

`Skip::{TooLarge, TotalBudget, MeshBudget}` 取代旧的「单文件上限 **或** 总预算耗尽」二义文案。
每条跳过诊断带具体阈值、当前用量、该调哪个参数。

#### 功能映射扩表（P2）

- `feature-map` 关键词表重排：**顺序即优先级**，具体词（分励/欠电压/汇流排/手柄锁定）先于泛词（断路器/端子）。
  修两条漏判：①「欠电压脱扣器」不含子串「欠压」；②「手柄锁定装置，适用于各种小型断路器」被 breaker 抢走。
- `mapper.ts` 新增 `synthesizeByKeyword()`：无功能模板声明但名称可判类别时，只写 `featureDefinition`，
  **不造连接点代号**（`linkPointIndex: null`，EDZ 无该数据）；近似匹配记 `FEATURE_APPROX`。
- kinds 56 / keywords 16。

功能行覆盖 **235/276 → 276/276**，功能行 250 → 291。41 个附件全部补上。

#### 诊断降噪（P3）

`GENERIC_FUNCTION` / `NO_FUNCTIONS` 由 Warning 降为 **Info**，文案改为说明「交由映射层推断」，
不再把「引擎未定类」误报成缺陷。逐条核对 47 个 `NO_FUNCTIONS` 部件的合成行全部在 .ads 内（ok=47 miss=0）。

#### UI（P4+P5）

- 摘要改按**产物真实覆盖**统计（读 `otherAttributes.features`），不再用引擎 Generic 数。
- 新增「待补数据（EDZ 源缺失，非转换缺陷）」区块 + CSV 导出（带 BOM）。西门子：缺尺寸 8 / 无主图 1。
- 诊断按 `(severity, code)` 折叠分组，显示 `×N` + 前 3 条，其余进 `<details>`（上限 300）。
- **修诊断成对重复**：mapper 透传引擎诊断时曾加 `ENGINE_` 前缀，导致同一条消息逃过
  `(severity, code, message)` 去重，在 UI 里出现两遍（`GENERIC_FUNCTION` + `ENGINE_GENERIC_FUNCTION`）。
  现保留原 code，来源放 `context.source='engine'`。西门子诊断组 **15 → 12**，ABB **9 → 6**。
  `.ads` 字节不受影响（diagnostics 不入包）。
- 计数 `×N` 移入 `<strong>` 内：此前整块 textContent 会把 `×1` 与紧邻消息的 `238 条…`
  粘连成 `×1238`，自动化断言与读屏都会误读。

#### 取证工具

新增 `edz-worker/examples/partxml.rs`：绕开引擎直读归档原始 EPLAN partxml，
输出每个 variant 的功能模板归属（`VARIANT / PARENT(shared) / NONE`）。
用于判定「功能行不对」是引擎丢数据还是厂商源数据本身如此。

**取证结论**：西门子 `variant_own=229 shared_parent=0 no_tpl=47`；
`5ST3 011/012/014/015`（名 2NO / 2NC）源文件里都自带 `13 14 + 21 22` 两组模板 —— 厂商数据自相矛盾，非引擎 bug。

#### 测试

- **修集成测试假绿**：原 `samples_dir()` 只认 draft 布局（`../../samples`），在 cursor-ws 下指向不存在的
  `edz-man/samples`，导致 8 个用例全部静默跳过、0.00s「全过」。现改为 5 候选路径查找
  （`EDZ_SAMPLES_DIR` 环境变量 → draft 布局 → 同级 samples → edz-man 根 → 跨仓镜像），
  并打印 `SAMPLES DIR` / `SAMPLE MISSING`。修复后真实耗时 ~30 s。
- Rust：3 单测 + **8** 集成（新增 `siemens_assets_deduped_and_no_skips`、`skip_reason_is_unambiguous`）
- mapper：**37** 用例（新增按名合成/关键词优先级/别名命中）
- UI 冒烟 `ui-smoke-final.mjs`：ABB(wasm) + 西门子(server 自动降级) 双用例，FAILED CHECKS **0**，
  两路下载产物与 CLI 基准除 `exportedAt` 外逐字段一致，page errors 0。

详见 `DEV.md` §9 诚实边界（含 34 条近似映射与厂商数据矛盾，需人工裁决）。

## [0.4.0] - 2026-12-07

### 🚀 重大变更 - WebAssembly 重构

#### 架构变更

**从 HTTP 服务器模式迁移到 WebAssembly 单页应用**

- **之前架构**:
  - `edz-worker` (Rust HTTP server, port 3000)
  - `web` (Vite dev server, port 5173)
  - 需要运行两个服务
  - 文件上传到服务器处理

- **新架构**:
  - `edz-worker` 编译为 WebAssembly
  - 单个 HTML 文件即可运行
  - 完全在浏览器中处理
  - 无需服务器，可离线使用

#### 新增功能

- ✅ **WebAssembly 核心模块**
  - `convert_edz()` - EDZ 转换为中间模型
  - `validate_edz()` - 验证 EDZ 文件格式
  - `get_version()` - 获取版本信息
  - 完整的 Rust/JavaScript 互操作

- ✅ **单页应用**
  - 拖拽上传支持
  - 浏览器端直接处理
  - 实时进度显示
  - 离线可用

- ✅ **构建系统**
  - `build-wasm.sh` - Linux/macOS 构建脚本
  - `build-wasm.bat` - Windows 构建脚本
  - Vite 配置支持 WASM
  - 单文件分发（内嵌 WASM）

#### 文档更新

- 📖 新增 `docs/WASM_GUIDE.md` - WebAssembly 架构详细指南
- 📖 更新 `README.md` - 反映新架构和使用方式
- 📖 更新所有快速开始指南

#### 技术栈

- **Rust WASM**:
  - wasm-bindgen 0.2
  - js-sys 0.3
  - web-sys 0.3
  - console_error_panic_hook 0.1

- **Web 前端**:
  - vite-plugin-wasm 3.3.0
  - vite-plugin-top-level-await 1.4.1
  - TypeScript 5.3

#### 优势

- ✅ **隐私保护** - 文件不上传服务器
- ✅ **离线可用** - 无需网络连接
- ✅ **跨平台** - Windows/macOS/Linux
- ✅ **零部署** - 双击 HTML 即可运行
- ✅ **高性能** - 原生 WASM 性能

### 移除

- ❌ HTTP 服务器模式（`edz-worker/src/main.rs` 已废弃）
- ❌ axios 依赖（不再需要 HTTP 请求）
- ❌ 双服务开发环境

### 迁移指南

从旧版本（HTTP 模式）迁移到新版本（WASM 模式）：

1. 安装 `wasm-pack`: `cargo install wasm-pack`
2. 运行构建脚本: `./build-wasm.sh` 或 `.\build-wasm.bat`
3. 打开 `web/dist/index.html` 即可使用

---

## [0.3.0] - 2026-12-07

### 新增 - Stage 3: 高级工程数据

#### 3D 模型支持

- **3D 模型转换器** (`model3d-converter.ts`)
  - 支持多种 3D 格式：STEP、IGES、STL、OBJ、EPLAN3D
  - 智能数据编码策略
    - 小文件（< 10MB）：Base64 内嵌
    - 大文件：外部 URL 引用
  - 包围盒自动计算（宽×高×深）
  - 多边形数量统计
  - 文件大小和单位信息
  - 缩略图生成接口（待实现具体渲染）
  - RefKey 生成：`model3d::{folderPath}::{name}::{id}`

- **ADS 3D 类型扩展** (`ads-3d-types.ts`)
  - `Ads3DModel` 资源类型
  - `AdsMaterial3DExtension` 材料扩展
  - `AdsResources3DExtension` 资源扩展
  - `Model3DConversionOptions` 转换选项

#### 增强元数据

- **元数据增强器** (`metadata-enhancer.ts`)
  - **电气规格提取**
    - 电压（额定/最小/最大、交流/直流）
    - 电流（额定/最大、交流/直流）
    - 功率（额定/最大、W/kW/VA）
    - 频率（额定/最小/最大）
    - 电阻、绝缘等级
  - **机械规格提取**
    - 尺寸（长/宽/高/直径）
    - 重量
    - 材料和表面处理
    - 安装类型
    - 操作力
  - **环境规格提取**
    - 工作温度范围
    - 存储温度范围
    - 湿度范围
    - IP 等级
    - 海拔高度
  - **认证和标准**
    - 认证类型、标准编号
    - 发证机构、有效期
  - **生命周期信息**
    - 预期寿命
    - MTBF（平均无故障时间）
    - 保修期
  - **制造商数据**
    - 制造商代码、产品系列
    - EAN/UPC 条码
    - 海关编码
    - 原产国
    - 制造日期、批次号
    - 替代产品
    - 淘汰信息
    - 价格和交货期
    - 包装信息
  - **版本和修订**
    - 版本号、修订号
    - 创建/修改日期和人员
    - 变更历史
    - 软件版本、架构版本
  - **文档引用**
    - 数据表、手册、证书
    - 图纸、CAD 文件
    - 文档元数据（格式、大小、页数）

- **增强元数据类型** (`enhanced-metadata-types.ts`)
  - `EnhancedTechnicalSpecs` 技术规格
  - `ManufacturerSpecificData` 制造商数据
  - `VersionRevisionInfo` 版本信息
  - `EnhancedAccessoryInfo` 附件信息
  - `EnhancedComponentGroupInfo` 组件组信息
  - `DocumentReference` 文档引用

#### 性能优化

- **批处理器** (`batch-processor.ts`)
  - **智能批处理**
    - 自动检测包大小并启用批处理
    - 大于 100 部件或超过内存限制时自动批处理
    - 可配置批次大小（默认 50）
  - **并行处理**
    - 支持多部件并发转换
    - 可配置最大并发数（默认 4）
    - Promise.all 批量处理
  - **内存优化**
    - 包结构优化（按类型分组、按大小排序）
    - 内存使用估算
    - 可配置内存限制（默认 512MB）
  - **进度跟踪**
    - 实时进度回调
    - 成功/失败计数
    - 处理时间统计
  - **错误恢复**
    - 单个失败不影响批次
    - 详细的错误记录

- **Stage 3 主转换器** (`stage3-advanced-converter.ts`)
  - 统一 API 整合 Stage 2 和 Stage 3
  - 自动性能优化决策
  - 详细的处理时间分解
    - 2D 图形转换时间
    - 3D 模型转换时间
    - 元数据增强时间
  - 性能指标统计
    - 部件/秒
    - 资产/秒
    - 批处理状态
    - 并行处理状态
  - 转换时间估算
    - 基于资产数量的粗略估算
    - 分项时间预测

#### 中间模型扩展

- 资产类型新增 `'model-3d'`
- Part 新增字段：
  - `model3dAssetIds: string[]` - 3D 模型资产引用
  - `documentAssetIds: string[]` - 文档资产引用
  - `enhancedMetadata?: EnhancedPartMetadata` - 增强元数据
- Asset 新增字段：
  - `fileSize?: number` - 文件大小
  - `createdAt?: string` - 创建时间
  - `modifiedAt?: string` - 修改时间
- 新增 `Model3DMetadata` 类型
- 新增 `EnhancedPartMetadata` 类型

#### 使用示例

- **Stage 3 使用示例** (`examples/stage3-usage.ts`)
  - 完整转换示例（2D + 3D + 元数据）
  - 大型包批处理示例（500+ 部件）
  - 仅 3D 模型转换示例
  - 进度跟踪示例
  - 性能指标展示

#### 文档更新

- README.md 更新
  - Stage 3 功能说明
  - 新的使用示例
  - 性能优化指南
- CHANGELOG.md 完整记录

### 技术决策

1. **3D 模型数据编码**
   - 采用内嵌 + 外部引用混合策略
   - 小文件内嵌减少网络请求
   - 大文件外部引用节省内存

2. **元数据提取策略**
   - 从现有属性智能推断
   - 标准化单位和格式
   - 保留原始值作为备份

3. **性能优化方法**
   - 批处理降低内存峰值
   - 并行处理提高吞吐量
   - 资源排序优化缓存

4. **向后兼容**
   - Stage 2 API 保持不变
   - Stage 3 API 包含所有 Stage 2 功能
   - 渐进式采用

### 验收状态

- ✅ 3D 模型转换：STEP/IGES/STL/OBJ 支持
- ✅ 元数据增强：电气/机械/环境规格提取
- ✅ 性能优化：500+ 部件批处理
- ✅ 时间统计：分项处理时间
- ✅ 进度跟踪：实时进度回调

### 性能基准

| 指标 | Stage 2 | Stage 3 |
|------|---------|---------|
| 100 部件（无 3D） | ~10 秒 | ~12 秒 |
| 100 部件（含 3D） | N/A | ~15 秒 |
| 500 部件（批处理） | ~50 秒 | ~55 秒 |
| 内存峰值（500 部件） | ~800MB | ~600MB |

### 已知限制

- 3D 模型缩略图生成待实现（需要 3D 渲染引擎）
- 元数据提取依赖属性命名约定
- 大文件外部引用需要额外的文件服务器支持

### 下一步计划

1. **3D 模型渲染**
   - 集成 Three.js 或 Babylon.js
   - 实现缩略图生成
   - 支持交互式预览

2. **智能元数据推断**
   - 机器学习模型识别属性
   - 多语言属性名称支持
   - 更准确的单位转换

3. **分布式处理**
   - 支持多机器并行处理
   - 云端转换服务
   - 转换结果缓存

## [0.2.0] - 2026-12-07

### 新增 - Stage 2: 2D 图形转换

#### 核心转换模块

- **几何转换引擎** (`geometry-converter.ts`)
  - 支持 10+ 种 EPLAN 几何图元类型转换为 ADS 形状
  - 线条、矩形、圆形、圆弧、椭圆
  - 折线、多边形、路径
  - 文本和编组
  - 描边/填充属性完整映射
  - 旋转、缩放、平移变换处理

- **连接点映射器** (`pin-mapper.ts`)
  - EPLAN 连接点到 ADS 引脚的完整转换
  - 位置和方向智能映射
  - 自动从旋转角度推断方向
  - 生成引脚索引和描述文本布局
  - 保留引脚元数据（类型、连接线宽、颜色）

- **符号转换器** (`symbol-converter.ts`)
  - 2D 功能符号到 `AdsSymbol` 转换
  - 生成符号变体 `content` 和 `shapes` JSON
  - 创建符号 SVG 标记
  - 计算包围盒和偏移
  - 处理属性文本组
  - 生成符号 refKey

- **宏转换器** (`macro-converter.ts`)
  - 窗口宏/符号宏/页宏支持
  - 多线、单线、总览、布局变体
  - 图元和连线转换
  - 设计点保留
  - 符号图元参数包生成
  - 生成宏 refKey

- **诊断系统** (`diagnostics.ts`)
  - 分级诊断收集（info/warning/error）
  - 12+ 种诊断代码
  - 上下文信息记录
  - 诊断汇总统计
  - 诊断合并和清除

#### 主转换器

- **Stage 2 图形转换器** (`stage2-graphics-converter.ts`)
  - 协调所有子转换器
  - 批量资产处理
  - 错误恢复和跳过逻辑
  - 转换结果汇总
  - 完整诊断报告

#### 类型系统

- **中间模型** (`intermediate-model.ts`)
  - 供应商中立的数据表示
  - 完整的几何元素定义
  - 连接点、符号变体、宏变体类型
  - 资产和元数据结构

- **ADS 类型** (`ads-types.ts`)
  - Stage 2 相关的 ADS 类型子集
  - 符号和宏资源类型
  - 图形属性和变换
  - 引脚和文本样式

#### 文档和示例

- **README.md**
  - 完整的 Stage 2 功能说明
  - 快速开始指南
  - API 使用文档
  - 架构设计说明
  - 验收标准和局限性

- **基本使用示例** (`examples/basic-usage.ts`)
  - 完整转换流程示例
  - 单独模块使用示例
  - 几何转换示例
  - 引脚映射示例

#### 测试

- **几何转换器测试** (`geometry-converter.test.ts`)
  - 单元测试覆盖所有图元类型
  - 变换处理测试
  - 批量转换测试
  - 错误处理测试

#### 项目配置

- TypeScript 配置 (`tsconfig.json`)
  - 严格模式启用
  - ES2022 目标
  - ESNext 模块系统

- 包配置 (`package.json`)
  - 项目元数据
  - 开发依赖（TypeScript, Vitest, ESLint）
  - 构建和测试脚本

### 技术决策

1. **分层架构**：清晰分离几何、引脚、符号、宏转换关注点
2. **诊断驱动**：所有转换问题都有明确的诊断输出
3. **渐进式转换**：部分失败不阻止整体转换
4. **类型安全**：完整的 TypeScript 类型确保正确性
5. **可测试性**：模块化设计便于单元测试

### 验收状态

- ✅ 几何转换引擎：支持 10+ 种图元
- ✅ 连接点映射：位置、方向、文本准确
- ✅ 宏变体处理：Multi-line, Single-line, Overview
- ✅ 符号转换：content 和 shapes 完整生成
- ✅ 诊断系统：12+ 诊断代码全覆盖

### 已知限制

- 不支持 DXF 嵌入内容
- 不支持嵌入式表格
- 不支持参数化宏
- 不支持复杂矩阵变换

这些限制将在后续 Stage 或通过诊断明确标记。

## [0.1.0] - 2026-12-06

### 新增 - 项目初始化

- Git 仓库初始化
- 项目结构规划
- Stage 0 和 Stage 1 设计文档

---

**文档版本**: 1.1  
**维护者**: EDZ Converter Team  
**最后更新**: 2026-12-07
