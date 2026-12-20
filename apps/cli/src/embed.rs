//! 内嵌 mapper（QuickJS）执行层。
//!
//! 同源保证：embed/mapper.iife.js 由 scripts/build-mapper-iife.mjs 从
//! packages/ads-mapper/dist/index.js（扩展/web 同一份 dist）打包，
//! --check 校验 sha256。本文件只 include_str!，不复制任何 mapper 逻辑。
//!
//! 大载荷内存策略（西门子 131MB ads 两次 OOM 的教训）：
//! - 入：Rust 把 UTF-8 字节直接拷成 JS Uint8Array（TypedArray::new_copy），
//!   JS 侧 TextDecoder 一次性 decode + JSON.parse，零 base64。
//! - 出：**分段序列化**。整包 JSON.stringify(131MB) 的字符串在 QuickJS 里是
//!   UTF-16（~232MB），加 TextEncoder 输出与对象树同时驻堆必超 2GB。
//!   改为 Rust 驱动逐键/逐条 __jsonBytes 拷出（最大单条 layout ~915KB），
//!   拷完即释放 JS 字符串；ads 对象树在压缩前整体 drop + run_gc。
//! - gzip 在 Rust 侧（flate2/zlib-rs，与 pako 同为 zlib 格式），JS 堆不再背
//!   pako 的输入副本 + 输出 + 内部窗口。
//! - 结果只回小对象（materialCount/diagnostics/validation/report），
//!   131MB ads 全文不再进 Rust serde 二次 parse。

use anyhow::{anyhow, Context, Result};
use rquickjs::{Array, Context as JsContext, Ctx, Function, Object, Runtime, TypedArray, Value};

pub const MAPPER_JS: &str = include_str!("../embed/mapper.iife.js");
pub const MAPPER_SHA: &str = include_str!("../embed/mapper.iife.sha256");

/// convert 结果：ads gzip 字节 + 小元数据（不含 ads 全文）。
pub struct ConvertOutcome {
    pub ads_gz: Vec<u8>,
    pub material_count: usize,
    pub diagnostics: String,
    pub validation: String,
    pub report: String,
}

/// 在 QuickJS 里执行 `f`（可访问全局 EdzMapper 与 __helpers）。
fn with_mapper<F, T>(f: F) -> Result<T>
where
    F: FnOnce(Ctx) -> Result<T>,
{
    let rt = Runtime::new().context("QuickJS runtime 创建失败")?;
    // 峰值在 mapToAds 阶段（72MB 中间模型对象树 + ads 树 + mapper 索引）。
    // 分段序列化后 stringify 峰值只剩单条资源（<1MB），2GB 足够且留余量。
    rt.set_memory_limit(2 * 1024 * 1024 * 1024);
    rt.set_max_stack_size(8 * 1024 * 1024);
    let ctx = JsContext::full(&rt).context("QuickJS context 创建失败")?;
    ctx.with(|ctx| {
        ctx.eval::<(), _>(MAPPER_JS)
            .map_err(|e| anyhow!("mapper IIFE 加载失败: {e:?}"))?;
        // __parseBytes(u8)：UTF-8 字节 → JSON 对象（TextDecoder polyfill 在 banner）
        // __jsonBytes(obj)：对象 → JSON.stringify → UTF-8 Uint8Array
        ctx.eval::<(), _>(
            r#"
            function __parseBytes(u8) { return JSON.parse(new TextDecoder().decode(u8)); }
            function __jsonBytes(obj) { return new TextEncoder().encode(JSON.stringify(obj)); }
            "#,
        )
        .map_err(|e| anyhow!("helper 注入失败: {e:?}"))?;
        f(ctx)
    })
}

/// eval/call 失败时抓 QuickJS 异常对象（name/message/stack），避免只报干瘪的 "Exception"
fn eval_err(ctx: &Ctx, stage: &str, e: rquickjs::Error) -> anyhow::Error {
    if matches!(e, rquickjs::Error::Exception) {
        let exc = ctx.catch();
        let (name, msg, stack) = exc
            .as_object()
            .map(|o| {
                (
                    o.get::<_, String>("name").unwrap_or_default(),
                    o.get::<_, String>("message").unwrap_or_default(),
                    o.get::<_, String>("stack").unwrap_or_default(),
                )
            })
            .unwrap_or_default();
        anyhow!("{stage}: {name}: {msg}\n{stack}")
    } else {
        anyhow!("{stage}: {e:?}")
    }
}

