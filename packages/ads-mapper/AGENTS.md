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

`MapOptions` 关键项：`emitMacros`(false) / `emitExtensionRemark`(true) / `nameOverride`('off'|'name-wins') / `rootFolder`('EDZ 导入') / `macroSymbolPolicy`('shortest') / `macroPinPolicy`('override-verified')。

## 模块职责

| 模块 | 职责 |
|---|---|
| `mapper.ts` | 主编排：材料/资源/属性白名单 + 诊断 + 无声明时按名合成功能行 |
| `packager.ts` | zod 校验 + pako gzip 打包/解包（`import * as pako from 'pako'`，pnpm 正常解析） |
| `refkeys.ts` | refKey 生成（`::` 拼接、trim、空段丢弃；材料 `mat::{materialNo\|\|id}`；资源末段必须 Number() 可化） |
| `content.ts` | 主图/图片内容（`_de(uuid)` 固定 offset、800×800） |
| `geometry.ts` | 2D 拟合（保长宽比，实际 bbox 定 offset；≤0.1mm 短线剔除） |
| `feature-map.ts` + `-data.ts` | 功能树匹配（56 kinds + 16 关键词类；**关键词表顺序即优先级**，具体词先于泛词；数据表脚本生成勿手改） |
| `pin-codes.ts` | IEC 连接点语义（13/14=NO 21/22=NC A1/A2=线圈） |
| `macro-map.ts` + `-data.ts` | 宏功能目标 203 / 符号引用 740（脚本生成勿手改）+ 极数细化 + 逐部件闸门 |
| `macro-content.ts` / `macro-category.ts` | 宏 content JSON（symbol 引用 + mm 坐标）/ WINDOW vs SYMBOL 分类 |
| `representation.ts` | **EPLAN 与 ADS 表达类型 2/4 对调**，必须经此换算，绝不可直接互用数字 |
| `symbol-rename.ts` / `symbol-number.ts` + `-data.ts` | SPECIAL 改名 / ADS 平台序号表（762 条）。**EDZ 四段 symbol 属性只留证不解析**（两套编号不同源） |
| `name-override.ts` | 名称覆盖厂商模板（保守三条件：名称有 nNO/mNC + 类型错配 + 触点总数相等） |
| `connection-fold.ts` / `product-shapes.ts` | 连接折叠 / 产品形状 |
| `report.ts` | 逐部件 facts/losses/notes 审计 + 扩展备注 `otherAttributes.edzImport` |
| `types/ads-schema.ts` | **★ ADS 权威 schema（zod）**，勿轻改；与 `docs/spec/ea-part-structure.types.ts` 对齐 |
| `types/intermediate.ts` | Rust 出参契约（改它必须同步 `crates/edz-worker/src/intermediate.rs`） |

## 命令

```bash
pnpm --filter ads-mapper build   # tsc → dist/（apps 消费 dist，改源码必须 build）
pnpm --filter ads-mapper test    # vitest run：303 用例 / 9 文件
pnpm test:mapper                 # 根目录等价
```

## 硬约束

1. **单位全程 mm**，不做 px 换算（平台导入器统一 ×5；字号 mm→px 系数 7.5）。
2. **EA 精简图元白名单 14 种**；`shapes[]` 内不可混用精简/产品格式（判据 `typeof svg === 'string'`）。
3. **功能行两条合成路径**：厂商明示 nNO+mNC → 造标准代号记 warning；无声明按名判类 → 只写 featureDefinition 不造代号（linkPointIndex: null）。近似匹配标 `FEATURE_APPROX`。
4. **导入器硬约束**：eleace 全树精确匹配 featureDefinition，0 或 >1 命中均 throw；线上 200 个重名节点**不可入包**。
5. **宏 pin 覆盖**：只对 `VERIFIED_PIN_COUNT` 12 个已实测符号且数量相等时覆盖；PHSDL=0 必须记 0 不能省略。
6. **诊断不 throw**（convertToAdsResult）；改 refKey 规则必须同步 refkeys.ts + 测试。
7. 已知 ADS 平台损失 12 项（宏覆盖 features 等）为**不可修基线**，原值留证 `edzImport` + report，勿试图"修复"。
8. `yvt` 按数字 id 过滤 features/symbols → 这两类自定义资源不被平台导入；保留产出（向前兼容）并记报告。
