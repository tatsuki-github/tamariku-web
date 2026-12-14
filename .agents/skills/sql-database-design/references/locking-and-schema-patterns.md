# ロック制御・Keyset ページネーション・スキーマ設計パターン

[sql-database-design](../SKILL.md) の原則 4〜6 の実践 SQL パターン集。

---

## 1. デッドロック回避（ロック獲得順序の統一）

```sql
-- ✅ Good: 複数口座を更新する際は必ず ID 昇順でロックを取得する
BEGIN;
SELECT id, balance
FROM accounts
WHERE id IN ($from_id, $to_id)
ORDER BY id ASC
FOR UPDATE;

-- 残高チェックと加減算を実行後、速やかに COMMIT
COMMIT;
```

- PostgreSQL のマイグレーションでは、長時間ロック待ちで後続クエリが雪崩停止するのを防ぐため、`SET lock_timeout = '3s';` を先頭に指定し、取れなければリトライする運用が安全。

---

## 2. Keyset（Cursor）ページネーション実装パターン

`created_at` が同一ミリ秒で重複し得るため、**必ず一意な `id` をタイブレーカー**に含める。

```sql
-- 対応インデックス: CREATE INDEX CONCURRENTLY idx_posts_tenant_feed ON posts (tenant_id, created_at DESC, id DESC);

-- 1 ページ目
SELECT id, title, created_at
FROM posts
WHERE tenant_id = $1
ORDER BY created_at DESC, id DESC
LIMIT 21; -- 21 件取得して「次ページ有無」を判定し、クライアントへは 20 件返す

-- 2 ページ目以降（前ページ最後の (created_at, id) をカーソルとして渡す）
SELECT id, title, created_at
FROM posts
WHERE tenant_id = $1
  AND (created_at, id) < ($cursor_created_at, $cursor_id)
ORDER BY created_at DESC, id DESC
LIMIT 21;
```

---

## 3. 論理削除 vs 物理削除 + 監査ログ

| 方式 | メリット | 注意点・推奨パターン |
|:---|:---|:---|
| **論理削除（`deleted_at TIMESTAMPTZ`）** | 誤削除復旧・参照整合性の維持が容易 | 全クエリに `deleted_at IS NULL` が漏れやすい。ユニーク制約は **部分ユニークインデックス（`WHERE deleted_at IS NULL`）** が必須 |
| **物理削除 + 監査テーブル（`audit_logs`）** | 本テーブルが肥大化せずインデックス効率が高い | PII 削除要件（GDPR 等）にも対応しやすい。復元不要ならこちらがシンプル |
