use sqlx::SqlitePool;
use uuid::Uuid;
use crate::models::user::UserResponse;

pub struct UserRow {
    pub id: String,
    pub password_hash: String,
}

pub async fn create_user(
    pool: &SqlitePool,
    username: &str,
    password_hash: &str,
) -> Result<String, sqlx::Error> {
    let id_str = Uuid::new_v4().to_string();

    sqlx::query(
        r#"
        INSERT INTO users (id, username, password_hash)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(&id_str)
    .bind(username)
    .bind(password_hash)
    .execute(pool)
    .await?;

    Ok(id_str)
}

pub async fn find_user_by_username(
    pool: &SqlitePool,
    username: &str,
) -> Result<Option<UserRow>, sqlx::Error> {
    let row = sqlx::query_as::<sqlx::Sqlite, (String, String)>(
        r#"
        SELECT id, password_hash
        FROM users
        WHERE username = ?
        "#,
    )
    .bind(username)
    .fetch_optional(pool)
    .await?;

    if let Some((id, password_hash)) = row {
        return Ok(Some(UserRow { id, password_hash }));
    }

    Ok(None)
}

pub async fn find_user_by_id(
    pool: &SqlitePool,
    user_id: &str,
) -> Result<Option<UserResponse>, sqlx::Error> {
    let row = sqlx::query_as::<sqlx::Sqlite, (String, String)>(
        r#"
        SELECT id, username
        FROM users
        WHERE id = ?
        "#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await?;

    if let Some((id, username)) = row {
        return Ok(Some(UserResponse { id, username }));
    }

    Ok(None)
}
