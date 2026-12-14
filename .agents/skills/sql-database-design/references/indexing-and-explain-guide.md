# 複合インデックス設計 & `EXPLAIN ANALYZE` 読解ガイド

[sql-database-design](../SKILL.md) の原則 2〜3 を実務クエリに適用するための早見表。

---

## 1. 複合インデックス列順の黄金律（Equality → Sort / Range）

対象クエリ：
```sql
SELECT id, total_amount, created_at
FROM orders
WHERE tenant_id = $1
  AND status = 'PAID'
  AND created_at >= $2
ORDER BY created_at DESC
LIMIT 20;
```

- **最適なインデックス**: `(tenant_id, status, created_at DESC)`
  - `tenant_id`（等価）と `status`（等価）で対象ブロックを一点に絞り、そのまま `created_at DESC` 順で先頭 20 件を読んで終了（ソート不要）。
- **さらに高速化（Index-Only Scan）**: 読み取りが非常に多い場合、`INCLUDE (total_amount)` を付けるとテーブル本体（Heap）アクセスすら省略できる。

### 重複・冗長インデックスの見分け方
- `(tenant_id, status, created_at)` がある場合、左端プレフィックスが一致する `(tenant_id)` や `(tenant_id, status)` の単独インデックスは原則不要（削除候補）。

---

## 2. `EXPLAIN (ANALYZE, BUFFERS)` 危険シグナル早見表（PostgreSQL）

| 出力シグナル | 意味 | 主な原因と対策 |
|:---|:---|:---|
| `Seq Scan on big_table` | テーブル全件走査 | 適切なインデックス欠如、または列への関数適用・暗黙型変換を修正 |
| `Rows Removed by Filter: 98500` | インデックス後に大量行を捨てている | フィルタ条件の列を複合インデックスへ追加、または部分インデックス化 |
| `Sort Method: external merge Disk` | メモリ不足でディスク上にソート書出し | `ORDER BY` に合うインデックスを作成してソート自体を排除 |
| `Buffers: shared read=50000` | キャッシュミスで大量ディスク I/O | カバリング/複合インデックスで読み取りページ数を削減 |
| `rows=10` vs `actual rows=100000` | プランナの見積り大外れ | `ANALYZE table_name;` 実行、または相関列への拡張統計（`CREATE STATISTICS`）検討 |
| `Nested Loop`（外側 1 万行 × 内側 Seq Scan） | ループ結合の爆発 | 内側結合キー（FK）へのインデックス追加 |

---

## 3. インデックスを活かす SQL 書き換え例

```sql
-- ❌ Bad: 列に DATE() を適用しているため created_at インデックスが使われない
SELECT * FROM events WHERE DATE(created_at) = '2026-12-13';

-- ✅ Good: SARGable（範囲比較）に書き換えて B-Tree インデックスを活用
SELECT * FROM events
WHERE created_at >= '2026-12-13T00:00:00Z'
  AND created_at <  '2026-12-14T00:00:00Z';
```
