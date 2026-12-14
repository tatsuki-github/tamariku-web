# 安全な DB マイグレーション・外部 I/O 耐性・観測可能性ガイド

[backend-engineering](../SKILL.md) の原則 4〜6 の実践手順とチェックリスト。

---

## 1. Expand & Contract（無停止 DB マイグレーション）

稼働中アプリと新バージョンが一時的に共存しても壊れないよう、破壊的スキーマ変更を 3 段階に分ける。

| 段階 | DB 変更 | アプリ変更 | ロールバック方針 |
|:---|:---|:---|:---|
| **1. Expand** | 新カラム追加（`NULL` 許容 or デフォルト値付き）、インデックスはオンライン作成（PostgreSQL: `CREATE INDEX CONCURRENTLY`） | 新旧両方へ書き込み（Dual Write）、読み取りは新優先・未設定時は旧へフォールバック | アプリを旧バージョンに戻すだけ（DB 変更は後方互換のため巻き戻し不要） |
| **2. Backfill** | 既存データをチャンク（例: 500〜1,000 行単位 + 短い sleep）で新カラムへコピーし件数・NULL ゼロを検証 | 読み取りを新カラム専用へ切替 | 読み取り切替を Feature Flag またはデプロイ戻しで即復旧 |
| **3. Contract** | 旧コードの完全停止を確認後、別リリースで `NOT NULL` 付与・旧カラム削除 | 旧カラム参照コードを削除 | 削除前にスナップショット／論理バックアップを確保 |

### ロールバック判断の原則
- **「アプリを 1 つ前のバージョンに戻したとき、適用済みマイグレーションで落ちないか？」** を必ず事前確認する。
- `DROP COLUMN` / `ALTER COLUMN TYPE` / ロック時間の長い制約追加は、機能リリースと同一デプロイに混ぜない。

---

## 2. 外部 I/O タイムアウト・リトライ・失敗局所化

```ts
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

export async function fetchIdempotentJson<T>(
  url: string,
  options: { timeoutMs?: number; maxRetries?: number; requestId: string },
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 5_000;
  const maxRetries = options.maxRetries ?? 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'GET', // 冪等操作のみ自動リトライ対象
        headers: { 'x-request-id': options.requestId },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return (await res.json()) as T;
      if (!RETRYABLE_STATUS.has(res.status) || attempt === maxRetries) {
        throw new UpstreamError(res.status, `Upstream responded ${res.status}`);
      }
    } catch (err) {
      if (attempt === maxRetries) throw err;
    }
    const backoffMs = 200 * 2 ** attempt + Math.floor(Math.random() * 100);
    await new Promise((r) => setTimeout(r, backoffMs));
  }
  throw new Error('Unreachable');
}
```

- **タイムアウトの連鎖に注意**: 上流 API のタイムアウト（例: 15s）より、内部の外部呼び出し合計時間（`timeoutMs * (maxRetries + 1)`）が必ず短く収まるように設計する。

---

## 3. 構造化ログ・PII マスク・起動時環境変数検証

### 構造化ログの必須フィールド

| フィールド | 用途 | 例 |
|:---|:---|:---|
| `timestamp` | ISO 8601 UTC | `2026-12-13T08:00:00.000Z` |
| `level` | `info` / `warn` / `error` | `error` |
| `event` | 検索しやすい固定イベント名 | `payment_charge_failed` |
| `requestId` | リクエスト横断の追跡 ID | `req_01J...` |
| `tenantId` | 影響テナント特定（PII 不可） | `ten_0042` |
| `durationMs` | 遅延調査用所要時間 | `1420` |
| `errorCode` | 原因分類コード | `UPSTREAM_TIMEOUT` |

### 絶対にログへ出してはいけないもの（Redaction 対象）
- `Authorization` / `Cookie` / `Set-Cookie` ヘッダ、JWT / Refresh Token、API キー
- パスワード、秘密鍵、クレジットカード番号、マイナンバー等の機微情報
- メールアドレス・氏名・住所等の PII（デバッグが必要な場合は不可逆ハッシュまたは末尾マスクのみ）

### 起動時環境変数フェイルファスト例（Zod）

```ts
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  DATABASE_URL: z.string().url(),
  JWT_PUBLIC_KEY: z.string().min(32),
  EXTERNAL_API_TIMEOUT_MS: z.coerce.number().int().min(500).max(30_000).default(5_000),
});

export const env = EnvSchema.parse(process.env); // 起動時に即検証・欠損時は即終了
```
