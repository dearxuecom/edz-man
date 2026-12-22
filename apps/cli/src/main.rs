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

use edz_cli::audit;
use edz_cli::embed;
mod skills;
#[cfg(feature = "bridge")]
use edz_cli::bridge;
#[cfg(feature = "bridge")]
mod doctor;
mod mcp;

const PROTOCOL: u32 = 1;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let cmd = args.first().map(|s| s.as_str()).unwrap_or("");
    let start = std::time::Instant::now();
    let code = dispatch(cmd, &args);
    // 审计留痕（spec §6.4）：best-effort，绝不影响命令结果。exit 以统一出口登记为准
    // （ok/fail/emit 均经 audit::set_result；help/mcp 等非 JSON 出口手工登记）。
    // mcp 是长驻 server，每条 tool 调用由子进程各自留痕，这里只记 server 生命周期一条。
    let (exit, ok, err, meta) = audit::take_result();
    audit::record_command(cmd, &args[1.min(args.len())..], exit, ok, err.as_deref(), start.elapsed().as_millis(), meta);
    code
}

fn dispatch(cmd: &str, args: &[String]) -> ExitCode {
    match cmd {
        "info" => cmd_info(),
        "probe" => cmd_file_op(&args, Op::Probe),
        "extract" => cmd_file_op(&args, Op::Extract),
        "convert" => cmd_convert(&args),
        "validate" => cmd_validate(&args),
        "skills" => cmd_skills(&args),
        "audit" => cmd_audit(&args),
        #[cfg(feature = "bridge")]
        "bridge" => cmd_bridge(&args),
        #[cfg(feature = "bridge")]
        "import" => cmd_import(&args),
        #[cfg(feature = "bridge")]
        "doctor" => cmd_doctor(&args),
        "mcp" => match mcp::run() {
            Ok(()) => {
                audit::set_result_raw(0, true, None);
                ExitCode::SUCCESS
            }
            Err(e) => fail(1, "mcp.ioFailed", &format!("{e}")),
        },
        "" | "help" | "--help" | "-h" => {
            eprintln!("{}", USAGE);
            audit::set_result_raw(2, false, Some("usage.help"));
            ExitCode::from(2)
        }
        other => fail(2, "usage.unknownCommand", &format!("未知命令: {other}\n{USAGE}")),
    }
}

const USAGE: &str = "\
edz <command> [args]
  info                          版本/能力/protocol
  probe <file.edz|file.ema>              容器/部件数/预算判定（元数据档，不内联资产）
  extract <file.edz|file.ema> [-o out.json]  完整提取中间模型（native 档 2GB；缺省 stdout）
  convert <file.edz|file.ema> [-o out.ads] [--macros|--no-macros] [--unlinked-device-macros] [--name-wins] [--remark] [--supply-modes modes.json] [--wire-models pins.json] [--plc-map addresses.json] [--plc-attributes attributes.json] [--keep-plc-symbols]
                                --plc-attributes 从目标属性字典解析 PLC 地址码，自动开启宏
                                --keep-plc-symbols 保留原端点符号，缺少基准点时使用盒子轮廓
                                --supply-modes 按 materialNo、plug 明确选择双额定电源的 mode（AC 或 DC），自动开启宏
                                --plc-map 按物料号和完整端子代号导入项目 PLC 地址，自动开启宏
                                --wire-models 使用本地 ADS 引脚模型生成实验性导线，自动开启宏
                                --no-macros 跳过 EDZ 的宏，--unlinked-device-macros 保留设备窗口宏但不关联材料
                                完整转换 EDZ/EMA→ADS，默认生成宏（内嵌 mapper；缺省 <输入名>.ads）
  validate <file.ads>           ADS 结构校验（内嵌 zod 同源 schema）
  skills list|get|install       内嵌 agent 指令（get <core|commands|workflows> [--full] [--raw]）
  audit [--tail N]              本地审计留痕（命令/桥事件；不含 ads 全文与凭据）
  bridge serve [--daemon]       桥接服务（--daemon 后台守护无窗口；缺省前台）
  bridge status|send|stop       快照/发命令/停自家 serve（M2）
  import <file.edz|.ema|.ads> [--wait]  转换(若 edz/ema)+过桥开导入弹窗（入库人工点）
  doctor [--json] [--fix]       全链环境体检 D1-D13
  mcp                           stdio MCP server（命令面暴露为 tools，M3）
所有命令 stdout 输出 JSON。退出码 0/1/2/3/4/5 见设计规格 §3.2。";

