pub mod auth_routes;
pub mod course_routes;
pub mod schedule_routes;
pub mod task_routes;

use axum::Router;
use crate::state::AppState;
use auth_routes::auth_routes;
use course_routes::course_routes;
use schedule_routes::schedule_routes;
use task_routes::task_routes;

pub fn app_routes() -> Router<AppState> {
    Router::new()
        .merge(auth_routes())
        .merge(course_routes())
        .merge(schedule_routes())
        .merge(task_routes())
}