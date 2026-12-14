---
name: ci-cd-devops
description: >
  CI/CD パイプライン（GitHub Actions 等）・コンテナ（マルチステージ Dockerfile）・安全なデプロイ自動化を体系的に設計・改善するスキル。
  キャッシュと並列化による CI 高速化、OIDC 最小権限・アクション SHA ピン留めによるサプライチェーン防御、
  非 root 軽量コンテナ構築、Blue-Green / Canary / 自動スモーク・ロールバック設計、lockfile 厳守による再現性確保を一貫して支援する。
  Use when user says「CI/CDを設計して」「GitHub Actionsを書いて」「CIが遅いから高速化して」
  「Dockerfileを最適化して」「安全に自動デプロイしたい」「OIDC認証に切り替えたい」
  「デプロイパイプラインをレビューして」「ロールバック手順を自動化して」「ci-cd-devops で構築して」。
  Do NOT use for: アプリケーションのビジネスロジックや API 実装（→ backend-engineering / implementation-flow）、
  Databricks クラウド基盤の Terraform 設計（→ databricks-cloud-arch）、
  本番障害発生中の緊急一次対応（→ incident-response）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: operations
  pattern: "domain-specific"
  based-on: "GitHub Actions Security Hardening + Docker Best Practices + Continuous Delivery (Humble & Farley)"
---

# Skill: CI/CD & DevOps（高速・最小権限・安全ロールバックなデリバリー基盤）

> **「動くワークフロー」で満足するな — 速く、最小権限で、いつでも 1 ボタンで安全に戻せるデリバリーパイプラインを組め**

## Instructions

### ワークフロー内の位置

本スキルは [backend-engineering](../backend-engineering/SKILL.md) / [frontend-engineering](../frontend-engineering/SKILL.md) で構築したアプリを、安全かつ再現可能にテスト・ビルド・本番リリースする **「デリバリー自動化・コンテナ基盤層」** を担う。

```text
アプリケーションコード & テスト（implementation-flow）
  ↓
[ci-cd-devops]
  ├─ 原則 1: パイプライン高速化（依存キャッシュ・ジョブ並列化・path filter・concurrency）
  ├─ 原則 2: 最小権限 & サプライチェーン防御（permissions 最小化・OIDC・SHA ピン留め）
  ├─ 原則 3: マルチステージ & 非 root コンテナ（再現可能ビルド・イメージ最小化）
  ├─ 原則 4: 環境分離 & 安全デプロイ（Immutable Artifact・Canary/Blue-Green・自動ロールバック）
  ├─ 原則 5: 品質ゲート自動化（lint / typecheck / test / SCA / secret scan）
  └─ 原則 6: 再現性 & 環境差異ゼロ（lockfile 厳守・バージョン固定・IaC）
  ↓
高速で壊れにくく監査可能なリリース基盤（security-audit / incident-response と連携）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 対象リポジトリ & デプロイ先 | 言語/パッケージ構成（モノレポ含む）、CI サービス（GitHub Actions 等）、デプロイ先（Cloud Run / ECS / Vercel / App Service 等） |
| **入力** | 制約・目標（任意） | CI 所要時間目標、セキュリティ要件、承認フロー（ステージング/本番） |
| **出力** | CI/CD・コンテナ構成 | 最小権限ワークフロー YAML、マルチステージ Dockerfile、デプロイ＆ロールバック設計 |

---

## 原則 1: パイプライン高速化（Fast Feedback）

- **10 分を超える CI は開発体験とバッチサイズを悪化させる**。まず `concurrency`（同一 PR の古い実行を自動キャンセル）と依存キャッシュ（`actions/setup-node` の `cache` や BuildKit キャッシュ）を入れる。
- **並列化と path filter**: `lint`・`typecheck`・`unit-test`・`build` は独立ジョブで並列実行し、モノレポでは変更パッケージのみ実行する（ただし `main` マージ時は全検証を走らせる）。

**原則 1 チェックリスト**:
- [ ] PR ワークフローに `concurrency`（`cancel-in-progress: true`）が設定されている（本番デプロイは `cancel-in-progress: false`）
- [ ] 依存関係（npm/pnpm/pip/uv）および Docker レイヤーキャッシュが有効化されている
- [ ] 独立した検証ジョブ（lint / typecheck / test）が並列化されている

---

## 原則 2: 最小権限 & サプライチェーン防御

- **ワークフロー全体の `permissions` をデフォルト最小化**（トップレベル `permissions: {}` または `contents: read`）し、必要なジョブにのみ個別権限を付与する。
- **クラウド認証は静的キー禁止 → OIDC（OpenID Connect）**: 長期有効な AWS/GCP/Azure シークレットキーを GitHub Secrets に置かず、短命トークンを発行する OIDC 連携を使う。
- **サードパーティ Action のバージョン固定**: 重要パイプラインではタグ（`@v4`）ではなく **コミット SHA（`@<40-char-sha> # v4.x.x`）** でピン留めし、タグ差し替え攻撃を防ぐ。
- **Expression Injection 防止**: `${{ github.event.pull_request.title }}` 等のユーザー制御入力を `run:` シェルスクリプトへ直接展開せず、必ず `env:` 経由で渡す。