enum Op {
    Probe,
    Extract,
}

fn ok(data: serde_json::Value) -> ExitCode {
    let v = json!({ "ok": true, "data": data });
    audit::set_result(0, &v);
    println!("{v}");
    ExitCode::SUCCESS
}

fn fail(code: u8, err_code: &str, message: &str) -> ExitCode {
    let v = json!({ "ok": false, "error": { "code": err_code, "message": message } });
    audit::set_result(code, &v);
    println!("{v}");
    ExitCode::from(code)
}

/// 带 data 的失败出口（convert 校验不过等）与 ok/fail 同一审计纪律。
fn emit(code: u8, v: serde_json::Value) -> ExitCode {
    audit::set_result(code, &v);
    println!("{v}");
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
        "commands": ["info", "probe", "extract", "convert", "validate", "skills", "audit", "bridge", "import", "doctor", "mcp"],
        "bridgeSubcommands": ["serve", "serve --daemon", "status", "send", "stop"],
        "skillsSubcommands": ["list", "get <core|commands|workflows> [--full] [--raw]", "install [--dir <目录>] [--force]"],
        "mapper": {
            "embedded": true,
            "sha256": embed::MAPPER_SHA.lines().next().unwrap_or("").split(' ').next().unwrap_or(""),
        },
        "skills": {
            "embedded": true,
            "bundle": skills::bundle(),
            "docs": skills::names(),
            "note": "agent 指令与 exe 同版本：edz skills get core",
        },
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
        "audit": {
            "enabled": true,
            "log": audit::log_path().to_string_lossy(),
            "note": "每条命令与桥事件留痕（时间/命令/exit/关键元数据）；不含 ads 全文与凭据",
        },
        "milestone": "M2-c"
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

#[cfg(feature = "bridge")]
fn rt() -> tokio::runtime::Runtime {
    tokio::runtime::Builder::new_multi_thread().enable_all().build().expect("tokio runtime")
}

#[cfg(feature = "bridge")]
fn cmd_bridge(args: &[String]) -> ExitCode {
    let sub = args.get(1).map(|s| s.as_str()).unwrap_or("");
    match sub {
        "serve" => {
            let mut port: Option<u16> = None;
            let mut daemon = false;
            let mut i = 2;
            while i < args.len() {
                if args[i] == "--port" {
                    i += 1;
                    port = args.get(i).and_then(|s| s.parse().ok());
                    if port.is_none() { return fail(2, "usage.missingValue", "--port 需要数字"); }
                } else if args[i] == "--daemon" || args[i] == "-d" {
                    daemon = true;
                } else { return fail(2, "usage.unknownFlag", &format!("未知参数: {}", args[i])); }
                i += 1;
            }
            if daemon {
                // 后台守护：detached 无窗口，父进程/控制台退出不影响；已在跑则幂等
                return match bridge::spawn_daemon(port) {
                    Ok(pid) => {
                        // 等就绪（最多 5s），把实际端口一并回报
                        let mut ready = false;
                        for _ in 0..20 {
                            std::thread::sleep(std::time::Duration::from_millis(250));
                            if rt().block_on(bridge::status()).is_ok() { ready = true; break; }
                        }
                        let disc = bridge::read_discovery();
                        ok(json!({
                            "pid": pid,
                            "ready": ready,
                            "port": disc.map(|d| d.port),
                            "log": bridge::log_path().to_string_lossy(),
                            "note": "后台守护已拉起（无窗口，关终端不影响）；扩展自动发现端口",
                        }))
                    }
                    Err(e) => fail(1, "bridge.spawnFailed", &format!("{e}")),
                };
            }
            match rt().block_on(bridge::serve(port)) {
                Ok(()) => ExitCode::SUCCESS,
                Err(e) => {
                    let msg = format!("{e}");
                    let code = if msg.contains("portExhausted") { "bridge.portExhausted" } else { "bridge.serveFailed" };
                    fail(1, code, &msg)
                }
            }
        }
        "stop" => {
            // 只停发现文件指向的自家 serve（校验 pid 命令行含 edz + bridge serve），绝不按映像名杀
            let d = match bridge::read_discovery() {
                Some(d) => d,
                None => return ok(json!({"stopped": false, "note": "无 serve 在跑（无发现文件）"})),
            };
            match bridge::stop_daemon(d.pid) {
                Ok(true) => ok(json!({"stopped": true, "pid": d.pid})),
                Ok(false) => ok(json!({"stopped": false, "pid": d.pid, "note": "pid 不是 edz serve（可能已被替换），未动它"})),
                Err(e) => fail(1, "bridge.stopFailed", &format!("{e}")),
            }
        }
        "status" => match rt().block_on(bridge::status()) {
            Ok(v) => ok(v),
            Err(e) => fail(3, "bridge.down", &format!("{e}")),
        },
        "send" => {
            let cmd = match args.get(2) { Some(c) => c.clone(), None => return fail(2, "usage.missingInput", "bridge send <command> [--args JSON] [--wait]") };
            let mut args_json = json!({});
            let mut wait = false;
            let mut i = 3;
            while i < args.len() {
                match args[i].as_str() {
                    "--args" => {
                        i += 1;
                        match args.get(i).and_then(|s| serde_json::from_str(s).ok()) {
                            Some(v) => args_json = v,
                            None => return fail(2, "usage.badJson", "--args 需要合法 JSON"),
                        }
                    }
                    "--wait" => wait = true,
                    a => return fail(2, "usage.unknownFlag", &format!("未知参数: {a}")),
                }
                i += 1;
            }
            match rt().block_on(bridge::send(&cmd, args_json, wait, 300)) {
                Ok(v) => {
                    if v["ok"].as_bool() == Some(false) {
                        emit(1, json!({"ok":false,"error":v["error"],"data":v["data"]}))
                    } else { ok(v) }
                }
                Err(e) => fail(3, "bridge.down", &format!("{e}")),
            }
        }
        _ => fail(2, "usage.unknownCommand", "bridge serve [--daemon]|status|send|stop"),
    }
}

#[cfg(feature = "bridge")]
fn cmd_doctor(args: &[String]) -> ExitCode {
    let fix = args.iter().any(|a| a == "--fix");
    let json_out = args.iter().any(|a| a == "--json");
    let (checks, any_fail) = rt().block_on(doctor::run(fix));
    if !json_out { doctor::print_human(&checks); }
    let arr: Vec<serde_json::Value> = checks.iter().map(|c| {
        json!({"id":c.id,"name":c.name,"status":c.status,"detail":c.detail,"remedy":c.remedy,"fixable":c.fixable})
    }).collect();
    let summary = json!({
        "pass": checks.iter().filter(|c| c.status=="pass").count(),
        "fail": checks.iter().filter(|c| c.status=="fail").count(),
        "warn": checks.iter().filter(|c| c.status=="warn").count(),
        "skip": checks.iter().filter(|c| c.status=="skip").count(),
    });
    if any_fail {
        emit(1, json!({"ok":false,"data":{"checks":arr,"summary":summary}}))
    } else {
        ok(json!({"checks":arr,"summary":summary}))
    }
}

#[cfg(feature = "bridge")]
fn cmd_import(args: &[String]) -> ExitCode {
    // edz import <file.edz|file.ema|file.ads> [--wait]：convert（若 edz）→ putPayload → send importAds → 等结果
    let input = match args.get(1) { Some(p) if !p.starts_with('-') => p.clone(), _ => return fail(2, "usage.missingInput", "import <file.edz|file.ema|file.ads>") };
    let wait = args.iter().any(|a| a == "--wait");
    let r = rt();

    // P2: 桥可达 + P3-P6 快照
    let snap = match r.block_on(bridge::status()) {
        Ok(v) => v,
        Err(e) => return fail(3, "bridge.down", &format!("{e}")),
    };
    if snap["ext"]["ok"].as_bool() != Some(true) {
        return fail(5, "ext.offline", "扩展未连接：开浏览器并启用扩展（doctor 可详查）");
    }

    // ads 字节：.ads 直接读；.edz 先 convert
    let ads_bytes: Vec<u8> = if input.ends_with(".ads") {
        match std::fs::read(&input) { Ok(b) => b, Err(e) => return fail(1, "input.unreadable", &format!("{e}")) }
    } else {
        let (bytes, filename) = match read_edz(&input) { Ok(v) => v, Err((c, code, msg)) => return fail(c, code, &msg) };
        let pkg = match edz_worker::convert_bytes(&bytes, &filename, &ResourceLimits::default()) {
            Ok(p) => p, Err(e) => return fail(1, "extract.failed", &format!("{e}")),
        };
        let inter = match serde_json::to_string(&pkg) { Ok(s) => s, Err(e) => return fail(1, "extract.serialize", &format!("{e}")) };
        drop(pkg); drop(bytes);
        let options = json!({"emitMacros": true, "nameOverride": "off", "emitExtensionRemark": true});
        match embed::convert_intermediate(&inter, &options.to_string()) {
            Ok(o) => o.ads_gz,
            Err(e) => return fail(1, "convert.failed", &format!("{e}")),
        }
    };

    // 大载荷 → 一次性 URL → importAds
    let url = match r.block_on(bridge::put_payload(&ads_bytes)) {
        Ok(u) => u, Err(e) => return fail(3, "bridge.payloadFailed", &format!("{e}")),
    };
    let res = match r.block_on(bridge::send("importAds", json!({"adsUrl": url}), wait, 300)) {
        Ok(v) => v, Err(e) => return fail(3, "bridge.sendFailed", &format!("{e}")),
    };
    if res["ok"].as_bool() == Some(false) {
        let code = res["error"]["code"].as_str().unwrap_or("import.failed");
        let exit = if code.starts_with("eleace.") || code.starts_with("design.") || code.starts_with("cap.") { 5 } else { 1 };
        return emit(exit, json!({"ok":false,"error":res["error"],"data":res["data"]}));
    }
    ok(json!({"import": res["data"], "reminder": "弹窗已开：请去浏览器勾选并人工点确定（入库永远人工）"}))
}

/// skills — 内嵌 agent 指令的读取与安装（薄壳化，设计规格 §5.1）。
/// stdout 契约不变：缺省 JSON；`get --raw` 是唯一例外（人读 markdown，与 doctor
/// 缺省人读表格同一惯例），要机器解析就别加 --raw。
fn cmd_skills(args: &[String]) -> ExitCode {
    let sub = args.get(1).map(|s| s.as_str()).unwrap_or("list");
    match sub {
        "list" => ok(skills::list_json()),
        "get" => {
            let mut name: Option<&str> = None;
            let mut raw = false;
            let mut full = false;
            let mut i = 2;
            while i < args.len() {
                match args[i].as_str() {
                    "--raw" => raw = true,
                    "--full" => full = true,
                    a if a.starts_with('-') => {
                        return fail(2, "usage.unknownFlag", &format!("未知参数: {a}"));
                    }
                    a => {
                        if name.is_some() {
                            return fail(2, "usage.extraArg", &format!("多余参数: {a}"));
                        }
                        name = Some(a);
                    }
                }
                i += 1;
            }
            let name = name.unwrap_or("core");
            match skills::get_json(name, full) {
                Some(v) => {
                    if raw {
                        audit::set_result_raw(0, true, None);
                        println!("{}", v["content"].as_str().unwrap_or(""));
                        ExitCode::SUCCESS
                    } else {
                        ok(v)
                    }
                }
                None => fail(
                    2,
                    "skills.unknownName",
                    &format!("未知文档: {name}（可选 {}）", skills::names().join("|")),
                ),
            }
        }
        "install" => {
            let mut dir: Option<String> = None;
            let mut force = false;
            let mut i = 2;
            while i < args.len() {
                match args[i].as_str() {
                    "--dir" => {
                        i += 1;
                        match args.get(i) {
                            Some(d) => dir = Some(d.clone()),
                            None => return fail(2, "usage.missingValue", "--dir 需要目录路径"),
                        }
                    }
                    "--force" => force = true,
                    a => return fail(2, "usage.unknownFlag", &format!("未知参数: {a}")),
                }
                i += 1;
            }
            match skills::install(dir.as_deref(), force) {
                Ok(v) => ok(v),
                Err(e) => fail(1, "skills.installFailed", &e),
            }
        }
        _ => fail(2, "usage.unknownCommand", "skills list|get <core|commands|workflows> [--full] [--raw]|install [--dir D] [--force]"),
    }
}

/// audit — 本地审计留痕查询（spec §6.4）。只读；agent 汇报引用真实结果用它对账。
fn cmd_audit(args: &[String]) -> ExitCode {
    let mut n: usize = 20;
    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--tail" => {
                i += 1;
                match args.get(i).and_then(|s| s.parse::<usize>().ok()) {
                    Some(v) if v > 0 => n = v.min(1000),
                    _ => return fail(2, "usage.missingValue", "--tail 需要正整数"),
                }
            }
            a => return fail(2, "usage.unknownFlag", &format!("未知参数: {a}")),
        }
        i += 1;
    }
    let entries = audit::tail(n);
    ok(json!({
        "log": audit::log_path().to_string_lossy(),
        "count": entries.len(),
        "entries": entries,
        "note": "留痕不含 ads 全文与凭据；kind=cmd 是命令，kind=event 是桥事件（import.result/import.confirmed）",
    }))
}

