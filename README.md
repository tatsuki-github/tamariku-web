# 玉名市陸上競技協会公式サイト（tamariku-web）

**Astro + EmDash + Cloudflare Workers（D1 / R2）** で再構築した、玉名市陸上競技協会公式サイトのリポジトリです。  
既存の静的サイトから CMS 管理・エッジ配信構成へ移行し、ドメイン層の TDD・時間認識 UI・ビルド前サムネイル最適化・アクセシビリティ対応を設計・実装しています。

## 主な特徴

- **Astro + EmDash + Cloudflare エッジ構成**: Workers / D1 / R2 を組み合わせた軽量・高速な配信と CMS 編集フロー。
- **時間認識 UI**: 開催前／開催中／終了後などの状態バッジ、カレンダー（`.ics`）書き出し、共有・マップ導線を備えたイベント案内。
- **画像・SEO 最適化**: `sharp` によるビルド前サムネイル生成（WebP/JPEG）、`sitemap.xml` / `robots.txt` / 構造化メタデータ生成。
- **Vanilla CSS デザイントークン & 最小 JS**: 公開ページの不要なクライアント JS を抑えたレスポンシブ設計。

## 設計判断記録（ADR）

| ADR | 内容 |
| --- | --- |
| [ADR 001](docs/adr/001-emdash-cloudflare-architecture.md) | EmDash（Astro + Cloudflare Workers + D1 + R2）アーキテクチャの採用 |
| [ADR 002](docs/adr/002-testing-strategy.md) | テスト戦略（ドメイン層 TDD + 型・ビルド検証） |
| [ADR 003](docs/adr/003-design-system-and-navigation-redesign.md) | トップナビゲーション + Vanilla CSS デザイントークン + ゼロ React 強化 UI 方針 |
| [ADR 004](docs/adr/004-time-aware-status-and-dates.md) | 時間認識 UI（自由文日付解析＋任意 ISO 日付フィールド併用） |
| [ADR 005](docs/adr/005-thumbnail-generation-and-assets.md) | ビルド前サムネイル生成（sharp WebP/JPEG）によるギャラリー高速化 |

## 技術スタック

- **Framework / CMS**: Astro, EmDash, React（管理画面統合）
- **Infrastructure**: Cloudflare Workers, D1, R2
- **Assets / Testing**: sharp, Vitest, TypeScript (`astro check`)

## ローカル開発・検証

```sh
pnpm install
pnpm dev          # ローカル開発サーバー
pnpm typecheck    # 型検査
pnpm test         # Vitest 単体テスト
pnpm thumbs       # サムネイル生成
pnpm build        # 本番ビルド
```

## ディレクトリ構成

- `src/domain/`: 日付解析・開催状態判定・SEO・結果/日程フォーマット等の純粋ロジック
- `src/components/` / `src/pages/`: 公開ページと UI コンポーネント
- `scripts/`: データ移行・シード生成・サムネイル生成スクリプト
- `docs/adr/`: アーキテクチャ・UI・テスト戦略の ADR 5 本
