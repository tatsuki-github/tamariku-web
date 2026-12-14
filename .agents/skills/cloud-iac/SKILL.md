---
name: cloud-iac
description: >
  AWS / GCP / Azure 上の Web アプリ・API クラウド基盤と Terraform IaC を安全かつ再現可能に設計・レビューするスキル。
  Remote State・ロックによる Drift 防止、環境分離（dev/stg/prod）と薄いモジュール設計、
  Private Subnet 優先のネットワーク最小露出、最小権限 IAM と Secret Manager 連携、
  terraform plan の破壊的変更ガード（prevent_destroy）、タグ標準化と FinOps コスト上限アラートを一貫支援する。
  Use when user says「Terraformを書いて」「クラウドインフラを設計して」「VPCやサブネットを設計して」
  「IAM権限を最小化して」「Terraformのstate管理を設計して」「terraform planをレビューして」
  「AWS・GCP・Azureのアプリ基盤をIaC化して」「クラウドコストの上限・予算アラートを設計して」「cloud-iac で設計して」。
  Do NOT use for: Databricks 専用のクラウドインフラ設計（→ databricks-cloud-arch）、
  GitHub Actions や Dockerfile 構築そのもの（→ ci-cd-devops）、
  アプリケーションコード・API 実装（→ backend-engineering / implementation-flow）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: operations
  pattern: "domain-specific"
  based-on: "AWS/GCP/Azure Well-Architected Framework + Terraform Best Practices + FinOps Foundation"
---

# Skill: Cloud & IaC（汎用クラウド基盤設計・Terraform・最小権限・FinOps）

> **コンソール手作業で本番を作るな — 宣言的 IaC・最小露出ネットワーク・破壊変更ガードで、誰でも安全に再現できる基盤を組め**

## Instructions

### ワークフロー内の位置

本スキルは [databricks-cloud-arch](../databricks-cloud-arch/SKILL.md)（Databricks 特化）や [ci-cd-devops](../ci-cd-devops/SKILL.md)（パイプライン・コンテナ）と明確に役割を分け、**Web アプリ・API 向けの汎用クラウドインフラ（VPC / コンピュート / マネージド DB / IAM / シークレット / FinOps）と Terraform 運用** を担う。

