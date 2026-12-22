# AGENTS.md — packages/ads-mapper（TS 映射库）

IntermediatePackage → ADS 包（`ea-part-ads` 1.0）。**浏览器安全**：无 Node Buffer/fs，三端（web/extension/Node e2e）共用。
npm 名 `ads-mapper`，apps 以 `workspace:*` 引用其 `dist/`（tsc 产物）。

## 公开 API（src/index.ts）

```ts
convertToAdsResult(intermediate, options?: MapOptions): ConvertResult
// { bytes: Uint8Array(gzip), ads: AdsPackage, diagnostics, validation: {valid,errors,warnings}, report }
// ★ 校验失败不 throw —— bytes 照常返回供诊断下载；UI 据 validation.valid 决定是否放行导入
convertToAds(intermediate, options?): Uint8Array   // 严格版，校验失败即 throw
mapToAdsWithDiagnostics / validateAds / packAds / unpackAds  // 细粒度
```

`MapOptions` 关键项：`emitMacros`(EDZ 默认 false，独立 EMA 默认 true) / `emitExtensionRemark`(true) / `nameOverride`('off'|'name-wins') / `rootFolder`('EDZ 导入') / `macroSymbolPolicy`('shortest') / `macroPinPolicy`('override-verified')。

## 模块职责

| 模块 | 职责 |
|---|---|
| `mapper.ts` | 主编排：材料/资源/属性白名单、清单原图与去重别名、品牌系列、变体规格、说明语言、子件数量与附件引用、诊断、无声明时按名合成功能行 |
| `packager.ts` | zod 校验 + SVG 重复属性检查 + pako gzip 打包/解包（`import * as pako from 'pako'`，pnpm 正常解析） |
| `refkeys.ts` | refKey 生成（`::` 拼接、trim、空段丢弃；材料 `mat::{materialNo\|\|id}`，同源多个唯一变体追加变体键；资源末段必须 Number() 可化） |
| `content.ts` | 主图/图片内容（`_de(uuid)` 固定 offset、800×800） |
| `geometry.ts` | 2D 等比拟合，EMA 的 Y 轴已经向下。按成功渲染的源图元计数，一段多行文字只计一次 |
| `text-geometry.ts` | 按原始角度和首行锚点生成独立文字行，使用旋转后的行进方向 |
| `device-points.ts` | 按源模板索引、连接代号及定义三元组识别设备、PLC 和特殊触点，保留重复 PE、双端槽、含空格的插头及同一插头的多行编号、无号插头与无主视图盒子。按 [第九阶段证据](../../docs/ads-90/phase9.md) 核对 O17 和触点对，区分功能定义、符号加说明、PE/FE 冲突及近似回退。[第十阶段](../../docs/ads-90/phase10.md) 用 `functionDetails` 记录已核对的连接点角色、可变电压源和冲突信号。[第十二阶段](../../docs/ads-90/phase12.md) 针对完整的插头定义和无连接点代号的插针组，从原模板核对插针代号和类型。[第十三阶段](../../docs/ads-90/phase13.md) 区分 `300/4/5` 开关连接点与 `300/4/1` 常规网络连接点。保留范围原文，无编号端口按 XML 顺序插入，不能从图形补号 |
| `ema-graphics.ts`、`device-points.ts` | [23 份复核](../../docs/ads-90/reference-views/README.md) 参考图仅追加到已有布局。双制式选择按物料和插头核对，默认不选制式。 |
| `ema-pin-data.ts`、`content.ts` | [28 份复核](../../docs/ads-90/pinless-review/README.md) 无端子图稿按参考点放置。可变连接点逐对象核对电位传递，写入符号引脚 ID，保留双制式和 FE 信号。 |
| `device-points.ts`、`ema-graphics.ts`、`ema-editable.ts` | [34 份复核](../../docs/ads-90/strict-gaps/README.md) 双端角色与图形分开核验。设备默认标识保留原位置，无端子组的放置基准按产品坐标写入。 |
| `ema-graphics.ts`、`mapper.ts` | [严格原生核验](../../docs/ads-90/strict-native/README.md) 无端子图稿用产品形态编组，含外侧文字计算边界。主图 A 不变，附图按文档编号放在后续变体，独立资源继续保留。 |
| `ema-editable.ts` | [独立原理图窗口](../../docs/ads-90/native-2d/README.md) 按实测位置放置系统符号，保持原有物料功能行。无端子图稿用独立资源。 |
| `mapper.ts`、`ema-graphics.ts` | [497 份核验](../../docs/ads-90/coverage.md) 物料规格和文档字段保留明确标签，附图用 `edzImport.documentPictures` 单独关联。动态字段位置与实测端点保留在 `content.extra.edzGraphic` |
| `device-points.ts` | [第十六阶段](../../docs/ads-90/phase16.md) `430/1/1` 用 `IEC_SYS_Symbol/ANT`，保留部件代号。`1302/99/1` 核对主视图的整组引脚，四槽不写 `DCP2`。双用途供电的两端都保留近似标记与原生说明 |
| `device-points.ts` | [第十五阶段](../../docs/ads-90/phase15.md) 按有效模板和唯一引脚区分 `300/2/7` 卡电源、`300/2/1` 未定义卡电源与 `300/3/7` 电源。`N`、`N/-`、`DI-` 须核对同插头的配对信号。`N/-` 保留近似标志和原生提示。`idx1` 不覆盖信号 |
| `cable.ts` | [第十四阶段](../../docs/ads-90/phase14.md) 核对电缆定义、芯线数量、颜色、截面积和源索引。`4/1/4` 中已核对的 `terminalNr` 是截面积，写入 `cabDiameter`。没有截面积时不补单位，不创建插头或端子号 |
| `pe-groups.ts` | 按连续模板位置与多视图三相组几何核对同名 PE 的材料行，证据冲突时不绑定 |
| `ema-plc.ts` | PLC 视图按文件及表示类型分组，核对插头条上下方向、对象及位置 |
| `ema-plc-address.ts` | 合并同一物料完整端子代号的地址，保留通道和数据类型，冲突不分配 |
| `ema-plc-attribute.ts` | 由目标属性表或 PLCCP 变体解析唯一的可写 PLC 地址码，拒绝属性冲突 |
| `ema-plc-frame.ts` | 按 S89x5 和实测边界定位 PLCC A，缺少本盒 DCP 时可复用未接线的公共端或单线网络插口，保留来源 |
| `ema-plc-box.ts` | 按实测方向、槽位及模板恢复 PLC 端点与网络排针，保留盒子轮廓与隐藏端点证据 |
| `ema-graphics.ts` | EDZ 按表示类型与字母保留未映射的原图，`extra.edzGraphic` 记录损失，独立 EMA 沿用严格图形检查。纯图形不生成端点 |
| `ema-window.ts` | 生成独立窗口宏，核对设备盒边框和端点后写入 SPECIAL/DC 与 boxGraph，按端点和方向关联主视图与图元，材料行不唯一时不分配行号 |
| `ema-dual.ts` / `ema-components.ts` | 核对双端连接点、断点、网络端口和 IEC 库元件，生成独立窗口宏并保留源槽位 |
| `ema-wires.ts` / `ema-wire-models.ts` | 核对本地 ADS 引脚模型、转角与 T 形通路。按段生成导线，共用段只写一次，默认关闭 |
| `ema-connections.ts` | 从一致的 A186 补说明，核对跨视图总线端口，保留槽位、电位桥、候选段、路径和阻断记录，核对路径端点与材料行，不生成物理导线 |
| `feature-map.ts` + `-data.ts` | 功能树匹配（56 kinds + 16 关键词类；**关键词表顺序即优先级**，具体词先于泛词；数据表脚本生成勿手改） |
| `pin-codes.ts` | IEC 连接点语义（13/14=NO 21/22=NC A1/A2=线圈） |
| `macro-map.ts` + `-data.ts` | 宏功能目标 203 / 符号引用 740（脚本生成勿手改）+ 极数细化 + 逐部件闸门 |
| `macro-content.ts` / `macro-category.ts` | 宏 content JSON（symbol 引用 + mm 坐标）/ WINDOW vs SYMBOL 分类 |
| `representation.ts` | **EPLAN 与 ADS 表达类型 2/4 对调**，必须经此换算，绝不可直接互用数字 |
| `symbol-rename.ts` / `symbol-number.ts` + `-data.ts` | SPECIAL 改名 / ADS 平台序号表（762 条）。**EDZ 四段 symbol 属性只留证不解析**（两套编号不同源） |
| `name-override.ts` | 名称覆盖厂商模板（保守三条件：名称有 nNO/mNC + 类型错配 + 触点总数相等） |
| `connection-fold.ts` / `product-shapes.ts` | 连接折叠 / 产品形状 |
| `report.ts` | 分项覆盖率、逐部件 facts/losses/notes 审计 + 扩展备注 `otherAttributes.edzImport` |
| `types/ads-schema.ts` | **★ ADS 权威 schema（zod）**，勿轻改；与 `docs/spec/ea-part-structure.types.ts` 对齐 |
| `types/intermediate.ts` | Rust 出参契约（改它必须同步 `crates/edz-worker/src/intermediate.rs`） |

