#![cfg_attr(windows, windows_subsystem = "windows")]
mod catalog;
mod drawing;
mod export;
mod frame;
mod gallery;
mod model;
mod preview;
mod source;
#[cfg(test)]
mod tests;
mod window;
mod worker;

fn main() -> eframe::Result {
    // Exercise the packaged app and embedded mapper without opening a window on CI.
    if std::env::args_os().nth(1).as_deref() == Some(std::ffi::OsStr::new("--smoke-test")) {
        let _app = window::Studio::new(&eframe::egui::Context::default()).expect("Studio startup");
        let report = edz_cli::embed::validate_ads("{}").expect("embedded ADS validator");
        let json: serde_json::Value = serde_json::from_str(&report).expect("validator output");
        assert_eq!(json["valid"], false);
        return Ok(());
    }
    let options = eframe::NativeOptions {
        viewport: eframe::egui::ViewportBuilder::default()
            .with_decorations(false)
            .with_inner_size([1320., 820.])
            .with_min_inner_size([930., 620.])
            .with_title("EDZ Studio  ·  部件浏览与导出"),
        renderer: eframe::Renderer::Glow,
        depth_buffer: 24,
        ..Default::default()
    };
    eframe::run_native(
        "EDZ Studio",
        options,
        Box::new(|cc| {
            let mut app = window::Studio::new(&cc.egui_ctx)?;
            if let Some(path) = std::env::args_os()
                .skip(1)
                .map(std::path::PathBuf::from)
                .find(|p| p.extension().is_some_and(|e| e.eq_ignore_ascii_case("edz")))
            {
                app.open(path)
            }
            Ok(Box::new(app))
        }),
    )
}
