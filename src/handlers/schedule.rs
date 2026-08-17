use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use crate::error::AppError;
use crate::middleware::auth::AuthUser;
use crate::models::schedule::{AcademicSchedule, CreateScheduleRequest};
use crate::repositories::schedule_repository;
use crate::state::AppState;

pub async fn get_schedules(
    auth_user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<AcademicSchedule>>, AppError> {
    let schedules = schedule_repository::get_schedules_by_user_id(&state.pool, &auth_user.user_id).await?;
    Ok(Json(schedules))
}

pub async fn create_schedule(
    auth_user: AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<CreateScheduleRequest>,
) -> Result<(StatusCode, Json<AcademicSchedule>), AppError> {
    let title = payload.title.trim();
    if title.is_empty() {
        return Err(AppError::BadRequest("予定のタイトルを入力してください".into()));
    }
    if title.chars().count() > 150 {
        return Err(AppError::BadRequest("タイトルは150文字以内で指定してください".into()));
    }
    if let Some(ref notes) = payload.notes
        && notes.chars().count() > 1000 {
            return Err(AppError::BadRequest("補足メモは1000文字以内で指定してください".into()));
    }

    let schedule = schedule_repository::create_schedule(&state.pool, &auth_user.user_id, &payload).await?;
    Ok((StatusCode::CREATED, Json(schedule)))
}

pub async fn delete_schedule(
    auth_user: AuthUser,
    Path(schedule_id): Path<String>,
    State(state): State<AppState>,
) -> Result<StatusCode, AppError> {
    let deleted = schedule_repository::delete_schedule(&state.pool, &auth_user.user_id, &schedule_id).await?;
    if !deleted {
        return Err(AppError::NotFound("指定された予定が見つかりません".into()));
    }
    Ok(StatusCode::NO_CONTENT)
}
