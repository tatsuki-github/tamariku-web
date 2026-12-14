# ネットワーク最小露出・最小権限 IAM & FinOps ガイド

[cloud-iac](../SKILL.md) の原則 3・4・6 の実践チェックリスト。

---

## 1. ネットワーク 3 層分離（最小露出）

```text
Internet
  ↓ HTTPS (443) のみ
[Public Subnet]  Load Balancer / WAF / NAT Gateway
  ↓ 内部ポートのみ（SG 参照）
[Private App]    ECS Fargate / Cloud Run / App Service（Public IP なし）
  ↓ DB ポートのみ（SG 参照）
[Private Data]   RDS / Cloud SQL / Redis（Public IP なし・外部直接到達不可）
```

- **VPC Endpoint / Private Service Connect の活用**: S3・コンテナレジストリ・Secret Manager への通信をプライベート経由にすることで、セキュリティ向上と同時に NAT Gateway の高額なデータ転送料金を大幅削減できる。

---

## 2. 最小権限 IAM の基本ルール

- **Bad**: `"Action": "s3:*"`, `"Resource": "*"`
- **Good**: 対象バケット・特定プレフィックスに限定し、必要な操作のみ許可する。

```hcl
data "aws_iam_policy_document" "app_uploads" {
  statement {
    sid       = "AllowUploadPrefixOnly"
    actions   = ["s3:GetObject", "s3:PutObject"]
    resources = ["${aws_s3_bucket.uploads.arn}/tenants/*"]
  }
}
```

---

## 3. FinOps コスト防御チェックリスト

| 対策 | 設定例 | 防げる事故 |
|:---|:---|:---|
| **必須タグ標準化** | `default_tags { tags = { env = var.env, service = var.service, managed_by = "terraform" } }` | 請求書でどの機能が高いか追えない |
| **オートスケール上限** | `max_capacity = 10` / `max_instance_count = 20` | DDoS や無限リトライによる青天井課金 |
| **ログ保持期間制限** | `retention_in_days = 30`（長期保管は安価なオブジェクトストレージへ） | ログストレージ料金の指数的肥大化 |
| **月次予算アラート** | 予算の `50%` / `80%` / `100%`（予測含む）で通知 | 月末の請求確定まで異常に気づかない |
| **開発環境の稼働最適化** | 非本番 DB/コンピュートの最小インスタンス・夜間停止検討 | 使っていない `dev` 環境の固定費浪費 |