/// Rust 字节 → JS Uint8Array（一次 memcpy，无 base64）
fn bytes_to_js<'js>(ctx: &Ctx<'js>, bytes: &[u8]) -> Result<TypedArray<'js, u8>> {
    TypedArray::new_copy(ctx.clone(), bytes).context("JS Uint8Array 分配失败（内存不足？）")
}

/// JS Uint8Array → Rust 字节（拷出后 JS 侧引用随作用域释放）
fn js_to_bytes(v: Value<'_>) -> Result<Vec<u8>> {
    let ta = TypedArray::<u8>::from_value(v).map_err(|e| anyhow!("返回值不是 Uint8Array: {e:?}"))?;
    let ab = ta.arraybuffer().context("取 ArrayBuffer 失败")?;
    // SAFETY: 拷出期间不跑任何 JS；to_vec 完成后才可能再进引擎。
    let bytes = unsafe { ab.as_bytes() }
        .ok_or_else(|| anyhow!("ArrayBuffer 已 detach"))?
        .to_vec();
    Ok(bytes)
}

fn mapper_obj<'js>(ctx: &Ctx<'js>) -> Result<Object<'js>> {
    ctx.globals()
        .get::<_, Object>("EdzMapper")
        .map_err(|e| anyhow!("EdzMapper 全局缺失: {e:?}"))
}

fn call_helper<'js>(ctx: &Ctx<'js>, name: &str, arg: Value<'js>) -> Result<Value<'js>> {
    let f: Function = ctx
        .globals()
        .get(name)
        .map_err(|e| anyhow!("helper {name} 缺失: {e:?}"))?;
    f.call((arg,))
        .map_err(|e| eval_err(ctx, &format!("{name} 执行失败"), e))
}

/// 对象 → JSON UTF-8 字节（JS 侧 stringify+encode，Rust 拷出后立即释放 JS 引用）
fn obj_to_json_bytes<'js>(ctx: &Ctx<'js>, obj: Value<'js>) -> Result<Vec<u8>> {
    let out = call_helper(ctx, "__jsonBytes", obj)?;
    js_to_bytes(out)
}

/// 分段序列化：顶层逐键、资源数组逐条整体 stringify 拷出，Rust 侧拼回完整 JSON。
/// 与整包 JSON.stringify 字节级一致（键序 = JS 插入序，无空格）。
///
/// 粒度选择（西门子实测教训）：
/// - 不能整包 stringify：131MB 字符串 UTF-16 ~232MB + encode 副本 + 对象树超 2GB。
/// - 也不能逐标量 stringify：11k 字符串 + 10k 键 ≈ 4 万次 FFI，debug 档分钟级。
/// - 正确粒度 = **资源数组逐条**（layouts 235 条最大 915KB / materials 276 条最大 1.6KB），
///   FFI 次数 ≈ 资源总数（~800），峰值 JS 堆增量 = 最大单条（<1MB）。
/// 小标量/小对象（<64KB 估算）直接整体 stringify；大对象/大数组才递归拆分。
fn serialize_ads_chunked<'js>(ctx: &Ctx<'js>, ads: &Value<'js>) -> Result<Vec<u8>> {
    let mut out: Vec<u8> = Vec::with_capacity(1 << 20);
    serialize_value(ctx, ads, &mut out)?;
    Ok(out)
}

/// 估算值的 JSON 体量上界（字符数）：字符串按长度×2+2（UTF-16 最坏全转义），
/// 对象/数组递归求和。只用于决定拆分粒度，不要求精确。
fn approx_size(v: &Value) -> usize {
    if v.is_string() {
        return v.as_string().map(|s| s.to_string().map(|t| t.len() * 2 + 2).unwrap_or(0)).unwrap_or(0);
    }
    if let Some(arr) = v.as_array() {
        let mut sum = 2;
        for i in 0..arr.len() {
            if let Ok(item) = arr.get::<Value>(i) {
                sum += approx_size(&item) + 1;
            }
        }
        return sum;
    }
    if let Some(obj) = v.as_object() {
        if v.is_function() {
            return 0;
        }
        let mut sum = 2;
        if let Ok(keys) = obj.keys::<String>().collect::<rquickjs::Result<Vec<_>>>() {
            for k in keys {
                sum += k.len() * 2 + 4;
                if let Ok(val) = obj.get::<_, Value>(k.as_str()) {
                    sum += approx_size(&val);
                }
            }
        }
        return sum;
    }
    16 // 数字/布尔/null 上界
}

