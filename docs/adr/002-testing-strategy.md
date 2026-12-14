# ADR 002: テスト戦略（ドメイン層 TDD + 型・ビルド検証）

- **日付**: 2026-12-14
- **ステータス**: 承認済み（Accepted）

## コンテキスト

Astro + EmDash（Cloudflare Workers + D1）構成において、過度なモックに頼らず高い回帰耐性と保守性を確保するためのテスト配分を定める。

## 決定

### コードの 4 分類とテスト方針
1. **ドメイン層（純粋ロジック: `src/domain/`）**:
   - 日付フォーマット、新着情報の時系列ソート・件数制限、大会結果の年度別グルーピング、スケジュールの年度フィルタ・整列など。
   - **Vitest による Red → Green → Refactor（TDD）** を必須とする。
2. **コントローラ / データアクセス層（`src/data/` & `src/pages/`）**:
   - EmDash `getEmDashCollection` 等の呼び出し・Astro SSR レンダリング。
   - `astro check`（型チェック）および `astro build`（ビルド検証）に加え、ローカルサーバーでの実疎通（Runtime Smoke Check）で検証する。
3. **取るに足らないコード**:
   - 単純な型定義や静的定数。単体テスト対象外（型チェックで保証）。
4. **過度に複雑なコード**:
   - 外部 CMS / ブラウザ描画の完全エミュレーションは避け、純粋関数を抽出してドメイン層へ寄せる。

### 検証コマンド（`verify` プロファイル）
```bash
pnpm test       # Vitest 単体テスト
pnpm typecheck  # astro check
pnpm build      # astro build (Cloudflare Workers バンドル生成)
```
