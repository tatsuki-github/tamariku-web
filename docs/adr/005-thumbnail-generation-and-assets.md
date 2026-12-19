# ADR 005: ビルド前サムネイル生成（sharp WebP/JPEG）によるギャラリー高速化

- **日付**: 2026-12-19
- **ステータス**: 承認済み（Accepted）

## コンテキスト

モバイル（390px）でギャラリー詳細（`/gallery/tamana-championship-2023-photos`）を開いた際、サムネイル表示に 1200px 原寸 JPEG（約 250〜300KB/枚）を流用していたため、初期転送量が **約 6.3MB**（21枚）に達していた。

## 決定

- devDependency に `sharp` を追加し、冪等な事前生成スクリプト `scripts/generate-thumbnails.mjs`（`pnpm thumbs`）で `public/media/gallery/*/thumb/` に幅 **480px の WebP + JPEG フォールバック** を生成する。
- 一覧・詳細・ホームのサムネイルは `<picture>` で WebP 優先配信とし、Lightbox 拡大表示・画像保存時のみ原寸 JPEG を使用する。
- 同じスクリプトでブランド SEO アセット（`favicon.svg`, `apple-touch-icon.png`, `og-default.jpg`）も再現可能に生成する。

## 結果

- 227 枚の合計サイズが **31.49 MB → 7.10 MB WebP（-77%）** に削減された。
- ローカル・本番（Cloudflare Workers）双方で追加課金・環境差なく同一の高速配信が実現された。
