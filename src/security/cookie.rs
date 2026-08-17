use axum_extra::extract::cookie::{Cookie, SameSite};
use time::Duration;

pub const SESSION_COOKIE_NAME: &str = "session_id";
pub const SESSION_DURATION_SECS: i64 = 30 * 24 * 60 * 60; // 30日

/// 認証用セッションCookieを生成
pub fn create_session_cookie<'a>(session_id: String) -> Cookie<'a> {
    let mut cookie = Cookie::new(SESSION_COOKIE_NAME, session_id);
    cookie.set_http_only(true);
    cookie.set_same_site(SameSite::Lax);
    cookie.set_path("/");
    cookie.set_max_age(Duration::seconds(SESSION_DURATION_SECS));
    cookie
}

/// ログアウト用（削除）Cookieを生成
pub fn create_removal_cookie<'a>() -> Cookie<'a> {
    let mut cookie = Cookie::new(SESSION_COOKIE_NAME, "");
    cookie.set_http_only(true);
    cookie.set_same_site(SameSite::Lax);
    cookie.set_path("/");
    cookie.set_max_age(Duration::seconds(0));
    cookie
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_create_session_cookie() {
        let cookie = create_session_cookie("test_session_id".to_string());
        assert_eq!(cookie.name(), SESSION_COOKIE_NAME);
        assert_eq!(cookie.value(), "test_session_id");
        assert_eq!(cookie.http_only(), Some(true));
        assert_eq!(cookie.same_site(), Some(SameSite::Lax));
        assert_eq!(cookie.path(), Some("/"));
        assert!(cookie.max_age().is_some());
    }

    #[test]
    fn test_create_removal_cookie() {
        let cookie = create_removal_cookie();
        assert_eq!(cookie.name(), SESSION_COOKIE_NAME);
        assert_eq!(cookie.value(), "");
        assert_eq!(cookie.http_only(), Some(true));
        assert_eq!(cookie.max_age(), Some(Duration::seconds(0)));
    }
}