fn supply_mode_row(row: &serde_json::Value) -> bool {
    row.as_object().is_some_and(|o| o.len() == 3)
        && ["materialNo", "plug"]
            .iter()
            .all(|key| row[*key].as_str().is_some_and(|s| !s.trim().is_empty()))
        && matches!(row["mode"].as_str(), Some("AC" | "DC"))
}

#[test]
fn supply_mode_requires_explicit_scoped_choice() {
    let mut row = json!({"materialNo":"R", "plug":"X2", "mode":"AC"});
    assert!(supply_mode_row(&row));
    row["mode"] = json!("DC");
    assert!(supply_mode_row(&row));
    row["mode"] = json!("auto");
    assert!(!supply_mode_row(&row));
    assert!(!supply_mode_row(&json!({"materialNo":"R","mode":"DC"})));
    assert!(!supply_mode_row(&json!({"materialNo":"R","plug":" ","mode":"AC"})));
    assert!(!supply_mode_row(&json!({"materialNo":"R","plug":"X1","mode":"AC","variant":1})));
}

fn cmd_convert(args: &[String]) -> ExitCode {
    let mut input: Option<&str> = None;
    let mut output: Option<String> = None;
    let mut macros = true;
    let mut link_device_macros = true;
    let mut needs_macros = false;
    let mut wire_models = Vec::new();
    let mut plc_addresses = Vec::new();
    let mut supply_modes = Vec::new();
    let mut plc_attributes = None;
    let mut keep_plc_symbols = false;
    let mut name_wins = false;
    let mut remark = true;
    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "-o" | "--output" => {
                i += 1;
                match args.get(i) {
                    Some(p) => output = Some(p.clone()),
                    None => return fail(2, "usage.missingValue", "-o 需要输出路径"),
                }
            }
            "--macros" => macros = true,
            "--no-macros" => macros = false,
            "--unlinked-device-macros" => link_device_macros = false,
            "--keep-plc-symbols" => keep_plc_symbols = true,
            "--wire-models" | "--plc-map" | "--plc-attributes" | "--supply-modes" => {
                let flag = args[i].as_str();
                let (title, error) = match flag {
                    "--supply-modes" => ("双额定电源模式表", "input.supplyModes"),
                    "--plc-map" => ("PLC 地址表", "input.plcMap"),
                    "--plc-attributes" => ("目标属性字典", "input.plcAttributes"),
                    _ => ("引脚模型", "input.wireModels"),
                };
                i += 1;
                let Some(path) = args.get(i) else {
                    return fail(2, "usage.missingValue", &format!("{title}需要本地 JSON 文件路径"));
                };
                let mut buf = Vec::new();
                const LIMIT: u64 = 4 * 1024 * 1024;
                if let Err(e) = std::fs::File::open(path)
                    .and_then(|f| f.take(LIMIT + 1).read_to_end(&mut buf))
                {
                    return fail(1, "input.unreadable", &format!("无法读取{title} {e}"));
                }
                if buf.len() as u64 > LIMIT {
                    return fail(1, "input.tooLarge", &format!("{title}超过 4 MiB"));
                }
                let data = match serde_json::from_slice::<serde_json::Value>(&buf) {
                    Ok(v) if v.is_array() || (flag == "--plc-attributes" && v.is_object()) => v,
                    _ => return fail(1, error, &format!("{title}不是有效的 JSON 数据")),
                };
                if flag == "--plc-attributes" {
                    plc_attributes = Some(data);
                } else if let serde_json::Value::Array(rows) = data {
                    if rows.is_empty() {
                        return fail(1, error, &format!("{title}须为非空 JSON 数组"));
                    }
                    if flag == "--supply-modes" {
                        if !supply_modes.is_empty() || !rows.iter().all(supply_mode_row) {
                            return fail(1, error, "仅接受一份电源模式表，每行须含 materialNo、plug、mode（AC 或 DC）");
                        }
                        supply_modes = rows;
                    } else if flag == "--plc-map" {
                        plc_addresses = rows;
                    } else {
                        wire_models = rows;
                    }
                }
                needs_macros = true;
            }
            "--name-wins" => name_wins = true,
            "--remark" => remark = true,
            "--no-remark" => remark = false,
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
    if !macros && (needs_macros || input.to_ascii_lowercase().ends_with(".ema")) {
        return fail(2, "usage.conflict", "独立 EMA、供电模式、引脚或 PLC 映射需要宏，不能指定 --no-macros");
    }
    let output = output.unwrap_or_else(|| {
        let p = Path::new(input);
        p.with_extension("ads").to_string_lossy().to_string()
    });

    let (bytes, filename) = match read_edz(input) {
        Ok(v) => v,
        Err((c, code, msg)) => return fail(c, code, &msg),
    };

    // native 档提取（大文件唯一活路，F4）
    let pkg = match edz_worker::convert_bytes(&bytes, &filename, &ResourceLimits::default()) {
        Ok(p) => p,
        Err(e) => {
            let msg = format!("{e}");
            let code = if msg.contains("超") || msg.contains("过大") { "input.tooLarge" } else { "extract.failed" };
            return fail(1, code, &format!("提取失败: {msg}"));
        }
    };
    let inter_json = match serde_json::to_string(&pkg) {
        Ok(s) => s,
        Err(e) => return fail(1, "extract.serialize", &format!("序列化失败: {e}")),
    };
    drop(pkg);
    drop(bytes);

    let options = json!({
        "emitMacros": macros, "linkDeviceMacros": link_device_macros,
        "wireModels": wire_models,
        "plcAddresses": plc_addresses,
        "dualSupplyModes": supply_modes,
        "plcAttributes": plc_attributes,
        "keepPlcSymbols": keep_plc_symbols,
        "nameOverride": if name_wins { "name-wins" } else { "off" },
        "emitExtensionRemark": remark,
    });
    let outcome = match embed::convert_intermediate(&inter_json, &options.to_string()) {
        Ok(v) => v,
        Err(e) => return fail(1, "convert.failed", &format!("映射失败: {e}")),
    };
    drop(inter_json);

    // 小元数据 parse（ads 全文不再进 Rust serde，西门子 131MB 教训）
    let validation: serde_json::Value = serde_json::from_str(&outcome.validation)
        .unwrap_or(json!({"valid": false}));
    let diagnostics: serde_json::Value = serde_json::from_str(&outcome.diagnostics)
        .unwrap_or(json!([]));
    let report: serde_json::Value = serde_json::from_str(&outcome.report)
        .unwrap_or(json!({}));
    let valid = validation["valid"].as_bool().unwrap_or(false);

    if let Err(e) = std::fs::write(&output, &outcome.ads_gz) {
        return fail(1, "output.unwritable", &format!("无法写 {output}: {e}"));
    }

    let data = json!({
        "output": output,
        "adsBytes": outcome.ads_gz.len(),
        "materials": outcome.material_count,
        "validation": validation,
        "diagnostics": diagnostics,
        "report": report,
    });
    if valid {
        ok(data)
    } else {
        // 校验不过：产物已落盘供诊断，但 exit 1（与 mapper 语义一致：不 throw，交调用方裁决）
        emit(1, json!({ "ok": false, "error": { "code": "validation.failed", "message": "ADS 校验未通过，产物已落盘供诊断" }, "data": data }))
    }
}

