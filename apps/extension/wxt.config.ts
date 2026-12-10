import { defineConfig } from 'wxt';

/**
 * EDZ → ADS 侧栏扩展（monorepo: apps/extension）。
 *
 * **不含任何 LLM / BYOK / 上传**：转换全链在浏览器本地完成 ——
 * WASM 解包提取 + ads-mapper 映射 + gzip 打包。
 *
 * 依赖（2026-12-09 起 workspace 真依赖，vendor 复制已废除）：
 *   - ads-mapper: workspace:* → packages/ads-mapper（dist 须先构建）
 *   - pako/zod/uuid: 随 ads-mapper 的 npm 依赖正常解析（pako-shim 手补丁已废除）
 *   - WASM: public/wasm/（wasm-pack 产物，scripts/sync-wasm 从 crates/edz-worker/pkg 同步）
 */
export default defineConfig({
  manifest: {
    name: 'EDZ 转 ADS 助手',
    description: '在浏览器本地把 EPLAN EDZ 部件库转换为 ADS 包（.ads），可导入 eleace。不上传任何数据。',
    permissions: ['sidePanel', 'storage', 'tabs', 'scripting', 'alarms'],
    // 127.0.0.1：M2 桥临时 http 端点 fetch 受 host 权限约束（ws 本身不受限）
    host_permissions: ['https://*.eleace.cn/*', 'http://127.0.0.1/*'],
    action: { default_title: 'EDZ 转 ADS' },
    // WASM 17MB 走扩展内 fetch，无需 host_permissions。
    // MV3 默认 CSP 不含 wasm-unsafe-eval，必须显式声明，否则 instantiate 被拦。
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
  },
  vite: () => ({
    build: { target: 'es2022' },
  }),
});
