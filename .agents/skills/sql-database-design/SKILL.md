---
name: sql-database-design
description: >
  OLTP リレーショナルデータベース（PostgreSQL / MySQL を標準リファレンス）の論理・物理設計、
  複合インデックス設計（等価→範囲→ソート・カバリング・部分インデックス）、EXPLAIN (ANALYZE, BUFFERS) 読解によるスロークエリ最適化、
  ロック・トランザクション分離レベル・デッドロック回避、主キー/型選定（UUIDv7/BIGINT・timestamptz・numeric）、
  Keyset ページネーションを体系的に支援する。
  Use when user says「DBスキーマを設計して」「テーブル設計をレビューして」「インデックスを設計して」
  「SQLクエリが遅いから最適化して」「EXPLAIN ANALYZEを読み解いて」「デッドロックを解消して」
  「ページネーションを高速化して」「PostgreSQLの物理設計をして」「sql-database-design で見直して」。
  Do NOT use for: DWH / Data Lakehouse / 分析基盤アーキテクチャ選定（→ data-arch / delta-lake）、
  アプリ層の API 認可・HTTP エラー・外部 I/O 設計（→ backend-engineering）、
  フロントエンドや CPU プロファイリング全般（→ performance-profiling）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: development
  pattern: "domain-specific"
  based-on: "Use The Index, Luke! + PostgreSQL Official Docs + Designing Data-Intensive Applications"
---

# Skill: SQL Database Design（OLTP 物理設計・インデックス・クエリ最適化）

> **データ量が 100 倍になっても壊れないスキーマを設計し、推測ではなく `EXPLAIN ANALYZE` でクエリを速くせよ**

## Instructions

### ワークフロー内の位置

本スキルは [data-arch](../data-arch/SKILL.md)（分析基盤・DWH）とは明確に分かれ、**オンライン業務アプリ（OLTP: PostgreSQL / MySQL）のテーブル設計・インデックス・クエリ実行計画・ロック制御** に特化する。

```text
ドメインモデル & アクセスパターン（Phase 1-3 / backend-engineering）
  ↓
[sql-database-design]
  ├─ 原則 1: 正規化ベース + 根拠ある非正規化（不変条件を DB 制約で守る）
  ├─ 原則 2: アクセスパターン駆動の複合インデックス設計（等価 → 範囲 → ソート）
  ├─ 原則 3: EXPLAIN (ANALYZE, BUFFERS) による実行計画ベース最適化
  ├─ 原則 4: ロック・分離レベル・デッドロック回避（更新順序統一・短時間 Tx）
  ├─ 原則 5: 主キー・データ型・制約の正しい選定（timestamptz / numeric / FK）
  └─ 原則 6: Keyset ページネーションと大容量テーブル運用（OFFSET 罠回避）
  ↓
スケールしても速く整合性が崩れない OLTP データベース実装
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | ドメイン要件 / 既存スキーマ / 遅い SQL | エンティティ関係、主要クエリ・頻度、想定データ量、`EXPLAIN ANALYZE` 結果 |
| **出力** | スキーマ・インデックス・改善案 | DDL（制約・型・インデックス）、書き換え後 SQL、ロック/移行注意点 |

---

## 原則 1: 正規化ベース + DB 制約による不変条件保護

- **まず第 3 正規形（3NF）で設計**し、更新異常（同じ事実が複数箇所にあり矛盾する状態）を防ぐ。非正規化（集計カラム保持等）は「計測した読み取りボトルネック」と「同期更新の仕組み」がセットである場合にのみ採用する。
- **アプリ側バリデーションだけに頼らない**: `NOT NULL`、`UNIQUE`、`CHECK (amount >= 0)`、外部キー制約（`FOREIGN KEY`）を DB に刻むことで、別経路・バッチ・並行処理からのデータ汚染を防ぐ。

**原則 1 チェックリスト**:
- [ ] 更新異常を避けるため 3NF を基準にし、非正規化箇所には同期方針と理由がある
- [ ] 一意性・非負・参照整合性などの重要不変条件が DB 制約（`UNIQUE` / `CHECK` / `FK`）で守られている

---

## 原則 2: アクセスパターン駆動の複合インデックス設計

インデックスは「よく見るカラムに個別に全部貼る」のではなく、**実際の `WHERE`・`JOIN`・`ORDER BY` に合わせて複合インデックスを設計**する（詳細は [indexing-and-explain-guide.md](references/indexing-and-explain-guide.md) 参照）。

- **列順の基本則（Equality → Sort / Range）**:
  1. **等価条件（`=`）の列を先頭**に置く（マルチテナントなら `tenant_id` を最優先）
  2. 次に **`ORDER BY` または範囲条件（`>`, `<`, `BETWEEN`）の列**を置く（範囲条件の後ろの列は B-Tree で効きにくい）
- **インデックスを殺すアンチパターン禁止**:
  - `WHERE LOWER(email) = ...` や `WHERE created_at + INTERVAL '1 day' > NOW()` のように**インデックス列に関数・演算を適用しない**（式インデックスを使うか、右辺を変換する）。
  - 前方ワイルドカード `LIKE '%keyword%'` に通常 B-Tree は効かない（全文検索 / `pg_trgm` GIN インデックスを検討）。
- **部分インデックス（Partial Index）とカバリング（`INCLUDE`）**: `WHERE deleted_at IS NULL` や `status = 'PENDING'` のように偏った検索には部分インデックスでサイズと更新コストを劇的に下げられる。

```sql
-- ✅ Good: テナント分離 + ステータス等価 + 作成日時降順一覧に 1 本で効く複合インデックス
CREATE INDEX CONCURRENTLY idx_orders_tenant_status_created
  ON orders (tenant_id, status, created_at DESC);
