//! 本地审计日志（设计规格 §6.4）。
//!
//! 每条 CLI 命令与桥事件（import.result / import.confirmed）落一行 JSONL 到
//! `%LOCALAPPDATA%\edz\audit.log`：时间/命令/参数摘要/exit/错误码/耗时/关键结果元数据。
//! **绝不写 ads 全文与凭据**——结果只按白名单键抽取小元数据（材料数/字节数/弹窗状态等），
//! 凭据键（token/authorization/…）整棵子树剔除。agent 汇报须引用真实结果，`edz audit` 可查留痕。
//!
//! 纪律：
//! - 审计是 best-effort：写失败绝不影响命令本身（不 panic、不改 exit code）。
//! - 滚动上限默认 1MB：超限把当前文件转存 `audit.log.1`（只留一代），磁盘永不膨胀。
//! - `EDZ_AUDIT_DIR` 可重定向目录（e2e 隔离用）；`EDZ_AUDIT_MAX_BYTES` 可调上限（测试用）。
//! - 不依赖 dirs crate：瘦身档（--no-default-features）同样留痕。

use std::io::Write;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use serde_json::{json, Map, Value};

const DEFAULT_MAX_BYTES: u64 = 1_048_576;

/// 结果元数据白名单：只抽这些键的小标量值（任何深度 ≤3），其余一律不进日志。
/// 这保证 extract 的整包 JSON、readContext 的业务大对象、ads 全文都不可能落盘。
const META_KEYS: &[&str] = &[
    "output", "adsbytes", "materials", "parts", "assets", "expandedbytes", "compressedbytes",
    "filecount", "container", "wasmprofileok", "nativeprofileok", "valid", "materialcount",
    "modalfound", "port", "pid", "stopped", "ready", "installed", "file", "sourcefile",
    "bundle", "version", "ok", "reason", "count", "imported", "bytes", "name",
    "pass", "fail", "warn", "skip",
];

/// 凭据键（与扩展 F2 stripCredentials 同一集合，大小写不敏感）：整棵子树剔除。
const CREDENTIAL_KEYS: &[&str] = &[
    "token", "authorization", "accesstoken", "refreshtoken", "jwt", "password", "secret", "sessiontoken",
];

/// 本机「本地数据目录」——与 `bridge.rs` 用的 `dirs::data_local_dir()` **逐平台对齐**。
/// 不对齐的后果：macOS 上审计/工作目录落 `~/.local/share/edz`，而 bridge.json/serve.log
/// 落 `~/Library/Application Support/edz`，`edz info` 报的路径与排障要看的地方分家。
///
/// 不用 dirs crate：它是 `bridge` feature 的可选依赖，瘦身档（--no-default-features）也要留痕。
/// - Windows:   `%LOCALAPPDATA%`
/// - macOS:     `~/Library/Application Support`
/// - 其他 unix: `$XDG_DATA_HOME`，缺省 `~/.local/share`
fn data_local_dir() -> PathBuf {
    let env_path = |k: &str| {
        std::env::var_os(k).map(PathBuf::from).filter(|p| !p.as_os_str().is_empty())
    };
    if cfg!(windows) {
        env_path("LOCALAPPDATA")
    } else if cfg!(target_os = "macos") {
        env_path("HOME").map(|h| h.join("Library").join("Application Support"))
    } else {
        env_path("XDG_DATA_HOME")
            .or_else(|| env_path("HOME").map(|h| h.join(".local").join("share")))
    }
    .unwrap_or_else(|| PathBuf::from("."))
}

/// edz 本地基址（Windows `%LOCALAPPDATA%\edz` / macOS `~/Library/Application Support/edz`）。
/// doctor 的工作目录也落这里，避免污染调用方 cwd。
pub fn base_dir() -> PathBuf {
    if let Ok(d) = std::env::var("EDZ_AUDIT_DIR") {
        if !d.is_empty() { return PathBuf::from(d); }
    }
    data_local_dir().join("edz")
}

pub fn log_path() -> PathBuf { base_dir().join("audit.log") }
fn old_path() -> PathBuf { base_dir().join("audit.log.1") }

fn max_bytes() -> u64 {
    std::env::var("EDZ_AUDIT_MAX_BYTES").ok().and_then(|s| s.parse().ok()).unwrap_or(DEFAULT_MAX_BYTES)
}

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

