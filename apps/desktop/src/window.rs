use super::*;
use std::sync::mpsc;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::WindowBuilder,
};
use wry::{
    DragDropEvent, NewWindowResponse, WebContext, WebView, WebViewBuilder, WebViewBuilderExtWindows,
};

enum Message {
    Request(Command),
    Response(String),
    Idle,
}

// Chunk large catalogs and meshes. Treat all archive content as JSON data,
// including part names which might otherwise be JavaScript object keys.
fn deliver(view: &WebView, mut data: &str) -> Result<()> {
    let mut first = true;
    while !data.is_empty() {
        let mut end = data.len().min(256 * 1024);
        while !data.is_char_boundary(end) {
            end -= 1
        }
        let (piece, rest) = data.split_at(end);
        let op = if first { "=" } else { "+=" };
        view.evaluate_script(&format!(
            "void(window.payload{op}{})",
            serde_json::to_string(piece)?
        ))?;
        first = false;
        data = rest;
    }
    view.evaluate_script("window.receive(JSON.parse(window.payload));window.payload=''")?;
    Ok(())
}

pub fn launch() -> Result<()> {
    let events = EventLoopBuilder::<Message>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title("EDZ Studio  ·  部件浏览与导出")
        .with_inner_size(LogicalSize::new(1440., 900.))
        .with_min_inner_size(LogicalSize::new(940., 640.))
        .build(&events)?;
    let ipc = events.create_proxy();
    let drops = events.create_proxy();
    let html = include_str!("../ui/index.html")
        .replace("/*style*/", include_str!("../ui/styles.css"))
        .replace("/*preview*/", include_str!("../ui/preview.js"))
        .replace("/*app*/", include_str!("../ui/app.js"));
    let profile = std::env::var_os("LOCALAPPDATA")
        .map(|p| PathBuf::from(p).join("EDZ Studio").join("WebView2"));
    let mut context = WebContext::new(profile);
    let view = WebViewBuilder::new_with_web_context(&mut context)
        .with_browser_accelerator_keys(false)
        .with_incognito(true)
        .with_devtools(false)
        .with_navigation_handler(|url| url == "about:blank")
        .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
        .with_html(html)
        .with_ipc_handler(move |r| {
            if let Ok(cmd) = serde_json::from_str(r.body()) {
                let _ = ipc.send_event(Message::Request(cmd));
            }
        })
        .with_drag_drop_handler(move |event| {
            if let DragDropEvent::Drop { paths, .. } = event {
                if let Some(path) = paths.into_iter().next() {
                    let _ = drops.send_event(Message::Request(Command::Open { path: Some(path) }));
                }
            }
            true
        })
        .build(&window)?;
    let (tx, rx) = mpsc::channel::<(Command, Arc<Control>)>();
    let proxy = events.create_proxy();
    std::thread::Builder::new()
        .stack_size(16 * 1024 * 1024)
        .spawn(move || {
            let mut engine = Engine::default();
            while let Ok((cmd, state)) = rx.recv() {
                engine.dispatch(cmd, &state, |value| {
                    let _ = proxy.send_event(Message::Response(value.to_string()));
                });
                let _ = proxy.send_event(Message::Idle);
            }
        })?;
    let mut active = None::<Arc<Control>>;
    let mut queued = None::<(Command, Arc<Control>)>;
    let mut opening = false;
    let mut closing = false;
    let mut exporting = false;
    let mut initial = std::env::args_os().nth(1).map(PathBuf::from);
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        let mut request = None;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                closing = true;
                if let Some(state) = &active {
                    state.stop();
                    window.set_visible(false)
                } else {
                    *flow = ControlFlow::Exit
                }
            }
            Event::UserEvent(Message::Response(data)) => {
                if !closing && deliver(&view, &data).is_err() {
                    let _ = view.evaluate_script(
                        r#"window.receive({event:"error",message:"无法传输预览数据，请重试"})"#,
                    );
                }
            }
            Event::UserEvent(Message::Idle) => {
                active = None;
                exporting = false;
                opening = false;
                if closing {
                    *flow = ControlFlow::Exit;
                } else {
                    request = queued.take();
                }
            }
            Event::UserEvent(Message::Request(cmd)) if !closing => {
                let control = queued.as_ref().map(|(_, c)| c).or(active.as_ref());
                let cmd = match cmd {
                    Command::Pause => {
                        if let Some(c) = control {
                            c.pause(true)
                        }
                        return;
                    }
                    Command::Resume => {
                        if let Some(c) = control {
                            c.pause(false)
                        }
                        return;
                    }
                    Command::Stop => {
                        if let Some(c) = control {
                            c.stop()
                        }
                        return;
                    }
                    Command::Ready => {
                        if let Some(path) = initial.take() {
                            Command::Open { path: Some(path) }
                        } else {
                            return;
                        }
                    }
                    _ if exporting || opening => return,
                    _ => cmd,
                };
                let incoming = (cmd, Arc::new(Control::default()));
                if active.is_none() {
                    request = Some(incoming);
                } else if queued.is_none() || matches!(queued, Some((Command::Preview { .. }, _))) {
                    // Preview requests supersede one another. Keep a distinct
                    // control handle so an export can be stopped while waiting.
                    if matches!(incoming.0, Command::Open { .. }) {
                        let _ = view.evaluate_script("window.receive({event:'opening'})");
                    }
                    queued = Some(incoming);
                }
            }
            _ => {}
        }
        if let Some((cmd, state)) = request {
            exporting = matches!(cmd, Command::Export { .. });
            opening = matches!(cmd, Command::Open { .. });
            if opening {
                let _ = view.evaluate_script("window.receive({event:'opening'})");
            }
            active = Some(state.clone());
            let _ = tx.send((cmd, state));
        }
    })
}