```

**原則 2 チェックリスト**:
- [ ] 複合インデックスの列順が「等価（`=`）→ 範囲/ソート」かつテナント境界先頭になっている
- [ ] インデックス列に関数・暗黙の型変換を掛けてインデックス無効化していない
- [ ] 過剰な重複インデックス（例: `(a)` と `(a, b)` の併存）がない

---

## 原則 3: `EXPLAIN (ANALYZE, BUFFERS)` による定量チューニング

- **実行計画を見ずにインデックスを貼らない・書き換えない**。PostgreSQL なら `EXPLAIN (ANALYZE, BUFFERS)`、MySQL なら `EXPLAIN ANALYZE` で「実際の行数・バッファ読み取り数（shared hit/read）・実行時間」を確認する。
- **注目すべき 4 大危険シグナル**:
  1. 大テーブルへの `Seq Scan`（インデックス未使用）
  2. `Rows Removed by Filter` が極端に大きい（複合インデックス不足）
  3. `External Merge Disk`（`work_mem` 超過のディスクソート）
  4. 見積り行数（`rows=`）と実測行数（`actual rows=`）の 10 倍以上の乖離（統計情報古化 → `ANALYZE` 必要）

**原則 3 チェックリスト**:
- [ ] 変更前後の `EXPLAIN ANALYZE`（実測時間 + 読み取りバッファ/行数）を比較している
- [ ] 本番相当のデータ量・データ偏り（または統計確認）でインデックスが実際に選択されることを確認している

---

## 原則 4: ロック・分離レベル・デッドロック回避

- **デッドロックの根本対策は「ロック獲得順序の統一」**: 複数行（例: 送金元と送金先の口座）を更新するときは、必ず主キー昇順（`ORDER BY id ASC`）でロックを取ることで循環待ちを構造的に防ぐ（詳細は [locking-and-schema-patterns.md](references/locking-and-schema-patterns.md) 参照）。
- **トランザクションを極限まで短く保つ**: 外部 HTTP・ファイル I/O・ユーザー入力待ちを Tx に入れない。
- **オンライン DDL**: PostgreSQL のインデックス作成は **`CREATE INDEX CONCURRENTLY`** を使い、テーブル書き込みロックによる本番停止を防ぐ。

**原則 4 チェックリスト**:
- [ ] 複数行更新でロック獲得順序が統一されている
- [ ] インデックス作成や制約追加がテーブルロックで本番トラフィックを止めない手順になっている

---

## 原則 5: 主キー・データ型・タイムゾーンの正しい選定

| 項目 | 推奨型（PostgreSQL 例） | 避けるべきアンチパターン |
|:---|:---|:---|
| **主キー** | `BIGINT GENERATED ALWAYS AS IDENTITY` または **UUIDv7**（時系列ソート可能） | ランダム UUIDv4 をクラスタードインデックス/大容量 B-Tree 主キーに無検討採用（ページ分割劣化） |
| **金額・レート** | `NUMERIC(18, 4)` または最小通貨単位の整数 `BIGINT`（円/セント） | `FLOAT` / `DOUBLE PRECISION`（丸め誤差） |
| **日時** | `TIMESTAMPTZ`（UTC 基準で統一） | タイムゾーンなし `TIMESTAMP` や文字列保存 |
| **文字列** | `TEXT` + `CHECK (char_length(...) <= N)`（PostgreSQL） | 根拠のない `VARCHAR(255)` 乱用 |
| **半構造化データ** | 検索・制約不要な拡張属性のみ `JSONB` | リレーション・必須項目まで全部 `JSONB` に丸投げ |

**原則 5 チェックリスト**:
- [ ] 金額に浮動小数点を使わず `NUMERIC` または整数型を採用している
- [ ] 日時カラムが `TIMESTAMPTZ`（UTC）で統一されている

---

## 原則 6: Keyset ページネーションと大容量テーブル運用

- **深い `OFFSET` は遅くなる**: `OFFSET 100000 LIMIT 20` は先頭 100,020 行を読んで 100,000 行捨てるため O(N) で劣化する。大量データの一覧・無限スクロール・バッチ処理は **Keyset（Cursor）ページネーション**（`WHERE (created_at, id) < ($cursor_ts, $cursor_id) ORDER BY created_at DESC, id DESC LIMIT 20`）を使う。
- **外部キー列のインデックス確認**: 親テーブル削除や子テーブル結合に備え、FK 列には参照方向に応じたインデックスを検討する（PostgreSQL は FK に自動でインデックスを張らない）。

**原則 6 チェックリスト**:
- [ ] 大量レコード想定の一覧・バッチ処理で深い `OFFSET` を使わず Keyset/Cursor 方式を採用している
- [ ] 外部キー列の JOIN / DELETE コストを点検し必要なインデックスを付与している

---

## Step-by-Step 設計・チューニング手順

1. **アクセスパターン列挙**: 主要な読み取り・書き込みクエリ、頻度（QPS）、想定レコード数（1 年後・3 年後）を先に洗い出す。
2. **正規化 & 制約設計**: 3NF でテーブル・主キー・型・`UNIQUE` / `CHECK` / `FK` を定義する。
3. **複合インデックス設計**: 主要クエリをカバーする最小限の複合・部分インデックスを設計する（重複除去）。
4. **実行計画検証**: `EXPLAIN (ANALYZE, BUFFERS)` で実測し、Seq Scan・過剰フィルタ・ソート劣化を潰す。
5. **ロック・移行安全性確認**: `CONCURRENTLY`・Expand & Contract（[backend-engineering](../backend-engineering/SKILL.md)）・ロールバック方針を確定する。

---

## Decision Criteria（設計判断の基準）

| 判断軸 | 推奨選択 |
|:---|:---|
| 管理画面の数百件ページ番号付き一覧 | `OFFSET` + 厳格な上限（例: 最大 100 ページ）で十分 |
| タイムライン・監査ログ・数万件超の一覧・バッチ | **Keyset（Cursor）ページネーション** |
| 高頻度更新テーブルへのインデックス追加 | 読み取り削減効果と書き込み遅延のトレードオフを計測して厳選 |
| 論理削除（`deleted_at`）が必要 | 部分ユニーク制約 `WHERE deleted_at IS NULL` を併用（再登録不可バグ防止） |

---

## Examples（実践適用例）

### Example 1: マルチテナント注文一覧のスロークエリ改善（1.8s → 6ms）
- `WHERE tenant_id = $1 AND status = 'OPEN' ORDER BY created_at DESC LIMIT 20` で `Seq Scan + Sort` が発生していたため、`(tenant_id, status, created_at DESC)` を `CREATE INDEX CONCURRENTLY` で追加し、読み取りバッファを 99% 削減。

### Example 2: 論理削除とユニーク制約の衝突解消
- `email` に単純 `UNIQUE` を張ると退会ユーザーの再登録が失敗する問題に対し、`CREATE UNIQUE INDEX idx_users_active_email ON users (email) WHERE deleted_at IS NULL` で解決。

### Example 3: 深い `OFFSET` バッチの Keyset 化
- 100 万件の通知バッチが後半でタイムアウトしていた原因（`OFFSET 800000`）を、`WHERE id > $last_id ORDER BY id ASC LIMIT 500` の Keyset ループへ変更し、全チャンク均一 5ms で完走。

### Example 4: 口座間振替のデッドロック根絶
- ユーザー A→B と B→A の同時振替でデッドロックが起きていたため、更新対象 ID を昇順ソートして `SELECT ... FOR UPDATE` するルールに統一して再発ゼロ化。

### Example 5: 関数適用で死んでいた日付検索インデックスの復活
- `WHERE DATE(created_at) = '2026-12-13'` を `WHERE created_at >= '2026-12-13T00:00:00Z' AND created_at < '2026-12-14T00:00:00Z'` に書き換え、既存 B-Tree インデックスを有効化。

### Example 6: 金額計算の浮動小数点排除
- `DOUBLE PRECISION` の `price` / `tax` で 1 円ズレが発生していた請求テーブルを `BIGINT`（最小通貨単位）+ `CHECK (amount >= 0)` へ Expand & Contract で安全移行。

---

## DB 設計・クエリ変更前セルフレビュー（10 項目）

1. 主要不変条件が `NOT NULL` / `UNIQUE` / `CHECK` / `FK` で DB 制約化されているか
2. 複合インデックスが「等価（`=`）→ 範囲/ソート」の列順になっているか
3. インデックス列に関数適用・暗黙型変換をしていないか
4. 重複インデックス・使われないインデックスを増やしていないか
5. `EXPLAIN ANALYZE` で変更前後の実測コストを確認したか
6. 金額に浮動小数点、日時にタイムゾーンなし型を使っていないか
7. 大量一覧・バッチで深い `OFFSET` を使っていないか
8. 複数行更新でロック順序が統一され、Tx 内に外部通信がないか
9. 本番インデックス作成がオンライン（`CONCURRENTLY` 等）になっているか
10. スキーマ変更が旧アプリ稼働中でも壊れない後方互換（Expand & Contract）か

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| インデックスを貼ったのに `Seq Scan` になる | 列に関数適用・型不一致・データ件数が極小・統計情報が古い | 右辺変換・型一致を確認し、`ANALYZE` 後に本番相当件数で `EXPLAIN` 確認 |
| ページ番号が後ろに行くほど一覧 API が極端に遅くなる | `OFFSET` による先頭行の大量読み捨て | Keyset（Cursor）ページネーションへ移行 |
| 本番で稀に `deadlock detected` エラーが発生する | 複数トランザクションが異なる順序で同じ行をロック | 更新対象行を主キー昇順でロック取得するよう統一 |
| マイグレーション実行中にアプリ全体がタイムアウトした | `CREATE INDEX` や `ALTER TABLE` がテーブルロックを保持 | `CREATE INDEX CONCURRENTLY` と `lock_timeout` 設定 + Expand & Contract を採用 |
| 論理削除済みレコードのせいで同じメールを再登録できない | 全行に対する単純 `UNIQUE` 制約 | `WHERE deleted_at IS NULL` の部分ユニークインデックスに変更 |
| 検索クエリが `LIKE '%foo%'` で CPU 100% になる | 前方ワイルドカードで B-Tree が使えない | PostgreSQL `pg_trgm` GIN インデックスまたは全文検索エンジンを検討 |
| 外部キー親レコード削除が異常に遅い | 子テーブルの FK 列にインデックスがない（全表スキャン） | 子テーブルの FK 列へインデックスを追加 |
| 集計クエリの合計金額が明細合計と 1 円ズレる | `FLOAT` / `DOUBLE` による浮動小数点丸め誤差 | `NUMERIC` または最小通貨単位の整数 `BIGINT` へ移行 |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [indexing-and-explain-guide.md](references/indexing-and-explain-guide.md) | 複合インデックス設計ルール・`EXPLAIN (ANALYZE, BUFFERS)` 危険シグナル早見表と改善例 |
| [locking-and-schema-patterns.md](references/locking-and-schema-patterns.md) | デッドロック回避・Keyset ページネーション SQL・論理削除/監査テーブル設計パターン |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [backend-engineering](../backend-engineering/SKILL.md) | Expand & Contract 無停止マイグレーション・トランザクション境界・冪等性との連携 |
| [performance-profiling](../performance-profiling/SKILL.md) | アプリ全体のボトルネック計測から DB クエリ最適化への接続 |
| [data-arch](../data-arch/SKILL.md) / [delta-lake](../delta-lake/SKILL.md) | 分析系 DWH / Lakehouse 設計が必要な場合の分離先 |
| [implementation-flow](../implementation-flow/SKILL.md) | Phase 3 / Phase 5 での OLTP スキーマ・インデックス設計補助 |