fn cmd_validate(args: &[String]) -> ExitCode {
    let input = match args.get(1) {
        Some(p) if !p.starts_with('-') => p,
        _ => return fail(2, "usage.missingInput", "validate <file.ads>"),
    };
    if args.len() > 2 {
        return fail(2, "usage.extraArg", "validate 只接受一个文件参数");
    }
    let bytes = match std::fs::read(input) {
        Ok(b) => b,
        Err(e) => return fail(1, "input.unreadable", &format!("无法读取 {input}: {e}")),
    };
    let ads_json = match embed::unpack_ads(&bytes) {
        Ok(s) => s,
        Err(e) => return fail(1, "ads.unpackFailed", &format!("ADS 解包失败: {e}")),
    };
    let validation = match embed::validate_ads(&ads_json) {
        Ok(s) => s,
        Err(e) => return fail(1, "ads.validateFailed", &format!("校验执行失败: {e}")),
    };
    let v: serde_json::Value = serde_json::from_str(&validation).unwrap_or(json!({"valid":false}));
    let valid = v["valid"].as_bool().unwrap_or(false);
    if valid {
        ok(json!({ "file": input, "validation": v }))
    } else {
        emit(1, json!({ "ok": false, "error": { "code": "validation.failed", "message": "ADS 校验未通过" }, "data": { "file": input, "validation": v } }))
    }
}

fn cmd_file_op(args: &[String], op: Op) -> ExitCode {
    // 解析：<file.edz|file.ema> [-o out]（extract 支持 -o；probe 忽略多余参数报用法错）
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
