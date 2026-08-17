use axum::{
    routing::{get, put},
    Router,
};
use crate::handlers::task::{create_task, delete_task, get_tasks, update_task};
use crate::state::AppState;

pub fn task_routes() -> Router<AppState> {
    Router::new()
        .route("/tasks", get(get_tasks).post(create_task))
        .route("/tasks/{id}", put(update_task).delete(delete_task))
}
