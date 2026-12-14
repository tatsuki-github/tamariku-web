# 玉名市陸上競技協会 Web サイト EmDash 移行 実装計画

## 1. 背景と目的

現行の Google Sites（`https://sites.google.com/view/tamariku/ホーム`）で運用されている **玉名市陸上競技協会** の公式情報ポータルを、**EmDash（Astro + Cloudflare Workers + D1 + R2）** 構成へ移行する。

### 選定理由（パターン A）
- 外部 CMS 契約不要でオール Cloudflare 完結（Workers + D1 + R2）。
- 管理画面（`/_emdash/admin`）での更新が即座に本番反映され、下書きプレビューにも対応。
- Astro + TypeScript による高い保守性と高速なエッジ SSR 配信。

## 2. システムアーキテクチャ

```mermaid
flowchart LR
    User["閲覧者 / 協会運営者"] --> CF["Cloudflare Workers (Astro SSR + EmDash)"]
    CF --> D1[("Cloudflare D1 (SQLite): コンテンツ/スキーマ/認証")]
    CF --> R2[("Cloudflare R2: 画像・メディア")]
    CF -.->|"外部リンク"| GForms["既存 Google Forms / Google Drive PDF"]
```

### レイヤ構成（3層分離）
1. **Presentation Layer** (`src/pages/`, `src/layouts/`, `src/components/`): Astro SSR ページ、レスポンシブ左サイドバー/ドロワー、テーマ CSS。
2. **Business Logic Layer** (`src/domain/`): 日付整形・新着ソート・年度別グルーピング等の純粋関数（Vitest による TDD 対象）。
3. **Data Access Layer** (`src/data/`): EmDash Live Collections (`getEmDashCollection`, `getEmDashEntry`) のラッパーとフォールバック・キャッシュヒント処理。

## 3. コンテンツモデル（EmDash Collections）

`seed/seed.json` に以下のコレクション・フィールド・メニューを定義し、管理画面からの直感的な更新を可能にする。

| コレクション | 用途 | 主なフィールド |
| :--- | :--- | :--- |
| `news` | 新着情報・お知らせ | `title`, `published_date`, `category_label`, `link_url`, `content` |
| `events` | 大会申し込み＆お知らせ | `title`, `event_date`, `venue`, `details`, `entry_form_url`, `guideline_pdf_url` |
| `results` | 大会結果アーカイブ | `title`, `year`, `event_date`, `summary`, `pdf_url`, `content` |
| `galleries` | 写真ギャラリー | `title`, `year`, `cover_image`, `notes`, `content` |
| `practices` | 練習会案内 | `title`, `schedule_text`, `venue`, `fee_text`, `deadline`, `individual_form_url`, `group_sheet_url`, `content` |
| `schedules` | 年間スケジュール | `fiscal_year`, `date_label`, `title`, `venue`, `note`, `sort_order` |
| `pages` | 固定ページ（お問い合わせ等） | `title`, `content` |

## 4. ページ構成（全7メニュー＋詳細ページ）

1. **ホーム (`/`)**: 画像カルーセル、ようこそメッセージ、新着情報一覧（最新順）、Instagram 紹介セクション
2. **大会申し込み＆お知らせ (`/events`)**: 選考会要項・競技時間、Google フォーム申込導線、選考基準 PDF リンク
3. **大会結果 (`/results`, `/results/[slug]`)**: 年度別大会結果一覧、PDF/詳細結果ページ
4. **ギャラリー (`/gallery`, `/gallery/[slug]`)**: 写真利用上の注意書き、大会別写真ページ
5. **練習会 (`/practice`)**: 練習会・交流イベント案内、個人用（Google フォーム）/ 団体用（スプレッドシート＋メール送付）申込導線
6. **スケジュール (`/schedule`)**: 年度別年間行事・大会スケジュール一覧
7. **お問い合わせ (`/contact`)**: ご意見箱（Google フォーム）、Instagram DM (`@tama_ri.ku`)、メール (`tamana.rikujou@gmail.com`)

## 5. 検証戦略

- **自動テスト**: `pnpm test` (Vitest 単体テスト), `pnpm typecheck` (`astro check`), `pnpm build` (`astro build`)
- **スモークテスト**: ローカル開発サーバー (`pnpm dev`) での全ページ表示確認、`/ _emdash/admin` 管理画面疎通、モバイル/デスクトップ表示確認。

詳細は [ADR 001](./adr/001-emdash-cloudflare-architecture.md) および [ADR 002](./adr/002-testing-strategy.md) を参照。
