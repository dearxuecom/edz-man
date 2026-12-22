//! In-process owner of the same loopback server as "edz bridge serve".
//! Only a checked selection goes to the extension, after an explicit user action.
use super::*;
use anyhow::ensure;
use tokio::runtime::{Handle, Runtime};
use tokio::time::{sleep, timeout};

const DELIVERY: Duration = Duration::from_secs(60);

#[derive(Clone)]
pub enum Link {
    Starting,
    Unavailable(String),
    Waiting,
    Connected(Target),
}

/// A snapshot pins the extension session shown to the user during conversion.
#[derive(Clone)]
pub struct Target {
    port: u16,
    session: Option<u64>,
    pub origin: String,
    pub version: String,
    local: Option<Arc<State>>,
    handle: Handle,
}

type Snapshot = Arc<std::sync::Mutex<Link>>;

pub struct DesktopBridge {
    link: Snapshot,
    _runtime: Runtime,
}

impl DesktopBridge {
    pub fn start(repaint: impl Fn() + Send + Sync + 'static) -> std::io::Result<Self> {
        let runtime = tokio::runtime::Builder::new_multi_thread()
            .worker_threads(1)
            .thread_name("edz-bridge")
            .enable_all()
            .build()?;
        let link = Snapshot::new(std::sync::Mutex::new(Link::Starting));
        let snapshot = link.clone();
        runtime.spawn(supervise(move |next| {
            let mut prev = snapshot.lock().unwrap();
            let changed = match (&*prev, &next) {
                (Link::Connected(a), Link::Connected(b)) => {
                    a.port != b.port
                        || a.session != b.session
                        || a.origin != b.origin
                        || a.version != b.version
                }
                (Link::Waiting, Link::Waiting) => false,
                (Link::Unavailable(a), Link::Unavailable(b)) => a != b,
                _ => true,
            };
            *prev = next;
            drop(prev);
            if changed {
                repaint()
            }
        }));
        Ok(Self {
            link,
            _runtime: runtime,
        })
    }

    pub fn link(&self) -> Link {
        self.link.lock().unwrap().clone()
    }
}

async fn supervise(publish: impl Fn(Link)) {
    loop {
        // Reuse an already running CLI daemon, including older protocol-1 builds.
        // Don't launch another process, take over its discovery file or stop it.
        if let Ok(Ok(snapshot)) = timeout(Duration::from_secs(3), status()).await {
            let ext = &snapshot["ext"];
            if ext["ok"] == true {
                publish(Link::Connected(Target {
                    port: snapshot["bridge"]["port"].as_u64().unwrap_or_default() as u16,
                    session: ext["session"].as_u64(),
                    origin: ext["origin"].as_str().unwrap_or_default().to_owned(),
                    version: ext["hello"]["extVersion"]
                        .as_str()
                        .unwrap_or_default()
                        .to_owned(),
                    local: None,
                    handle: Handle::current(),
                }));
            } else {
                publish(Link::Waiting);
            }
            sleep(Duration::from_secs(3)).await;
            continue;
        }
        match bind(DEFAULT_PORT).await {
            Err(e) => publish(Link::Unavailable(e.to_string())),
            Ok(server) => {
                let state = server.state.clone();
                let port = server.port;
                let monitor = async {
                    loop {
                        let link = match state.ext.lock().await.as_ref() {
                            Some(s) if s.last_seen.elapsed() < HEARTBEAT_TIMEOUT => {
                                Link::Connected(Target {
                                    port,
                                    session: Some(s.id),
                                    origin: s.origin.clone(),
                                    version: s.hello["extVersion"]
                                        .as_str()
                                        .unwrap_or_default()
                                        .to_owned(),
                                    local: Some(state.clone()),
                                    handle: Handle::current(),
                                })
                            }
                            _ => Link::Waiting,
                        };
                        publish(link);
                        sleep(Duration::from_millis(500)).await;
                    }
                };
                tokio::select! {
                    result = run(server) => if let Err(e) = result {
                        publish(Link::Unavailable(e.to_string()));
                    },
                    _ = monitor => unreachable!(),
                }
            }
        }
        sleep(Duration::from_secs(3)).await;
    }
}

impl Target {
    /// Called by a blocking conversion worker, never from the UI or a Tokio task.
    pub fn import(&self, bytes: Vec<u8>, count: usize) -> Result<()> {
        self.handle.block_on(async {
            let result = if let Some(state) = &self.local {
                self.deliver(state, bytes).await?
            } else {
                timeout(DELIVERY, self.forward(bytes))
                    .await
                    .context("等待浏览器超时，请先检查导入弹窗")??
            };
            validate_result(&result, count)
        })
    }

