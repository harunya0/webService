# School Schedule & Task Management Web Service (学校 時間割＆課題管理システム)

学校の学事日程・時間割を管理し、各授業に紐づく課題（レポート、小テスト、提出物）を安全かつ直感的に管理できるWebサービスです。

---

## 🎯 主な機能

1. **時間割ビュー (Timetable Grid)**:
   - 月曜日〜金曜日の 1〜5限を視覚的に表示。
   - 教室・担当教員名・テーマカラーの設定。
   - 各コマに「未完了課題数」のバッジを表示し、クリックでその授業の課題一覧や新規追加へ即座にアクセス。
2. **授業紐付け課題・タスク管理 (Course-Linked Tasks)**:
   - レポート、提出課題、小テスト、予習復習などの種別ごとの課題管理。
   - 提出期限・締切アラート（期限超過の警告表示）。
   - 科目別フィルター・完了/未完了フィルター。
3. **学事日程・学校予定管理 (Academic Schedules)**:
   - 前期/後期の中間・期末試験、授業振替日、文化祭/学校祭、休講等の学事暦管理。
4. **マルチユーザー対応 & セキュア Cookie セッション認証 (OWASP準拠)**:
   - Argon2id による安全なパスワードハッシュ化。
   - **HttpOnly & SameSite=Lax Cookie** によるセッション管理（XSSによるトークン窃取を物理遮断）。
   - ログアウト時の即時セッション物理破棄（リプレイ攻撃防止）。
   - ユーザー間の完全なデータ分離（IDOR防止）。

---

## 🛠️ 技術スタック

- **Backend**:
  - Rust 2024 Edition / Axum 0.8
  - Tokio (非同期ランタイム)
  - SQLx 0.9 (SQLite, WALモード)
  - Argon2id (パスワード暗号化)
  - Axum-Extra / Cookie (HttpOnly セッション管理)
  - Tower-HTTP (静的ファイル配信 & CORS)
- **Frontend**:
  - Vanilla JavaScript (ES Modules, `credentials: 'same-origin'`)
  - Vanilla CSS (`tokens.css`, `Zen Kaku Gothic New`, `Noto Sans JP`, `JetBrains Mono`)
  - SPA構成

---

## 🚀 起動方法

### 1. 環境変数の設定 (任意)
```env
DATABASE_URL=sqlite://taskdb.db?mode=rwc
PORT=5000
```

### 2. サーバー起動
```bash
cargo run
```
起動後、ブラウザで [http://localhost:5000](http://localhost:5000) にアクセスします。