## 命令

```bash
pnpm --filter ads-mapper build   # tsc → dist/（apps 消费 dist，改源码必须 build）
pnpm --filter ads-mapper test    # vitest run：414 用例 / 11 文件
pnpm test:mapper                 # 根目录等价
```

## 硬约束

1. **坐标单位**为 mm。仅 `product-shapes.ts` 写入产品格式时转换为 px（坐标与描边 ×5，字号 ×7.5）。生成 SVG 预览时还原为 mm，含虚线长度和旋转中心。
2. **EA 精简图元白名单 14 种**；`shapes[]` 内不可混用精简/产品格式（判据 `typeof svg === 'string'`）。
3. **功能行两条合成路径**：厂商明示 nNO+mNC → 造标准代号记 warning；无声明按名判类 → 只写 featureDefinition 不造代号（linkPointIndex: null）。近似匹配标 `FEATURE_APPROX`。
4. **导入器硬约束**：eleace 全树精确匹配 featureDefinition，0 或 >1 命中均 throw；线上 200 个重名节点**不可入包**。
5. **宏 pin 覆盖**：只对 `VERIFIED_PIN_COUNT` 12 个已实测符号且数量相等时覆盖；PHSDL=0 必须记 0 不能省略。
6. **诊断不 throw**（convertToAdsResult）；改 refKey 规则必须同步 refkeys.ts + 测试。
7. 已知 ADS 平台损失 12 项（宏覆盖 features 等）为**不可修基线**，原值留证 `edzImport` + report，勿试图"修复"。
8. `yvt` 按数字 id 过滤 features/symbols → 这两类自定义资源不被平台导入；保留产出（向前兼容）并记报告。
