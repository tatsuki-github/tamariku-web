# ADR 004: 時間認識 UI（自由文日付解析＋任意 ISO 日付フィールド併用）

- **日付**: 2026-12-19
- **ステータス**: 承認済み（Accepted）

## コンテキスト

CMS の日付データ（`event_date`, `schedule_text`, `deadline`, `date_label`）が和暦・西暦・曜日混在の自由文で管理されていたため、過去の練習会や終了イベントが「受付中」のまま表示され、直近の予定（年末選考会など）も埋もれていた。

## 決定

1. **任意 ISO 日付フィールドの非破壊追加**: `seed/seed.json` の `events`・`practices` に任意フィールド `start_date` / `entry_deadline`（`date` 型）を追加する。
2. **優先順位と Fail-safe**: 明示的な `start_date` / `entry_deadline` があれば最優先、未入力時は `src/domain/dates.ts` で自由文（和暦令和・西暦・ISO・ドット区切り・月日）を JST 基準で解析し、どちらも解釈不能な場合は状態バッジを非表示（`unknown`）にして誤表示を防ぐ。
3. **純粋関数への時刻注入**: `computeEventStatus` / `findNextUpItem` / `getScheduleTimeState` はすべて `today: SimpleDate` を引数で受け取り、Vitest による境界テスト（締切当日・翌0:00・年跨ぎ）を固定する。

## 結果

- 終了済みの練習会が自動的に「終了しました」となり申込ボタンが無効化され、ホームに「次の予定 あと N 日」カード、スケジュールに `TODAY` 区切り線が表示されるようになった。
