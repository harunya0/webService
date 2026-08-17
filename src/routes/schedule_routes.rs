use axum::{
    routing::{delete, get},
    Router,
};
use crate::handlers::schedule::{create_schedule, delete_schedule, get_schedules};
use crate::state::AppState;

pub fn schedule_routes() -> Router<AppState> {
    Router::new()
        .route("/schedules", get(get_schedules).post(create_schedule))
        .route("/schedules/{id}", delete(delete_schedule))
}
