mod config;
mod error;
mod handlers;
mod middleware;
mod models;
mod repositories;
mod routes;
mod security;
mod state;

use std::str::FromStr;
use axum::Router;
use axum::{extract::DefaultBodyLimit, middleware::from_fn};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use tower_http::cors::{Any, CorsLayer};
use tower_http::services::ServeDir;

use crate::config::Config;
use crate::middleware::security_headers::inject_security_headers;
use crate::repositories::session_repository::delete_expired_sessions;
use crate::routes::app_routes;
use crate::state::AppState;

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    let config = Config::from_env();
    let database_url = config.database_url.clone();

    // SQLite接続オプションの設定 (WALモード, 外部キー有効化, 自動作成)
    let connection_options = SqliteConnectOptions::from_str(&database_url)
        .expect("Invalid DATABASE_URL format")
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .busy_timeout(std::time::Duration::from_secs(5))
        .foreign_keys(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(10)
        .connect_with(connection_options)
        .await
        .expect("Failed to create SQLite connection pool");

    // マイグレーションの実行
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Failed to run database migrations");

    // 起動時に期限切れセッションを一括削除
    let _ = delete_expired_sessions(&pool).await;

    if config.debug {
        println!("[DEBUG] Config loaded:");
        println!(" - Port: {}", config.port);
        println!(" - Database URL: {}", config.database_url);
    }

    let state = AppState {
        pool,
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // 最大リクエストボディサイズ制限: 2MB (DoS / 巨大ペイロード対策)
    let body_limit = DefaultBodyLimit::max(2 * 1024 * 1024);

    let app = app_routes()
        .layer(cors)
        .layer(body_limit)
        .layer(from_fn(inject_security_headers))
        .fallback_service(ServeDir::new("static"))
        .with_state(state);

    let studytask = Router::new()
        .nest("/studytask", app);

    let listener = tokio::net::TcpListener::bind(format!("0.0.0.0:{}", config.port))
        .await
        .expect("Failed to bind to address");

    println!("========================================");
    println!("  WebService is running on port {}", config.port);
    println!("  Open http://localhost:{} in browser", config.port);
    println!("========================================");

    axum::serve(listener, studytask).await.unwrap();
}