**原則 2 チェックリスト**:
- [ ] ワークフローに明示的な最小 `permissions` が設定されている
- [ ] クラウド認証に OIDC を採用（やむを得ず静的キーを使う場合はローテーション方針を明記）
- [ ] `run:` 内にユーザー入力の `${{ ... }}` 直接埋め込み（インジェクション）がない

---

## 原則 3: マルチステージ & 非 root コンテナ設計

- **マルチステージビルド**: ビルド依存（コンパイラ、`devDependencies`）を最終イメージに含めない。実行ステージは `distroless` または `slim`/`alpine` の最小ベースイメージを使う（詳細は [github-actions-and-docker.md](references/github-actions-and-docker.md) 参照）。
- **非 root ユーザー実行**: `USER nonroot`（または専用 UID）を指定し、コンテナ侵入時の被害半径を抑える。
- **`.dockerignore` 必須**: `.git`, `node_modules`, `.env*`, テスト出力等を除外し、ビルドコンテキスト肥大化とシークレット混入を防ぐ。

**原則 3 チェックリスト**:
- [ ] マルチステージビルドでビルドツール・開発依存を最終イメージから除外している
- [ ] 最終ステージが非 root ユーザー（`USER`）で実行され、ベースイメージのバージョンが固定されている
- [ ] `.dockerignore` で `.git` や `.env*` が除外されている

---

## 原則 4: 環境分離 & 安全デプロイ（Immutable Artifact）

- **Build Once, Deploy Many**: ステージングで検証した **同一のビルド成果物（イメージダイジェスト `sha256:...`）** をそのまま本番へ昇格させる（本番デプロイ時に再ビルドしない）。
- **段階デプロイ + 自動スモーク + 自動ロールバック**: ヘルスチェック（`/healthz` / `/readyz`）およびデプロイ直後のスモーク検証が失敗したら、自動的に旧リビジョンへ切り戻す（詳細は [release-and-rollback-patterns.md](references/release-and-rollback-patterns.md) 参照）。
- **本番保護**: GitHub Environments の Required Reviewers / Deployment Branches で、`main`（またはリリースタグ）以外から本番へデプロイできないよう制限する。

**原則 4 チェックリスト**:
- [ ] ステージングと本番で同一のイミュータブル成果物（ダイジェスト指定）を昇格している
- [ ] デプロイ後のヘルスチェック・スモーク検証とロールバック手順が定義されている
- [ ] 本番デプロイが保護ブランチ／承認ルールでガードされている

---

## 原則 5: 品質ゲート自動化（Shift-Left）

