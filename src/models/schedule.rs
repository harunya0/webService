use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow, Clone)]
pub struct AcademicSchedule {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub event_date: String, // YYYY-MM-DD
    pub event_type: String, // exam, holiday, substitute, event
    pub notes: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Debug, Deserialize)]
pub struct CreateScheduleRequest {
    pub title: String,
    pub event_date: String,
    pub event_type: String,
    pub notes: Option<String>,
}
