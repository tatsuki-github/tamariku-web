---
name: security-audit
description: >
  Web アプリ・API・インフラ設定に対する実践セキュリティ監査と STRIDE 脅威モデリングを一貫支援するスキル。
  OWASP Top 10 / API Security Top 10 に基づき、認証・セッション・認可（IDOR / 権限昇格 / JWT 検証穴）、
  インジェクション・SSRF・パストラバーサル、HTTP セキュリティヘッダ（CSP / CORS / CSRF / Cookie 属性）、
  暗号・シークレット・PII 保護、依存パッケージ脆弱性（SCA）を証拠付き（file:line）で検査し、重大度別の修正計画を出力する。
  Use when user says「セキュリティ監査をして」「脆弱性チェックをして」「脅威モデリングをして」
  「OWASP観点でレビューして」「認可漏れやIDORがないか調べて」「CORSやCSP設定を確認して」
  「依存パッケージの脆弱性を監査して」「シークレット漏洩がないかチェックして」「security-audit を実行して」。
  Do NOT use for: 一般的なロジックバグ・Null 参照の網羅スキャン（→ bug-finder）、
  本番障害・インシデント発生中の緊急止血対応（→ incident-response）、
  通常のバックエンド新機能実装そのもの（→ backend-engineering / implementation-flow）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: quality
  pattern: "domain-specific"
  secondary-pattern: "sequential"
  based-on: "OWASP Top 10 (2021) + OWASP API Security Top 10 (2023) + STRIDE Threat Modeling"
---

# Skill: Security Audit（実践セキュリティ監査・脅威モデリング・OWASP 検査）

> **「たぶん大丈夫」を許すな — 攻撃者の視点で信頼境界を洗い出し、証拠（`file:line`）付きで穴を塞げ**

## Instructions

### ワークフロー内の位置

[bug-finder](../bug-finder/SKILL.md) が一般バグ全般を広く検査するのに対し、本スキルは **リリース前・重要変更時のセキュリティ専門監査（脅威モデリング + OWASP + 依存/設定検査）** を担う。

```text
監査対象（機能設計・PR 差分・リポジトリ全体・設定ファイル）
  ↓
[security-audit]
  ├─ Step 1: 信頼境界 & STRIDE 脅威モデリング（何を誰から守るか定義）
  ├─ Step 2: 6 領域の証拠ベース検査（認証認可・入力/SSRF・ヘッダ・秘密情報・依存 SCA）
  ├─ Step 3: 重大度判定（Critical / High / Medium / Low）と悪用シナリオ整理
  └─ Step 4: 最小修正案 & セキュリティ回帰テスト設計（修正は確認後または委譲）
  ↓
重大度付きセキュリティ監査レポート（Critical / High = 0 でリリース可）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 監査対象 | リポジトリ / ディレクトリ / PR 差分 / API 仕様 / インフラ・CI 設定 |
| **出力** | セキュリティ監査レポート | 信頼境界と脅威一覧、証拠（`file:line`）付き発見事項（悪用経路・重大度・具体的修正案・回帰テスト案） |

---

## Step 1: 信頼境界 & STRIDE 脅威モデリング

コードを読む前に、まず **「どこに信頼境界（Trust Boundary）があるか」** を 3 分で整理する（詳細は [threat-modeling-and-headers.md](references/threat-modeling-and-headers.md) 参照）。

- **保護対象資産**: 認証情報、個人情報（PII）、課金・残高データ、他テナントデータ、管理権限、クラウド認証キー。
- **STRIDE 6 観点**:
  - **S**poofing（なりすまし: JWT 偽造・セッション乗っ取り）
  - **T**ampering（改ざん: パラメータ改ざん・Mass Assignment・署名未検証 Webhook）
  - **R**epudiation（否認: 重要操作の監査ログ欠如）
  - **I**nformation Disclosure（情報漏洩: IDOR・エラー内部情報・ログ PII・公開 S3/Blob）
  - **D**enial of Service（サービス妨害: レート制限なし・巨大ペイロード・ReDoS・無制限クエリ）
  - **E**levation of Privilege（権限昇格: 管理者 API の認可抜け・ロール自己変更）

**Step 1 チェックリスト**:
- [ ] 信頼境界（外部入力・認証境界・テナント境界・外部連携）と保護資産を列挙した
- [ ] 対象機能で特にリスクが高い STRIDE 項目を 2〜4 個に絞った

---

## Step 2: 6 領域の証拠ベース検査

推測や一般論で指摘せず、必ず実コードの `file:line` と悪用条件を確認する（詳細チェックリストは [owasp-audit-checklist.md](references/owasp-audit-checklist.md) 参照）。

### 領域 1: 認証・セッション・認可（OWASP API1 / API2 / API5）
- 全非公開エンドポイントに認証ミドルウェアが漏れなく適用されているか。
- 個別リソースの参照・更新・削除で **IDOR（他ユーザー／他テナント ID 指定）** が拒否されるか。
- 管理者専用機能（Function Level AuthZ）がロール検証されているか。
- JWT の `alg: none` / 署名検証スキップ / 有効期限未検証 / 弱いフォールバック鍵がないか。

### 領域 2: 入力検証・インジェクション・SSRF・パストラバーサル
- SQL（パラメータ化クエリ徹底・動的識別子の厳格 Allowlist）、コマンド実行（`exec`/`child_process` への未サニタイズ入力禁止）、XSS（`dangerouslySetInnerHTML` / `v-html` / 未エスケープ HTML 出力）。
- **SSRF（Server-Side Request Forgery）**: ユーザー指定 URL をサーバーから `fetch` する場合、プライベート IP（`127.0.0.1`, `169.254.169.254` メタデータ等）や許可外スキームを遮断しているか。
- **パストラバーサル**: ファイル名入力に `../` が含まれても許可ディレクトリ外へ脱出できないか（`path.resolve` + prefix 検証）。

### 領域 3: Web 防御ヘッダ・CORS・CSRF・Cookie 属性
- **Cookie**: セッション Cookie に `HttpOnly`, `Secure`, `SameSite=Lax`（または `Strict`）が付いているか。
- **CORS**: `Access-Control-Allow-Origin: *` と `Access-Control-Allow-Credentials: true` の危険な組み合わせや、任意 Origin の反射をしていないか。
- **CSRF**: Cookie 認証の状態変更 API（POST/PUT/DELETE）に CSRF 保護（SameSite + Origin 検証 / CSRF トークン）があるか。
- **CSP / セキュリティヘッダ**: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`。

