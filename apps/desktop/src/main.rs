#![cfg_attr(windows, windows_subsystem = "windows")]
mod catalog;
mod drawing;
mod export;
mod gallery;
mod model;
mod preview;
#[cfg(test)]
mod tests;
mod window;
mod worker;

fn main() -> eframe::Result {
    let options = eframe::NativeOptions {
        viewport: eframe::egui::ViewportBuilder::default()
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
