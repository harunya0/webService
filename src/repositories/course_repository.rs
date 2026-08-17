use sqlx::SqlitePool;
use uuid::Uuid;
use crate::models::course::{Course, CreateCourseRequest, UpdateCourseRequest};

pub async fn get_courses_by_user_id(
    pool: &SqlitePool,
    user_id: &str,
) -> Result<Vec<Course>, sqlx::Error> {
    sqlx::query_as::<sqlx::Sqlite, Course>(
        r#"
        SELECT id, user_id, name, day_of_week, period, room, instructor, color, created_at
        FROM courses
        WHERE user_id = ?
        ORDER BY day_of_week ASC, period ASC
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}

pub async fn create_course(
    pool: &SqlitePool,
    user_id: &str,
    req: &CreateCourseRequest,
) -> Result<Course, sqlx::Error> {
    let id_str = Uuid::new_v4().to_string();
    let color = req.color.clone().unwrap_or_else(|| "#5c6bc0".to_string());

    sqlx::query(
        r#"
        INSERT INTO courses (id, user_id, name, day_of_week, period, room, instructor, color)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id_str)
    .bind(user_id)
    .bind(&req.name)
    .bind(req.day_of_week)
    .bind(req.period)
    .bind(&req.room)
    .bind(&req.instructor)
    .bind(&color)
    .execute(pool)
    .await?;

    let course = sqlx::query_as::<sqlx::Sqlite, Course>(
        r#"
        SELECT id, user_id, name, day_of_week, period, room, instructor, color, created_at
        FROM courses
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(id_str)
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(course)
}

pub async fn update_course(
    pool: &SqlitePool,
    user_id: &str,
    course_id: &str,
    req: &UpdateCourseRequest,
) -> Result<Option<Course>, sqlx::Error> {
    let existing = sqlx::query_as::<sqlx::Sqlite, Course>(
        r#"
        SELECT id, user_id, name, day_of_week, period, room, instructor, color, created_at
        FROM courses
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(course_id)
    .bind(user_id)
    .fetch_optional(pool)
    .await?;

    let Some(existing) = existing else {
        return Ok(None);
    };

    let name = req.name.as_deref().unwrap_or(&existing.name);
    let day_of_week = req.day_of_week.unwrap_or(existing.day_of_week);
    let period = req.period.unwrap_or(existing.period);
    let room = req.room.as_ref().or(existing.room.as_ref());
    let instructor = req.instructor.as_ref().or(existing.instructor.as_ref());
    let color = req.color.as_ref().or(existing.color.as_ref());

    sqlx::query(
        r#"
        UPDATE courses
        SET name = ?, day_of_week = ?, period = ?, room = ?, instructor = ?, color = ?
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(name)
    .bind(day_of_week)
    .bind(period)
    .bind(room)
    .bind(instructor)
    .bind(color)
    .bind(course_id)
    .bind(user_id)
    .execute(pool)
    .await?;

    let updated = sqlx::query_as::<sqlx::Sqlite, Course>(
        r#"
        SELECT id, user_id, name, day_of_week, period, room, instructor, color, created_at
        FROM courses
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(course_id)
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(Some(updated))
}

pub async fn delete_course(
    pool: &SqlitePool,
    user_id: &str,
    course_id: &str,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        r#"
        DELETE FROM courses
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(course_id)
    .bind(user_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected() > 0)
}
