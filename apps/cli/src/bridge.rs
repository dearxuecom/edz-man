//! M2 桥接：CLI ↔ Chrome 扩展（设计规格 §4）。
//!
//! - serve：127.0.0.1 默认 47632，占用顺延候选段 47632-47641；
//!   实际端口写发现文件 %LOCALAPPDATA%\edz\bridge.json（原子写）。
//! - 配对：首启生成 6 位配对码（打印到 stderr + 发现文件），扩展贴码换长效 token。
//! - 握手：hello + token 验证，拒假桥/错 token。
//! - 大载荷：临时 http 端点（同端口 /payload/<one-shot-token>），取后即焚。
//! - status/send：一次性命令，经发现文件找到 serve，走同一 ws 协议（role:"cli"）。

use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};

use anyhow::{anyhow, Context, Result};
use futures_util::{SinkExt, StreamExt};
use rand::RngExt;
use serde_json::{json, Value};
use tokio::io::AsyncWriteExt;
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{mpsc, Mutex, oneshot};
use tokio_tungstenite::tungstenite::Message;

pub const DEFAULT_PORT: u16 = 47632;
pub const PORT_CANDIDATES: u16 = 10; // 47632..=47641
const PROTOCOL: u32 = 1;
const HEARTBEAT_TIMEOUT: Duration = Duration::from_secs(60);

#[derive(Clone)]
pub struct Discovery {
    pub port: u16,
    pub pid: u32,
    pub protocol: u32,
    pub pairing_code: Option<String>, // 未配对时存在
}

pub fn discovery_path() -> PathBuf {
    let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("edz").join("bridge.json")
}

pub fn read_discovery() -> Option<Discovery> {
    let s = std::fs::read_to_string(discovery_path()).ok()?;
    let v: Value = serde_json::from_str(&s).ok()?;
    Some(Discovery {
        port: v["port"].as_u64()? as u16,
        pid: v["pid"].as_u64()? as u32,
        protocol: v["protocol"].as_u64()? as u32,
        pairing_code: v["pairingCode"].as_str().map(|s| s.to_string()),
    })
}

fn write_discovery(d: &Discovery) -> Result<()> {
    let p = discovery_path();
    std::fs::create_dir_all(p.parent().unwrap())?;
    let v = json!({
        "port": d.port, "pid": d.pid, "protocol": d.protocol,
        "pairingCode": d.pairing_code,
    });
    let tmp = p.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_vec_pretty(&v)?)?;
    std::fs::rename(&tmp, &p)?;
    Ok(())
}

fn gen_code(len: usize) -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 去易混淆字符
    let mut rng = rand::rng();
    (0..len).map(|_| CHARS[rng.random_range(0..CHARS.len())] as char).collect()
}

/// serve 内部共享态
struct State {
    /// 长效 token（配对后生成；持久化到 token 文件）
    token: Mutex<Option<String>>,
    pairing_code: Mutex<String>,
    /// 扩展会话：发送通道 + 最近心跳
    ext: Mutex<Option<ExtSession>>,
    /// 一次性 payload：token → bytes
    payloads: Mutex<HashMap<String, Vec<u8>>>,
    /// 等待结果的请求：id → oneshot
    pending: Mutex<HashMap<String, oneshot::Sender<Value>>>,
    /// cli 控制连接（status/send 用）
    cli_tx: Mutex<Vec<mpsc::UnboundedSender<String>>>,
}

struct ExtSession {
    tx: mpsc::UnboundedSender<String>,
    last_seen: Instant,
    hello: Value,
}

fn token_path() -> PathBuf {
    discovery_path().parent().unwrap().join("token")
}

pub async fn serve(port: Option<u16>) -> Result<()> {
    let base = port.unwrap_or(DEFAULT_PORT);
    let mut listener: Option<TcpListener> = None;
    let mut bound: u16 = 0;
    for p in base..base + PORT_CANDIDATES {
        let addr = SocketAddr::from(([127, 0, 0, 1], p));
        match TcpListener::bind(addr).await {
            Ok(l) => { listener = Some(l); bound = p; break; }
            Err(_) => continue,
        }
    }
    let listener = listener.ok_or_else(|| anyhow!("bridge.portExhausted: {base}..{} 全被占用", base + PORT_CANDIDATES - 1))?;

    // token：已有则复用（重启不换配对）；否则等配对
    let existing_token = std::fs::read_to_string(token_path()).ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
    let pairing_code = gen_code(6);
    let state = Arc::new(State {
        token: Mutex::new(existing_token.clone()),
        pairing_code: Mutex::new(pairing_code.clone()),
        ext: Mutex::new(None),
        payloads: Mutex::new(HashMap::new()),
        pending: Mutex::new(HashMap::new()),
        cli_tx: Mutex::new(Vec::new()),
    });

    write_discovery(&Discovery {
        port: bound,
        pid: std::process::id(),
        protocol: PROTOCOL,
        pairing_code: if existing_token.is_some() { None } else { Some(pairing_code.clone()) },
    })?;

    eprintln!("edz bridge serve 监听 ws://127.0.0.1:{bound}");
    if existing_token.is_none() {
        eprintln!("配对码: {pairing_code}  （贴进扩展侧栏设置完成配对）");
    } else {
        eprintln!("已有配对 token，扩展可直接重连");
    }

    loop {
        let (stream, _peer) = listener.accept().await?;
        let st = state.clone();
        tokio::spawn(async move {
            if let Err(e) = handle_conn(stream, st, bound).await {
                eprintln!("conn 结束: {e}");
            }
        });
    }
}

