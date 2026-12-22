//! edz mcp — stdio MCP server（设计规格 §3.2 / §5，M3）。
//!
//! 把 CLI 命令面暴露为 MCP tools，任何 MCP 宿主（WorkBuddy/Claude/…）配一条即接入。
//! 实现：JSON-RPC 2.0 over stdio（newline-delimited），无第三方 MCP SDK 依赖。
//! 协议面：initialize / tools/list / tools/call / ping（MCP 2024-11-05 核心子集）。
//!
//! 安全边界不变：tools 只是 CLI 命令的结构化包装——
//! importAds 仍只开弹窗（L2），入库永远人工（L3）；readContext 只读白名单（L1）。
//! 每个 tool 复用子进程 `edz <cmd>`（自身 exe），stdout JSON 原样透传，
//! 退出码语义映射进 isError + 文本，宿主无需理解 exit code。

use std::io::{BufRead, Write};
use std::process::Command;

use serde_json::{json, Value};

const PROTOCOL_VERSION: &str = "2024-11-05";

/// tool 定义：name → (description, inputSchema, CLI 参数构造器)
struct ToolDef {
    name: &'static str,
    description: &'static str,
    schema: Value,
}

fn tools() -> Vec<ToolDef> {
    vec![
        ToolDef {
            name: "edz_info",
            description: "CLI 版本/能力/protocol 自检（P1）。任何工作流第一步。",
            schema: json!({"type":"object","properties":{}}),
        },
        ToolDef {
            name: "edz_skills",
            description: "读本 exe 内嵌的 agent 指令（与 CLI 同版本，杜绝 skill 漂移）。省略 name → 文档清单；name=core 是工作流/硬规矩/错误处置表（任何工作流前先读）；commands=命令面速查；workflows=端到端示例。full=true 一次拿全部（体量大几倍）。",
            schema: json!({"type":"object","properties":{
                "name":{"type":"string","description":"core | commands | workflows（省略则列清单）"},
                "full":{"type":"boolean","description":"附带其余文档（默认 false）"}
            }}),
        },
        ToolDef {
            name: "edz_probe",
            description: "探测 EDZ 容器/部件数/预算判定（不内联资产，秒级）。大文件转换前先 probe。",
            schema: json!({"type":"object","properties":{"file":{"type":"string","description":"EDZ 文件绝对路径"}},"required":["file"]}),
        },
        ToolDef {
            name: "edz_convert",
            description: "EDZ→ADS 完整转换（本地 exe，大文件照转）。返回材料数/诊断/校验/报告摘要。",
            schema: json!({"type":"object","properties":{
                "file":{"type":"string","description":"EDZ 文件绝对路径"},
                "output":{"type":"string","description":"输出 .ads 路径（缺省 <输入名>.ads）"},
                "macros":{"type":"boolean","description":"是否产出宏资源（默认 true，独立 EMA 必须启用）"},
                "nameWins":{"type":"boolean","description":"名称冲突时 EDZ 名优先（默认 false）"}
            },"required":["file"]}),
        },
        ToolDef {
            name: "edz_validate",
            description: "ADS 结构校验（内嵌同源 zod schema）。",
            schema: json!({"type":"object","properties":{"file":{"type":"string","description":".ads 文件路径"}},"required":["file"]}),
        },
        ToolDef {
            name: "edz_doctor",
            description: "全链环境体检 D1-D13（桥/浏览器/扩展/登录/design 页/能力/引擎/宿主技能/PATH/磁盘余量）。排障第一步。fix=true 只修自有组件：拉起 serve、装宿主技能薄壳；绝不碰浏览器/PATH/用户文件。",
            schema: json!({"type":"object","properties":{"fix":{"type":"boolean","description":"自动修可修项（只 serve/临时文件）"}}}),
        },
        ToolDef {
            name: "edz_bridge_status",
            description: "桥快照（P2-P6）：serve/扩展连接/登录/design 页/能力。写链前必调。",
            schema: json!({"type":"object","properties":{}}),
        },
        ToolDef {
            name: "edz_bridge_serve",
            description: "拉起桥接服务（后台守护，无窗口，关终端不影响；已在跑则幂等）。bridge_status 报 bridge.down 时用。",
            schema: json!({"type":"object","properties":{"port":{"type":"number","description":"端口（缺省 47632，占用自动顺延）"}}}),
        },
        ToolDef {
            name: "edz_import",
            description: "转换(若 edz)+过桥开 eleace 导入弹窗。只开弹窗不入库——入库永远由用户在弹窗人工点确定。返回 materialCount 后必须提醒用户去浏览器确认。",
            schema: json!({"type":"object","properties":{"file":{"type":"string","description":"EDZ 或 .ads 文件路径"}},"required":["file"]}),
        },
        ToolDef {
            name: "edz_audit",
            description: "本地审计留痕（最近 N 条命令/桥事件：时间/命令/exit/关键元数据）。汇报结果前对账用；不含 ads 全文与凭据。",
            schema: json!({"type":"object","properties":{
                "tail":{"type":"number","description":"最近条数（默认 20，上限 1000）"}
            }}),
        },
        ToolDef {
            name: "edz_read_context",
            description: "eleace 私库只读查询（L1 免确认）。key: loginInfo/organizations/folderTree/recentProjects/symbolLibraries/pageTypes/materials。",
            schema: json!({"type":"object","properties":{
                "key":{"type":"string","description":"白名单查询键"},
                "body":{"type":"object","description":"可选 body 覆盖（如 materials 的分页）"}
            },"required":["key"]}),
        },
    ]
}

