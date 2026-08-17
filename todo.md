# 開発 TODO リスト (学校予定スケジューラ - 時間割・予定・課題管理システム)

## 1. データベース・基盤
- [x] SQLite WAL モードおよび自動マイグレーション機構の構築
- [x] ユーザーテーブル (`users`) のマイグレーション作成
- [x] セッションテーブル (`sessions`) のマイグレーション作成 (HttpOnly Cookie セッション)
- [x] 科目・時間割テーブル (`courses`) のマイグレーション作成
- [x] 学校予定テーブル (`academic_schedules`) のマイグレーション作成
- [x] 授業紐付けタスクテーブル (`tasks`) のマイグレーション作成
- [x] インデックス設定 (`idx_sessions_user_id`, `idx_courses_schedule`, `idx_tasks_course_id` 等)

## 2. バックエンド API 実装 (レイヤードアーキテクチャ)
- [x] エラーハンドリング構造体 (`AppError`) の統一
- [x] パスワードハッシュ化 (`Argon2id`) および照合処理
- [x] HttpOnly & SameSite=Lax Cookie セッション認証ミドルウェア (`AuthUser`)
- [x] ユーザー登録・ログイン・ログアウト・自身情報エンドポイント (`/register`, `/login`, `/logout`, `/me`)
- [x] 科目・時間割 CRUD ハンドラー & サブルーター (`/courses`)
- [x] 学校予定 CRUD ハンドラー & サブルーター (`/schedules`)
- [x] 課題・タスク CRUD ハンドラー & サブルーター (`/tasks`, 科目フィルター・完了状態フィルター対応)
- [x] 期限切れセッション自動掃除 (`delete_expired_sessions`)
- [x] 静的ファイル配信 (`ServeDir` / `Fallback`)
- [x] 警告0件の維持 (`-D warnings`, `[lints.rust] warnings = "deny"`)

## 3. フロントエンド UI 実装 (モダンデザインシステム準拠)
- [x] デザイントークン定義 (`tokens.css`, コントラスト・シャドウ・タイポグラフィ強化)
- [x] リセットおよび基本タイポグラフィ (`reset.css`, `base.css`)
- [x] ヘッダー・ブランドリンク (wakanaharu.com)・タブ切り替えレイアウト (`layout.css`)
- [x] 時間割グリッドおよびコマカード (`timetable.css`, 今日の曜日ハイライト)
- [x] 課題リスト・種別バッジ・締切アラート (`tasks.css`, 24h以内/期限超過バッジ)
- [x] 学校予定カード・日付バッジ (`schedules.css`)
- [x] モーダルダイアログ・トースト通知コンポーネント (`components.css`)
- [x] 共通ユーティリティモジュール (`utils.js`: XSSエスケープ, 日時フォーマット)
- [x] HttpOnly Cookie 対応 API クライアント & 認証制御 (`api.js`, `auth.js`)
- [x] 時間割描画 & コマクリック連動制御 (`timetable.js`)
- [x] 課題管理 & フィルター制御 (`tasks.js`)
- [x] 学校予定制御 (`schedules.js`)
- [x] アプリケーション統合 & キーボード操作対応 (`app.js`, `index.html`)

## 4. 機能拡張アイデア (今後の追加候補)
- [ ] カレンダー (iCal / Google Calendar) 形式での日程エクスポート
- [ ] シラバス URL やオンライン授業リンクの登録
- [ ] 課題提出締め切り前のブラウザ通知 (Web Notifications API)
