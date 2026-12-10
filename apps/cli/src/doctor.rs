//! edz doctor（设计规格 §3.3）：D1-D10 全链体检。
//! 每项独立报告，不因前项失败跳过后续可查项。
//! --fix 只修自有组件：拉起 serve（D2）、清过期临时文件（D10）。

use serde_json::json;
use std::path::PathBuf;

use crate::bridge;

pub struct Check {
    pub id: &'static str,
    pub name: &'static str,
    pub status: &'static str, // pass | fail | warn | skip
    pub detail: String,
    pub remedy: String,
    pub fixable: bool,
}

fn pass(id: &'static str, name: &'static str, detail: impl Into<String>) -> Check {
    Check { id, name, status: "pass", detail: detail.into(), remedy: String::new(), fixable: false }
}
fn fail(id: &'static str, name: &'static str, detail: impl Into<String>, remedy: &str, fixable: bool) -> Check {
    Check { id, name, status: "fail", detail: detail.into(), remedy: remedy.into(), fixable }
}
fn warn(id: &'static str, name: &'static str, detail: impl Into<String>, remedy: &str) -> Check {
    Check { id, name, status: "warn", detail: detail.into(), remedy: remedy.into(), fixable: false }
}
fn skip(id: &'static str, name: &'static str, why: &str) -> Check {
    Check { id, name, status: "skip", detail: why.into(), remedy: String::new(), fixable: false }
}

