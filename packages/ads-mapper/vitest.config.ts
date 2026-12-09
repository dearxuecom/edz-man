import { defineConfig } from 'vitest/config'

/**
 * 本包独立测试配置。
 *
 * 必须存在：否则 vitest 会向上找到 `draft/vitest.config.ts`，
 * 那份配置从 `draft/` 解析 `vitest/config`，而依赖装在 `ads-mapper/node_modules`，
 * 导致 `ERR_MODULE_NOT_FOUND`。
 */
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // 几何 / refKey 断言用 toBeCloseTo(…, 6)，无需并发隔离
    pool: 'threads',
  },
})