/// tool 调用 → 子进程 CLI 参数
fn build_args(name: &str, args: &Value) -> Result<Vec<String>, String> {
    let s = |k: &str| args[k].as_str().map(|x| x.to_string());
    let mut v: Vec<String> = match name {
        "edz_info" => vec!["info".into()],
        "edz_skills" => {
            // 省略 name → list；否则 get <name> [--full]（stdout JSON 契约，不加 --raw）
            match s("name") {
                None => vec!["skills".into(), "list".into()],
                Some(n) => {
                    let mut a = vec!["skills".into(), "get".into(), n];
                    if args["full"].as_bool() == Some(true) { a.push("--full".into()); }
                    a
                }
            }
        }
        "edz_probe" => vec!["probe".into(), s("file").ok_or("缺 file")?],
        "edz_convert" => {
            let mut a = vec!["convert".into(), s("file").ok_or("缺 file")?];
            if let Some(o) = s("output") { a.push("-o".into()); a.push(o); }
            if args["macros"].as_bool() == Some(false) { a.push("--no-macros".into()); }
            if args["nameWins"].as_bool() == Some(true) { a.push("--name-wins".into()); }
            a
        }
        "edz_validate" => vec!["validate".into(), s("file").ok_or("缺 file")?],
        "edz_doctor" => {
            let mut a = vec!["doctor".into(), "--json".into()];
            if args["fix"].as_bool() == Some(true) { a.push("--fix".into()); }
            a
        }
        "edz_bridge_status" => vec!["bridge".into(), "status".into()],
        "edz_bridge_serve" => {
            // 后台守护（--daemon）：detached 无窗口、幂等、等就绪后返回实际端口
            let mut a = vec!["bridge".into(), "serve".into(), "--daemon".into()];
            if let Some(p) = args["port"].as_u64() { a.push("--port".into()); a.push(p.to_string()); }
            a
        }
        "edz_import" => vec!["import".into(), s("file").ok_or("缺 file")?, "--wait".into()],
        "edz_audit" => {
            let mut a = vec!["audit".into()];
            if let Some(n) = args["tail"].as_u64() { a.push("--tail".into()); a.push(n.to_string()); }
            a
        }
        "edz_read_context" => {
            let key = s("key").ok_or("缺 key")?;
            let mut a = vec!["bridge".into(), "send".into(), "readContext".into(), "--args".into()];
            let mut body = json!({"key": key});
            if let Some(b) = args.get("body") { body["body"] = b.clone(); }
            a.push(body.to_string());
            a.push("--wait".into());
            a
        }
        _ => return Err(format!("未知 tool: {name}")),
    };
    Ok(v.drain(..).collect())
}