pub async fn run(fix: bool) -> (Vec<Check>, bool) {
    let mut checks: Vec<Check> = Vec::new();

    // D1 CLI 自身
    checks.push(pass("D1", "CLI 版本/内嵌 mapper", format!(
        "edz {} protocol 1, mapper sha {}",
        env!("CARGO_PKG_VERSION"),
        crate::embed::MAPPER_SHA.lines().next().unwrap_or("").split(' ').next().unwrap_or("?")
    )));

    // D2 端口/serve（发现文件 + status 握手）
    let disc = bridge::read_discovery();
    let status = bridge::status().await;
    let mut serve_ok = false;
    match (&disc, &status) {
        (Some(d), Ok(s)) => {
            serve_ok = true;
            checks.push(pass("D2", "桥 serve", format!("端口 {} pid {} 握手正常", d.port, d.pid)));
            let _ = s;
        }
        (Some(d), Err(e)) => {
            checks.push(fail("D2", "桥 serve", format!("发现文件指向端口 {} 但不可达: {e}", d.port),
                "edz bridge serve（--fix 可代起）", true));
        }
        (None, _) => {
            checks.push(fail("D2", "桥 serve", "未发现 serve（无 bridge.json）",
                "edz bridge serve（--fix 可代起）", true));
        }
    }
    if fix && !serve_ok {
        // 拉起后台 serve（detached 子进程）
        let exe = std::env::current_exe().unwrap_or_else(|_| PathBuf::from("edz"));
        match std::process::Command::new(exe)
            .args(["bridge", "serve"])
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
        {
            Ok(child) => {
                tokio::time::sleep(std::time::Duration::from_millis(1500)).await;
                if bridge::status().await.is_ok() {
                    if let Some(c) = checks.iter_mut().find(|c| c.id == "D2") {
                        *c = pass("D2", "桥 serve", format!("--fix 已拉起 serve (pid {})", child.id()));
                    }
                    serve_ok = true;
                }
            }
            Err(e) => {
                if let Some(c) = checks.iter_mut().find(|c| c.id == "D2") {
                    c.detail.push_str(&format!("；--fix 拉起失败: {e}"));
                }
            }
        }
    }

    // D3 浏览器进程（Windows：tasklist 只读枚举）
    let browsers = browser_processes();
    if browsers.is_empty() {
        checks.push(fail("D3", "浏览器进程", "未发现 Chrome/Edge 进程", "打开浏览器并启用扩展", false));
    } else {
        checks.push(pass("D3", "浏览器进程", browsers.join(", ")));
    }

    // D4/D5 扩展连接 + 身份（经 status 快照；零配对：Origin 校验）
    if serve_ok {
        if let Ok(s) = bridge::status().await {
            let ext_ok = s["ext"]["ok"].as_bool() == Some(true);
            if ext_ok {
                let hello = &s["ext"]["hello"];
                checks.push(pass("D4", "扩展 ws 连接", format!(
                    "v{} 心跳 {}s 前",
                    hello["extVersion"].as_str().unwrap_or("?"),
                    s["ext"]["lastSeenSecs"].as_u64().unwrap_or(0)
                )));
                checks.push(pass("D5", "扩展身份（Origin 校验）", "chrome-extension:// 来源已验，零配对"));
                // D8 能力（hello.capabilities）
                let caps = &hello["capabilities"];
                if caps.is_null() {
                    checks.push(warn("D8", "AICmd 能力", "扩展尚未上报 capabilities（打开 design 页后自动探测）", "打开 eleace.cn/design 页"));
                } else if caps["aicmd"].as_bool() == Some(true) {
                    checks.push(pass("D8", "AICmd 能力", format!(
                        "入口存在，bundle={}，全局 {} 个",
                        caps["bundle"].as_str().unwrap_or("?"),
                        caps["globals"].as_array().map(|a| a.len()).unwrap_or(0)
                    )));
                } else {
                    checks.push(fail("D8", "AICmd 能力", "页面 AICmd 入口不存在（design 页未开或未加载完）", "打开 design 页等加载完成", false));
                }
            } else {
                let reason = s["ext"]["reason"].as_str().unwrap_or("offline");
                checks.push(fail("D4", "扩展 ws 连接", format!("扩展未连接（{reason}）"), "开浏览器/启用扩展/点侧栏重连", false));
                checks.push(skip("D5", "扩展身份（Origin 校验）", "扩展未连接，无法判定"));
                checks.push(skip("D8", "AICmd 能力", "扩展未连接"));
            }
        }
    } else {
        checks.push(skip("D4", "扩展 ws 连接", "serve 不在"));
        checks.push(skip("D5", "扩展身份（Origin 校验）", "serve 不在"));
        checks.push(skip("D8", "AICmd 能力", "serve 不在"));
    }

    // D6/D7 登录/design 页：需要扩展在线时经 getStatus 命令问页面
    if serve_ok {
        if let Ok(s) = bridge::status().await {
            if s["ext"]["ok"].as_bool() == Some(true) {
                match bridge::send("getStatus", json!({}), true, 15).await {
                    Ok(r) if r["ok"].as_bool() == Some(true) => {
                        let data = &r["data"];
                        let tab = &data["designTab"];
                        if tab.is_null() {
                            checks.push(fail("D7", "design 页", "无打开的 eleace design 标签", "打开 https://www.eleace.cn/design 并进入项目编辑器", false));
                            checks.push(skip("D6", "eleace 登录", "无 design 页可探"));
                        } else {
                            checks.push(pass("D7", "design 页", format!("{}", tab["url"].as_str().unwrap_or("?"))));
                            // 登录态：capabilities 探到 AICmd 即页面 JS 就绪；REST 探针 M4 readContext 时补
                            let caps = &data["capabilities"];
                            if !caps.is_null() && caps["aicmd"].as_bool() == Some(true) {
                                checks.push(pass("D6", "eleace 登录（页面就绪代理）", "AICmd 可用（登录页不会挂载）；REST 探针 M4 补"));
                            } else {
                                checks.push(warn("D6", "eleace 登录", "页面能力未探到，可能未登录或未加载完", "确认已登录 eleace 并等页面加载完"));
                            }
                        }
                    }
                    _ => {
                        checks.push(skip("D6", "eleace 登录", "getStatus 无响应"));
                        checks.push(skip("D7", "design 页", "getStatus 无响应"));
                    }
                }
            } else {
                checks.push(skip("D6", "eleace 登录", "扩展未连接"));
                checks.push(skip("D7", "design 页", "扩展未连接"));
            }
        }
    } else {
        checks.push(skip("D6", "eleace 登录", "serve 不在"));
        checks.push(skip("D7", "design 页", "serve 不在"));
    }

    // D9 转换引擎自检（QuickJS 冒烟：validateAds 对最小合法包）
    let smoke = crate::embed::validate_ads(r#"{"format":"ea-part-ads","version":"1.0","materials":[]}"#);
    match smoke {
        Ok(_) => checks.push(pass("D9", "QuickJS 引擎冒烟", "validateAds 可执行")),
        Err(e) => checks.push(fail("D9", "QuickJS 引擎冒烟", format!("执行失败: {e}"), "exe 可能损坏，重新下载", false)),
    }

    // D10 磁盘/工作目录可写（用户硬规则：scratch 一律 workspace 内 .scratch/，绝不落 C: 系统 temp）
    let scratch = std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join(".scratch");
    let _ = std::fs::create_dir_all(&scratch);
    let probe = scratch.join(format!("edz-doctor-{}.tmp", std::process::id()));
    match std::fs::write(&probe, b"x").and_then(|_| std::fs::remove_file(&probe)) {
        Ok(()) => checks.push(pass("D10", "工作目录可写", format!("{}", scratch.display()))),
        Err(e) => checks.push(fail("D10", "工作目录可写", format!("{}: {e}", scratch.display()), "检查磁盘余量/权限", false)),
    }

    let any_fail = checks.iter().any(|c| c.status == "fail");
    (checks, any_fail)
}

fn browser_processes() -> Vec<String> {
    // Windows tasklist 只读；不杀任何进程
    let out = std::process::Command::new("tasklist")
        .args(["/FO", "CSV", "/NH"])
        .output();
    let mut found = Vec::new();
    if let Ok(o) = out {
        let text = String::from_utf8_lossy(&o.stdout);
        for name in ["chrome.exe", "msedge.exe"] {
            if text.contains(name) { found.push(name.to_string()); }
        }
    }
    found
}

pub fn print_human(checks: &[Check]) {
    for c in checks {
        let icon = match c.status { "pass" => "✅", "fail" => "❌", "warn" => "⚠️", _ => "⏭️" };
        eprintln!("{icon} {} {}: {}", c.id, c.name, c.detail);
        if !c.remedy.is_empty() { eprintln!("   → {}", c.remedy); }
    }
}