- PR 必須チェック（Required Status Checks）として **lint / typecheck / unit test / build** に加え、**依存脆弱性スキャン（`npm audit` / Trivy / Dependabot）** と **シークレット漏洩スキャン（gitleaks 等）** を自動実行する。
- **フレーキーテスト隔離**: 失敗率が常態化したテストを放置すると CI 全体が信用されなくなるため、即修正または一時隔離＋Issue 化する。

**原則 5 チェックリスト**:
- [ ] PR マージ前に test / lint / typecheck / build が必須チェックとして強制されている
- [ ] 依存パッケージ脆弱性およびシークレット誤コミットの自動検出が組み込まれている

---

## 原則 6: 再現性 & 環境差異ゼロ

- **lockfile 厳守**: CI では必ず `npm ci` / `pnpm install --frozen-lockfile` / `uv sync --frozen` を使い、ローカルと異なるバージョンが勝手に入るのを防ぐ。
- **ランタイムバージョン固定**: `.nvmrc` / `.node-version` / `.python-version` / `mise.toml` を単一情報源とし、CI とローカルで同一バージョンを参照する。

**原則 6 チェックリスト**:
- [ ] CI で frozen lockfile インストールコマンドを使用している
- [ ] 言語ランタイム・パッケージマネージャのバージョンがファイルで固定されている

---

## Step-by-Step 設計・改善手順

1. **現状棚卸し**: 既存 `.github/workflows/*`・`Dockerfile`・ブランチ保護・シークレット管理・平均 CI 時間を把握する。
2. **PR 品質ゲート整備**: `concurrency`・最小 `permissions`・キャッシュ・並列ジョブ（lint/typecheck/test/build）・frozen lockfile で高速 PR CI を構築する。
3. **コンテナ / 成果物標準化**: マルチステージ非 root Dockerfile + `.dockerignore` + ダイジェスト出力を整える。
4. **安全デプロイ & ロールバック組み込み**: OIDC 認証・環境保護（Staging → Production）・スモークチェック・自動/1 コマンド切り戻しを実装する。
5. **検証**: テスト PR で CI 通過・キャッシュヒット・意図的失敗時のマージブロックを確認する。

---

## Decision Criteria（デプロイ戦略・ツール選定）

| 要件・フェーズ | 推奨構成 |
|:---|:---|
| 初期〜小規模チーム（単一アプリ） | Rolling Update + `/healthz` チェック + 1 コマンド前リビジョン戻し |
| 決済・ミッションクリティカル API | Canary（5% → 25% → 100%）+ エラー率自動ロールバック |
| DB マイグレーションを伴うリリース | Expand & Contract（アプリ新旧共存可能）+ デプロイ前マイグレーションジョブ分離 |
| モノレポ（複数アプリ） | path filter / Turborepo・Nx リモートキャッシュ + `main` マージ時フル検証 |

---

## Examples（実践適用例）

### Example 1: 遅い Node.js PR CI（18 分 → 4 分）の高速化
- 直列だった `install → lint → test → build` を `pnpm install --frozen-lockfile`＋ストアキャッシュ＋3 並列ジョブへ分割し、`concurrency` で古い PR 実行を自動キャンセル。

### Example 2: AWS / GCP 静的キーから OIDC 認証への移行
- 長期有効な `AWS_ACCESS_KEY_ID` を廃止し、`id-token: write` のみジョブ単位で付与して IAM Role を一時 Assume する構成へ刷新。

### Example 3: Node.js API のマルチステージ非 root Dockerfile 最適化
- `node:22-slim` の `builder` ステージでビルドし、`runner` ステージでは本番依存のみコピー＋`USER node`＋`HEALTHCHECK` を付与してイメージサイズを 1.1GB → 180MB に削減。

### Example 4: GitHub Actions の Expression Injection 脆弱性修正
- `run: echo "${{ github.event.pull_request.title }}"` を `env: PR_TITLE: ${{ github.event.pull_request.title }}` + `run: echo "$PR_TITLE"` に修正。

