//! M2 桥接：CLI ↔ Chrome 扩展（设计规格 §4）。
//!
//! - serve：127.0.0.1 默认 47632，占用顺延候选段 47632-47641；
//!   实际端口写发现文件 `<data_local>/edz/bridge.json`（原子写）。
//!   `<data_local>` = Windows `%LOCALAPPDATA%` / macOS `~/Library/Application Support`
//!   / 其他 unix `$XDG_DATA_HOME`（缺省 `~/.local/share`）——即 `dirs::data_local_dir()`，
//!   与 `audit::base_dir()` 逐平台对齐（改前两边在 macOS 上会分家）。
//! - 零配对（傻瓜式）：扩展自动扫候选段，握手即连，用户不贴任何码。
//!   身份验证靠浏览器强制的 Origin 头：extension 角色必须来自
//!   chrome-extension://（网页 JS 无法伪造 Origin）；cli 角色无 Origin
//!   （本机进程才可发无 Origin 的 ws；浏览器页面一律带 Origin）。
//!   网页脚本连桥 → Origin 是 http(s):// → 拒。入库永远人工点确定（L3）。
//! - 握手：hello + Origin/角色校验 + protocol 匹配，拒假桥/错协议。
//! - 大载荷：临时 http 端点（同端口 /payload/<one-shot-token>），取后即焚。
//! - status/send：一次性命令，经发现文件找到 serve，走同一 ws 协议（role:"cli"）。

use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

/// 扩展会话唯一 id：防旧连接的滞后 close 清掉新会话
static NEXT_EXT_ID: AtomicU64 = AtomicU64::new(1);

use anyhow::{anyhow, Context, Result};
use futures_util::{SinkExt, StreamExt};
use rand::RngExt;
use serde_json::{json, Value};
use tokio::io::AsyncWriteExt;
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{mpsc, Mutex, oneshot};
use tokio_tungstenite::tungstenite::Message;

pub mod desktop;

pub const DEFAULT_PORT: u16 = 47632;
pub const PORT_CANDIDATES: u16 = 10; // 47632..=47641
const PROTOCOL: u32 = 1;
const HEARTBEAT_TIMEOUT: Duration = Duration::from_secs(60);

/// 大载荷帧上限：putPayload 把整包 ads gzip base64 作单条 ws 文本帧发送，
/// 西门子级（gzip ~15MB → base64 ~20MB）会超 tungstenite 默认 16MiB 帧上限。
/// 放宽到 256MiB（仍有限，防恶意内存耗尽）；serve 接收侧与 cli 发送侧同配。
fn ws_config() -> tokio_tungstenite::tungstenite::protocol::WebSocketConfig {
    tokio_tungstenite::tungstenite::protocol::WebSocketConfig::default()
        .max_message_size(Some(256 << 20))
        .max_frame_size(Some(256 << 20))
}

#[derive(Clone)]
pub struct Discovery {
    pub port: u16,
    pub pid: u32,
    pub protocol: u32,
}

pub fn discovery_path() -> PathBuf {
    let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("edz").join("bridge.json")
}

/// serve 日志（detached 无控制台，排障看这里）：`<data_local>/edz/serve.log`
pub fn log_path() -> PathBuf {
    let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("edz").join("serve.log")
}

pub fn read_discovery() -> Option<Discovery> {
    let s = std::fs::read_to_string(discovery_path()).ok()?;
    let v: Value = serde_json::from_str(&s).ok()?;
    Some(Discovery {
        port: v["port"].as_u64()? as u16,
        pid: v["pid"].as_u64()? as u32,
        protocol: v["protocol"].as_u64()? as u32,
    })
}

fn write_discovery(d: &Discovery) -> Result<()> {
    let p = discovery_path();
    std::fs::create_dir_all(p.parent().unwrap())?;
    let v = json!({
        "port": d.port, "pid": d.pid, "protocol": d.protocol,
    });
    let tmp = p.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_vec_pretty(&v)?)?;
    std::fs::rename(&tmp, &p)?;
    Ok(())
}

