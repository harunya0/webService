use chrono::Utc;
use sqlx::{QueryBuilder, SqlitePool};
use uuid::Uuid;
use crate::models::task::{CreateTaskRequest, Task, TaskWithCourse, UpdateTaskRequest};

pub async fn get_tasks_by_user_id(
    pool: &SqlitePool,
    user_id: &str,
    course_id: Option<&str>,
    completed: Option<bool>,
) -> Result<Vec<TaskWithCourse>, sqlx::Error> {
    let mut builder = QueryBuilder::<sqlx::Sqlite>::new(
        r#"
        SELECT 
            t.id, t.user_id, t.course_id, 
            c.name as course_name, c.color as course_color,
            t.title, t.description, t.task_type, t.due_date, 
            t.completed, t.created_at, t.updated_at
        FROM tasks t
        LEFT JOIN courses c ON t.course_id = c.id
        WHERE t.user_id = 
        "#,
    );

    builder.push_bind(user_id);

    if let Some(c_id) = course_id {
        builder.push(" AND t.course_id = ");
        builder.push_bind(c_id);
    }

    if let Some(comp) = completed {
        builder.push(" AND t.completed = ");
        builder.push_bind(comp);
    }

    builder.push(" ORDER BY t.completed ASC, (t.due_date IS NULL), t.due_date ASC, t.created_at DESC");

    let query = builder.build_query_as::<TaskWithCourse>();
    query.fetch_all(pool).await
}

pub async fn create_task(
    pool: &SqlitePool,
    user_id: &str,
    req: &CreateTaskRequest,
) -> Result<Task, sqlx::Error> {
    let id_str = Uuid::new_v4().to_string();
    let task_type = req.task_type.clone().unwrap_or_else(|| "assignment".to_string());

    sqlx::query(
        r#"
        INSERT INTO tasks (id, user_id, course_id, title, description, task_type, due_date, completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
        "#,
    )
    .bind(&id_str)
    .bind(user_id)
    .bind(&req.course_id)
    .bind(&req.title)
    .bind(&req.description)
    .bind(&task_type)
    .bind(req.due_date)
    .execute(pool)
    .await?;

    let task = sqlx::query_as::<sqlx::Sqlite, Task>(
        r#"
        SELECT id, user_id, course_id, title, description, task_type, due_date, completed, created_at, updated_at
        FROM tasks
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(id_str)
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(task)
}

pub async fn update_task(
    pool: &SqlitePool,
    user_id: &str,
    task_id: &str,
    req: &UpdateTaskRequest,
) -> Result<Option<Task>, sqlx::Error> {
    let existing = sqlx::query_as::<sqlx::Sqlite, Task>(
        r#"
        SELECT id, user_id, course_id, title, description, task_type, due_date, completed, created_at, updated_at
        FROM tasks
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(task_id)
    .bind(user_id)
    .fetch_optional(pool)
    .await?;

    let Some(existing) = existing else {
        return Ok(None);
    };

    let title = req.title.as_deref().unwrap_or(&existing.title);
    let description = req.description.as_ref().or(existing.description.as_ref());
    let task_type = req.task_type.as_ref().or(existing.task_type.as_ref());
    let completed = req.completed.unwrap_or(existing.completed);

    let course_id = match &req.course_id {
        Some(Some(c_id)) => Some(c_id.clone()),
        Some(None) => None,
        None => existing.course_id,
    };

    let due_date = match req.due_date {
        Some(dt) => dt,
        None => existing.due_date,
    };

    let now = Utc::now().naive_utc();

    sqlx::query(
        r#"
        UPDATE tasks
        SET course_id = ?, title = ?, description = ?, task_type = ?, due_date = ?, completed = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(course_id)
    .bind(title)
    .bind(description)
    .bind(task_type)
    .bind(due_date)
    .bind(completed)
    .bind(now)
    .bind(task_id)
    .bind(user_id)
    .execute(pool)
    .await?;

    let updated = sqlx::query_as::<sqlx::Sqlite, Task>(
        r#"
        SELECT id, user_id, course_id, title, description, task_type, due_date, completed, created_at, updated_at
        FROM tasks
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(task_id)
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(Some(updated))
}

pub async fn delete_task(
    pool: &SqlitePool,
    user_id: &str,
    task_id: &str,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        r#"
        DELETE FROM tasks
        WHERE id = ? AND user_id = ?
        "#,
    )
    .bind(task_id)
    .bind(user_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected() > 0)
}
