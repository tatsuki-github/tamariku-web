# Terraform State・環境分離 & 安全 `plan` 運用ガイド

[cloud-iac](../SKILL.md) の原則 1・2・5 の実践構成リファレンス。

---

## 1. 推奨ディレクトリ構成（環境別 State 分離）

```text
infra/
├── modules/                  # 環境間で共有する薄い再利用モジュール
│   ├── network/
│   ├── database/
│   └── app-service/
└── environments/
    ├── dev/                  # 独立した backend state (dev.tfstate)
    │   ├── backend.tf
    │   ├── main.tf
    │   └── terraform.tfvars
    ├── stg/                  # 独立した backend state (stg.tfstate)
    └── prod/                 # 独立した backend state (prod.tfstate)
```

### Remote Backend & バージョン固定例（AWS S3 例）

```hcl
terraform {
  required_version = "~> 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }

  backend "s3" {
    bucket       = "my-org-tfstate-prod"
    key          = "app/prod/terraform.tfstate"
    region       = "ap-northeast-1"
    encrypt      = true
    use_lockfile = true # S3 ネイティブロック（旧版は dynamodb_table を使用）
  }
}
```

---

## 2. ステートフル資源の破壊保護（`prevent_destroy`）

```hcl
resource "aws_db_instance" "main" {
  identifier              = "${var.env}-app-db"
  deletion_protection     = var.env == "prod"
  backup_retention_period = var.env == "prod" ? 14 : 3
  manage_master_user_password = true # パスワードを State へ平文保存しない

  lifecycle {
    prevent_destroy = true
  }
}
```

---

## 3. `terraform plan` レビュー 5 点チェック

1. **`Plan: X to add, Y to change, Z to destroy`**: `Z > 0` または `-/+`（replace）が含まれる場合は理由を必ず説明できるか。
2. **DB・ストレージ・DNS・ロードバランサの置換**: ダウンタイムやデータ消失に直結するため、ゼロダウンタイム移行手順へ切替える。
3. **IAM / Security Group の変更**: `0.0.0.0/0` や `*` の拡大がないか。
4. **環境取り違え**: 対象 Backend key が意図した環境（`dev` / `stg` / `prod`）か。
5. **静的検査通過**: `terraform fmt -check -recursive`、`terraform validate`、`tflint` / `trivy config` が成功しているか。
