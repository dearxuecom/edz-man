#![cfg_attr(windows, windows_subsystem = "windows")]
mod catalog;
mod export;
mod preview;
#[cfg(test)]
mod tests;
#[cfg(windows)]
mod window;

use anyhow::{ensure, Context, Result};
use catalog::Catalog;
use export::{Control, Options};
use serde::Deserialize;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::Arc};

#[derive(Deserialize)]
#[serde(tag = "cmd", rename_all = "camelCase")]
enum Command {
    Ready,
    Open {
        #[cfg_attr(windows, serde(skip))]
        path: Option<PathBuf>,
    },
    Preview {
        id: usize,
    },
    Folder {
        #[cfg_attr(windows, serde(skip))]
        path: Option<PathBuf>,
    },
    Export {
        options: Options,
    },
    Reveal,
    Pause,
    Resume,
    Stop,
}

#[derive(Default)]
struct Engine {
    catalog: Option<Catalog>,
    folder: Option<PathBuf>,
}

impl Engine {
    fn run(
        &mut self,
        command: Command,
        control: &Control,
        notify: impl Fn(Value) + Sync,
    ) -> Result<Value> {
        match command {
            Command::Open { path } => {
                #[cfg(windows)]
                let path = path.or_else(|| {
                    rfd::FileDialog::new()
                        .add_filter("EDZ", &["edz"])
                        .pick_file()
                });
                let Some(path) = path else {
                    return Ok(json!({"event":"cancel"}));
                };
                ensure!(
                    path.extension()
                        .is_some_and(|e| e.eq_ignore_ascii_case("edz")),
                    "请打开 .edz 部件包"
                );
                notify(json!({"event":"loading","done":0,"total":1}));
                let c = Catalog::open(&path, |done, total| {
                    notify(json!({"event":"loading","done":done,"total":total}))
                })?;
                let response = json!({"event":"catalog","name":path.file_name().unwrap_or_default().to_string_lossy(),
                    "size":c.size,"expanded":c.expanded,"entries":c.archive.files.len(),"rows":c.rows});
                self.catalog = Some(c);
                Ok(response)
            }
            Command::Preview { id } => {
                let data =
                    preview::get(self.catalog.as_ref().context("请先打开 EDZ")?, id, control)?;
                Ok(json!({"event":"preview","data":data}))
            }
            Command::Folder { path } => {
                #[cfg(windows)]
                let path = path.or_else(|| {
                    rfd::FileDialog::new()
                        .set_title("选择导出目录")
                        .pick_folder()
                });
                if let Some(path) = path {
                    ensure!(path.is_dir(), "无效的输出目录");
                    self.folder = Some(path);
                }
                Ok(json!({"event":"folder","path":self.folder}))
            }
            Command::Export { options } => {
                let report = export::run(
                    self.catalog.as_ref().context("请先打开 EDZ")?,
                    &options,
                    self.folder.as_deref().context("请先选择导出目录")?,
                    control,
                    |data| notify(json!({"event":"progress","data":data})),
                )?;
                Ok(json!({"event":"complete","report":report}))
            }
            Command::Reveal => {
                #[cfg(windows)]
                std::process::Command::new("explorer.exe")
                    .arg(self.folder.as_ref().context("请选择目录")?)
                    .spawn()?;
                Ok(json!({"event":"revealed"}))
            }
            _ => anyhow::bail!("没有运行中的任务"),
        }
    }

    fn dispatch(&mut self, cmd: Command, control: &Control, notify: impl Fn(Value) + Sync) {
        let id = match cmd {
            Command::Preview { id } => Some(id),
            _ => None,
        };
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            self.run(cmd, control, &notify)
        }))
        .unwrap_or_else(|_| Err(anyhow::anyhow!("读取失败，请检查文件结构")));
        notify(
            result.unwrap_or_else(|e| json!({"event":"error","id":id,"message":format!("{e:#}")})),
        )
    }
}

#[cfg(windows)]
fn main() {
    if let Err(err) = window::launch() {
        rfd::MessageDialog::new()
            .set_title("EDZ Studio")
            .set_description(format!("请检查 Microsoft Edge WebView2 运行时。\n{err:#}"))
            .show();
    }
}

// Headless integration driver. Filesystem paths are accepted only on stdin,
// never through the WebView. Exercise the same commands and output formats.
#[cfg(not(windows))]
fn main() -> Result<()> {
    use std::io::BufRead;
    ensure!(
        std::env::args().nth(1).as_deref() == Some("--stdio"),
        "Windows 10/11 x64 desktop, use --stdio for offline integration tests"
    );
    let (tx, rx) = std::sync::mpsc::channel::<(Command, Arc<Control>)>();
    let task = std::thread::Builder::new()
        .stack_size(16 * 1024 * 1024)
        .spawn(move || {
            let mut engine = Engine::default();
            for (cmd, state) in rx {
                engine.dispatch(cmd, &state, |v| println!("{v}"))
            }
        })?;
    let mut control = Arc::new(Control::default());
    for line in std::io::stdin().lock().lines() {
        let cmd = serde_json::from_str(&line?)?;
        match cmd {
            Command::Pause => control.pause(true),
            Command::Resume => control.pause(false),
            Command::Stop => control.stop(),
            _ => {
                if matches!(cmd, Command::Export { .. }) {
                    control = Arc::new(Control::default())
                }
                tx.send((cmd, control.clone()))
                    .map_err(|_| anyhow::anyhow!("工作线程已退出"))?;
            }
        }
    }
    // EOF must release a paused job even if the test driver disconnects.
    control.pause(false);
    drop(tx);
    task.join().map_err(|_| anyhow::anyhow!("工作线程异常"))
}
