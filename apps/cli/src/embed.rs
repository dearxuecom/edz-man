//! 内嵌 mapper（QuickJS）执行层。
//!
//! 同源保证：embed/mapper.iife.js 由 scripts/build-mapper-iife.mjs 从
//! packages/ads-mapper/dist/index.js（扩展/web 同一份 dist）打包，
//! --check 校验 sha256。本文件只 include_bytes!，不复制任何 mapper 逻辑。
//!
//! QuickJS 无 TextEncoder/atob 等平台 API —— IIFE banner 已注入纯 JS polyfill。
//! 大载荷（西门子中间 JSON 数百 MB）不走 JS 字符串 eval：
//! Rust 侧把 JSON 经 base64 分块喂入（每块 4MB），JS 侧拼接后 JSON.parse。

use anyhow::{anyhow, Context, Result};
use base64::Engine;
use rquickjs::{Context as JsContext, Ctx, Runtime};

pub const MAPPER_JS: &str = include_str!("../embed/mapper.iife.js");
pub const MAPPER_SHA: &str = include_str!("../embed/mapper.iife.sha256");

const CHUNK: usize = 4 * 1024 * 1024; // base64 字符块大小

/// 在 QuickJS 里执行 `js_body`（可访问全局 EdzMapper 与 __feedJson）。
fn with_mapper<F, T>(f: F) -> Result<T>
where
    F: FnOnce(Ctx) -> Result<T>,
{
    let rt = Runtime::new().context("QuickJS runtime 创建失败")?;
    // mapper 峰值内存（西门子 ads JSON ~200MB 级）：512MB 堆 + 64MB 栈余量
    rt.set_memory_limit(768 * 1024 * 1024);
    rt.set_max_stack_size(8 * 1024 * 1024);
    let ctx = JsContext::full(&rt).context("QuickJS context 创建失败")?;
    ctx.with(|ctx| {
        ctx.eval::<(), _>(MAPPER_JS)
            .map_err(|e| anyhow!("mapper IIFE 加载失败: {e:?}"))?;
        // __feedJson(b64chunk, reset) → 拼接 base64；__takeJson() → decode+parse
        ctx.eval::<(), _>(
            r#"
            var __jsonB64 = '';
            function __feedJson(chunk, reset) {
              if (reset) __jsonB64 = '';
              __jsonB64 += chunk;
            }
            function __takeJson() {
              var bin = atob(__jsonB64);
              __jsonB64 = '';
              var u8 = new Uint8Array(bin.length);
              for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
              return JSON.parse(new TextDecoder().decode(u8));
            }
            "#,
        )
        .map_err(|e| anyhow!("feed helper 注入失败: {e:?}"))?;
        f(ctx)
    })
}

fn feed_json(ctx: &Ctx, json: &str) -> Result<()> {
    let b64 = base64::engine::general_purpose::STANDARD.encode(json.as_bytes());
    let mut first = true;
    let mut off = 0;
    while off < b64.len() {
        let end = (off + CHUNK).min(b64.len());
        let chunk = &b64[off..end];
        let script = format!("__feedJson({:?}, {})", chunk, first);
        ctx.eval::<(), _>(script.as_str())
            .map_err(|e| anyhow!("feed 块失败: {e:?}"))?;
        first = false;
        off = end;
    }
    Ok(())
}

/// 中间模型 JSON → ConvertResult JSON（ads/diagnostics/validation/report，不含 gzip bytes）。
/// gzip 打包在 Rust 侧做（flate2 不在依赖里 → 用 pako：JS 侧 packAds 返回 Uint8Array，
/// 经 base64 回传 Rust 落盘，避免 JS→Rust 大数组逐元素转换）。
pub fn convert_intermediate(inter_json: &str, options_json: &str) -> Result<(String, Vec<u8>)> {
    with_mapper(|ctx| {
        feed_json(&ctx, inter_json)?;
        let script = format!(
            r#"(function() {{
                var inter = __takeJson();
                var opts = {options};
                var r = EdzMapper.convertToAdsResult(inter, opts);
                var bytesB64 = '';
                var u8 = r.bytes;
                // 分块 btoa 防字符串参数上限
                for (var i = 0; i < u8.length; i += 65536) {{
                    var bin = '';
                    var end = Math.min(i + 65536, u8.length);
                    for (var j = i; j < end; j++) bin += String.fromCharCode(u8[j]);
                    bytesB64 += btoa(bin);
                }}
                return JSON.stringify({{
                    ads: r.ads,
                    diagnostics: r.diagnostics,
                    validation: r.validation,
                    report: r.report,
                    bytesB64: bytesB64
                }});
            }})()"#,
            options = options_json
        );
        let out: String = ctx
            .eval(script.as_str())
            .map_err(|e| anyhow!("convertToAdsResult 执行失败: {e:?}"))?;
        // 拆出 bytesB64（大）与元信息（小），避免二次全量 parse
        let mut v: serde_json::Value =
            serde_json::from_str(&out).context("ConvertResult JSON 解析失败")?;
        let b64 = v
            .get_mut("bytesB64")
            .and_then(|x| x.take().as_str().map(|s| s.to_string()))
            .ok_or_else(|| anyhow!("ConvertResult 缺 bytesB64"))?;
        let bytes = base64::engine::general_purpose::STANDARD
            .decode(b64.as_bytes())
            .context("ads bytes base64 解码失败")?;
        Ok((serde_json::to_string(&v)?, bytes))
    })
}

/// validateAds：ads JSON → {valid, errors, warnings}
pub fn validate_ads(ads_json: &str) -> Result<String> {
    with_mapper(|ctx| {
        feed_json(&ctx, ads_json)?;
        let out: String = ctx
            .eval(
                r#"(function() {
                    var ads = __takeJson();
                    return JSON.stringify(EdzMapper.validateAds(ads));
                })()"#,
            )
            .map_err(|e| anyhow!("validateAds 执行失败: {e:?}"))?;
        Ok(out)
    })
}

/// unpackAds：gzip 字节 → ads JSON（供 validate <file.ads>）
pub fn unpack_ads(bytes: &[u8]) -> Result<String> {
    with_mapper(|ctx| {
        let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
        // 同样分块喂
        let mut first = true;
        let mut off = 0;
        while off < b64.len() {
            let end = (off + CHUNK).min(b64.len());
            let script = format!(
                "__feedJson({:?}, {})",
                &b64[off..end],
                first
            );
            ctx.eval::<(), _>(script.as_str())
                .map_err(|e| anyhow!("feed 块失败: {e:?}"))?;
            first = false;
            off = end;
        }
        let out: String = ctx
            .eval(
                r#"(function() {
                    var bin = atob(__jsonB64); __jsonB64 = '';
                    var u8 = new Uint8Array(bin.length);
                    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
                    return JSON.stringify(EdzMapper.unpackAds(u8));
                })()"#,
            )
            .map_err(|e| anyhow!("unpackAds 执行失败: {e:?}"))?;
        Ok(out)
    })
}
