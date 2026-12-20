/**
 * ADS Mapper 主入口。
 *
 * 全部导出**浏览器安全**：不依赖 Node `Buffer` / `fs`，
 * 可直接被 web 前端与 Chrome 插件 import。
 */

export * from './types/intermediate.js';
export * from './types/ads.js';
export * from './mapper.js';
export * from './packager.js';
export * from './refkeys.js';
export * from './content.js';
export * from './geometry.js';
export * from './feature-map.js';
export * from './pin-codes.js';
export * from './macro-map.js';
export * from './macro-content.js';
export * from './macro-category.js';
export * from './representation.js';
export * from './connection-fold.js';
export * from './symbol-rename.js';
export * from './symbol-number.js';
export * from './product-shapes.js';
export * from './name-override.js';
export * from './report.js';

import { AdsMapper, type MapOptions, type MapDiagnostic } from './mapper.js';
import { packAds, validateAds } from './packager.js';
import type { IntermediatePackage } from './types/intermediate.js';
import type { AdsPackage } from './types/ads.js';
import type { ConvertReport } from './report.js';

export interface ConvertResult {
  /** gzip 字节，可直接 `new Blob([bytes])` 或 `fs.writeFileSync` */
  bytes: Uint8Array
  /** 映射后的包（供预览 / 二次编辑） */
  ads: AdsPackage
  diagnostics: MapDiagnostic[]
  validation: { valid: boolean; errors: string[]; warnings: string[] }
  /**
   * 转换报告：逐部件 facts / losses / notes。
   * 与 diagnostics 的分工见 `report.ts` —— diagnostics 面向即时告警，
   * report 面向可下载的结构化审计。
   */
  report: ConvertReport
}

/**
 * 完整转换流程：中间模型 → ADS 包 → 校验 → gzip。
 *
 * 校验失败**不 throw**，而是把 `validation.valid=false` 与 bytes 一并返回，
 * 由调用方（UI / 插件）决定是否仍允许下载 —— 导入器会自己再校验一次，
 * 提前 throw 会让用户拿不到可诊断的产物。
 */
export function convertToAdsResult(
  intermediate: IntermediatePackage,
  options?: MapOptions,
): ConvertResult {
  const mapper = new AdsMapper(options);
  const ads = mapper.mapToAds(intermediate);
  const diagnostics = mapper.getDiagnostics();
  const validation = validateAds(ads);
  const report = mapper.getReport()!;
  return { bytes: packAds(ads), ads, diagnostics, validation, report };
}

/**
 * 完整转换流程（严格版）：校验失败即 throw。
 * 保留旧签名语义，返回类型改为浏览器安全的 `Uint8Array`。
 */
export function convertToAds(intermediate: IntermediatePackage, options?: MapOptions): Uint8Array {
  const r = convertToAdsResult(intermediate, options);
  if (!r.validation.valid) {
    throw new Error(`ADS包验证失败: ${r.validation.errors.join(', ')}`);
  }
  return r.bytes;
}

export { resolvePlcAttribute, type PlcAttribute } from './ema-plc-attribute.js';
