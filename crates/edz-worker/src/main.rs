//! EDZ Worker 后端（native，axum）。
//!
//! 与 WASM 前端共用 `edz_worker` 库，保证两条路径解析结果一致。
//! 用途：大文件（超出浏览器内存预算）走服务端；前端小文件走 WASM。

use axum::{
    extract::{DefaultBodyLimit, Multipart, State},
    http::StatusCode,
    response::{IntoResponse, Json},
    routing::{get, post},
    Router,
};
use std::{net::SocketAddr, sync::Arc};
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing::{info, warn};

use edz_worker::intermediate::IntermediatePackage;
use edz_worker::limits::ResourceLimits;

#[derive(Clone)]
struct AppState {
    limits: Arc<ResourceLimits>,
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::from_default_env().add_directive(tracing::Level::INFO.into()),
        )
        .init();

    let limits = Arc::new(ResourceLimits::default());
    let max_body = limits.max_compressed_size;
    let state = AppState { limits };

    let app = Router::new()
        .route("/", get(health))
        .route("/convert", post(convert_edz))
        .route("/summary", post(summarize_edz))
        .layer(DefaultBodyLimit::max(max_body))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let port: u16 = std::env::var("EDZ_WORKER_PORT").ok().and_then(|s| s.parse().ok()).unwrap_or(3000);
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    info!("EDZ Worker 服务启动于 http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

async fn health() -> &'static str {
    "EDZ Worker is running"
}

/// 上传 EDZ → 中间模型 JSON（含资产字节）
async fn convert_edz(State(state): State<AppState>, multipart: Multipart) -> Result<Json<IntermediatePackage>, AppError> {
    let (filename, data) = read_upload(multipart, &state).await?;
    info!("转换 {filename}（{} bytes）", data.len());
    let limits = state.limits.clone();
    let package = tokio::task::spawn_blocking(move || edz_worker::convert_bytes(&data, &filename, &limits))
        .await??;
    info!("提取 {} 个部件 / {} 个资产", package.parts.len(), package.assets.len());
    Ok(Json(package))
}

/// 上传 EDZ → 轻量摘要（不含资产字节与图元）
async fn summarize_edz(State(state): State<AppState>, multipart: Multipart) -> Result<Json<serde_json::Value>, AppError> {
    let (filename, data) = read_upload(multipart, &state).await?;
    let limits = state.limits.clone();
    let package = tokio::task::spawn_blocking(move || edz_worker::convert_bytes(&data, &filename, &limits))
        .await??;
    Ok(Json(serde_json::json!({
        "sourceFile": package.metadata.source_file,
        "container": package.metadata.container,
        "parts": package.parts.len(),
        "brands": package.brands,
        "categories": package.categories.iter().map(|c| &c.path).collect::<Vec<_>>(),
        "assets": package.assets.len(),
        "fileCount": package.metadata.file_count,
        "expandedBytes": package.metadata.expanded_bytes,
        "diagnostics": package.metadata.diagnostics,
    })))
}

async fn read_upload(mut multipart: Multipart, state: &AppState) -> Result<(String, Vec<u8>), AppError> {
    let field = multipart
        .next_field()
        .await?
        .ok_or_else(|| AppError::BadRequest("没有文件".to_string()))?;
    let filename = field
        .file_name()
        .ok_or_else(|| AppError::BadRequest("缺少文件名".to_string()))?
        .to_string();
    let data = field.bytes().await?;
    if data.len() > state.limits.max_compressed_size {
        return Err(AppError::PayloadTooLarge);
    }
    Ok((filename, data.to_vec()))
}

#[derive(Debug)]
enum AppError {
    BadRequest(String),
    PayloadTooLarge,
    Internal(anyhow::Error),
}

impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        let (status, message) = match self {
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg),
            AppError::PayloadTooLarge => (StatusCode::PAYLOAD_TOO_LARGE, "文件过大".to_string()),
            AppError::Internal(err) => {
                warn!("内部错误: {err:?}");
                (StatusCode::INTERNAL_SERVER_ERROR, format!("{err}"))
            }
        };
        (status, Json(serde_json::json!({ "error": message }))).into_response()
    }
}

impl From<anyhow::Error> for AppError {
    fn from(err: anyhow::Error) -> Self {
        AppError::Internal(err)
    }
}

impl From<axum::extract::multipart::MultipartError> for AppError {
    fn from(err: axum::extract::multipart::MultipartError) -> Self {
        AppError::BadRequest(err.to_string())
    }
}

impl From<tokio::task::JoinError> for AppError {
    fn from(err: tokio::task::JoinError) -> Self {
        AppError::Internal(err.into())
    }
}
