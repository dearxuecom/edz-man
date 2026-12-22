# AGENTS.md — docs/（文档库）

## 权威层级

1. **`development.md` = 权威开发指南**（真链实测为准）。任何文档与它冲突，以它为准。
2. `spec/ea-part-structure.types.ts` = ADS 结构权威副本（与 `packages/ads-mapper/src/types/ads-schema.ts` 对齐）。
3. 其余为专题/史料。

## 活文档（可照做）

| 文件 | 内容 |
|---|---|
| `development.md` | 环境/跑起来/CLI/测试/构建/15 条开发约定/诚实边界/故障排查/关键文件速查 |
| `rust-architecture.md` | **Rust 层权威详设+架构**：workspace/三出口/edz-worker 模块设计/AssetStore/limits/WASM 导出/CLI 七模块/安全模型/构建与磁盘/CI/测试/权衡备忘 |
| `rust-usage.md` | **Rust 层使用手册**：环境前置/构建矩阵/WASM+HTTP+CLI 三通道用法/命令速查/examples/测试规程（防假绿）/排障速查/磁盘回收/环境变量 |
| `architecture.md` | 系统总览（Rust worker + mapper + 前端）。⚠️ Stage 1 时代快照（无 CLI/桥/MCP），Rust 侧以 `rust-architecture.md` 为准 |
| `architecture-extension.md` | 扩展架构，4 mermaid：运行时数据流 / 导入时序 / monorepo 依赖地图 / 更新流水线 |
| `api-map.md` | eleace REST + AICmd 逆向地图（线上 bundle 取证；导入侧唯一依据） |
| `wasm-guide.md` | WASM 构建/API/部署/故障排除 |
| `changelog.md` | 变更史（0.8.0 = monorepo 收敛 + 扩展导入打通） |

## EDZ → ADS 转换范围

[23 份复核](ads-90/reference-views/README.md) 追加参考图时保留原面板字母和几何。严格口径不把参考图当作电气符号。
[28 份复核](ads-90/pinless-review/README.md) 区分可变功能的原生实例与目录叶节点。无端子图稿按源坐标检查，严格口径不加电气分。

[34 份复核](ads-90/strict-gaps/README.md) 对照 53 个源标识和 63 行功能模板。分别报告原生定义、可编辑默认文字与仍需复核的项目值。

[严格原生覆盖](ads-90/strict-native/README.md) 用主图变体的编号和源字节验证附图。编组按原生产品坐标核对，不把无端子视图计作电气符号。

[原生二维符号](ads-90/native-2d/README.md) 区分窗口中放置的系统符号、无端子资源、重建轮廓和待填项目文字。保留原核验的 CSV 供逐文件比对。

[497 份分组核验](ads-90/coverage.md) 按文件和来源分别列结果。区分图形与符号、文字与原生字段、附件引用与文件内容。以 `edz-score.py` 输出为准，不把六类合并为一个转换百分比。

[第十六阶段](ads-90/phase16.md) 的 4,518 条模板包括 4,488 条未标近似的候选、18 条通过说明保留类型的功能行和 12 条需复核的近似行。逐文件核对六组来源信息。原图字节和无损转码分别计数。图纸变体存在不保证图形完全一致。

[第十五阶段](ads-90/phase15.md) 的 297 条电源行包含 291 条未标近似的候选和 6 条 `N/-` 近似行。多线图吻合与 ADS 极性精度分开报告，不能将 297 条都算入未标近似的分子。

[第十四阶段](ads-90/phase14.md) 分别报告 98 个电缆定义、294 条芯线和 291 条有截面积的芯线。`slots_cable` 单列颜色或编号，禁止把芯线数当作新增物理引脚数。

[第十三阶段](ads-90/phase13.md) 将 `300/4/5` 原生端口核验与 EMA 图形对照分开。174 份部件的 1,712 行全部保留，19 条图形差异以部件模板为准。保留无编号插头及范围原文。

[第十二阶段](ads-90/phase12.md) 核对 135 个 Hirschmann 部件的 405 个变体。普通插针用唯一系统符号，插头定义和 PE 插针用唯一叶名。区分目标组 1,258 行与全部 4,518 行的覆盖率。

[第十一阶段](ads-90/phase11.md) 单列 474 份 Hirschmann 拆分包、23 份原始导出和对照组。同一物料的变体身份、源模板留存、原生功能行分别核对。不能用包装数量代替组件数量，也不能用端子位置判断 PE 或 FE。

[第十阶段](ads-90/phase10.md) 分开报告 19 条功能语义和 14 条接地冲突。核对实物料多变体和组件数量时将原始厂家包与 D01、D02 对照组分开运行。

[第九阶段](ads-90/phase9.md) 将功能定义、符号加说明、PE 与 FE 冲突分开统计。[70 行证据](ads-90/phase9-rows.csv) 和 [逐文件结果](ads-90/phase9-files.csv) 仅用于文件级核验。

[第八阶段](ads-90/phase8.md) 与 [OpenECraft 模型对应表](ads-90/openecraft.md) 区分原始导出、重打包样本、演示和衍生测试。核对 XML 部件变体、宏视图与数据库变体时分别统计。

[第四阶段实测](ads-90/phase4.md) 与 [逐文件结果](ads-90/phase4-files.csv) 分开列出 19 个 EPLAN 导出包与 50 个测试包。新增样本先核对 XML 类型与来源，保留各文件的分母，原件及生成的 ADS 留在本地。

[`ads-90/README.md`](ads-90/README.md) 记录部件库文件转换的范围与统计口径。[`ads-90/roadmap.md`](ads-90/roadmap.md) 与同目录 Excel 核对表用于逐文件比较六类源数据。提案不改变现行 ADS 1.0 规格。

## spec/（规格 + 史料）

| 文件 | 性质 |
|---|---|
| `edz-converter-specification.md` / `edz-converter-plan.md` | 规格/计划（历史设计依据） |
| `ea-part-structure.types.ts` | **ADS 结构权威**（活） |
| `symbol-macro-ads.md` | 符号宏 → ADS 语义说明（活，原「符号宏导出ADS.md」） |
| `*-legacy.md`（quickstart/usage/testing/architecture-web/development/installation/local-setup/stage1） | **gen-1 史料**：描述的 `createStage3AdvancedConverter` 等 API 已删除（git 历史 60aa033 可查）。**勿照做** |

## 维护规矩

1. 改架构/路径/命令 → 同步更新对应活文档 + 相关 AGENTS.md；changelog 记条目。
2. 文档内路径一律 monorepo 相对路径（`crates/…`、`packages/…`、`apps/…`）；勿再引用 eleace-MCP / draft / junction / pako-shim（已废除）。
3. mermaid 图与文字描述同步改，勿只改一处。
4. 历史文档不删（git mv 进 spec/ 加 -legacy 后缀），保留可追溯性。
