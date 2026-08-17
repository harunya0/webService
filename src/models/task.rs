use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow, Clone)]
pub struct Task {
    pub id: String,
    pub user_id: String,
    pub course_id: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub task_type: Option<String>, // assignment, report, quiz, prep, other
    pub due_date: Option<NaiveDateTime>,
    pub completed: bool,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow, Clone)]
pub struct TaskWithCourse {
    pub id: String,
    pub user_id: String,
    pub course_id: Option<String>,
    pub course_name: Option<String>,
    pub course_color: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub task_type: Option<String>,
    pub due_date: Option<NaiveDateTime>,
    pub completed: bool,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

#[derive(Debug, Deserialize)]
pub struct CreateTaskRequest {
    pub course_id: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub task_type: Option<String>,
    pub due_date: Option<NaiveDateTime>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateTaskRequest {
    pub course_id: Option<Option<String>>,
    pub title: Option<String>,
    pub description: Option<String>,
    pub task_type: Option<String>,
    pub due_date: Option<Option<NaiveDateTime>>,
    pub completed: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct TaskFilterQuery {
    pub course_id: Option<String>,
    pub completed: Option<bool>,
}
