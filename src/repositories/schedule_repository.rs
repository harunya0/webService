use sqlx::SqlitePool;
use uuid::Uuid;
use crate::models::schedule::{AcademicSchedule, CreateScheduleRequest};

pub async fn get_schedules_by_user_id(
    pool: &SqlitePool,
    user_id: &str,
) -> Result<Vec<AcademicSchedule>, sqlx::Error> {
    sqlx::query_as::<sqlx::Sqlite, AcademicSchedule>(
        r#"
        SELECT id, user_id, title, event_date, event_type, notes, created_at
        FROM academic_schedules
        WHERE user_id = ?
        ORDER BY event_date ASC
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}

pub async fn create_schedule(
    pool: &SqlitePool,
    user_id: &str,
    req: &CreateScheduleRequest,
) -> Result<AcademicSchedule, sqlx::Error> {
    let id_str = Uuid::new_v4().to_string();

    sqlx::query(
        r#"
        INSERT INTO academic_schedules (id, user_id, title, event_date, event_type, notes)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id_str)
    .bind(user_id)
    .bind(&req.title)
    .bind(&req.event_date)
    .bind(&req.event_type)
    .bind(&req.notes)
    .execute(pool)
    .await?;

    let schedule = sqlx::query_as::<sqlx::Sqlite, AcademicSchedule>(
        r#"
        SELECT id, user_id, title, event_date, event_type, notes, created_at
        FROM academic_schedules
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(id_str)
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(schedule)
}

pub async fn delete_schedule(
    pool: &SqlitePool,
    user_id: &str,
    schedule_id: &str,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        r#"
        DELETE FROM academic_schedules
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(schedule_id)
    .bind(user_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected() > 0)
}