/// 追加一行带时间戳的日志（best-effort，失败不影响 serve）。
fn log_line(msg: &str) {
    use std::io::Write;
    let p = log_path();
    let _ = std::fs::create_dir_all(p.parent().unwrap());
    if let Ok(meta) = std::fs::metadata(&p) {
        if meta.len() > 4 << 20 {
            // 截半：保留后半（简单滚动，避免引入日志框架）
            if let Ok(s) = std::fs::read(&p) {
                let _ = std::fs::write(&p, &s[s.len() / 2..]);
            }
        }
    }
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&p) {
        let ts = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
        let _ = writeln!(f, "[{ts}] {msg}");
    }
}

/// 后台拉起 serve（detached、无窗口）。已在跑则幂等返回现有 pid。
/// Windows: DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP（不随父控制台关闭而死，无黑窗）。
/// 其他平台: 新会话（process_group(0)）。stdout/stderr 丢弃，日志走 log_path()。
pub fn spawn_daemon(port: Option<u16>) -> Result<u32> {
    // 幂等：发现文件在且握手可达 → 不重复起
    if let Some(d) = read_discovery() {
        if std::net::TcpStream::connect_timeout(
            &SocketAddr::from(([127, 0, 0, 1], d.port)),
            Duration::from_millis(300),
        ).is_ok() {
            return Ok(d.pid);
        }
    }
    let exe = std::env::current_exe().context("无法定位自身 exe")?;
    let mut cmd = std::process::Command::new(exe);
    cmd.arg("bridge").arg("serve");
    if let Some(p) = port { cmd.arg("--port").arg(p.to_string()); }
    cmd.stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // DETACHED_PROCESS(0x8) | CREATE_NEW_PROCESS_GROUP(0x200) | CREATE_NO_WINDOW(0x08000000)
        cmd.creation_flags(0x8 | 0x200 | 0x0800_0000);
    }
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt;
        cmd.process_group(0);
    }
    let child = cmd.spawn().context("拉起 serve 失败")?;
    Ok(child.id())
}

/// 停自家 serve：先核实 pid 的命令行确实是 edz … bridge serve（防 pid 复用误杀他人），
/// 再按 pid 终止。**绝不按映像名杀。** 停成功后清发现文件。
pub fn stop_daemon(pid: u32) -> Result<bool> {
    if !pid_is_edz_serve(pid) {
        return Ok(false);
    }
    #[cfg(windows)]
    {
        let out = std::process::Command::new("taskkill")
            .args(["/PID", &pid.to_string(), "/F"])
            .output()
            .context("taskkill 执行失败")?;
        if !out.status.success() {
            return Err(anyhow!("taskkill: {}", String::from_utf8_lossy(&out.stderr).trim()));
        }
    }
    #[cfg(unix)]
    {
        let out = std::process::Command::new("kill").arg(pid.to_string()).output()?;
        if !out.status.success() {
            return Err(anyhow!("kill: {}", String::from_utf8_lossy(&out.stderr).trim()));
        }
    }
    // 清发现文件（只清指向这个 pid 的）
    if let Some(d) = read_discovery() {
        if d.pid == pid { let _ = std::fs::remove_file(discovery_path()); }
    }
    log_line(&format!("serve 被 stop（pid={pid}）"));
    Ok(true)
}

#[cfg(windows)]
fn pid_is_edz_serve(pid: u32) -> bool {
    // PowerShell CIM 查命令行（wmic 在沙箱黑名单）；只读，不动进程
    let script = format!(
        "(Get-CimInstance Win32_Process -Filter \"ProcessId={pid}\").CommandLine"
    );
    let out = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &script])
        .output();
    match out {
        Ok(o) => {
            let s = String::from_utf8_lossy(&o.stdout).to_lowercase();
            s.contains("edz") && s.contains("bridge") && s.contains("serve")
        }
        Err(_) => false,
    }
}

#[cfg(target_os = "linux")]
fn pid_is_edz_serve(pid: u32) -> bool {
    match std::fs::read_to_string(format!("/proc/{pid}/cmdline")) {
        Ok(s) => { let l = s.to_lowercase(); l.contains("edz") && l.contains("bridge") && l.contains("serve") }
        Err(_) => false,
    }
}

