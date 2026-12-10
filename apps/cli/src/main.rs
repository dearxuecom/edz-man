//! edz — EDZ→ADS 单文件 CLI（M1：info / probe / extract）。
//!
//! 设计契约：docs/spec/agent-bridge-specification.md §3。
//! - stdout 一律 JSON：{ok, data} 或 {ok:false, error:{code, message}}
//! - 退出码：0 成功 / 1 业务失败 / 2 用法错 / 3 桥不可达 / 4 用户拒绝 / 5 先决条件不满足
//! - 人读信息走 stderr，stdout 只留给机器。

use std::io::Read;
use std::path::Path;
use std::process::ExitCode;

use edz_worker::limits::ResourceLimits;
use serde_json::json;

const PROTOCOL: u32 = 1;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let cmd = args.first().map(|s| s.as_str()).unwrap_or("");
    match cmd {
        "info" => cmd_info(),
        "probe" => cmd_file_op(&args, Op::Probe),
        "extract" => cmd_file_op(&args, Op::Extract),
        "" | "help" | "--help" | "-h" => {
            eprintln!("{}", USAGE);
            ExitCode::from(2)
        }
        other => fail(2, "usage.unknownCommand", &format!("未知命令: {other}\n{USAGE}")),
    }
}

const USAGE: &str = "\
edz <command> [args]
  info                          版本/能力/protocol
  probe <file.edz>              容器/部件数/预算判定（元数据档，不内联资产）
  extract <file.edz> [-o out.json]  完整提取中间模型（native 档 2GB；缺省 stdout）
所有命令 stdout 输出 JSON。退出码 0/1/2/3/4/5 见设计规格 §3.2。";

enum Op {
    Probe,
    Extract,
}

fn ok(data: serde_json::Value) -> ExitCode {
    println!("{}", json!({ "ok": true, "data": data }));
    ExitCode::SUCCESS
}

fn fail(code: u8, err_code: &str, message: &str) -> ExitCode {
    println!(
        "{}",
        json!({ "ok": false, "error": { "code": err_code, "message": message } })
    );
    ExitCode::from(code)
}

fn cmd_info() -> ExitCode {
    ok(json!({
        "name": "edz",
        "version": env!("CARGO_PKG_VERSION"),
        "protocol": PROTOCOL,
        "engine": {
            "edzWorker": edz_worker::get_version(),
        },
        "commands": ["info", "probe", "extract"],
        "limits": {
            "native": {
                "maxCompressedBytes": ResourceLimits::default().max_compressed_size,
                "maxExpandedBytes": ResourceLimits::default().max_expanded_size,
                "maxFileCount": ResourceLimits::default().max_file_count,
            },
            "wasm": {
                "maxExpandedBytes": ResourceLimits::wasm().max_expanded_size,
            }
        },
        "milestone": "M1-a"
    }))
}

fn read_edz(path: &str) -> Result<(Vec<u8>, String), (u8, &'static str, String)> {
    let p = Path::new(path);
    let filename = p
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| path.to_string());
    let mut buf = Vec::new();
    std::fs::File::open(p)
        .and_then(|mut f| f.read_to_end(&mut buf))
        .map_err(|e| (1u8, "input.unreadable", format!("无法读取 {path}: {e}")))?;
    Ok((buf, filename))
}

fn cmd_file_op(args: &[String], op: Op) -> ExitCode {
    // 解析：<file.edz> [-o out]（extract 支持 -o；probe 忽略多余参数报用法错）
    let mut input: Option<&str> = None;
    let mut output: Option<&str> = None;
    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "-o" | "--output" => {
                i += 1;
                output = args.get(i).map(|s| s.as_str());
                if output.is_none() {
                    return fail(2, "usage.missingValue", "-o 需要输出路径");
                }
            }
            a if a.starts_with('-') => {
                return fail(2, "usage.unknownFlag", &format!("未知参数: {a}"));
            }
            a => {
                if input.is_some() {
                    return fail(2, "usage.extraArg", &format!("多余参数: {a}"));
                }
                input = Some(a);
            }
        }
        i += 1;
    }
    let input = match input {
        Some(p) => p,
        None => return fail(2, "usage.missingInput", USAGE),
    };
    if matches!(op, Op::Probe) && output.is_some() {
        return fail(2, "usage.unsupportedFlag", "probe 不支持 -o");
    }

    let (bytes, filename) = match read_edz(input) {
        Ok(v) => v,
        Err((c, code, msg)) => return fail(c, code, &msg),
    };

    match op {
        Op::Probe => {
            // 元数据档：不内联资产，快速判定容器/规模/预算（与 WASM probe_edz 同语义）
            let pkg = match edz_worker::convert_bytes(&bytes, &filename, &ResourceLimits::metadata_only()) {
                Ok(p) => p,
                Err(e) => return fail(1, "probe.failed", &format!("探测失败: {e}")),
            };
            let expanded = pkg.metadata.expanded_bytes;
            let native_ok = expanded <= ResourceLimits::default().max_expanded_size;
            ok(json!({
                "sourceFile": filename,
                "compressedBytes": bytes.len(),
                "container": pkg.metadata.container,
                "fileCount": pkg.metadata.file_count,
                "expandedBytes": expanded,
                "parts": pkg.parts.len(),
                "assets": pkg.assets.len(),
                "wasmProfileOk": expanded <= ResourceLimits::wasm().max_expanded_size,
                "nativeProfileOk": native_ok,
                "diagnostics": pkg.metadata.diagnostics,
            }))
        }
        Op::Extract => {
            let pkg = match edz_worker::convert_bytes(&bytes, &filename, &ResourceLimits::default()) {
                Ok(p) => p,
                Err(e) => {
                    let msg = format!("{e}");
                    let code = if msg.contains("超") || msg.contains("limit") || msg.contains("过大") {
                        "input.tooLarge"
                    } else {
                        "extract.failed"
                    };
                    return fail(1, code, &format!("提取失败: {msg}"));
                }
            };
            let value = match serde_json::to_value(&pkg) {
                Ok(v) => v,
                Err(e) => return fail(1, "extract.serialize", &format!("序列化失败: {e}")),
            };
            match output {
                Some(path) => {
                    if let Err(e) = std::fs::write(path, serde_json::to_vec(&value).unwrap()) {
                        return fail(1, "output.unwritable", &format!("无法写 {path}: {e}"));
                    }
                    ok(json!({
                        "output": path,
                        "parts": pkg.parts.len(),
                        "assets": pkg.assets.len(),
                        "expandedBytes": pkg.metadata.expanded_bytes,
                        "diagnostics": pkg.metadata.diagnostics.len(),
                    }))
                }
                None => ok(value),
            }
        }
    }
}