```text
システム要件 & 非機能要件（software-architecture / backend-engineering）
  ↓
[cloud-iac]
  ├─ 原則 1: Remote State & ロック管理（手動変更・Drift 禁止）
  ├─ 原則 2: 環境分離 & 薄いモジュール設計（dev/stg/prod の再現性維持）
  ├─ 原則 3: ネットワーク最小露出（Private Subnet・SG 最小化・DB 非公開）
  ├─ 原則 4: 最小権限 IAM & シークレット分離（* 権限禁止・Secret Manager）
  ├─ 原則 5: 破壊的変更ガード（plan の destroy/replace 精査・prevent_destroy）
  └─ 原則 6: FinOps コスト可視化 & 上限保護（必須タグ・予算アラート・上限設定）
  ↓
安全・監査可能・再現可能なクラウド基盤（ci-cd-devops / security-audit と連携）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | インフラ要件 & 対象クラウド | クラウド（AWS / GCP / Azure）、ワークロード（Web/API/DB/Worker）、可用性・セキュリティ・予算制約 |
| **出力** | IaC 設計 & レビュー結果 | 環境別ディレクトリ構成、ネットワーク/IAM 設計、Terraform コード/モジュール、plan 安全性チェック、FinOps 設計 |

---

## 原則 1: Remote State & ロック管理（Drift 防止）

- **ローカル `terraform.tfstate` を Git に絶対にコミットしない**（シークレット平文が含まれるリスクと状態競合の原因になる）。
- State は **暗号化 + バージョニング有効 + ロック機能付き Remote Backend**（AWS S3 + native lock/DynamoDB、GCS、Azure Storage）で管理し、環境（`dev` / `stg` / `prod`）ごとに State ファイルを分離して Blast Radius を限定する（詳細は [terraform-state-and-modules.md](references/terraform-state-and-modules.md) 参照）。
- 本番環境へのコンソール手動変更（ClickOps）を禁止し、緊急変更した場合は速やかに IaC 側へ逆反映して Drift を解消する。

**原則 1 チェックリスト**:
- [ ] Remote Backend が暗号化・バージョニング・排他ロック付きで環境別に分離されている
- [ ] `.tfstate` や `.tfvars`（秘密値含む）が `.gitignore` で除外されている

---

## 原則 2: 環境分離 & 薄いモジュール設計

- **Workspace 乱用よりディレクトリ分離を基本とする**: `environments/{dev,stg,prod}/` で明示的に状態と変数を分離し、`modules/` に共通部品を置くことで、`prod` への誤適用リスクを構造的に下げる。
- **過剰な抽象化を避ける**: 1 回しか使わない設定まで汎用モジュール化せず、再利用単位（`network`, `app-service`, `database` 等）に保ち、Provider・Terraform バージョンは `required_version` / `.terraform.lock.hcl` で固定する。

**原則 2 チェックリスト**:
- [ ] `dev` / `stg` / `prod` で State と設定が安全に分離されている
- [ ] Terraform 本体・Provider・モジュールのバージョンがピン留めされている

---

## 原則 3: ネットワーク最小露出（Zero-Trust Perimeter）

- **DB・キャッシュ・内部ワーカーにパブリック IP を付けない**。インターネットへ公開するのはロードバランサ（ALB / Cloud Load Balancing / Front Door）または WAF / CDN 層のみに限定する（詳細は [network-iam-and-finops.md](references/network-iam-and-finops.md) 参照）。
- **Security Group / Firewall は最小ポート・最小送信元**: `0.0.0.0/0` の SSH（22）・DB ポート（5432/3306）公開を禁止する。運用接続は SSM Session Manager / IAP / Bastion + 短命認証を使う。

**原則 3 チェックリスト**:
- [ ] DB・キャッシュ・アプリ本体がプライベートネットワークに配置されている
- [ ] `0.0.0.0/0` への管理ポート・DB ポート開放がない

---

## 原則 4: 最小権限 IAM & シークレット分離

- **Wildcard（`Action: "*"`, `Resource: "*"`）禁止**: アプリ実行ロール・CI デプロイロールは、実際にアクセスする特定リソース ARN と必要最小限のアクションのみを許可する。
- **シークレットを Terraform 変数や環境変数平文に直書きしない**: DB パスワードや外部 API キーは Secret Manager / Key Vault のリソース参照のみ IaC で定義し、実行時コンテナが IAM 経由で読み取る。

**原則 4 チェックリスト**:
- [ ] アプリ・CI ロールに過剰な `*` 権限（Admin 権限）が付与されていない
- [ ] 秘密値の実体が IaC コードや State に平文ハードコードされていない

---

## 原則 5: 破壊的変更ガード（Safe `plan` & `apply`）

- **`apply` 前に `terraform plan` の差分、特に `-/+`（replace）と `-`（destroy）を全件精査する**。DB やストレージバケットには `lifecycle { prevent_destroy = true }` を付け、意図しないデータ消失を防ぐ。
- **本番適用は PR で `plan` 出力レビュー → `main` マージ後に CI（OIDC）から `apply`** とし、開発者の手元端末からの直接本番 `apply` を原則禁止する（[ci-cd-devops](../ci-cd-devops/SKILL.md) 連携）。

**原則 5 チェックリスト**:
- [ ] ステートフル資源（DB / ストレージ / KMS 鍵）に削除保護（`prevent_destroy` / deletion protection）がある
- [ ] `plan` 差分で意図しない `replace` / `destroy` がないことを確認する運用になっている

---

## 原則 6: FinOps コスト可視化 & 上限保護

- **必須タグ標準化（`default_tags` / `labels`）**: 全リソースに `env`, `service`, `owner`, `managed_by=terraform` を自動付与し、コスト内訳を追跡可能にする。
- **暴走防止の上限設定**: オートスケールに必ず `max_instances` / `max_capacity` を設定し、予算アラート（50% / 80% / 100%）とログ保持期間（例: 30〜90 日）を初期構築時に組み込む。

**原則 6 チェックリスト**:
- [ ] 全リソースへ環境・サービス・管理元タグが自動付与されている
- [ ] オートスケール上限・ログ保持期間・月次予算アラートが設定されている

---

## Step-by-Step 設計・構築手順

1. **要件 & 境界整理**: クラウド・リージョン・可用性（単一 AZ vs Multi-AZ）・予算上限・コンプライアンス要件を確定。
2. **State & ディレクトリ骨格**: 環境別ディレクトリ + Remote Backend + バージョン固定を作成。
3. **ネットワーク & IAM 基盤**: VPC / Private Subnet / NAT・Endpoint / 最小権限ロール / Secret Manager を構築。
4. **ワークロード & データ層**: マネージドコンピュート（Cloud Run / ECS / App Service）と保護付き DB（`prevent_destroy`・自動バックアップ）を定義。
5. **FinOps & CI 連携**: タグ・予算アラート・PR 自動 `terraform plan` + 静的解析（`tflint` / `trivy config`）を組み込む。

---

## Decision Criteria（インフラ選定の判断基準）

| 要件・規模 | 推奨構成 |
|:---|:---|
| 小〜中規模 Web/API（運用負荷最小） | マネージドコンテナ（Cloud Run / ECS Fargate / Container Apps）+ マネージド RDB |
| 高トラフィック・Multi-AZ 可用性必須 | Multi-AZ DB + Auto Scaling（上下限設定）+ CDN/WAF + リージョン冗長設計 |
| ステートフル資源の Terraform 管理 | ネットワーク/DB 基盤とアプリデプロイの State を分離（Blast Radius 縮小） |
| 既存手動リソースの IaC 取り込み | `import` ブロックで無停止取り込み → `plan` 差分ゼロを確認してから変更開始 |

---

## Examples（実践適用例）

### Example 1: AWS Web API（ALB + ECS Fargate + RDS PostgreSQL）の最小露出設計
- Public Subnet に ALB のみ配置、ECS と RDS は Private Subnet へ分離し、RDS SG は ECS タスク SG からの 5432 のみ許可 + `deletion_protection = true`。

### Example 2: `terraform plan` での意図しない RDS 再作成（`-/+`）防止
- サブネットグループ変更で RDS が `forces replacement` になる差分を PR 自動 `plan` で検知し、無停止スナップショット移行手順へ切り替え。

### Example 3: 最小権限 IAM と Secret Manager 参照への刷新
- `AdministratorAccess` だったアプリロールを「対象 S3 バケット prefix のみ `GetObject/PutObject` + 指定 Secret ARN のみ `GetSecretValue`」へ縮小。

### Example 4: 手動作成済み本番クラウド資源の無停止 IaC 化
- Terraform 1.5+ の `import` ブロックを使って既存 VPC/RDS を State へ取り込み、`No changes` を確認後にタグとバックアップ設定を安全に追加。

### Example 5: FinOps コスト暴走の事前防御
- Cloud Run / ECS の `max_instances` 上限設定、CloudWatch/Cloud Logging の 30 日保持ポリシー、NAT Gateway 通信を削減する VPC Endpoint（S3/ECR）を導入。

### Example 6: 環境別ディレクトリ + OIDC CI による `plan` / `apply` 自動化
- PR で `terraform fmt -check` + `validate` + `plan` を自動コメントし、`main` マージ後のみ `production` 環境承認付きで OIDC `apply` を実行。

---

## Cloud & IaC 変更前セルフレビュー（10 項目）

1. Remote State が暗号化・ロック付きで環境別に分離されているか
2. Terraform / Provider バージョンが固定され `.terraform.lock.hcl` が管理されているか
3. DB・内部サービスにパブリック IP や `0.0.0.0/0` 管理ポート開放がないか
4. IAM ポリシーに不要な `*` 権限がないか
5. シークレット実体がコードや State に平文で入っていないか
6. DB・ストレージに `prevent_destroy` と自動バックアップが設定されているか
7. `terraform plan` で意図しない `destroy` / `replace` がないか確認したか
8. `env` / `service` / `managed_by` タグが全リソースに付与されているか
9. オートスケール上限・ログ保持期間・予算アラートが設定されているか
10. 本番 `apply` が OIDC + 承認付き CI 経由になっているか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| `terraform plan` で身に覚えのない大量差分が出る | 誰かがクラウドコンソールから手動変更（Drift）した | 変更意図を確認し、IaC 側へ反映または元へ戻して Drift を解消する |
| `Error acquiring the state lock` で CI が止まる | 前回 `apply` が異常終了しロックが残存、または同時実行 | 実行中ジョブがないことを確認後、`force-unlock` と CI `concurrency` を設定 |
| ちょっとした属性変更で DB が `forces replacement` になる | Immutable 属性（AZ・エンジン・サブネット等）を変更した | `prevent_destroy` で保護し、スナップショット/レプリカ切替の別手順で移行 |
| クラウド請求が想定の 3 倍に跳ね上がった | NAT Gateway 経由の大量通信、ログ無期限保存、スケール上限なし | VPC Endpoint 導入、ログ保持日数制限、`max_instances`・予算アラート設定 |
| Terraform 実行後に State ファイルに DB パスワードが残った | IaC で生成した秘密値をそのままリソース属性へ渡している | クラウド側のマネージドシークレット自動管理機能（例: RDS manage_master_user_password）を使う |
| 1 回の `plan` が 10 分以上かかり変更が怖い | 全サービスとネットワーク・DB を 1 つの巨大 State に詰め込んでいる | 変更頻度と Blast Radius 単位（`network` / `data` / `app`）に State を分割する |
| 開発環境と本番環境で設定が乖離して本番だけ落ちる | コピペ運用でモジュール化や変数検証がされていない | 共通モジュール化し、`variable` の `validation` ブロックで制約を強制 |
| IAM 変更でアプリが突然 `AccessDenied` になった | 必要アクションの見落としやリソース ARN 末尾の `/*` 抜け | ステージングで実疎通・CloudTrail/Audit Log を確認してから本番適用する |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [terraform-state-and-modules.md](references/terraform-state-and-modules.md) | Remote Backend・環境分離構成・`terraform plan` 破壊変更チェック・`import` 手順 |
| [network-iam-and-finops.md](references/network-iam-and-finops.md) | Private Subnet 最小露出構成・最小権限 IAM パターン・必須タグ＆FinOps ガードレール |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [ci-cd-devops](../ci-cd-devops/SKILL.md) | OIDC 認証による `terraform plan` / `apply` パイプライン自動化 |
| [security-audit](../security-audit/SKILL.md) | クラウド公開面・IAM・シークレット設定のセキュリティ監査 |
| [databricks-cloud-arch](../databricks-cloud-arch/SKILL.md) | Databricks 専用クラウド基盤（VPC/PrivateLink/UC）が必要な場合の専用スキル |
| [incident-response](../incident-response/SKILL.md) | インフラ変更起因の障害発生時のロールバック・切り分け連携 |