/// macOS **没有 /proc**：早先这里挂在 `#[cfg(unix)]` 下读 /proc，导致 `pid_is_edz_serve`
/// 恒为 false → `edz bridge stop` 返回 Ok(false)「成功但什么都没停」，桥继续占着端口，
/// 升级 exe 时撞端口。改用 BSD `ps -p <pid> -o command=`（只读，不动进程）。
#[cfg(target_os = "macos")]
fn pid_is_edz_serve(pid: u32) -> bool {
    let out = std::process::Command::new("ps")
        .args(["-p", &pid.to_string(), "-o", "command="])
        .output();
    match out {
        Ok(o) => {
            let s = String::from_utf8_lossy(&o.stdout).to_lowercase();
            s.contains("edz") && s.contains("bridge") && s.contains("serve")
        }
        Err(_) => false,
    }
}

/// 其余 unix（FreeBSD 等）：既无 /proc 也不保证 `ps -o command=` 语义一致。
/// 保守返回 false —— 宁可停不掉，也绝不按 pid 误杀别人的进程。
#[cfg(all(unix, not(target_os = "linux"), not(target_os = "macos")))]
fn pid_is_edz_serve(_pid: u32) -> bool { false }

fn gen_code(len: usize) -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 去易混淆字符
    let mut rng = rand::rng();
    (0..len).map(|_| CHARS[rng.random_range(0..CHARS.len())] as char).collect()
}

/// serve 内部共享态
#[derive(Default)]
struct State {
    /// 扩展会话：发送通道 + 最近心跳 + 唯一 id
    ext: Mutex<Option<ExtSession>>,
    /// 一次性 payload：token → bytes
    payloads: Mutex<HashMap<String, (Instant, Vec<u8>)>>,
    /// 等待结果的请求：id → oneshot
    pending: Mutex<HashMap<String, oneshot::Sender<Value>>>,
    /// cli 控制连接（status/send 用）
    cli_tx: Mutex<Vec<mpsc::UnboundedSender<String>>>,
}

struct ExtSession {
    id: u64,
    tx: mpsc::UnboundedSender<String>,
    last_seen: Instant,
    hello: Value,
    origin: String,
}

// The discovery file represents a single server, whether owned by the CLI or Studio.
struct Server {
    listener: TcpListener,
    port: u16,
    state: Arc<State>,
    _lock: std::fs::File,
}

impl Drop for Server {
    fn drop(&mut self) {
        if read_discovery().is_some_and(|d| d.pid == std::process::id() && d.port == self.port) {
            let _ = std::fs::remove_file(discovery_path());
        }
    }
}

async fn bind(base: u16) -> Result<Server> {
    let path = discovery_path();
    std::fs::create_dir_all(path.parent().unwrap())?;
    let lock = std::fs::OpenOptions::new().create(true).truncate(false)
        .read(true).write(true).open(path.with_extension("lock"))?;
    lock.try_lock().context("本机已有转换助手运行")?;
    let end = base.saturating_add(PORT_CANDIDATES - 1);
    let mut listener: Option<TcpListener> = None;
    let mut bound: u16 = 0;
    for p in base..=end {
        let addr = SocketAddr::from(([127, 0, 0, 1], p));
        match TcpListener::bind(addr).await {
            Ok(l) => { bound = l.local_addr()?.port(); listener = Some(l); break; }
            Err(_) => continue,
        }
    }
    let listener = listener.ok_or_else(|| anyhow!("bridge.portExhausted: {base}..{} 全被占用", end))?;

    let state = Arc::new(State::default());

    write_discovery(&Discovery {
        port: bound,
        pid: std::process::id(),
        protocol: PROTOCOL,
    })?;

    eprintln!("edz bridge serve 监听 ws://127.0.0.1:{bound}");
    eprintln!("扩展会自动发现并连接（零配对）；入库永远人工点确定");
    // detached 模式没有控制台：关键事件追加写日志文件（>4MB 截半，防无限膨胀）
    log_line(&format!("serve 启动 pid={} port={bound}", std::process::id()));

    Ok(Server { listener, port: bound, state, _lock: lock })
}

pub async fn serve(port: Option<u16>) -> Result<()> {
    run(bind(port.unwrap_or(DEFAULT_PORT)).await?).await
}

const PAYLOAD_TTL: Duration = Duration::from_secs(90);

