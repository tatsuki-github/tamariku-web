---
name: backend-engineering
description: >
  本番運用に耐えるバックエンド実装（TypeScript / Node.js・Python / FastAPI を標準リファレンスとし Go / Java 等にも適用可能）における
  認証・認可とテナント分離（IDOR 防止）、API 契約と統一エラー設計、トランザクション境界と冪等性、
  安全な無停止 DB マイグレーション（Expand & Contract）とスケール上限、外部 I/O のタイムアウト・リトライ保護、
  構造化ログ・観測可能性・シークレット防御を体系的に支援する。
  Use when user says「バックエンドを実装して」「APIを設計・実装して」「認可チェックを入れて」
  「トランザクション境界を見直して」「冪等性を実装して」「安全なDBマイグレーションを設計して」
  「外部API呼び出しのタイムアウト・リトライを実装して」「エラーハンドリングとログを整えて」
  「バックエンドのコードをレビューして」「本番運用に耐えるAPIにして」。
  Do NOT use for: システム全体のアーキテクチャスタイル選定・マイクロサービス分割のみ（→ software-architecture）、
  純粋な言語仕様・型設計のみ（→ effective-typescript / robust-python）、
  フロントエンド UI・状態設計（→ frontend-engineering）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: development
  pattern: "domain-specific"
  based-on: "OWASP API Security Top 10 + RFC 9457 (Problem Details) + Release It! + Designing Data-Intensive Applications"
---

# Skill: Backend Engineering（認可境界・データ整合性・本番耐性バックエンド実装）

> **「動く API」で終わるな — 認可漏れゼロ・二重実行で壊れない・午前 3 時に 5 分で原因を追えて戻せるバックエンドを書け**

## Instructions

### ワークフロー内の位置

本スキルは [software-architecture](../software-architecture/SKILL.md)（システム構造設計）と [effective-typescript](../effective-typescript/SKILL.md) / [robust-python](../robust-python/SKILL.md)（言語イディオム）の間をつなぐ **「バックエンド・API・DB 実務エンジニアリング層」** を担う（フロントエンド側の [frontend-engineering](../frontend-engineering/SKILL.md) と対になるスキル）。

```text
アーキテクチャ・API 要件（software-architecture / Phase 1-3）
  ↓
[backend-engineering]
  ├─ 原則 1: 認証・認可とテナント境界（デフォルト拒否・IDOR 防止）
  ├─ 原則 2: API 契約の単一情報源（スキーマ検証・統一エラー・内部情報非露出）
  ├─ 原則 3: トランザクション境界・同時実行・冪等性（Tx 内外部 HTTP 禁止・楽観ロック）
  ├─ 原則 4: 安全な DB 変更とスケール上限（Expand & Contract・N+1 排除・上限強制）
  ├─ 原則 5: 外部 I/O 耐障害性（明示的タイムアウト・冪等限定リトライ・部分失敗局所化）
  └─ 原則 6: 観測可能性とシークレット衛生（構造化ログ・Correlation ID・PII マスク）
  ↓
本番障害に強く保守しやすいバックエンド実装（effective-typescript / robust-python + test と連携）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | API / バッチ / DB 要件 | エンドポイント仕様、データモデル、権限定義、外部連携要件 |
| **入力** | 既存バックエンド環境 | 言語・フレームワーク（Node.js / FastAPI 等）、ORM/DB、認証基盤 |
| **出力** | 境界・契約・整合性設計 | 認可チェック境界、スキーマ単一情報源、トランザクション・冪等性設計 |
| **出力** | 本番耐性実装コード | タイムアウト・構造化ログ・ロールバック方針を備えたバックエンドコード |

---

## 原則 1: AuthN / AuthZ & Tenant Isolation（認証・認可とテナント境界）

> **「認証済み（誰か）」と「認可済み（触ってよいか）」を混同するな。すべてのデータアクセスに所有者・テナント境界を刻め**

### 1a. デフォルト拒否（Default Deny）と認可の配置

- **認証（AuthN）はミドルウェア、認可（AuthZ）はユースケース／データ取得境界**で強制する。公開エンドポイントのみ明示的にオプトアウト（Allowlist）する。
- **IDOR（Insecure Direct Object Reference）防止**: クライアントから受け取った `id` だけで `findById(id)` せず、**必ず `tenantId` または `ownerId` を WHERE 条件に含める**。

```ts
// ❌ Bad: 認証は通っているが、他テナントの注文 ID を指定すると読めてしまう（IDOR）
const order = await db.order.findUnique({ where: { id: req.params.orderId } });

