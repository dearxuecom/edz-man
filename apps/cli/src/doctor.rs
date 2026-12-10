//! edz doctor（设计规格 §3.3）：D1-D13 全链体检。
//! 每项独立报告，不因前项失败跳过后续可查项。
//! --fix 只修自有组件：拉起 serve（D2）、装宿主技能薄壳（D11）。**绝不碰浏览器、绝不改 PATH、绝不删文件。**

use serde_json::json;
use std::path::{Path, PathBuf};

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
        // 后台守护拉起（detached 无窗口，关终端不影响；幂等）
        match bridge::spawn_daemon(None) {
            Ok(pid) => {
                tokio::time::sleep(std::time::Duration::from_millis(1500)).await;
                if bridge::status().await.is_ok() {
                    if let Some(c) = checks.iter_mut().find(|c| c.id == "D2") {
                        *c = pass("D2", "桥 serve", format!("--fix 已后台拉起守护 serve (pid {pid})"));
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

    // D10 工作目录可写。**落 %LOCALAPPDATA%\edz\work，绝不在调用方 cwd 建 .scratch**
    // （agent 可能从用户主目录调 edz，在那儿建目录会污染 C 盘）。
    let work = work_dir();
    let _ = std::fs::create_dir_all(&work);
    let probe = work.join(format!("edz-doctor-{}.tmp", std::process::id()));
    let writable = std::fs::write(&probe, b"x").and_then(|_| std::fs::remove_file(&probe));
    match writable {
        Ok(()) => checks.push(pass("D10", "工作目录可写", format!("{}", work.display()))),
        Err(e) => checks.push(fail("D10", "工作目录可写", format!("{}: {e}", work.display()), "检查磁盘余量/权限", false)),
    }

    // D11 宿主技能安装：宿主 agent 能不能发现本技能（薄壳）与当前 exe 同源
    match crate::skills::default_skills_dir() {
        None => checks.push(skip("D11", "宿主技能安装", "无法定位用户主目录（USERPROFILE/HOME）")),
        Some(root) => {
            let target = root.join("edz-eleace").join("SKILL.md");
            if !target.exists() {
                let mut c = fail(
                    "D11", "宿主技能安装", format!("未安装：{}", target.display()),
                    "edz skills install（--fix 可代装：只写一个文件，不删任何东西）", true,
                );
                if fix {
                    match crate::skills::install(None, false) {
                        Ok(v) => {
                            c = pass("D11", "宿主技能安装", format!("--fix 已装薄壳到 {}", v["path"].as_str().unwrap_or("?")));
                        }
                        Err(e) => c.detail.push_str(&format!("；--fix 安装失败: {e}")),
                    }
                }
                checks.push(c);
            } else {
                let cur = std::fs::read_to_string(&target).unwrap_or_default();
                if norm_lf(&cur) == norm_lf(crate::skills::STUB) {
                    checks.push(pass("D11", "宿主技能安装", format!(
                        "薄壳与本 exe 同源（bundle {}）", &crate::skills::bundle()[..12]
                    )));
                } else {
                    checks.push(warn(
                        "D11", "宿主技能安装", format!("{} 与本 exe 不同源（旧版本或被改过）", target.display()),
                        "确认覆盖：edz skills install --force（不删任何文件）",
                    ));
                }
            }
        }
    }

    // D12 exe 可达性：宿主 agent 能不能直接调 `edz`（不改 PATH 属用户环境，只报不修）
    match path_hit(&std::env::var("PATH").unwrap_or_default(), &exe_name(), path_sep()) {
        Some(p) => checks.push(pass("D12", "exe 在 PATH", format!("{}", p.display()))),
        None => {
            let exe = std::env::current_exe().map(|p| p.display().to_string()).unwrap_or_else(|_| "?".into());
            let dir = std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.display().to_string())).unwrap_or_default();
            checks.push(warn(
                "D12", "exe 在 PATH", format!("当前 exe 不在 PATH：{exe}"),
                &format!("把 {dir} 加入 PATH，宿主才能直接调 edz（否则 agent 需用上面的绝对路径）"),
            ));
        }
    }

    // D13 磁盘余量（spec D10 后半句「余量充足」）：转换/落盘要空间，不足先报
    match free_bytes(&work) {
        Some(free) => {
            let detail = format!("{} 可用", fmt_bytes(free));
            if free < 512 * MB {
                checks.push(fail("D13", "磁盘余量", detail, "先清理磁盘（转换大文件需要落盘空间）", false));
            } else if free < 2 * GB {
                checks.push(warn("D13", "磁盘余量", detail, "转换大文件前建议留 2 GB 以上", ));
            } else {
                checks.push(pass("D13", "磁盘余量", detail));
            }
        }
        None => checks.push(skip("D13", "磁盘余量", "取不到可用空间")),
    }

    let any_fail = checks.iter().any(|c| c.status == "fail");
    (checks, any_fail)
}

const MB: u64 = 1 << 20;
const GB: u64 = 1 << 30;

/// 工作目录：`%LOCALAPPDATA%\edz\work`（`EDZ_WORK_DIR` 可重定向，e2e 隔离用）。
/// 与审计日志同基址；**绝不在调用方 cwd 建目录**。
fn work_dir() -> PathBuf {
    if let Ok(d) = std::env::var("EDZ_WORK_DIR") {
        if !d.is_empty() { return PathBuf::from(d); }
    }
    crate::audit::base_dir().join("work")
}

fn norm_lf(s: &str) -> String { s.replace("\r\n", "\n") }

fn exe_name() -> String {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.file_name().map(|n| n.to_string_lossy().to_string()))
        .unwrap_or_else(|| "edz.exe".into())
}