fn call_tool(name: &str, args: &Value) -> Value {
    let cli_args = match build_args(name, args) {
        Ok(a) => a,
        Err(e) => return json!({"content":[{"type":"text","text":e}],"isError":true}),
    };
    let exe = match std::env::current_exe() {
        Ok(p) => p,
        Err(e) => return json!({"content":[{"type":"text","text":format!("无法定位自身 exe: {e}")}],"isError":true}),
    };
    let out = Command::new(exe).args(&cli_args).output();
    match out {
        Ok(o) => {
            let text = String::from_utf8_lossy(&o.stdout).to_string();
            let code = o.status.code().unwrap_or(-1);
            // CLI stdout 已是 {ok,data|error} JSON；exit≠0 → isError（宿主可读 error.code 走补救）
            let is_error = code != 0;
            let mut content = json!({"content":[{"type":"text","text":text}]});
            if is_error {
                content["isError"] = json!(true);
                content["content"].as_array_mut().unwrap().push(json!({
                    "type":"text","text":format!("exit={code}（0成功/1业务失败/2用法/3桥不可达/4拒绝/5先决条件不满足）")
                }));
            }
            content
        }
        Err(e) => json!({"content":[{"type":"text","text":format!("子进程失败: {e}")}],"isError":true}),
    }
}

fn handle(req: &Value) -> Option<Value> {
    let id = req.get("id").cloned();
    let method = req["method"].as_str().unwrap_or("");
    let result = match method {
        "initialize" => json!({
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "edz", "version": env!("CARGO_PKG_VERSION")},
            "instructions": "EDZ→ADS 转换与 eleace 导入桥。先 edz_skills(name=core) 取与本 exe 同版本的工作流与硬规矩，再动手。工作流：edz_info 自检 → edz_doctor 排障 → edz_probe 预判 → edz_convert 转换 → edz_bridge_status 查先决条件 → edz_import 开弹窗（入库永远人工点确定，绝不代点）。凭据零经手：不碰 eleace 登录。"
        }),
        "notifications/initialized" | "notifications/cancelled" => return None,
        "ping" => json!({}),
        "tools/list" => json!({
            "tools": tools().iter().map(|t| json!({
                "name": t.name, "description": t.description, "inputSchema": t.schema,
            })).collect::<Vec<_>>()
        }),
        "tools/call" => {
            let name = req["params"]["name"].as_str().unwrap_or("");
            let args = req["params"].get("arguments").cloned().unwrap_or(json!({}));
            call_tool(name, &args)
        }
        _ => {
            return Some(json!({
                "jsonrpc":"2.0","id":id,
                "error":{"code":-32601,"message":format!("method not found: {method}")}
            }));
        }
    };
    Some(json!({"jsonrpc":"2.0","id":id,"result":result}))
}

/// stdio 主循环：newline-delimited JSON-RPC。人读信息走 stderr。
pub fn run() -> std::io::Result<()> {
    eprintln!("edz mcp server（stdio, protocol {PROTOCOL_VERSION}）");
    let stdin = std::io::stdin();
    let mut stdout = std::io::stdout();
    for line in stdin.lock().lines() {
        let line = line?;
        if line.trim().is_empty() { continue; }
        let req: Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(e) => {
                let resp = json!({"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":format!("parse error: {e}")}});
                writeln!(stdout, "{resp}")?;
                stdout.flush()?;
                continue;
            }
        };
        if let Some(resp) = handle(&req) {
            writeln!(stdout, "{resp}")?;
            stdout.flush()?;
        }
    }
    Ok(())
}