### 領域 4: 暗号・シークレット・PII 保護
- パスワードは `Argon2id` / `bcrypt` / `scrypt` でハッシュ化されているか（MD5/SHA-1/平文禁止）。
- リポジトリ・設定ファイル・クライアントバンドル・ログに API キー・秘密鍵・トークン・PII が露出していないか。
- 乱数生成にトークン用途で `Math.random()` を使っていないか（`crypto.randomBytes` / `secrets.token_urlsafe` 必須）。

### 領域 5: ビジネスロジック悪用・DoS 耐性
- ログイン・パスワードリセット・OTP・課金 API に Rate Limit があるか。
- ファイルアップロードにサイズ上限・MIME/マジックバイト検証・実行不可ストレージ配置があるか。
- 金額・数量・割引率をクライアント送信値のまま信じていないか（サーバー側で再計算）。

### 領域 6: サプライチェーン & 依存パッケージ（SCA）
- `npm audit` / `pnpm audit` / `pip-audit` / `trivy` 等で既知の Critical/High CVE を確認（コマンド実行可能な環境では実測）。
- CI/CD（[ci-cd-devops](../ci-cd-devops/SKILL.md)）の `permissions` 過剰や Expression Injection がないか。

**Step 2 チェックリスト**:
- [ ] 6 領域のうち対象機能に該当する全領域を実コードで検査した
- [ ] 各発見事項に具体的な `file:line` と悪用シナリオが紐付いている

---

## Step 3: 重大度判定 & 優先度付け

| 重大度 | 基準 | 対応方針 |
|:---|:---|:---|
| **Critical** | 未認証 RCE、SQLi、全テナント横断 IDOR、シークレット漏洩、認証バイパス | **リリース即時ブロック**・最優先修正 |
| **High** | 権限昇格、Stored XSS、SSRF、CSRF（重要操作）、平文/弱ハッシュパスワード | リリース前に修正必須 |
| **Medium** | CORS 設定緩み、Rate Limit 欠如、Cookie 属性不足、内部エラー情報露出 | 計画修正（リリース条件に応じて対処） |
| **Low** | 防御多層化ヘッダ不足、軽微な情報ヒント | バックログ登録 |

---

## Step 4: 修正案 & セキュリティ回帰テスト設計

- 各発見事項に対し、**最小かつ確実な修正コード案** と **攻撃が防がれることを証明する回帰テストケース**（例: 「テナント B の JWT でテナント A の `/api/orders/:id` にアクセスすると 404 を返す」）をセットで提示する。
- 実コードの修正はユーザー承認後に実施（または [bug-triage-fix](../bug-triage-fix/SKILL.md) / [backend-engineering](../backend-engineering/SKILL.md) へ引き継ぐ）。

---

## Decision Criteria（類似スキルとの使い分け）

| 目的 | 推奨スキル |
|:---|:---|
| 認証・認可・XSS/SQLi/SSRF・設定・依存 CVE の専門監査 | **`security-audit`** |
| Null 参照・競合状態・一般ロジックバグの網羅スキャン | → **[bug-finder](../bug-finder/SKILL.md)** |
| 新規バックエンド実装時の設計規約適用 | → **[backend-engineering](../backend-engineering/SKILL.md)** |
| すでに本番で侵害・異常が発生している | → **[incident-response](../incident-response/SKILL.md)** |

---

## Examples（実践適用例）

### Example 1: マルチテナント API のリリース前 IDOR 監査
- 全ルートを棚卸しし、`DELETE /api/files/:id` で `tenantId` 条件が抜けている Critical 欠陥を `file:line` 付きで検出 → クエリ条件修正 + クロス・テナント拒否テストを追加。