/// epoch 毫秒 → UTC ISO 秒级（无 chrono 依赖；civil_from_days 算法）。
fn iso_utc(ms: u64) -> String {
    let secs = (ms / 1000) as i64;
    let days = secs.div_euclid(86400);
    let rem = secs.rem_euclid(86400);
    let (h, mi, s) = (rem / 3600, (rem % 3600) / 60, rem % 60);
    // Howard Hinnant civil_from_days：days since 1970-01-01 → y/m/d
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let doe = z.rem_euclid(146097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}T{h:02}:{mi:02}:{s:02}Z")
}

/// 字符安全截断（中文按字节切会 panic，skills.rs 同款教训）。
fn truncate(s: &str, n: usize) -> String {
    if s.chars().count() <= n { s.to_string() } else { s.chars().take(n).collect::<String>() + "…" }
}

fn basename(s: &str) -> String {
    s.rsplit(['/', '\\']).next().unwrap_or(s).to_string()
}

/// 参数摘要：flag 原样；路径只留文件名；内联 JSON 一律 `<json>`（防大载荷/adsUrl 落盘）。
pub fn summarize_args(args: &[String]) -> Vec<String> {
    args.iter().map(|a| {
        if a.starts_with('-') { truncate(a, 40) }
        else if a.starts_with('{') || a.starts_with('[') { "<json>".to_string() }
        else if a.contains('/') || a.contains('\\') { truncate(&basename(a), 120) }
        else { truncate(a, 80) }
    }).collect()
}

/// 结果元数据：白名单键 + 深度 ≤3 + 至多 24 项 + 字符串截断 + 凭据子树剔除。
pub fn summarize(data: &Value) -> Value {
    let mut out = Map::new();
    walk(data, 0, &mut out);
    Value::Object(out)
}

fn walk(v: &Value, depth: usize, out: &mut Map<String, Value>) {
    if depth > 3 || out.len() >= 24 { return; }
    match v {
        Value::Object(m) => {
            for (k, val) in m {
                if out.len() >= 24 { return; }
                let lk = k.to_lowercase();
                if CREDENTIAL_KEYS.contains(&lk.as_str()) { continue; }
                if META_KEYS.contains(&lk.as_str()) && !out.contains_key(&lk) {
                    match val {
                        Value::String(s) => { out.insert(lk.clone(), json!(truncate(s, 160))); }
                        Value::Number(_) | Value::Bool(_) => { out.insert(lk.clone(), val.clone()); }
                        Value::Array(a) => { out.insert(format!("{lk}Count"), json!(a.len())); }
                        _ => {}
                    }
                }
                if val.is_object() { walk(val, depth + 1, out); }
            }
        }
        _ => {}
    }
}

/// 追加一行 JSONL（best-effort）。超限先滚动：当前 → .1（覆盖旧一代），再写新文件。
fn append(entry: &Value) {
    let dir = base_dir();
    if std::fs::create_dir_all(&dir).is_err() { return; }
    let path = log_path();
    if let Ok(md) = std::fs::metadata(&path) {
        if md.len() > max_bytes() {
            let _ = std::fs::rename(&path, old_path());
        }
    }
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&path) {
        let _ = writeln!(f, "{entry}");
    }
}

/// 一条命令留痕（main 在 dispatch 后统一调）。
pub fn record_command(cmd: &str, args: &[String], exit: u8, ok: bool, error: Option<&str>, duration_ms: u128, meta: Value) {
    let ts = now_ms();
    append(&json!({
        "ts": ts, "time": iso_utc(ts), "kind": "cmd",
        "cmd": cmd, "args": summarize_args(args),
        "exit": exit, "ok": ok, "error": error,
        "durationMs": duration_ms as u64, "meta": meta,
    }));
}

/// 桥事件留痕（serve 守护进程侧：import.result / import.confirmed 等）。
pub fn record_event(event: &str, data: &Value) {
    let ts = now_ms();
    append(&json!({
        "ts": ts, "time": iso_utc(ts), "kind": "event",
        "event": event, "data": summarize(data),
    }));
}

/// 读最近 n 条（跨滚动代：.1 + 当前）。坏行跳过（日志被外部截断也不崩）。
pub fn tail(n: usize) -> Vec<Value> {
    let mut lines: Vec<String> = Vec::new();
    for p in [old_path(), log_path()] {
        if let Ok(s) = std::fs::read_to_string(&p) {
            lines.extend(s.lines().map(|l| l.to_string()));
        }
    }
    lines.iter().rev().take(n).rev()
        .filter_map(|l| serde_json::from_str(l).ok())
        .collect()
}

// ---- main 侧结果捕获（emit 统一出口写入，main 取走留痕） ----

