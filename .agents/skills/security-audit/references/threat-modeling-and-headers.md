# STRIDE 脅威モデリング & HTTP セキュリティヘッダ設定

[security-audit](../SKILL.md) Step 1 および Step 2（領域 3）のリファレンス。

---

## 1. STRIDE 簡易ワークシート

| 脅威 | 問いかけ | 典型的な防御策 |
|:---|:---|:---|
| **Spoofing（なりすまし）** | 他人のセッション・トークン・Webhook を偽装できないか？ | JWT 署名/alg/exp 厳格検証、`HttpOnly` Cookie、Webhook HMAC 署名 |
| **Tampering（改ざん）** | リクエストの金額・ロール・ID・hidden 項目を書き換えられないか？ | サーバー側再計算、スキーマ Allowlist（`.strict()`）、署名検証 |
| **Repudiation（否認）** | 権限変更・削除・決済の「誰がいつ行ったか」が追えるか？ | 改ざん困難な監査ログ（`actorId`, `tenantId`, `action`, `targetId`, `timestamp`） |
| **Information Disclosure（漏洩）** | 他テナントデータ・エラー詳細・PII が漏れないか？ | クエリ層テナント境界、汎用 500 エラー、ログ PII マスク |
| **Denial of Service（妨害）** | 連打・巨大ボディ・複雑正規表現でサーバーを落とせないか？ | Rate Limit、ボディサイズ上限、`limit` 上限、タイムアウト |
| **Elevation of Privilege（権限昇格）** | 一般ユーザーが管理者 API や設定変更を実行できないか？ | 全管理 API のロール検証、Mass Assignment 防止 |

---

## 2. 推奨 HTTP セキュリティヘッダ & Cookie 設定

| ヘッダ / 属性 | 推奨設定例 | 目的 |
|:---|:---|:---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HTTPS 強制（ダウングレード攻撃防止） |
| `X-Content-Type-Options` | `nosniff` | MIME スニッフィングによる XSS 防止 |
| `X-Frame-Options` / CSP `frame-ancestors` | `DENY` / `frame-ancestors 'none'` | クリックジャッキング防止 |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | URL パス・クエリの外部流出抑制 |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'nonce-...'; object-src 'none'; base-uri 'self'` | XSS 被害の劇的な局所化（段階導入は `Report-Only` から） |
| **Session Cookie** | `HttpOnly; Secure; SameSite=Lax; Path=/` | JS からの盗難（XSS）・平文送信・CSRF 防止 |
| **CORS** | 明示的 Origin Allowlist（`*` + `credentials: true` 禁止） | 悪性サイトからの認証付きクロスオリジン読み取り防止 |