/// 同端口分流：ws Upgrade → ws 会话；GET /payload/<token> → 一次性下载；其余 404。
async fn handle_conn(mut stream: TcpStream, st: Arc<State>, port: u16) -> Result<()> {
    // 偷看首块判断 HTTP 形态（ws 握手也是 HTTP GET + Upgrade）
    let mut buf = vec![0u8; 8192];
    let n = stream.peek(&mut buf).await?;
    let head = String::from_utf8_lossy(&buf[..n]);
    if head.starts_with("GET /payload/") {
        return serve_payload(stream, st, &head).await;
    }
    // ws 升级
    let ws = tokio_tungstenite::accept_async(stream).await.context("ws 握手失败")?;
    let (mut sink, mut source) = ws.split();

    // 首帧必须 hello（10s 内），token 或配对码验证
    let hello = match tokio::time::timeout(Duration::from_secs(10), source.next()).await {
        Ok(Some(Ok(Message::Text(t)))) => serde_json::from_str::<Value>(&t).unwrap_or(Value::Null),
        _ => { let _ = sink.send(Message::text(r#"{"type":"error","code":"hello.timeout"}"#)).await; return Ok(()); }
    };
    if hello["type"] != "hello" {
        let _ = sink.send(Message::text(r#"{"type":"error","code":"hello.expected"}"#)).await;
        return Ok(());
    }
    let role = hello["role"].as_str().unwrap_or("");
    let provided = hello["token"].as_str().unwrap_or("");
    let pair = hello["pairingCode"].as_str().unwrap_or("");

    let authed = {
        let token_guard = st.token.lock().await;
        match (&*token_guard, role) {
            (Some(t), _) if provided == t => true,
            // cli 控制连接与扩展同等待遇：未配对时也可贴配对码（本机 CLI 读得到码）
            (None, "extension" | "cli") if pair == *st.pairing_code.lock().await => {
                // 配对成功：发长效 token（先释放锁再写）
                let new_token = gen_code(40);
                drop(token_guard);
                *st.token.lock().await = Some(new_token.clone());
                let _ = std::fs::write(token_path(), &new_token);
                if let Some(mut d) = read_discovery() { d.pairing_code = None; let _ = write_discovery(&d); }
                let _ = sink.send(Message::text(json!({"type":"paired","token":new_token}).to_string())).await;
                true
            }
            _ => false,
        }
    };
    if !authed {
        let _ = sink.send(Message::text(r#"{"type":"error","code":"auth.failed"}"#)).await;
        return Ok(());
    }

    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    match role {
        "extension" => {
            *st.ext.lock().await = Some(ExtSession { tx: tx.clone(), last_seen: Instant::now(), hello: hello.clone() });
            let _ = sink.send(Message::text(json!({"type":"hello.ok","protocol":PROTOCOL,"port":port}).to_string())).await;
        }
        "cli" => {
            st.cli_tx.lock().await.push(tx.clone());
            let _ = sink.send(Message::text(json!({"type":"hello.ok","protocol":PROTOCOL}).to_string())).await;
        }
        _ => { let _ = sink.send(Message::text(r#"{"type":"error","code":"role.unknown"}"#)).await; return Ok(()); }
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
        match v["type"].as_str().unwrap_or("") {
            "ping" => { let _ = tx.send(json!({"type":"pong"}).to_string()); }
            "pong" => {
                if role == "extension" {
                    if let Some(s) = st.ext.lock().await.as_mut() { s.last_seen = Instant::now(); }
                }
            }
            "capabilities" => {
                if role == "extension" {
                    if let Some(s) = st.ext.lock().await.as_mut() {
                        s.hello["capabilities"] = v["capabilities"].clone();
                        s.last_seen = Instant::now();
                    }
                }
            }
            "result" | "event" => {
                if role == "extension" {
                    if let Some(s) = st.ext.lock().await.as_mut() { s.last_seen = Instant::now(); }
                }
                if v["type"] == "result" {
                    if let Some(id) = v["id"].as_str() {
                        if let Some(txo) = st.pending.lock().await.remove(id) { let _ = txo.send(v.clone()); }
                    }
                }
                // 转发给所有 cli 控制连接（status/send --wait 用）
                for c in st.cli_tx.lock().await.iter() { let _ = c.send(text.to_string()); }
            }
            "getStatus" => {
                // cli 请求全快照
                let ext = st.ext.lock().await;
                let snap = match &*ext {
                    Some(s) if s.last_seen.elapsed() < HEARTBEAT_TIMEOUT => json!({
                        "bridge": {"ok": true, "port": port},
                        "ext": {"ok": true, "hello": s.hello, "lastSeenSecs": s.last_seen.elapsed().as_secs()},
                    }),
                    Some(s) => json!({"bridge":{"ok":true,"port":port},"ext":{"ok":false,"reason":"stale","lastSeenSecs":s.last_seen.elapsed().as_secs()}}),
                    None => json!({"bridge":{"ok":true,"port":port},"ext":{"ok":false,"reason":"offline"}}),
                };
                let _ = tx.send(json!({"type":"status","id":v["id"],"data":snap}).to_string());
            }
            "send" => {
                // cli → 扩展 命令转发
                let id = v["id"].as_str().unwrap_or("").to_string();
                let cmd = v["cmd"].as_str().unwrap_or("");
                if !matches!(cmd, "getStatus" | "importAds") {
                    let _ = tx.send(json!({"type":"result","id":id,"ok":false,"error":{"code":"cmd.notWhitelisted","message":format!("命令不在白名单: {cmd}")}}).to_string());
                    continue;
                }
                let ext = st.ext.lock().await;
                match &*ext {
                    Some(s) if s.last_seen.elapsed() < HEARTBEAT_TIMEOUT => {
                        let frame = json!({"type":"cmd","id":id,"cmd":cmd,"args":v["args"],"requireConfirm":true});
                        let _ = s.tx.send(frame.to_string());
                    }
                    _ => {
                        let _ = tx.send(json!({"type":"result","id":id,"ok":false,"error":{"code":"ext.offline","message":"扩展未连接"}}).to_string());
                    }
                }
            }
            "putPayload" => {
                // cli 上传大 ads：base64 经 ws（控制面小帧分块由调用方保证 <1MB/帧）
                let token = gen_code(32);
                let b64 = v["dataB64"].as_str().unwrap_or("");
                use base64::Engine;
                match base64::engine::general_purpose::STANDARD.decode(b64) {
                    Ok(bytes) => {
                        st.payloads.lock().await.insert(token.clone(), bytes);
                        let url = format!("http://127.0.0.1:{port}/payload/{token}");
                        let _ = tx.send(json!({"type":"payloadUrl","id":v["id"],"url":url}).to_string());
                    }
                    Err(e) => { let _ = tx.send(json!({"type":"result","id":v["id"],"ok":false,"error":{"code":"payload.badB64","message":e.to_string()}}).to_string()); }
                }
            }
            _ => {}
        }
    }
    // 清理
    if role == "extension" { *st.ext.lock().await = None; }
    send_task.abort();
    Ok(())
}

async fn serve_payload(mut stream: TcpStream, st: Arc<State>, head: &str) -> Result<()> {
    // 首行: GET /payload/<token> HTTP/1.1
    let path = head.split_whitespace().nth(1).unwrap_or("");
    let token = path.trim_start_matches("/payload/").split(['?', ' ']).next().unwrap_or("");
    let data = st.payloads.lock().await.remove(token); // 取后即焚
    match data {
        Some(bytes) => {
            let header = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: {}\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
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
    let _ = stream.shutdown().await;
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
    let mut ws = cli_connect(d.port).await?;
    let id = gen_code(8);
    use base64::Engine;
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    ws.send(Message::text(json!({"type":"putPayload","id":id,"dataB64":b64}).to_string())).await?;
    let reply = wait_for(&mut ws, &id, "payloadUrl", Duration::from_secs(30)).await?;
    Ok(reply["url"].as_str().unwrap_or("").to_string())
}

type Ws = tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<TcpStream>>;

async fn cli_connect(port: u16) -> Result<Ws> {
    let url = format!("ws://127.0.0.1:{port}");
    let (mut ws, _) = tokio_tungstenite::connect_async(&url).await.context("连接 serve 失败")?;
    let token = std::fs::read_to_string(token_path()).ok().map(|s| s.trim().to_string()).unwrap_or_default();
    let mut hello = json!({"type":"hello","role":"cli","protocol":PROTOCOL,"token":token});
    if token.is_empty() {
        if let Some(d) = read_discovery() {
            if let Some(code) = d.pairing_code { hello["pairingCode"] = json!(code); }
        }
    }
    ws.send(Message::text(hello.to_string())).await?;
    // 可能先收 paired（首次自举）再收 hello.ok
    let mut got_ok = false;
    for _ in 0..2 {
        match tokio::time::timeout(Duration::from_secs(5), ws.next()).await {
            Ok(Some(Ok(Message::Text(t)))) => {
                let v: Value = serde_json::from_str(&t)?;
                match v["type"].as_str().unwrap_or("") {
                    "hello.ok" => { got_ok = true; break; }
                    "paired" => continue,
                    _ => return Err(anyhow!("auth.failed: {v}")),
                }
            }
            _ => return Err(anyhow!("hello 超时")),
        }
    }
    if !got_ok { return Err(anyhow!("hello.ok 未收到")); }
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
