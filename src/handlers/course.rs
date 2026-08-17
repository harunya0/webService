use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use crate::error::AppError;
use crate::middleware::auth::AuthUser;
use crate::models::course::{Course, CreateCourseRequest, UpdateCourseRequest};
use crate::repositories::course_repository;
use crate::state::AppState;

pub async fn get_courses(
    auth_user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Course>>, AppError> {
    let courses = course_repository::get_courses_by_user_id(&state.pool, &auth_user.user_id).await?;
    Ok(Json(courses))
}

pub async fn create_course(
    auth_user: AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<CreateCourseRequest>,
) -> Result<(StatusCode, Json<Course>), AppError> {
    let name = payload.name.trim();
    if name.is_empty() {
        return Err(AppError::BadRequest("科目名を入力してください".into()));
    }
    if name.chars().count() > 100 {
        return Err(AppError::BadRequest("科目名は100文字以内で指定してください".into()));
    }
    if let Some(ref room) = payload.room
        && room.chars().count() > 100 {
            return Err(AppError::BadRequest("教室名は100文字以内で指定してください".into()));
    }
    if let Some(ref instructor) = payload.instructor
        && instructor.chars().count() > 100 {
            return Err(AppError::BadRequest("担当教員名は100文字以内で指定してください".into()));
    }
    if payload.day_of_week < 1 || payload.day_of_week > 6 {
        return Err(AppError::BadRequest("曜日は1(月)〜6(土)で指定してください".into()));
    }
    if payload.period < 1 || payload.period > 8 {
        return Err(AppError::BadRequest("時限は1〜8限で指定してください".into()));
    }

    let course = course_repository::create_course(&state.pool, &auth_user.user_id, &payload).await?;
    Ok((StatusCode::CREATED, Json(course)))
}

pub async fn update_course(
    auth_user: AuthUser,
    Path(course_id): Path<String>,
    State(state): State<AppState>,
    Json(payload): Json<UpdateCourseRequest>,
) -> Result<Json<Course>, AppError> {
    if let Some(ref name) = payload.name
        && name.trim().is_empty() {
            return Err(AppError::BadRequest("科目名を空にすることはできません".into()));
    }

    let course = course_repository::update_course(&state.pool, &auth_user.user_id, &course_id, &payload)
        .await?
        .ok_or_else(|| AppError::NotFound("指定された科目が見つかりません".into()))?;

    Ok(Json(course))
}

pub async fn delete_course(
    auth_user: AuthUser,
    Path(course_id): Path<String>,
    State(state): State<AppState>,
) -> Result<StatusCode, AppError> {
    let deleted = course_repository::delete_course(&state.pool, &auth_user.user_id, &course_id).await?;
    if !deleted {
        return Err(AppError::NotFound("指定された科目が見つかりません".into()));
    }
    Ok(StatusCode::NO_CONTENT)
}
