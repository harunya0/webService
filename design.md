# システム設計書 (Design Specification)

## 1. システム概要
本システムは、学校の学事日程や時間割に対応し、時間割および授業に紐づく課題・レポート・小テストを統合管理するWebアプリケーションである。

---

## 2. システムアーキテクチャ (レイヤード & 責務分離)

### バックエンド (Rust / Axum)
```
src/
├── config.rs              # 環境変数・設定管理
├── error.rs               # 統一エラー型 (AppError) & HTTPレスポンス変換
├── state.rs               # アプリケーション共有状態 (AppState: DB Pool, JWT Secret)
├── models/                # ドメインエンティティ & DTO (User, Course, Schedule, Task)
├── repositories/          # データベースアクセス層 (SQLx / SQLite)
│   ├── user_repository.rs
│   ├── course_repository.rs
│   ├── schedule_repository.rs
│   └── task_repository.rs
├── security/              # 認証・暗号化基盤
│   ├── password.rs        # Argon2id パスワードハッシュ・検証
│   └── jwt.rs             # JWT トークン生成・検証
├── middleware/            # 認証ミドルウェア (AuthUser Extractor)
├── handlers/              # コントローラー/ハンドラー層
│   ├── auth_handler.rs
│   ├── course.rs
│   ├── schedule.rs
│   └── task.rs
├── routes/                # ドメイン別ルーティング & ルーター合成
│   ├── auth_routes.rs
│   ├── course_routes.rs
│   ├── schedule_routes.rs
│   └── task_routes.rs
└── main.rs                # エントリポイント (Server, Migration, CORS, Static Files)
```

### フロントエンド (Vanilla JS / CSS)
```
static/
├── index.html             # SPA HTML
├── css/                   # レイヤードCSS (tokens, reset, base, layout, components, etc.)
└── js/                    # モジュール化スクリプト
    ├── api.js             # API クライアント & 認証トークン付与
    ├── utils.js           # 共通ユーティリティ (XSSサニタイズ, 日時フォーマット)
    ├── auth.js            # 認証・モーダル制御
    ├── timetable.js       # 時間割グリッド・動的ハイライト
    ├── tasks.js           # 課題管理・締切アラート・フィルター
    ├── schedules.js       # 学校予定一覧・追加
    └── app.js             # アプリケーション初期化・イベント統合
```

---

## 3. データベース論理設計 (SQLite)

```mermaid
erDiagram
    users ||--o{ courses : "has"
    users ||--o{ academic_schedules : "has"
    users ||--o{ tasks : "owns"
    courses ||--o{ tasks : "contains"

    users {
        TEXT id PK
        TEXT username UK
        TEXT password_hash
        DATETIME created_at
    }

    courses {
        TEXT id PK
        TEXT user_id FK
        TEXT name
        INTEGER day_of_week
        INTEGER period
        TEXT room
        TEXT instructor
        TEXT color
        DATETIME created_at
    }

    academic_schedules {
        TEXT id PK
        TEXT user_id FK
        TEXT title
        TEXT event_date
        TEXT event_type
        TEXT notes
        DATETIME created_at
    }

    tasks {
        TEXT id PK
        TEXT user_id FK
        TEXT course_id FK
        TEXT title
        TEXT description
        TEXT task_type
        DATETIME due_date
        BOOLEAN completed
        DATETIME created_at
        DATETIME updated_at
    }
```

---

## 4. API エンドポイント設計

### 認証関連
- `POST /register`: ユーザー登録
- `POST /login`: ログイン (JWT発行)
- `GET /me`: ログイン中ユーザー情報

### 時間割・科目 (Courses)
- `GET /courses`: ユーザーの履修科目一覧
- `POST /courses`: 科目新規作成・時間割配置
- `PUT /courses/{id}`: 科目情報の更新
- `DELETE /courses/{id}`: 科目の削除

### 学校予定 (Academic Schedules)
- `GET /schedules`: 学校予定一覧
- `POST /schedules`: 学校予定の追加
- `DELETE /schedules/{id}`: 学校予定の削除

### 課題・タスク (Tasks)
- `GET /tasks`: タスク一覧取得 (`?course_id={id}&completed={true|false}`)
- `POST /tasks`: タスク新規追加 (科目ID指定可能)
- `PUT /tasks/{id}`: タスク更新 (完了フラグ、タイトル、期限等)
- `DELETE /tasks/{id}`: タスク削除