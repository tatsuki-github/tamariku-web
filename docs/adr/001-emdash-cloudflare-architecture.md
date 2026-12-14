# ADR 001: EmDash（Astro + Cloudflare Workers + D1 + R2）アーキテクチャの採用

- **日付**: 2026-12-14
- **ステータス**: 承認済み（Accepted）

## コンテキスト

玉名市陸上競技協会の公式 Web サイト（現行 Google Sites）を、保守性・表示速度・運用コストに優れたモダンな構成へ移行する必要がある。協会運営者による非エンジニア向け更新（新着情報、大会結果、写真、スケジュール）と、開発者による継続的な保守の両立が求められる。

## 決定

**EmDash（Astro + Cloudflare Workers + D1 + R2）** を採用する。

- **実行基盤**: Cloudflare Workers (`@astrojs/cloudflare` + `output: "server"`)
- **データベース**: Cloudflare D1 (`@emdash-cms/cloudflare` `d1()`)
- **メディアストレージ**: Cloudflare R2 (`@emdash-cms/cloudflare` `r2()`)
- **管理画面 / 認証**: EmDash Admin (`/_emdash/admin`) + Passkey (WebAuthn)

## 比較した選択肢とトレードオフ

| 選択肢 | メリット | デメリット / 不採用理由 |
| :--- | :--- | :--- |
| **EmDash (Workers + D1 + R2)** | 外部 CMS 契約不要、オール Cloudflare 完結、即時反映・プレビュー、無料枠が広い | 新規フレームワークのため開発者の継続関与が必要（本案件では前提条件に合致） |
| **MicroCMS + Cloudflare Pages** | SaaS CMS で管理が容易 | 外部 SaaS のプラン制限・API コール上限・ビルドトリガー待ちが発生 |
| **Google Sites 継続** | 運用コストゼロ | モバイル表示や表現力の制約、構造化データ管理（年度別結果・スケジュール等）が困難 |

## 結果

- `wrangler.jsonc` に `DB` (D1) と `MEDIA` (R2) バインディングを定義し、本番・ローカル双方で統一された開発体験を得る。
- 既存の Google フォーム（大会申込・練習会申込・ご意見箱）や Google Drive PDF は外部リンクとして維持し、初期移行リスクを抑える。