use std::cell::RefCell;
thread_local! {
    static RESULT: RefCell<Option<(u8, bool, Option<String>, Value)>> = const { RefCell::new(None) };
}

/// stdout JSON 出口登记（ok/fail/emit 都经这里）。
pub fn set_result(exit: u8, v: &Value) {
    let ok = v["ok"].as_bool().unwrap_or(false);
    let err = v["error"]["code"].as_str().map(|s| s.to_string());
    let meta = summarize(&v["data"]);
    RESULT.with(|r| *r.borrow_mut() = Some((exit, ok, err, meta)));
}

/// 非 JSON 出口（help / mcp 成功）手工登记。
pub fn set_result_raw(exit: u8, ok: bool, error: Option<&str>) {
    RESULT.with(|r| *r.borrow_mut() = Some((exit, ok, error.map(|s| s.to_string()), json!({}))));
}

pub fn take_result() -> (u8, bool, Option<String>, Value) {
    RESULT.with(|r| r.borrow_mut().take()).unwrap_or((0, true, None, json!({})))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    /// 测试目录一律落仓内 target/（绝不写 C: 临时区），测完自删。
    fn test_dir(name: &str) -> PathBuf {
        let d = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../target/audit-test").join(name);
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn summarize_whitelist_credentials_truncation() {
        let big = "汉".repeat(500);
        let data = json!({
            "materials": 276, "adsBytes": 131_000_000u64,
            "output": "D:/somewhere/西门子.ads",
            "token": "SECRET-JWT", "nested": {"Authorization": "Bearer x", "valid": true},
            "report": {"parts": [{"name": "短名"}], "name": big},
            "adsFullText": {"huge": "should never appear"},
        });
        let s = summarize(&data);
        assert_eq!(s["materials"], 276);
        assert_eq!(s["adsbytes"], 131_000_000u64);
        assert_eq!(s["valid"], true);
        assert!(s.get("token").is_none());
        assert!(s.get("Authorization").is_none());
        assert!(s.get("adsFullText").is_none());
        assert!(s.get("huge").is_none());
        // 白名单字符串截断且字符安全（中文不 panic）
        let name = s["name"].as_str().unwrap();
        assert!(name.chars().count() <= 161);
    }

    #[test]
    fn args_summary_hides_json_and_paths() {
        let args = vec![
            "send".to_string(), "importAds".to_string(), "--args".to_string(),
            "{\"adsUrl\":\"http://127.0.0.1:47632/payload/SECRET\"}".to_string(),
            "D:\\样本\\大文件.edz".to_string(), "--wait".to_string(),
        ];
        let s = summarize_args(&args);
        assert_eq!(s[3], "<json>");
        assert_eq!(s[4], "大文件.edz");
        assert_eq!(s[2], "--args");
        assert!(!s.join(" ").contains("SECRET"));
    }

    #[test]
    fn iso_utc_known_epochs() {
        assert_eq!(iso_utc(0), "1970-01-01T00:00:00Z");
        assert_eq!(iso_utc(86_400_000), "1970-01-02T00:00:00Z");
        assert_eq!(iso_utc(1_700_000_000_000), "2023-11-14T22:13:20Z");
    }

    #[test]
    fn record_tail_and_rotation() {
        let d = test_dir("record-tail");
        std::env::set_var("EDZ_AUDIT_DIR", &d);
        std::env::set_var("EDZ_AUDIT_MAX_BYTES", "600");
        for i in 0..10 {
            record_command("convert", &["x.edz".into()], 0, true, None, i, json!({"materials": i}));
        }
        // 滚动发生过：.1 存在，当前文件不超上限太多
        assert!(d.join("audit.log.1").exists());
        assert!(std::fs::metadata(d.join("audit.log")).unwrap().len() <= 1200);
        let t = tail(3);
        assert_eq!(t.len(), 3);
        assert_eq!(t[2]["meta"]["materials"], 9);
        assert_eq!(t[2]["kind"], "cmd");
        assert!(t[0]["time"].as_str().unwrap().ends_with('Z'));
        record_event("import.confirmed", &json!({"ok": false, "reason": "cancelled", "materialCount": 1, "token": "x"}));
        let t = tail(1);
        assert_eq!(t[0]["kind"], "event");
        assert_eq!(t[0]["data"]["reason"], "cancelled");
        assert!(t[0]["data"].get("token").is_none());
        std::env::remove_var("EDZ_AUDIT_DIR");
        std::env::remove_var("EDZ_AUDIT_MAX_BYTES");
        let _ = std::fs::remove_dir_all(&d);
    }
}
