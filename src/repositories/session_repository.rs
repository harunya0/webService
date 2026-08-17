use chrono::{Duration, Utc};
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct Session {
    pub id: String,
    pub user_id: String,
}

pub async fn create_session(
    pool: &SqlitePool,
    user_id: &str,
    valid_duration: Duration,
) -> Result<String, sqlx::Error> {
    let session_id = Uuid::new_v4().to_string();
    let expires_at = Utc::now().naive_utc() + valid_duration;

    sqlx::query(
        r#"
        INSERT INTO sessions (id, user_id, expires_at)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(&session_id)
    .bind(user_id)
    .bind(expires_at)
    .execute(pool)
    .await?;

    Ok(session_id)
}

pub async fn find_valid_session(
    pool: &SqlitePool,
    session_id: &str,
) -> Result<Option<Session>, sqlx::Error> {
    let now = Utc::now().naive_utc();

    let row = sqlx::query_as::<sqlx::Sqlite, (String, String)>(
        r#"
        SELECT id, user_id
        FROM sessions
        WHERE id = ? AND expires_at > ?
        "#,
    )
    .bind(session_id)
    .bind(now)
    .fetch_optional(pool)
    .await?;

    if let Some((id, user_id)) = row {
        return Ok(Some(Session { id, user_id }));
    }

    Ok(None)
}

pub async fn delete_session(
    pool: &SqlitePool,
    session_id: &str,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        r#"
        DELETE FROM sessions
        WHERE id = ?
        "#,
    )
    .bind(session_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected() > 0)
}

pub async fn delete_expired_sessions(
    pool: &SqlitePool,
) -> Result<u64, sqlx::Error> {
    let now = Utc::now().naive_utc();
    let result = sqlx::query(
        r#"
        DELETE FROM sessions
        WHERE expires_at <= ?
        "#,
    )
    .bind(now)
    .execute(pool)
    .await?;

    Ok(result.rows_affected())
}
