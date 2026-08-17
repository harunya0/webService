use axum::{
    routing::{get, put},
    Router,
};
use crate::handlers::course::{create_course, delete_course, get_courses, update_course};
use crate::state::AppState;

pub fn course_routes() -> Router<AppState> {
    Router::new()
        .route("/courses", get(get_courses).post(create_course))
        .route("/courses/{id}", put(update_course).delete(delete_course))
}