// ✅ Good: 認証済みコンテキストの tenantId を検索条件に強制し、境界外は 404 扱いにする
const order = await db.order.findFirst({
  where: { id: req.params.orderId, tenantId: auth.tenantId },
});
if (!order) throw new AppError('NOT_FOUND', 'Order not found', 404);
```

- **Mass Assignment 防止**: `req.body` をそのまま ORM の `create` / `update` に渡さない（`role: 'admin'` や `tenantId` 改ざんを防ぐ）。必ずスキーマで許可フィールドだけを抽出（Allowlist）する。

**原則 1 チェックリスト**:
- [ ] 全非公開エンドポイントに認証チェックがデフォルト適用されている
- [ ] 個別リソースの参照・更新・削除クエリに `tenantId` / `ownerId` 等の認可境界が含まれている
- [ ] `req.body` をそのまま永続化層に渡さず、許可フィールドのみ明示的にマッピングしている

---

## 原則 2: API Contract as Single Source of Truth（API 契約と統一エラー設計）

### 2a. 境界バリデーションと型・契約の単一情報源

- 外部入力（HTTP body / query / params / headers / Webhook / 環境変数）はすべて `unknown` とみなし、**エントリ境界でスキーマ検証（Zod / Pydantic 等）**を通過した値のみをドメイン層へ渡す。
- スキーマ定義から TypeScript 型 / OpenAPI 仕様を自動導出し、フロントエンドとバックエンドで手書き型を二重管理しない（詳細は [api-auth-and-data-patterns.md](references/api-auth-and-data-patterns.md) 参照）。

### 2b. 統一エラーレスポンスと内部情報非露出

- エラーレスポンス形式をプロジェクト全体で統一する（例: RFC 9457 Problem Details 準拠 `{ type, title, status, detail, requestId, errors? }`）。
- **クライアントにスタックトレース・SQL 文・テーブル名・内部ホスト名を絶対に返さない**。詳細原因はサーバー側の構造化ログにのみ `requestId` と紐付けて記録する。

| 原因カテゴリ | HTTP ステータス | クライアントへの返却 | サーバーログ |
|:---|:---:|:---|:---|
| 入力不正・スキーマ違反 | `400` / `422` | フィールド別の具体的な修正ヒント | `info` / `warn` |
| 未認証 / 権限不足 | `401` / `403`（または存在秘匿 `404`） | 最小限のメッセージ（存在推測させない） | `warn`（監査情報） |
| 競合・二重登録・状態遷移違反 | `409` | 業務エラーコード + リカバリ案内 | `warn` |
| 外部依存タイムアウト・障害 | `502` / `503` / `504` | 一時的障害メッセージ + `requestId` | `error`（原因・遅延付き） |
| 予期しない内部エラー | `500` | 汎用メッセージ + `requestId` のみ | `error`（スタックトレース含む） |

**原則 2 チェックリスト**:
- [ ] 全入力境界（body / query / params / Webhook）がスキーマ検証されている
- [ ] エラーレスポンス形式が統一され、スタックトレースや内部 DB 情報が露出していない
- [ ] 業務エラー（4xx）とシステム障害（5xx）が明確に分離されている

---

## 原則 3: Transaction Boundaries, Concurrency & Idempotency（トランザクション・同時実行・冪等性）

### 3a. トランザクション境界の鉄則

- **トランザクション（DB ロック保持中）の中で外部 HTTP API 呼び出し・メール送信・ファイルアップロードを行わない**。コネクションプール枯渇とデッドロックの最大原因になる。
- 複数テーブルの不変条件をまたぐ更新（例: 注文確定 + 在庫引当）は 1 トランザクションに収め、外部通知等はトランザクション確定後または Outbox パターンで非同期実行する。

### 3b. 同時実行（Race Condition）と冪等性（Idempotency）

- **Read-Modify-Write の競合防止**: アプリ側で `SELECT` → `if (stock >= qty)` → `UPDATE` と書くと並行リクエストで在庫がマイナスになる。**条件付き `UPDATE`（`WHERE stock >= qty`）・楽観ロック（`version` カラム）・DB ユニーク制約**で原子性を担保する。
- **冪等性（Idempotency Key）**: 決済・注文作成・課金・Webhook 受信など二重実行で実害が出る操作は、`Idempotency-Key`（またはイベント ID）をユニーク制約付きで保存し、同一キーの再送には初回と同じ結果を返す（詳細は [api-auth-and-data-patterns.md](references/api-auth-and-data-patterns.md) 参照）。

```sql
-- ✅ Good: 原子的条件付き更新でレースコンディションを防ぐ
UPDATE inventory
SET available_qty = available_qty - $1, version = version + 1
WHERE item_id = $2 AND tenant_id = $3 AND available_qty >= $1
RETURNING available_qty;
-- 更新件数 0 件なら在庫不足（409 Conflict）として扱う
```

**原則 3 チェックリスト**:
- [ ] DB トランザクション内に外部 HTTP 通信や長時間 I/O が含まれていない
- [ ] 並行更新・二重送信でデータ不整合が起きないよう、条件付き更新 / 楽観ロック / ユニーク制約で保護している
- [ ] 再送・リトライされ得る副作用 API（作成・課金・Webhook）が冪等に設計されている

---

## 原則 4: Safe Schema Evolution & Scale Limits（安全な DB 変更とスケール上限）

### 4a. 無停止マイグレーション（Expand & Contract）

本番稼働中の DB に対して「カラム名変更・型変更・NOT NULL 直接追加・使用中カラム削除」を一発で行うと、デプロイ中の旧アプリインスタンスが即クラッシュする。**Expand & Contract** の 3 段階で進める（詳細は [migrations-and-observability.md](references/migrations-and-observability.md) 参照）：

1. **Expand（拡張）**: 新カラムを `NULL` 許容（またはデフォルト付き）で追加。アプリは新旧両対応で読み書き（Dual Write）。
2. **Backfill（移行）**: 既存レコードをバッチで段階的に埋め、整合性を検証してから新カラム参照へ切替。
3. **Contract（縮小）**: 旧コードが完全に停止した別デプロイで旧カラム・旧制約を削除。

### 4b. データ量 100 倍に耐えるクエリと上限強制

- **無制限 `findMany()` 禁止**: 一覧 API には必ず `limit` 上限（例: デフォルト `20`、最大 `100`）とページネーション（大量データ・頻繁な挿入がある一覧は Cursor ベース推奨）を強制する。
- **N+1 クエリ排除**: ループ内で DB クエリや外部 API を呼ばず、`IN` 句バッチ取得・`JOIN`・DataLoader でまとめる。
- **バッチ処理のチャンク化**: 大量データ処理は全件をメモリに載せず、一定件数（例: `500` 件）ごとのチャンクで処理する。

**原則 4 チェックリスト**:
- [ ] DB スキーマ変更が旧バージョン稼働中でも壊れない後方互換設計（Expand & Contract）になっている
- [ ] マイグレーション失敗時・デプロイ失敗時のロールバック手順が明確である
- [ ] 一覧 API に最大件数上限があり、ループ内 N+1 クエリや無制限メモリ展開がない

---

## 原則 5: External I/O Resilience（外部通信のタイムアウト・リトライ・失敗局所化）

- **全外部 I/O に明示的タイムアウト**: `fetch` / `axios` / `httpx` / DB クライアント / Redis すべてに明示的なタイムアウト（例: 接続 3s、全体 5〜10s）を設定する。無期限待ちはワーカー枯渇につながる。
- **リトライは「冪等な操作 × 一時的エラー」のみ**: ネットワーク断・`429`・`502/503/504` に限定し、**指数バックオフ + ジッター（最大 2〜3 回）**で行う。`400`/`401`/`403`/`404` や非冪等な `POST` を盲目的にリトライしない。
- **失敗の局所化**: 補助機能（分析イベント送信・通知メール等）の失敗でメインの業務処理（注文確定等）全体を落とさない。

```ts
// ✅ Good: AbortSignal.timeout で明示タイムアウトを強制
const res = await fetch(url, {
  method: 'GET',
  headers: { 'x-request-id': ctx.requestId },
  signal: AbortSignal.timeout(5_000),
});
```

**原則 5 チェックリスト**:
- [ ] すべての外部 HTTP / RPC 呼び出しに明示的なタイムアウトが設定されている
- [ ] リトライ対象が一時的エラーかつ冪等な操作に限定され、上限回数とバックオフがある
- [ ] 補助的な外部連携の失敗がコア業務フローを巻き込まない設計になっている

---

## 原則 6: Production Observability & Secrets Hygiene（観測可能性とシークレット防御）

### 6a. 午前 3 時に 5 分で追える構造化ログ

- リクエストごとに `requestId`（または OpenTelemetry `traceId`）を発行・伝播し、JSON 形式の構造化ログで `level`, `event`, `requestId`, `tenantId`, `durationMs`, `errorCode` を出力する。
- **PII・シークレット非出力**: パスワード、`Authorization` ヘッダ、API キー、セッション Cookie、クレジットカード番号、個人情報（メール・住所等）はログに出力しない（必要時はマスクまたはハッシュ化）。

### 6b. 環境変数とシークレットの起動時フェイルファスト

- 必須環境変数（DB URL、署名鍵、外部 API キー等）はプロセス起動時にスキーマ（Zod / Pydantic Settings）で一括検証し、欠損・不正形式なら即座にエラー終了する（リクエスト処理時に初めて `undefined` で落ちるのを防ぐ）。
- デフォルト値に本番用シークレットや推測可能なフォールバック鍵（例: `process.env.JWT_SECRET ?? 'secret'`）を絶対に書かない。

**原則 6 チェックリスト**:
- [ ] エラー・重要業務イベントが `requestId` と業務コンテキスト付きの構造化ログで記録される
- [ ] ログやエラーレスポンスに PII・トークン・シークレットが含まれない
- [ ] 必須環境変数が起動時に検証され、危険なフォールバック値が存在しない

---

## Step-by-Step 実装手順（Contract-First スライシング）

1. **Slice 1 — 契約・スキーマ・エラー型**: 入出力スキーマ（Zod / Pydantic）、統一エラー型、認可コンテキスト型を定義する。
2. **Slice 2 — ドメインロジック & 認可境界（TDD）**: 純粋なビジネスルールと認可判定（所有者・テナント境界・状態遷移）を Red → Green → Refactor で実装する。
3. **Slice 3 — 永続化・トランザクション・外部 I/O**: リポジトリ層（条件付き更新・ページネーション上限・マイグレーション）とタイムアウト付き外部クライアントを実装する。
4. **Slice 4 — ハンドラ接続・観測性・統合テスト**: ルート/コントローラを薄く接続し、構造化ログと「正常系・401/403・他テナント IDOR 拒否・境界値・二重送信」の統合テストを追加する。

---

## Decision Criteria（実装方針の判断基準）

| 状況・要件 | 推奨アプローチ |
|:---|:---|
| 在庫・残高・枠数など競合する数値更新 | 条件付き `UPDATE` または楽観ロック（`version`） |
| 決済・注文確定・Webhook 受信 | `Idempotency-Key` + ユニーク制約 + 結果キャッシュ |
| 外部 API 呼び出しを伴うデータ更新 | DB 更新と外部通信を分離（Tx 外で通信、必要なら Outbox） |
| 稼働中テーブルのカラム変更・NOT NULL 追加 | Expand & Contract（3 段階デプロイ） |
| 数千件以上の検索・一覧取得 | Cursor ページネーション + 最大 `limit` 上限強制 |
| 補助通知（メール・Slack・分析） | メイン Tx 完了後に非同期実行・失敗を局所化 |

---

## Examples（実践適用例）

### Example 1: マルチテナント SaaS の請求書取得 API（IDOR 防止）
- **要件**: `GET /api/invoices/:id` で請求書詳細を返す。
- **適用**: 認証ミドルウェアで `auth.tenantId` を確定し、`WHERE id = $1 AND tenant_id = $2` で検索。他テナントの ID は存在有無を漏らさず `404` を返し、統合テストで「テナント B のトークンでテナント A の ID を叩くと 404」を検証。

### Example 2: 注文確定 + 在庫引当 + 外部決済 API（Tx 境界 & 冪等性）
- **要件**: 注文作成時に在庫を引き当て、Stripe で決済する。
- **適用**: `Idempotency-Key` をリクエストヘッダで受け取り、注文レコードを `PENDING` で作成（Tx 1）→ **Tx 外**でタイムアウト付き Stripe 決済（同一 Idempotency Key 伝播）→ 結果に応じて条件付き更新で `CONFIRMED` / `FAILED` へ遷移（Tx 2）。

### Example 3: 稼働中 `users` テーブルへの `display_name NOT NULL` 追加
- **要件**: 既存 50 万行の `users` に必須カラムを追加したい。
- **適用**: Expand（`NULL` 許容で追加 + アプリ側 Dual Write）→ Backfill（500 件チャンクで既存行を埋める）→ Contract（別デプロイで `NOT NULL` 制約付与）。各段階のロールバック手順を PR に記載。

### Example 4: Webhook 受信エンドポイント（署名検証 + 重複排除）
- **要件**: 外部決済プロバイダからの Webhook を処理する。
- **適用**: Raw Body での HMAC 署名検証（失敗は `401`）→ `event_id` のユニーク制約で重複排除（既処理なら `200` を即返却）→ 処理本体は非同期キューまたは軽量 Tx で実行。

### Example 5: 管理画面の検索一覧 API（スケール上限 & N+1 排除）
- **要件**: ユーザー一覧と各自の最新注文件数を返す。
- **適用**: `limit` を Zod で `z.coerce.number().int().min(1).max(100).default(20)` に制限。ループ内クエリをやめ、集計サブクエリ／`GROUP BY` 1 クエリで取得し、`requestId` と `durationMs` を構造化ログへ記録。

### Example 6: 起動時環境変数検証（フェイルファスト）
- **要件**: FastAPI / Node.js サービスで DB URL と JWT 公開鍵を読み込む。
- **適用**: `envSchema.parse(process.env)`（または `pydantic-settings`）をエントリポイント先頭で実行。欠損時はフォールバック値を使わず起動を即停止し、本番でのサイレント誤動作を防ぐ。

---

## バックエンド納品・PR 前セルフレビュー総覧（12 項目）

1. **AuthN デフォルト拒否**: 公開 API 以外に認証漏れがないか
2. **AuthZ / IDOR 防止**: 全リソース操作に `tenantId` / `ownerId` 境界があるか
3. **Mass Assignment 防止**: `req.body` をそのまま DB に渡していないか
4. **境界バリデーション**: body / query / params / Webhook がスキーマ検証済みか
5. **エラー衛生**: 統一形式で返し、スタックトレース・SQL・内部情報を漏らしていないか
6. **Tx 内外部 I/O 禁止**: DB トランザクション中に外部 HTTP 通信をしていないか
7. **同時実行防御**: 競合更新が条件付き `UPDATE` / 楽観ロック / ユニーク制約で保護されているか
8. **冪等性**: 決済・作成・Webhook 等が二重送信で壊れないか
9. **安全な DB 変更**: 無停止互換（Expand & Contract）とロールバック手順があるか
10. **スケール上限**: 一覧 API の最大 `limit` 制限と N+1 排除が済んでいるか
11. **外部 I/O タイムアウト**: 全外部通信に明示的タイムアウトと適切なリトライ境界があるか
12. **観測性 & シークレット**: `requestId` 付き構造化ログ・PII 非出力・環境変数起動時検証があるか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| 他ユーザーの ID を URL に入れるとデータが見える | `findById(id)` のみで認可境界が抜けている | WHERE 句に `tenantId` / `ownerId` を必須化し、境界外テストを追加 |
| 負荷時に DB コネクションプールが枯渇する | トランザクション内で外部 API を呼びロックを長時間保持 | 外部通信をトランザクション外に出し、状態遷移または Outbox で分離 |
| ボタン連打や通信リトライで注文・課金が二重作成される | 冪等性キーがなく、アプリ側チェックのみ | `Idempotency-Key` に DB ユニーク制約を張り、再送時は既存結果を返却 |
| デプロイ中に旧コンテナで `column does not exist` が多発 | 稼働中 DB でカラム削除・リネームを一括実行 | Expand & Contract の 3 段階デプロイに分割 |
| 外部 API が遅いときに自サーバー全体がハングする | `fetch` / HTTP クライアントにタイムアウト未設定 | `AbortSignal.timeout` / `timeout` を全呼び出しに強制 |
| エラー調査時にログから対象リクエストを追えない | `console.log` 断片出力で `requestId` がない | リクエスト単位の `requestId` を全構造化ログに自動付与 |
| 一覧 API がデータ増加後に OOM やタイムアウトで落ちる | `limit` 上限なし、またはループ内 N+1 クエリ | 最大 `limit`（例: 100）をスキーマで強制し、バッチ/JOIN クエリに統一 |
| 500 エラー時に SQL や内部パスがフロントへ返る | ORM 例外をそのままレスポンスにシリアライズ | グローバルエラーハンドラで 500 を汎用化し詳細はログのみ記録 |
| 本番デプロイ後に特定の画面操作時だけ `undefined` で落ちる | 環境変数の未設定を実行時まで検知できていない | 起動時スキーマ検証（フェイルファスト）を導入 |
| 在庫やポイント残高がたまにマイナスになる | `SELECT` → アプリ判定 → `UPDATE` の競合 | `WHERE balance >= $amount` の原子的条件付き更新に変更 |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [api-auth-and-data-patterns.md](references/api-auth-and-data-patterns.md) | 認証・認可（IDOR 防止）、API 契約・統一エラー（RFC 9457）、トランザクション・楽観ロック・冪等性の TypeScript / Python 実装パターン |
| [migrations-and-observability.md](references/migrations-and-observability.md) | Expand & Contract マイグレーション手順、ロールバック設計、外部 I/O タイムアウト・リトライ、構造化ログ・PII マスク規約 |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [implementation-flow](../implementation-flow/SKILL.md) | Phase 5a / Phase 6 でのバックエンド実装・Production Readiness 基準として統合 |
| [frontend-engineering](../frontend-engineering/SKILL.md) | 対になるフロントエンド実務スキル。API 契約スキーマを単一情報源として共有 |
| [effective-typescript](../effective-typescript/SKILL.md) / [robust-python](../robust-python/SKILL.md) | 型設計・不変式保護・言語イディオム層との連携 |
| [software-architecture](../software-architecture/SKILL.md) | 上流の境界設計・アーキテクチャ特性・ADR との接続 |
| [test](../test/SKILL.md) / [bug-finder](../bug-finder/SKILL.md) | 認可境界・同時実行・異常系のテスト設計と静的欠陥スキャン |