    async fn deliver(&self, state: &State, bytes: Vec<u8>) -> Result<Value> {
        let id = gen_code(20);
        let token = gen_code(32);
        let (tx, rx) = oneshot::channel();
        let ext = state.ext.lock().await;
        let ext_session = ext
            .as_ref()
            .filter(|s| self.session == Some(s.id) && s.last_seen.elapsed() < HEARTBEAT_TIMEOUT)
            .context("扩展已断开或已切换，请重新检查连接")?;
        let url = format!("http://127.0.0.1:{}/payload/{token}", self.port);
        let frame = json!({"type":"cmd", "id":id, "cmd":"importAds",
            "args":{"adsUrl":url, "source":"desktop"}, "requireConfirm":true});
        // The desktop already owns the bytes. Avoid another base64 copy through TCP.
        state
            .payloads
            .lock()
            .await
            .insert(token.clone(), (Instant::now(), bytes));
        state.pending.lock().await.insert(id.clone(), tx);
        let sent = ext_session.tx.send(frame.to_string()).is_ok();
        drop(ext);
        let reply = if sent {
            timeout(DELIVERY, rx)
                .await
                .context("等待浏览器超时，请先检查导入弹窗")
                .and_then(|v| v.context("扩展连接中断，请先检查导入弹窗"))
        } else {
            Err(anyhow!("扩展未连接"))
        };
        state.pending.lock().await.remove(&id);
        let unused = state.payloads.lock().await.remove(&token);
        let result = reply?;
        ensure!(result["ok"] != true || unused.is_none(), "扩展未接收 ADS");
        Ok(result)
    }

    async fn forward(&self, bytes: Vec<u8>) -> Result<Value> {
        let current = status().await?;
        ensure!(
            current["bridge"]["port"] == self.port
                && current["ext"]["ok"] == true
                && current["ext"]["session"].as_u64() == self.session
                && current["ext"]["origin"].as_str().unwrap_or_default() == self.origin,
            "扩展连接已变更，请重新检查连接"
        );
        let url = put_at(self.port, &bytes).await?;
        drop(bytes);
        let mut ws = cli_connect(self.port).await?;
        let id = gen_code(20);
        ws.send(Message::text(
            json!({"type":"send","id":id,"session":self.session,
            "cmd":"importAds","args":{"adsUrl":url, "source":"desktop"}})
            .to_string(),
        ))
        .await?;
        wait_for(&mut ws, &id, "result", DELIVERY).await
    }
}

fn validate_result(reply: &Value, count: usize) -> Result<()> {
    ensure!(
        reply["ok"] == true,
        "{}",
        reply["error"]["message"]
            .as_str()
            .unwrap_or("扩展未完成导入请求")
    );
    let data = &reply["data"];
    ensure!(
        data["modalFound"] == true,
        "未检测到 Eleace 导入弹窗，请检查浏览器后再试"
    );
    if let Some(received) = data["materialCount"].as_u64() {
        ensure!(
            received == count as u64,
            "弹窗物料数 {received} 与 ADS 的 {count} 不符，请取消并检查"
        );
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_visible_import_dialog_is_success() {
        for bad in [
            json!({"sent": true}),
            json!({"ok":false,"error":{"message":"design.notOpen"}}),
            json!({"ok":true,"data":{"modalFound":false}}),
            json!({"ok":true,"data":{"modalFound":true,"materialCount":3}}),
        ] {
            assert!(validate_result(&bad, 2).is_err());
        }
        let reply = json!({"ok":true,"data":{"modalFound":true,"materialCount":2}});
        assert!(validate_result(&reply, 2).is_ok());
    }

    #[tokio::test]
    async fn local_dispatch_cleans_up_on_rejection_and_pins_the_session() {
        let state = Arc::new(State::default());
        let (tx, mut rx) = mpsc::unbounded_channel();
        let target = Target {
            port: DEFAULT_PORT,
            session: Some(42),
            origin: String::new(),
            version: String::new(),
            local: Some(state.clone()),
            handle: Handle::current(),
        };
        *state.ext.lock().await = Some(ExtSession {
            id: 41,
            tx,
            last_seen: Instant::now(),
            hello: Value::Null,
            origin: String::new(),
        });
        assert!(target.deliver(&state, vec![1]).await.is_err());
        assert!(rx.try_recv().is_err());
        state.ext.lock().await.as_mut().unwrap().id = 42;
        for consume in [false, true] {
            let (reply, ()) = tokio::join!(target.deliver(&state, vec![1, 2, 3]), async {
                let msg: Value = serde_json::from_str(&rx.recv().await.unwrap()).unwrap();
                assert_eq!(msg["cmd"], "importAds");
                assert_eq!(msg["requireConfirm"], true);
                let token = msg["args"]["adsUrl"]
                    .as_str()
                    .unwrap()
                    .rsplit('/')
                    .next()
                    .unwrap();
                if consume {
                    assert_eq!(
                        state.payloads.lock().await.remove(token).unwrap().1,
                        [1, 2, 3]
                    );
                }
                let ack = state
                    .pending
                    .lock()
                    .await
                    .remove(msg["id"].as_str().unwrap())
                    .unwrap();
                ack.send(json!({"ok":true,"data":{"modalFound":true}}))
                    .unwrap();
            });
            assert_eq!(reply.is_ok(), consume);
            assert!(state.pending.lock().await.is_empty());
            assert!(state.payloads.lock().await.is_empty());
        }
    }
}