const CHUNK_THRESHOLD: usize = 64 * 1024; // 估算超 64KB 才拆分

fn serialize_value<'js>(ctx: &Ctx<'js>, v: &Value<'js>, out: &mut Vec<u8>) -> Result<()> {
    // 小值（含小对象/小数组/字符串/标量）：一次 __jsonBytes 整体拷出
    if approx_size(v) <= CHUNK_THRESHOLD {
        let bytes = obj_to_json_bytes(ctx, v.clone())?;
        out.extend_from_slice(&bytes);
        return Ok(());
    }
    // 大数组：逐条递归（每条资源整体或再拆）
    if let Some(arr) = v.as_array() {
        out.push(b'[');
        let n = arr.len();
        for i in 0..n {
            if i > 0 {
                out.push(b',');
            }
            let item: Value = arr.get(i).context("读数组元素失败")?;
            if item.is_undefined() || item.is_function() {
                out.extend_from_slice(b"null");
            } else {
                serialize_value(ctx, &item, out)?;
            }
        }
        out.push(b']');
        return Ok(());
    }
    // 大对象：逐键递归
    if let Some(obj) = v.as_object() {
        out.push(b'{');
        let keys: Vec<String> = obj.keys::<String>().collect::<rquickjs::Result<_>>()?;
        let mut first = true;
        for k in keys {
            let val: Value = obj.get(k.as_str()).context("读对象键失败")?;
            if val.is_undefined() || val.is_function() {
                continue;
            }
            if !first {
                out.push(b',');
            }
            first = false;
            let key_js = rquickjs::String::from_str(ctx.clone(), &k)?;
            let key_bytes = obj_to_json_bytes(ctx, key_js.into_value())?;
            out.extend_from_slice(&key_bytes);
            out.push(b':');
            serialize_value(ctx, &val, out)?;
        }
        out.push(b'}');
        return Ok(());
    }
    // 大字符串（>64KB 估算）：整体 stringify 也只此一份，直接拷
    let bytes = obj_to_json_bytes(ctx, v.clone())?;
    out.extend_from_slice(&bytes);
    Ok(())
}

