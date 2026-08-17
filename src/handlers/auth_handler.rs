use axum::{extract::State, Json};
use axum_extra::extract::CookieJar;
use chrono::Duration;
use serde::{Deserialize, Serialize};

use crate::error::AppError;
use crate::middleware::auth::AuthUser;
use crate::models::user::UserResponse;
use crate::repositories::session_repository::{create_session, delete_session};
use crate::repositories::user_repository::{create_user, find_user_by_id, find_user_by_username};
use crate::security::cookie::{create_removal_cookie, create_session_cookie, SESSION_DURATION_SECS};
use crate::security::password::{hash_password, verify_password};
use crate::state::AppState;

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub username: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct RegisterResponse {
    pub message: String,
    pub user_id: String,
}

pub async fn register(
    State(state): State<AppState>,
    Json(payload): Json<RegisterRequest>,
) -> Result<(axum::http::StatusCode, Json<RegisterResponse>), AppError> {
    let username = payload.username.trim();
    if username.is_empty() || payload.password.is_empty() {
        return Err(AppError::BadRequest("ユーザー名とパスワードを入力してください".into()));
    }

    if username.chars().count() > 50 {
        return Err(AppError::BadRequest("ユーザー名は50文字以内で指定してください".into()));
    }

    if payload.password.len() > 128 {
        return Err(AppError::BadRequest("パスワードは128文字以内で指定してください".into()));
    }

    if find_user_by_username(&state.pool, username).await?.is_some() {
        return Err(AppError::Conflict("このユーザー名は既に使用されています".into()));
    }

    let password_hash = hash_password(&payload.password)
        .map_err(|_| AppError::InternalServerError("パスワードのハッシュ化に失敗しました".into()))?;

    let user_id = create_user(&state.pool, username, &password_hash).await?;

    Ok((
        axum::http::StatusCode::CREATED,
        Json(RegisterResponse {
            message: "ユーザー登録が完了しました".into(),
            user_id,
        }),
    ))
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct LoginResponse {
    pub message: String,
    pub username: String,
}

pub async fn login(
    jar: CookieJar,
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> Result<(CookieJar, Json<LoginResponse>), AppError> {
    let username = payload.username.trim();
    let user = find_user_by_username(&state.pool, username)
        .await?
        .ok_or_else(|| AppError::Unauthorized("ユーザー名またはパスワードが正しくありません".into()))?;

    let is_valid = verify_password(&payload.password, &user.password_hash)
        .map_err(|_| AppError::InternalServerError("パスワード照合中にエラーが発生しました".into()))?;

    if !is_valid {
        return Err(AppError::Unauthorized("ユーザー名またはパスワードが正しくありません".into()));
    }

    // 30日間のセッションを作成
    let valid_duration = Duration::seconds(SESSION_DURATION_SECS);
    let session_id = create_session(&state.pool, &user.id, valid_duration).await?;

    let session_cookie = create_session_cookie(session_id);
    let updated_jar = jar.add(session_cookie);

    Ok((
        updated_jar,
        Json(LoginResponse {
            message: "ログインに成功しました".into(),
            username: username.to_string(),
        }),
    ))
}

#[derive(Serialize)]
pub struct LogoutResponse {
    pub message: String,
}

pub async fn logout(
    auth_user: AuthUser,
    jar: CookieJar,
    State(state): State<AppState>,
) -> Result<(CookieJar, Json<LogoutResponse>), AppError> {
    // サーバーサイドセッションの削除
    let _ = delete_session(&state.pool, &auth_user.session_id).await;

    // クライアント側Cookieの削除
    let removal_cookie = create_removal_cookie();
    let updated_jar = jar.add(removal_cookie);

    Ok((
        updated_jar,
        Json(LogoutResponse {
            message: "ログアウトしました".into(),
        }),
    ))
}

pub async fn get_me(
    auth_user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<UserResponse>, AppError> {
    let user = find_user_by_id(&state.pool, &auth_user.user_id)
        .await?
        .ok_or_else(|| AppError::NotFound("ユーザー情報が見つかりません".into()))?;

    Ok(Json(user))
}
