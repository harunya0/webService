-- ユーザーテーブル
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 高専の授業・科目テーブル (履修時間割)
CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,                  -- 科目名 (例: 線形代数, 応用数学, プログラミング演習)
    day_of_week INTEGER NOT NULL,        -- 曜日 (1=月, 2=火, 3=水, 4=木, 5=金, 6=土)
    period INTEGER NOT NULL,             -- 時限 (1=1限, 2=2限, 3=3限, 4=4限, 5=5限)
    room TEXT,                           -- 教室名 (例: 3-1講義室, 情報第2演習室)
    instructor TEXT,                     -- 担当教員名
    color TEXT DEFAULT '#4f46e5',        -- 表示用カラー
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 高専の日程・学事暦テーブル (試験・休講・振替授業など)
CREATE TABLE IF NOT EXISTS academic_schedules (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,                 -- 日程名 (例: 前期中間試験, 月曜授業振替, 高専祭休講)
    event_date TEXT NOT NULL,            -- 日付 (YYYY-MM-DD)
    event_type TEXT NOT NULL,            -- 種別: "exam", "holiday", "substitute", "event"
    notes TEXT,                          -- 補足メモ
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 課題・タスクテーブル (授業と紐付け可能)
CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    course_id TEXT,                      -- 紐づく授業ID (NULL可: 単体タスク・その他ToDo)
    title TEXT NOT NULL,                 -- 課題名 (例: レポート第2回, 演習問題P.45)
    description TEXT,                    -- 詳細
    task_type TEXT DEFAULT 'assignment', -- 種別 (assignment: 課題, report: レポート, quiz: 小テスト, prep: 予習復習, other: その他)
    due_date DATETIME,                   -- 提出期限
    completed BOOLEAN NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_courses_user_id ON courses(user_id);
CREATE INDEX IF NOT EXISTS idx_courses_schedule ON courses(user_id, day_of_week, period);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_course_id ON tasks(course_id);
CREATE INDEX IF NOT EXISTS idx_academic_schedules_user_date ON academic_schedules(user_id, event_date);