async fn run(server: Server) -> Result<()> {
    let mut sweep = tokio::time::interval(Duration::from_secs(10));
    let bound = server.port;
    loop {
        let (stream, _peer) = tokio::select! {
            incoming = server.listener.accept() => incoming?,
            _ = sweep.tick() => {
                server.state.payloads.lock().await.retain(|_, (at, _)| at.elapsed() < PAYLOAD_TTL);
                continue;
            }
        };
        let st = server.state.clone();
        tokio::spawn(async move {
            if let Err(e) = handle_conn(stream, st, bound).await {
                eprintln!("conn 结束: {e}");
                log_line(&format!("conn 结束: {e}"));
            }
        });
    }
}

/// 同端口分流：ws Upgrade → ws 会话；GET /payload/<token> → 一次性下载；其余 404。
async fn handle_conn(stream: TcpStream, st: Arc<State>, port: u16) -> Result<()> {
    // 偷看首块判断 HTTP 形态（ws 握手也是 HTTP GET + Upgrade）
    let mut buf = vec![0u8; 8192];
    let n = stream.peek(&mut buf).await?;
    let head = String::from_utf8_lossy(&buf[..n]);
    if head.starts_with("GET /payload/") {
        return serve_payload(stream, st, &head).await;
    }
    // ws 升级（accept_hdr_async 捕获 Origin 头——浏览器强制字段，网页 JS 无法伪造）
    let origin_hdr = Arc::new(std::sync::Mutex::new(None::<String>));
    let oh = origin_hdr.clone();
    let ws = tokio_tungstenite::accept_hdr_async_with_config(stream, move |req: &tokio_tungstenite::tungstenite::handshake::server::Request, resp| {
        if let Some(o) = req.headers().get("origin") {
            *oh.lock().unwrap() = o.to_str().ok().map(|s| s.to_string());
        }
        Ok(resp)
    }, Some(ws_config())).await.context("ws 握手失败")?;
    let origin = origin_hdr.lock().unwrap().clone();
    let (mut sink, mut source) = ws.split();

    // 首帧必须 hello（10s 内）
    let hello = match tokio::time::timeout(Duration::from_secs(10), source.next()).await {
        Ok(Some(Ok(Message::Text(t)))) => serde_json::from_str::<Value>(&t).unwrap_or(Value::Null),
        _ => {
            log_line(&format!("握手失败 hello.timeout origin={}", origin.as_deref().unwrap_or("(无)")));
            let _ = sink.send(Message::text(r#"{"type":"error","code":"hello.timeout"}"#)).await;
            return Ok(());
        }
    };
    if hello["type"] != "hello" {
        log_line(&format!("握手失败 hello.expected origin={}", origin.as_deref().unwrap_or("(无)")));
        let _ = sink.send(Message::text(r#"{"type":"error","code":"hello.expected"}"#)).await;
        return Ok(());
    }
    let role = hello["role"].as_str().unwrap_or("");
    let proto_ok = hello["protocol"].as_u64() == Some(PROTOCOL as u64);

    // 零配对身份验证（傻瓜式：用户不贴任何码）：
    // - extension：Origin 必须 chrome-extension://（或 moz-extension://）。
    //   浏览器对 ws 强制带真实 Origin，恶意网页是 http(s):// → 拒。
    // - cli：必须无 Origin（本机非浏览器进程；浏览器页面一律带 Origin）。
    // - 协议号必须匹配（防假桥/旧版混连）。
    let authed = proto_ok && match role {
        "extension" => origin.as_deref().map(|o| o.starts_with("chrome-extension://") || o.starts_with("moz-extension://")).unwrap_or(false),
        "cli" => origin.is_none(),
        _ => false,
    };
    if !authed {
        let code = if !proto_ok { "protocol.mismatch" } else { "auth.failed" };
        // 必须留痕：扩展「连不上」时，桥侧此前一个字都不记，只能靠猜。
        log_line(&format!(
            "握手被拒 {code} role={} protocol={} origin={}",
            if role.is_empty() { "(空)" } else { role },
            hello["protocol"],
            origin.as_deref().unwrap_or("(无)"),
        ));
        let _ = sink.send(Message::text(json!({"type":"error","code":code}).to_string())).await;
        return Ok(());
    }

    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    let my_ext_id = NEXT_EXT_ID.fetch_add(1, Ordering::SeqCst);
    log_line(&format!(
        "握手通过 role={role} extVersion={} origin={}",
        hello["extVersion"],
        origin.as_deref().unwrap_or("(无)"),
    ));
    match role {
        "extension" => {
            // 新扩展顶掉旧会话（踢掉旧连接，避免双活）
            let mut slot = st.ext.lock().await;
            if let Some(old) = slot.take() {
                let _ = old.tx.send(json!({"type":"kicked","reason":"replaced"}).to_string());
                st.pending.lock().await.clear();
            }
            *slot = Some(ExtSession { id: my_ext_id, tx: tx.clone(), last_seen: Instant::now(),
                hello: hello.clone(), origin: origin.clone().unwrap_or_default() });
            drop(slot);
            let _ = sink.send(Message::text(json!({"type":"hello.ok","protocol":PROTOCOL,"port":port}).to_string())).await;
        }
        "cli" => {
            st.cli_tx.lock().await.push(tx.clone());
            let _ = sink.send(Message::text(json!({"type":"hello.ok","protocol":PROTOCOL}).to_string())).await;
        }
        _ => {
            log_line(&format!("握手被拒 role.unknown role={role}"));
            let _ = sink.send(Message::text(r#"{"type":"error","code":"role.unknown"}"#)).await;
            return Ok(());
        }
    }

    // 出站泵
    let mut sink = sink;
    let send_task = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if sink.send(Message::text(msg)).await.is_err() { break; }
        }
    });

    // 入站处理
    while let Some(Ok(msg)) = source.next().await {
        let text = match msg {
            Message::Text(t) => t,
            Message::Ping(p) => { let _ = tx.send(String::new()); let _ = p; continue; }
            Message::Close(_) => break,
            _ => continue,
        };
        let v: Value = serde_json::from_str(&text).unwrap_or(Value::Null);
        let kind = v["type"].as_str().unwrap_or("");
        // Only the current extension can acknowledge an import or refresh its heartbeat.
        if role == "extension" {
            let mut slot = st.ext.lock().await;
            let Some(session) = slot.as_mut().filter(|s| s.id == my_ext_id) else { break };
            session.last_seen = Instant::now();
            if kind == "capabilities" {
                session.hello["capabilities"] = v["capabilities"].clone();
            }
            if kind == "result" {
                if let Some(id) = v["id"].as_str() {
                    if let Some(sender) = st.pending.lock().await.remove(id) {
                        let _ = sender.send(v.clone());
                    }
                }
            }
        }
        match kind {
            "ping" => { let _ = tx.send(json!({"type":"pong"}).to_string()); }
            "result" | "event" if role == "extension" => {
                // 审计留痕（spec §6.4）：扩展回来的 result/event（import.result /
                // import.confirmed 等）由守护进程落 audit.log——取消/入库确认这类
                // 事后事件只有 serve 看得到。白名单元数据，无 ads 全文与凭据。
                if v["type"] == "event" {
                    crate::audit::record_event(v["event"].as_str().unwrap_or("unknown"), &v["data"]);
                } else {
                    crate::audit::record_event("cmd.result", &json!({"id": v["id"], "ok": v["ok"], "data": v["data"]}));
                }
                // 转发给所有 cli 控制连接（status/send --wait 用）
                for c in st.cli_tx.lock().await.iter() { let _ = c.send(text.to_string()); }
            }
            "getStatus" if role == "cli" => {
                // cli 请求全快照
                let ext = st.ext.lock().await;
                let snap = match &*ext {
                    Some(s) if s.last_seen.elapsed() < HEARTBEAT_TIMEOUT => json!({
                        "bridge": {"ok": true, "port": port},
                        "ext": {"ok": true, "hello": s.hello, "session":s.id, "origin":s.origin, "lastSeenSecs": s.last_seen.elapsed().as_secs()},
                    }),
                    Some(s) => json!({"bridge":{"ok":true,"port":port},"ext":{"ok":false,"reason":"stale","lastSeenSecs":s.last_seen.elapsed().as_secs()}}),
                    None => json!({"bridge":{"ok":true,"port":port},"ext":{"ok":false,"reason":"offline"}}),
                };
                let _ = tx.send(json!({"type":"status","id":v["id"],"data":snap}).to_string());
            }
            "send" if role == "cli" => {
                // cli → 扩展 命令转发
                let id = v["id"].as_str().unwrap_or("").to_string();
                let cmd = v["cmd"].as_str().unwrap_or("");
                if !matches!(cmd, "getStatus" | "importAds" | "readContext") {
                    let _ = tx.send(json!({"type":"result","id":id,"ok":false,"error":{"code":"cmd.notWhitelisted","message":format!("命令不在白名单: {cmd}")}}).to_string());
                    continue;
                }
                let ext = st.ext.lock().await;
                match &*ext {
                    Some(s) if s.last_seen.elapsed() < HEARTBEAT_TIMEOUT => {
                        if v["session"].as_u64().is_some_and(|id| id != s.id) {
                            let _ = tx.send(json!({"type":"result","id":id,"ok":false,"error":{"code":"ext.changed","message":"扩展连接已变更"}}).to_string());
                            continue;
                        }
                        let frame = json!({"type":"cmd","id":id,"cmd":cmd,"args":v["args"],"requireConfirm":true});
                        let _ = s.tx.send(frame.to_string());
                    }
                    _ => {
                        let _ = tx.send(json!({"type":"result","id":id,"ok":false,"error":{"code":"ext.offline","message":"扩展未连接"}}).to_string());
                    }
                }
            }
            "putPayload" if role == "cli" => {
                // CLI payloads are gzip bytes encoded as one base64 frame.
                let token = gen_code(32);
                let b64 = v["dataB64"].as_str().unwrap_or("");
                use base64::Engine;
                match base64::engine::general_purpose::STANDARD.decode(b64) {
                    Ok(bytes) => {
                        st.payloads.lock().await.insert(token.clone(), (Instant::now(), bytes));
                        let url = format!("http://127.0.0.1:{port}/payload/{token}");
                        let _ = tx.send(json!({"type":"payloadUrl","id":v["id"],"url":url}).to_string());
                    }
                    Err(e) => { let _ = tx.send(json!({"type":"result","id":v["id"],"ok":false,"error":{"code":"payload.badB64","message":e.to_string()}}).to_string()); }
                }
            }
            _ => {}
        }
    }
    // 清理：只清自己的会话（防旧连接滞后 close 清掉新会话）
    if role == "extension" {
        let mut ext = st.ext.lock().await;
        if ext.as_ref().map(|s| s.id) == Some(my_ext_id) {
            *ext = None;
            st.pending.lock().await.clear();
            log_line("扩展断开（连接关闭）");
        }
    }
    if role == "cli" {
        st.cli_tx.lock().await.retain(|c| !c.same_channel(&tx));
    }
    send_task.abort();
    Ok(())
}

async fn serve_payload(mut stream: TcpStream, st: Arc<State>, head: &str) -> Result<()> {
    use tokio::io::AsyncReadExt;
    // 首行: GET /payload/<token> HTTP/1.1
    let path = head.split_whitespace().nth(1).unwrap_or("");
    let token = path.trim_start_matches("/payload/").split(['?', ' ']).next().unwrap_or("");
    let data = st.payloads.lock().await.remove(token); // 取后即焚
    match data.filter(|(at, _)| at.elapsed() < PAYLOAD_TTL) {
        Some((_, bytes)) => {
            let header = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
                bytes.len()
            );
            stream.write_all(header.as_bytes()).await?;
            stream.write_all(&bytes).await?;
        }
        None => {
            let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").await;
        }
    }
    stream.flush().await?;
    // 大响应体（西门子级 ~15MB）：写完即 full shutdown + drop socket 会 RST 截断，
    // 客户端 fetch 报 terminated。改半关写侧（发 FIN）再 drain 读到 EOF，
    // 让客户端把 body 收全后再优雅关闭。30s 上限防慢客户端挂死。
    let _ = stream.shutdown().await; // tokio TcpStream::shutdown = Shutdown::Write（半关）
    let mut sink = [0u8; 4096];
    let _ = tokio::time::timeout(Duration::from_secs(30), async {
        loop {
            match stream.read(&mut sink).await {
                Ok(0) | Err(_) => break,
                Ok(_) => continue,
            }
        }
    }).await;
    Ok(())
}

// ---- 一次性命令：status / send（作为 cli 角色连 serve） ----

pub async fn status() -> Result<Value> {
    let d = read_discovery().ok_or_else(|| anyhow!("bridge.down: 未发现 serve（先 edz bridge serve）"))?;
    let mut ws = cli_connect(d.port).await?;
    let id = gen_code(8);
    ws.send(Message::text(json!({"type":"getStatus","id":id}).to_string())).await?;
    let reply = wait_for(&mut ws, &id, "status", Duration::from_secs(5)).await?;
    Ok(reply["data"].clone())
}

pub async fn send(cmd: &str, args: Value, wait: bool, timeout_secs: u64) -> Result<Value> {
    let d = read_discovery().ok_or_else(|| anyhow!("bridge.down: 未发现 serve（先 edz bridge serve）"))?;
    let mut ws = cli_connect(d.port).await?;
    let id = gen_code(8);
    ws.send(Message::text(json!({"type":"send","id":id,"cmd":cmd,"args":args}).to_string())).await?;
    if !wait {
        return Ok(json!({"sent": true, "id": id}));
    }
    let reply = wait_for(&mut ws, &id, "result", Duration::from_secs(timeout_secs)).await?;
    Ok(reply)
}

/// 上传大载荷 → 一次性 URL
pub async fn put_payload(bytes: &[u8]) -> Result<String> {
    let d = read_discovery().ok_or_else(|| anyhow!("bridge.down"))?;
    put_at(d.port, bytes).await
}

async fn put_at(port: u16, bytes: &[u8]) -> Result<String> {
    let mut ws = cli_connect(port).await?;
    let id = gen_code(8);
    use base64::Engine;
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    ws.send(Message::text(json!({"type":"putPayload","id":id,"dataB64":b64}).to_string())).await?;
    let reply = wait_for(&mut ws, &id, "payloadUrl", Duration::from_secs(30)).await?;
    let url = reply["url"].as_str().context("未收到临时下载地址")?;
    anyhow::ensure!(url.starts_with(&format!("http://127.0.0.1:{port}/payload/")), "下载地址错误");
    Ok(url.to_owned())
}

type Ws = tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<TcpStream>>;

async fn cli_connect(port: u16) -> Result<Ws> {
    let url = format!("ws://127.0.0.1:{port}");
    let (mut ws, _) = tokio_tungstenite::connect_async_with_config(&url, Some(ws_config()), false).await.context("连接 serve 失败")?;
    // cli 角色：无 Origin（tungstenite 客户端默认不发）→ serve 认本机进程
    let hello = json!({"type":"hello","role":"cli","protocol":PROTOCOL});
    ws.send(Message::text(hello.to_string())).await?;
    match tokio::time::timeout(Duration::from_secs(5), ws.next()).await {
        Ok(Some(Ok(Message::Text(t)))) => {
            let v: Value = serde_json::from_str(&t)?;
            if v["type"].as_str() != Some("hello.ok") {
                return Err(anyhow!("auth.failed: {v}"));
            }
        }
        _ => return Err(anyhow!("hello 超时")),
    }
    Ok(ws)
}

async fn wait_for(ws: &mut Ws, id: &str, ty: &str, timeout: Duration) -> Result<Value> {
    let deadline = tokio::time::Instant::now() + timeout;
    loop {
        let remain = deadline.saturating_duration_since(tokio::time::Instant::now());
        if remain.is_zero() { return Err(anyhow!("等待 {ty} 超时")); }
        match tokio::time::timeout(remain, ws.next()).await {
            Ok(Some(Ok(Message::Text(t)))) => {
                let v: Value = serde_json::from_str(&t).unwrap_or(Value::Null);
                if v["id"].as_str() == Some(id) && (v["type"] == ty || v["type"] == "result") {
                    return Ok(v);
                }
            }
            Ok(_) => return Err(anyhow!("连接关闭")),
            Err(_) => return Err(anyhow!("等待 {ty} 超时")),
        }
    }
}