### Example 2: ユーザー指定 URL プレビュー機能の SSRF 監査
- OGP 取得エンドポイントが `http://169.254.169.254/latest/meta-data/` をそのまま叩ける High 欠陥を発見 → DNS 解決後 IP のプライベート帯域ブロック + リダイレクト先再検証を提案。

### Example 3: 認証 Cookie & CORS 設定の監査
- `Origin` ヘッダを無条件反射 + `credentials: true` になっていた設定を検出し、厳格な Allowlist と `SameSite=Lax; HttpOnly; Secure` へ是正。

### Example 4: Webhook 署名検証とタイミング攻撃対策
- `===` による単純文字列比較と未検証ペイロード処理を検出し、`crypto.timingSafeEqual` + Raw Body 検証へ修正。

### Example 5: クライアント送信価格の改ざん脆弱性（ビジネスロジック）
- `POST /api/checkout` がリクエスト内の `unitPrice` をそのまま課金していた Critical 欠陥を発見し、商品マスタからサーバー側で価格再計算する修正案を提示。

### Example 6: 依存パッケージ CVE と環境変数フォールバック鍵の監査
- `process.env.JWT_SECRET || 'dev-secret'` のハードコード鍵と `npm audit` High CVE 2 件を検出し、起動時検証導入と依存アップデートを計画化。

---

## セキュリティ監査セルフレビュー（10 項目）

1. 信頼境界と保護対象資産を先に定義したか
2. 全非公開エンドポイントの認証・認可・テナント境界を確認したか
3. インジェクション（SQL / Command / XSS）・SSRF・パストラバーサルを点検したか
4. Cookie / CORS / CSRF / CSP ヘッダを確認したか
5. シークレット・PII のハードコードおよびログ出力がないか確認したか
6. 乱数（暗号学的強度）とパスワードハッシュ方式を確認したか
7. クライアント入力の金額・権限・状態改ざん（Mass Assignment 含む）を点検したか
8. 依存パッケージの脆弱性スキャン（可能環境時）を確認したか
9. 全指摘に `file:line` と具体的悪用シナリオ・重大度が付いているか
10. Critical / High 発見事項ごとに回帰テスト案を添えたか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| 監査指摘が一般論の羅列になり実務で直せない | 実コードを読まずチェックリストだけを貼っている | 全指摘に `file:line`・具体的入力例・修正差分を必須化する |
| 認可漏れの見落としが後から発覚する | ルート定義を個別に流し読みし、全エンドポイント一覧を作っていない | ルーター全体から全パス×メソッド表を作り AuthN/AuthZ を 1 行ずつ突合する |
| `npm audit` で大量の devDependency 警告が出て優先度が分からない | 本番到達性（Reachability）を区別していない | 本番実行パスに到達する Critical/High を最優先し、dev 限定は別途分類する |
| XSS 対策で独自正規表現サニタイザを書いてバイパスされた | HTML パースを正規表現で代替しようとした | DOMPurify 等の実績あるサニタイザとフレームワーク標準エスケープ + CSP を使う |
| SSRF 対策でホスト名文字列だけチェックしたら突破された | DNS リバインディングや IPv6 / 8進数 IP 表記を見落とした | DNS 解決後の実 IP アドレスがプライベート帯域でないことを接続直前に検証する |
| パスワードリセットトークンが推測可能だった | `Math.random()` や時刻ベース UUID を使っている | `crypto.randomBytes(32)` 等の CSPRNG を使い、DB にはハッシュ値を保存する |
| セキュリティヘッダを足したら既存フロントが動かなくなった | 厳格すぎる CSP をテストなしで一括適用した | まず `Content-Security-Policy-Report-Only` で違反ログを観測してから強制へ切替える |
| テストコード内のダミー鍵がシークレットスキャンで誤検知される | 本番形式そっくりのダミー文字列を使用している | 明示的なテスト専用プレースホルダを使い、スキャナのテストパス除外方針を管理する |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [owasp-audit-checklist.md](references/owasp-audit-checklist.md) | OWASP Top 10 / API Security 実践検査チェックリストと Bad/Good パターン |
| [threat-modeling-and-headers.md](references/threat-modeling-and-headers.md) | STRIDE 簡易ワークシート・推奨 HTTP セキュリティヘッダ（CSP/HSTS/CORS/Cookie）設定 |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [backend-engineering](../backend-engineering/SKILL.md) | 認証認可・IDOR 防止・統一エラー・シークレット衛生の実装規約 |
| [bug-finder](../bug-finder/SKILL.md) | 一般ロジック・Null・競合バグを含めた広域スキャンとの併用 |
| [ci-cd-devops](../ci-cd-devops/SKILL.md) | SCA・シークレットスキャン・OIDC 最小権限の CI 自動化 |
| [implementation-flow](../implementation-flow/SKILL.md) | リリース前 Phase 6（B-3/B-4・Backend 基準）の深掘り専門監査 |
