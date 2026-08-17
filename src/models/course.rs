use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow, Clone)]
pub struct Course {
    pub id: String,
    pub user_id: String,
    pub name: String,
    pub day_of_week: i32, // 1: Mon, 2: Tue, 3: Wed, 4: Thu, 5: Fri, 6: Sat
    pub period: i32,      // 1 ~ 5 限
    pub room: Option<String>,
    pub instructor: Option<String>,
    pub color: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Debug, Deserialize)]
pub struct CreateCourseRequest {
    pub name: String,
    pub day_of_week: i32,
    pub period: i32,
    pub room: Option<String>,
    pub instructor: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCourseRequest {
    pub name: Option<String>,
    pub day_of_week: Option<i32>,
    pub period: Option<i32>,
    pub room: Option<String>,
    pub instructor: Option<String>,
    pub color: Option<String>,
}
