use axum::{
    routing::{get, post},
    Router,
};
use crate::handlers::auth_handler::{get_me, login, logout, register};
use crate::state::AppState;

pub fn auth_routes() -> Router<AppState> {
    Router::new()
        .route("/register", post(register))
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/me", get(get_me))
}
