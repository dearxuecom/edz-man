# AGENTS.md — apps/web（网页版 @edz/web）

Vite 单页 UI：上传 .edz → WASM / 本地服务双通道转换 → 结果渲染 → 下载 .ads / 报告 / 待补 CSV。

## 文件

| 文件 | 职责 |
|---|---|
| `index.html` | UI 骨架：`#fileInput` `#convertBtn` `#modeWasm` `#modeServer` `#serverStatus` `#result` `#validationBanner` `#summary` `#diagnostics` `#downloadBtn` `.gap-item` `.gap-csv` |
| `src/main.ts` | 688 行全部逻辑：WASM init / server 探测（15s 轮询 :3000）/ probe 自动降级 / ads-mapper 调用 / 渲染 / 下载 |
| `vite.config.ts` | vite-plugin-wasm + top-level-await；`assetsInlineLimit: 100000000` + `inlineDynamicImports` → **单文件 dist**（WASM 内嵌，可离线分发） |

## 依赖

- `ads-mapper: workspace:*`（消费 dist，改 mapper 必须 `pnpm build:mapper`）
- WASM：相对 import `../../../crates/edz-worker/pkg/edz_worker.js`（tsconfig include 已含 pkg d.ts）
- vite ^5（web 无 wxt，不受 extension 的 vite 8 约束影响）

## 通道逻辑

| 通道 | 适用 | 限制 |
|---|---|---|
| WASM（默认） | 中小文件零部署 | 解包 ≤512MB、内联 ≤48MB |
| 本地服务 | 大文件（西门子 991MB） | 需 `pnpm dev:server`；解包 ≤2GB、内联 ≤256MB |

- 选 WASM 但 probe 超 512MB → 服务在线**自动降级** server 并在摘要说明；服务没起才报错。
- UI 每 15s 探测服务；没起时「本地服务」置灰。

## 命令

```bash
pnpm dev:web     # :5173（根目录）
pnpm build:web   # → dist/（单文件 ~24MB）
pnpm --filter @edz/web exec tsc --noEmit   # 类型检查
```

## 规矩

1. WASM init 对象参数：`init({ module_or_path: ... })`。
2. 改 `src/main.ts` 后 UI 冒烟：`node scripts/e2e/ui-smoke.mjs`（需 `pnpm dev` 起双服务；断言下载与 `scripts/e2e/baselines/` 除 exportedAt 逐字段一致）。
3. 诊断按 (severity, code) 折叠，上限 300 条；计数从 `<strong>` 取（整块 textContent 会把 ×N 与相邻数字粘连）。
4. 提示文案指向 `pnpm dev:server`（旧 run-server.bat 已废除）。
5. dist/ gitignored；分发 = 直接给 dist/index.html（file:// 可能拦 WASM，建议本地 HTTP 服务）。
