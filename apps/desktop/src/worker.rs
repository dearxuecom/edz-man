//! A single background queue serializes archive access. Superseded previews
//! are skipped. The UI never waits for 7z, XML, image decoding, or QuickJS.
use crate::{
    catalog::Catalog,
    export::{self, Control, Options, Report},
    preview::{self, Preview},
};
use anyhow::{ensure, Result};
use edz_cli::bridge::desktop::Target;
use eframe::egui::Context;
use std::{
    path::PathBuf,
    sync::{mpsc, Arc},
};

pub enum Job {
    Open(PathBuf),
    Preview(Arc<Catalog>, usize),
    Import(Arc<Catalog>, Vec<usize>, Target, bool),
    Export(Arc<Catalog>, PathBuf, Options),
}
pub enum Event {
    Progress(usize, usize, String),
    Opened(Arc<Catalog>),
    Preview(Preview),
    Exported(Report),
    Sending,
    Presented(usize, Vec<String>),
    Failed(String),
}

type Request = (Arc<Control>, Job);
pub struct Worker {
    send: mpsc::Sender<Request>,
    receive: mpsc::Receiver<(Arc<Control>, Event)>,
    pub control: Arc<Control>,
}
impl Worker {
    pub fn new(ctx: &Context) -> std::io::Result<Self> {
        let (send, jobs) = mpsc::channel::<Request>();
        let (reply, receive) = mpsc::channel();
        let ctx = ctx.clone();
        std::thread::Builder::new()
            .name("edz-reader".into())
            .stack_size(16 * 1024 * 1024)
            .spawn(move || {
                for (control, job) in jobs {
                    if control.stopped() && !matches!(job, Job::Export(..)) {
                        continue;
                    }
                    let post = |event| {
                        if reply.send((control.clone(), event)).is_ok() {
                            ctx.request_repaint()
                        }
                    };
                    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                        job.run(&ctx, &control, post)
                    }))
                    .unwrap_or_else(|_| Err(anyhow::anyhow!("无法读取，请检查部件包")));
                    post(result.unwrap_or_else(|e| Event::Failed(format!("{e:#}"))));
                }
            })?;
        Ok(Self {
            send,
            receive,
            control: Arc::default(),
        })
    }

    pub fn cancel(&mut self) {
        self.control.stop();
        self.control = Arc::default();
    }
    pub fn start(&mut self, job: Job) {
        self.cancel();
        self.send
            .send((self.control.clone(), job))
            .expect("EDZ worker unavailable");
    }
    pub fn next(&self) -> Option<Event> {
        self.receive
            .try_iter()
            .find_map(|(control, msg)| Arc::ptr_eq(&control, &self.control).then_some(msg))
    }
}
impl Drop for Worker {
    fn drop(&mut self) {
        self.control.stop()
    }
}
impl Job {
    fn run(self, ctx: &Context, control: &Control, notify: impl Fn(Event) + Sync) -> Result<Event> {
        Ok(match self {
            Self::Open(path) => {
                ensure!(
                    path.extension()
                        .is_some_and(|e| e.eq_ignore_ascii_case("edz")),
                    "请选择 .edz 部件包"
                );
                Event::Opened(Arc::new(Catalog::open(&path, |done, total| {
                    notify(Event::Progress(done, total, String::new()))
                })?))
            }
            Self::Preview(c, id) => Event::Preview(preview::get(ctx, &c, id, control)?),
            Self::Import(c, ids, target, link_macros) => {
                let ads = export::convert_ads(&c, &ids, control, true, link_macros)?;
                notify(Event::Sending);
                target.import(ads.bytes, ads.count)?;
                Event::Presented(ads.count, ads.warnings)
            }
            Self::Export(c, dir, options) => {
                Event::Exported(export::run(&c, &options, &dir, control, |p| {
                    notify(Event::Progress(p.done, p.total, p.message))
                })?)
            }
        })
    }
}