### Example 5: ステージング → 本番のイミュータブル昇格パイプライン
- `main` マージ時に 1 回だけコンテナをビルドし、`image@sha256:...` を Staging へ自動デプロイ＋スモーク成功後、手動承認で同一ダイジェストを Production へ昇格。

### Example 6: 依存脆弱性 + シークレットスキャンの PR ゲート導入
- PR ごとに `gitleaks` と Trivy（`CRITICAL`/`HIGH` で失敗）を並列実行し、本番流出前にマージをブロック。

---

## CI/CD 納品・変更前セルフレビュー（10 項目）

1. `permissions` が最小化されているか
2. ユーザー入力（PR タイトル・ブランチ名等）を `run:` へ直接展開していないか
3. `concurrency` の設定（PR はキャンセル有効、本番デプロイはキャンセル無効）が適切か
4. 依存インストールが `--frozen-lockfile` / `npm ci` になっているか
5. キャッシュと並列化でフィードバックが速いか
6. Dockerfile がマルチステージかつ非 root（`USER`）かつ `.dockerignore` 付きか
7. クラウド認証が OIDC（または最小権限ロール）になっているか
8. ステージングと本番で同一成果物（ダイジェスト）を昇格しているか
9. デプロイ後のヘルスチェック・スモーク検証があるか
10. 失敗時のロールバック手順が 1 コマンド／数分以内で実行可能か

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| CI が毎回 15 分以上かかり PR が詰まる | キャッシュ未設定・全ジョブ直列・重複実行放置 | 依存キャッシュ + 並列ジョブ分割 + `concurrency` 導入 |
| ローカルで通るのに CI だけ落ちる | lockfile 無視の `npm install` やランタイム版ズレ | `npm ci` / `--frozen-lockfile` と `.node-version` 参照に統一 |
| デプロイ失敗時に本番が中途半端な状態で止まる | `concurrency` で本番デプロイをキャンセルした、またはヘルスチェックなし | デプロイジョブは `cancel-in-progress: false` とし、ヘルスチェック失敗時は自動切り戻し |
| Docker イメージが 1GB 超で起動が遅い | 単一ステージで `devDependencies` や `.git` を同梱 | マルチステージビルド + `.dockerignore` + `slim`/`distroless` 採用 |
| GitHub Actions で `Resource not accessible by integration` | `permissions` を絞った結果、PR コメント等の必要権限が不足 | 該当ジョブのみ `pull-requests: write` 等の必要最小権限を追加 |
| ステージングで動いたのに本番で壊れる | 本番デプロイ時に再ビルドして依存や環境変数がズレた | イミュータブル成果物（ダイジェスト）昇格 + 起動時環境変数検証 |
| サードパーティ Action のアップデートで突然ビルド破壊 | `@main` や変動タグを参照している | コミット SHA ピン留め + Dependabot / Renovate で計画更新 |
| `pull_request_target` でフォーク PR からシークレット流出リスク | `pull_request_target` 上でフォーク側コードを checkout・実行 | 通常 PR は `pull_request` を使い、信頼できないコードをシークレット付きで実行しない |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [github-actions-and-docker.md](references/github-actions-and-docker.md) | 最小権限・高速 GitHub Actions テンプレートとマルチステージ非 root Dockerfile 実践集 |
| [release-and-rollback-patterns.md](references/release-and-rollback-patterns.md) | デプロイ戦略比較（Rolling/Blue-Green/Canary）、スモーク検証・ロールバック条件チェックリスト |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [backend-engineering](../backend-engineering/SKILL.md) | 起動時環境変数検証・Expand & Contract マイグレーションとの連携 |
| [security-audit](../security-audit/SKILL.md) | CI/CD サプライチェーン防御・SCA・シークレット監査の深掘り |
| [incident-response](../incident-response/SKILL.md) | デプロイ起因の本番障害発生時の即時ロールバック・切り分け連携 |
| [implementation-flow](../implementation-flow/SKILL.md) | Phase 0a `verify` コマンドと CI 品質ゲートの統一 |