/// 中间模型 JSON → ConvertOutcome（gzip 字节 + 小元数据）。
/// 分阶段执行压峰值：parse → map → 诊断/报告/校验 → 分段序列化 ads →
/// drop ads 树 + run_gc → Rust flate2 压缩。
pub fn convert_intermediate(inter_json: &str, options_json: &str) -> Result<ConvertOutcome> {
    with_mapper(|ctx| {
        // 1) 中间模型字节直喂 → JS 对象
        let u8in = bytes_to_js(&ctx, inter_json.as_bytes())?;
        let inter = call_helper(&ctx, "__parseBytes", u8in.into_value())?;

        // 2) new AdsMapper(opts).mapToAds(inter)
        // Options can include a user-supplied variant file. Parse only JSON.
        let opts_bytes = bytes_to_js(&ctx, options_json.as_bytes())?;
        let opts = call_helper(&ctx, "__parseBytes", opts_bytes.into_value())?;
        let ctor_val: Value = mapper_obj(&ctx)?.get("AdsMapper")?;
        let ctor = ctor_val
            .into_constructor()
            .ok_or_else(|| anyhow!("AdsMapper 不是构造器"))?;
        let mapper: Object = ctor
            .construct((opts,))
            .map_err(|e| eval_err(&ctx, "AdsMapper 构造失败", e))?;
        let map_fn: Function = mapper.get("mapToAds")?;
        let mut args = rquickjs::function::Args::new(ctx.clone(), 1);
        args.this(mapper.clone())?;
        args.push_arg(inter)?; // inter 所有权移入 JS 调用
        let ads: Value = map_fn
            .call_arg(args)
            .map_err(|e| eval_err(&ctx, "mapToAds 执行失败", e))?;
        ctx.run_gc();

        // 3) 诊断/报告/校验（小对象，__jsonBytes 拷出）
        let diag_fn: Function = mapper.get("getDiagnostics")?;
        let mut a = rquickjs::function::Args::new(ctx.clone(), 0);
        a.this(mapper.clone())?;
        let diag_v: Value = diag_fn.call_arg(a).map_err(|e| eval_err(&ctx, "getDiagnostics 失败", e))?;
        let diagnostics = String::from_utf8(obj_to_json_bytes(&ctx, diag_v)?).context("diagnostics 非 UTF-8")?;

        let report_fn: Function = mapper.get("getReport")?;
        let mut a = rquickjs::function::Args::new(ctx.clone(), 0);
        a.this(mapper.clone())?;
        let report_v: Value = report_fn.call_arg(a).map_err(|e| eval_err(&ctx, "getReport 失败", e))?;
        let report = String::from_utf8(obj_to_json_bytes(&ctx, report_v)?).context("report 非 UTF-8")?;
        drop(mapper); // 释放索引 Map（brandById/partById 等）
        ctx.run_gc();

        let validate_fn: Function = mapper_obj(&ctx)?.get("validateAds")?;
        let validation_v: Value = validate_fn
            .call((ads.clone(),))
            .map_err(|e| eval_err(&ctx, "validateAds 失败", e))?;
        let validation = String::from_utf8(obj_to_json_bytes(&ctx, validation_v)?).context("validation 非 UTF-8")?;

        // materialCount 在释放前取
        let material_count = ads
            .as_object()
            .and_then(|o| o.get::<_, Array>("materials").ok())
            .map(|a| a.len())
            .unwrap_or(0);

        // 4) 分段序列化 ads → Rust Vec<u8>（JS 堆峰值 = 最大单条资源）
        let ads_json = serialize_ads_chunked(&ctx, &ads)?;

        // 5) 释放 ads 对象树后再压缩（JS 堆此时只剩 mapper IIFE 本身）
        drop(ads);
        ctx.run_gc();
        let ads_gz = gzip_bytes(&ads_json)?;
        drop(ads_json);

        Ok(ConvertOutcome { ads_gz, material_count, diagnostics, validation, report })
    })
}

/// Rust gzip（zlib-rs 后端，与 pako 同为 zlib 格式；level 6 = pako 默认）。
fn gzip_bytes(data: &[u8]) -> Result<Vec<u8>> {
    use flate2::write::GzEncoder;
    use flate2::Compression;
    use std::io::Write;
    let mut enc = GzEncoder::new(Vec::with_capacity(data.len() / 8), Compression::new(6));
    enc.write_all(data).context("gzip 写入失败")?;
    enc.finish().context("gzip 收尾失败")
}

/// validateAds：ads JSON → {valid, errors, warnings} JSON
pub fn validate_ads(ads_json: &str) -> Result<String> {
    with_mapper(|ctx| {
        let u8in = bytes_to_js(&ctx, ads_json.as_bytes())?;
        let ads = call_helper(&ctx, "__parseBytes", u8in.into_value())?;
        let validate_fn: Function = mapper_obj(&ctx)?.get("validateAds")?;
        let out: Value = validate_fn
            .call((ads,))
            .map_err(|e| eval_err(&ctx, "validateAds 执行失败", e))?;
        let bytes = obj_to_json_bytes(&ctx, out)?;
        String::from_utf8(bytes).context("validation JSON 非 UTF-8")
    })
}

/// unpackAds：gzip 字节 → ads JSON（供 validate <file.ads>）。
/// 解包在 Rust（flate2），JSON.parse 在 JS；大 ads 同样分段序列化拷出。
pub fn unpack_ads(bytes: &[u8]) -> Result<String> {
    use flate2::read::GzDecoder;
    use std::io::Read;
    let mut dec = GzDecoder::new(bytes);
    let mut json = String::new();
    dec.read_to_string(&mut json).context("ads gzip 解压失败")?;
    // 结构合法性仍走 mapper 同源 unpackAds 校验 format 字段：
    // 这里只验 format 头，避免 131MB 再进 JS parse+stringify 往返。
    if !json.contains("\"format\":\"ea-part-ads\"") && !json.contains("\"format\": \"ea-part-ads\"") {
        return Err(anyhow!("无效的ADS格式（缺 ea-part-ads format 头）"));
    }
    Ok(json)
}