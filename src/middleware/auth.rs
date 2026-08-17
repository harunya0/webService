use axum::{
    extract::FromRequestParts,
    http::request::Parts,
};
use axum_extra::extract::CookieJar;
use crate::{
    error::AppError,
    repositories::session_repository::find_valid_session,
    security::cookie::SESSION_COOKIE_NAME,
    state::AppState,
};

#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user_id: String,
    pub session_id: String,
}

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_headers(&parts.headers);
        let session_cookie = jar
            .get(SESSION_COOKIE_NAME)
            .ok_or_else(|| AppError::Unauthorized("ログインしてください（認証セッションがありません）".to_string()))?;

        let session_id = session_cookie.value();
        let session = find_valid_session(&state.pool, session_id)
            .await?
            .ok_or_else(|| AppError::Unauthorized("セッションが有効期限切れか無効です。再度ログインしてください".to_string()))?;

        Ok(AuthUser {
            user_id: session.user_id,
            session_id: session.id,
        })
    }
}
