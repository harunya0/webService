use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use crate::error::AppError;
use crate::middleware::auth::AuthUser;
use crate::models::task::{CreateTaskRequest, Task, TaskFilterQuery, TaskWithCourse, UpdateTaskRequest};
use crate::repositories::task_repository;
use crate::state::AppState;

pub async fn get_tasks(
    auth_user: AuthUser,
    Query(query): Query<TaskFilterQuery>,
    State(state): State<AppState>,
) -> Result<Json<Vec<TaskWithCourse>>, AppError> {
    let tasks = task_repository::get_tasks_by_user_id(
        &state.pool,
        &auth_user.user_id,
        query.course_id.as_deref(),
        query.completed,
    )
    .await?;
    Ok(Json(tasks))
}

pub async fn create_task(
    auth_user: AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<CreateTaskRequest>,
) -> Result<(StatusCode, Json<Task>), AppError> {
    let title = payload.title.trim();
    if title.is_empty() {
        return Err(AppError::BadRequest("課題・タスクのタイトルを入力してください".into()));
    }
    if title.chars().count() > 150 {
        return Err(AppError::BadRequest("タイトルは150文字以内で指定してください".into()));
    }
    if let Some(ref desc) = payload.description
        && desc.chars().count() > 2000 {
            return Err(AppError::BadRequest("詳細は2000文字以内で指定してください".into()));
    }

    let task = task_repository::create_task(&state.pool, &auth_user.user_id, &payload).await?;
    Ok((StatusCode::CREATED, Json(task)))
}

pub async fn update_task(
    auth_user: AuthUser,
    Path(task_id): Path<String>,
    State(state): State<AppState>,
    Json(payload): Json<UpdateTaskRequest>,
) -> Result<Json<Task>, AppError> {
    if let Some(ref title) = payload.title
        && title.trim().is_empty() {
            return Err(AppError::BadRequest("タイトルを空にすることはできません".into()));
    }

    let task = task_repository::update_task(&state.pool, &auth_user.user_id, &task_id, &payload)
        .await?
        .ok_or_else(|| AppError::NotFound("指定された課題・タスクが見つかりません".into()))?;

    Ok(Json(task))
}

pub async fn delete_task(
    auth_user: AuthUser,
    Path(task_id): Path<String>,
    State(state): State<AppState>,
) -> Result<StatusCode, AppError> {
    let deleted = task_repository::delete_task(&state.pool, &auth_user.user_id, &task_id).await?;
    if !deleted {
        return Err(AppError::NotFound("指定された課題・タスクが見つかりません".into()));
    }
    Ok(StatusCode::NO_CONTENT)
}