fn path_sep() -> char { if cfg!(windows) { ';' } else { ':' } }

/// PATH 里是否存在可执行的 `exe`（纯函数，便于单测）。
fn path_hit(path_env: &str, exe: &str, sep: char) -> Option<PathBuf> {
    path_env
        .split(sep)
        .map(str::trim)
        .filter(|d| !d.is_empty())
        .map(|d| Path::new(d).join(exe))
        .find(|p| p.is_file())
}

fn fmt_bytes(n: u64) -> String {
    if n >= GB { format!("{:.1} GB", n as f64 / GB as f64) }
    else if n >= MB { format!("{:.0} MB", n as f64 / MB as f64) }
    else { format!("{n} B") }
}

#[cfg(windows)]
fn free_bytes(dir: &Path) -> Option<u64> {
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn GetDiskFreeSpaceExW(
            dir: *const u16,
            free_to_caller: *mut u64,
            total: *mut u64,
            total_free: *mut u64,
        ) -> i32;
    }
    let wide: Vec<u16> = dir.as_os_str().encode_wide().chain(std::iter::once(0)).collect();
    let (mut avail, mut total, mut free) = (0u64, 0u64, 0u64);
    // SAFETY: 宽字符串以 NUL 结尾，三个出参指向栈上有效 u64。
    let ok = unsafe { GetDiskFreeSpaceExW(wide.as_ptr(), &mut avail, &mut total, &mut free) };
    if ok != 0 { Some(avail) } else { None }
}

#[cfg(not(windows))]
fn free_bytes(dir: &Path) -> Option<u64> {
    let out = std::process::Command::new("df").args(["-Pk", &dir.to_string_lossy()]).output().ok()?;
    parse_df_avail_kb(&String::from_utf8_lossy(&out.stdout))
}

/// `df -Pk` 输出 → 可用字节（第 2 行第 4 列，1K 块）。纯函数，便于单测。
#[cfg_attr(windows, allow(dead_code))]
fn parse_df_avail_kb(text: &str) -> Option<u64> {
    let line = text.lines().nth(1)?;
    let kb: u64 = line.split_whitespace().nth(3)?.parse().ok()?;
    Some(kb * 1024)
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn path_hit_finds_exe_and_ignores_junk() {
        let dir = std::env::temp_dir().join(format!("edz-doctor-path-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let exe = dir.join("edz-probe.exe");
        std::fs::write(&exe, b"x").unwrap();
        let env = format!("C://nope;;  {}  ;C://also-nope", dir.display());
        assert_eq!(path_hit(&env, "edz-probe.exe", ';'), Some(exe.clone()));
        assert_eq!(path_hit(&env, "edz.exe", ';'), None);
        assert_eq!(path_hit("", "edz.exe", ';'), None);
        let _ = std::fs::remove_file(&exe);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn parse_df_avail_reads_fourth_column() {
        let out = "Filesystem 1024-blocks Used Available Capacity Mounted on\n\
                   /dev/sda1   100000 40000  60000      40% /\n";
        assert_eq!(parse_df_avail_kb(out), Some(60_000 * 1024));
        assert_eq!(parse_df_avail_kb(""), None);
        assert_eq!(parse_df_avail_kb("only header"), None);
    }

    #[test]
    fn fmt_bytes_scales() {
        assert_eq!(fmt_bytes(5 * GB + GB / 2), "5.5 GB");
        assert_eq!(fmt_bytes(300 * MB), "300 MB");
        assert_eq!(fmt_bytes(512), "512 B");
    }

    #[test]
    fn norm_lf_makes_crlf_equal() {
        assert_eq!(norm_lf("a\r\nb"), norm_lf("a\nb"));
    }
}
