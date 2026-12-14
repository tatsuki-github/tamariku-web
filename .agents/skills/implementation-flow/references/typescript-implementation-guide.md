# TypeScript 実装ガイド（Phase 5 詳細リファレンス）

implementation-flow Phase 5 で適用する TypeScript コーディング規約と型設計パターンの詳細。
Effective TypeScript 83 項目のうち、implementation-flow で特に重要なものを抽出。

---

## 型設計パターン

### タグ付きユニオン（Discriminated Union）

不正な状態を型レベルで排除する最重要パターン。

**❌ Bad — boolean フラグで状態管理**

```typescript
interface ApiState {
  isLoading: boolean;
  error: Error | null;
  data: User[] | null;
}
// isLoading=true かつ data=User[] が表現可能 → 不正状態
```

**✅ Good — タグ付きユニオンで有効な状態のみ表現**

```typescript
type ApiState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: User[] };
```

### ブランド型（Branded Types）

プリミティブ型の意味を区別し、誤った代入を型レベルで防止する。

```typescript
type UserId = string & { readonly __brand: unique symbol };
type OrderId = string & { readonly __brand: unique symbol };

function createUserId(raw: string): UserId {
  // バリデーション
  return raw as UserId;
}

// UserId を OrderId に渡すとコンパイルエラー
function getOrder(orderId: OrderId): Order { ... }
getOrder(createUserId("u-123")); // ← 型エラー ✅
```

### never 型による網羅性チェック

switch 文で全ケースを処理していることをコンパイル時に保証する。

```typescript
function assertNever(x: never): never {
  throw new Error(`Unexpected value: ${x}`);
}

function handleState(state: ApiState): string {
  switch (state.status) {
    case 'idle': return '待機中';
    case 'loading': return '読み込み中';
    case 'error': return `エラー: ${state.error.message}`;
    case 'success': return `${state.data.length} 件`;
    default: return assertNever(state);
    // ↑ 新しい status を追加したのに case を書き忘れるとコンパイルエラー
  }
}
```

---

## コーディング規約

| ルール | 理由 | 代替 |
|:-------|:-----|:-----|
| `any` 禁止 | 型安全性の喪失 | `unknown` + 型ガード |
| `enum` 禁止 | Tree-shaking 不可、型推論が弱い | 文字列リテラルユニオン |
| `as` 型アサーション最小化 | 型安全性をバイパスする | 型ガード関数で絞り込み |
| パブリック API に戻り値型明示 | 意図しない型変更を防止 | 関数シグネチャに `: ReturnType` |
| `interface` vs `type` | `interface` は拡張用、`type` はユニオン用 | 用途で使い分け |
| `readonly` 活用 | 不変性保証 | オブジェクト・配列に `readonly` / `ReadonlyArray` |
| `null` vs `undefined` | API 境界は `null`、内部は `undefined` | 一貫した使い分け |

### enum の代替パターン

```typescript
// ❌ Bad
enum Status { Active = 'active', Inactive = 'inactive' }

// ✅ Good
const STATUS = {
  Active: 'active',
  Inactive: 'inactive',
} as const;
type Status = typeof STATUS[keyof typeof STATUS];
// → type Status = 'active' | 'inactive'
```

---

## 実装順序の詳細（Must-First スライシング + TDD 統合版）

依存関係エラーを最小化し、途中で仕様変更や時間制約に達しても常に完動する状態を維持するため、**Must-First スライシング**で積み上げる。UI 層の状態設計・分割粒度・a11y の詳細は [frontend-engineering](../../frontend-engineering/SKILL.md) を参照。

### Slice 1（ステップ 1-4）: 型・定数 + ドメイン層 TDD サイクル

```
1. types/         — 全ドメイン型、タグ付きユニオン、ブランド型（TDD 対象外）
2. constants/     — マジックナンバー排除、表示ラベル Record<Union, string>（TDD 対象外）
```

型エラー 0 を確認した上で、UI 非依存の純粋ロジック（検索・複合フィルタ・ソート・集計・バリデーション等）ごとに **Red → Green → Refactor** を反復する。

```
3. utils/         — 純粋関数（フィルタ、ソート、型ガード、変換関数）+ *.test.ts
4. services/      — ビジネスロジック、API / DTO 変換 + *.test.ts（Standard Tier 時）
```

| フェーズ | スキル | 作業 |
|:---------|:-------|:-----|
| **Red** | test Step 1-4 | 失敗するテストを書き、テストランナーで失敗を確認 |
| **Green** | effective-typescript | テストを通す最小実装（引数は `readonly` で非破壊保証） |
| **Refactor** | refactor + test | 構造改善。テストは Green を維持 |

**TDD 中断条件**: test Step 1 で「取るに足らない」と判定されたコードには Red を書かない。

### Slice 2 & 3（ステップ 5-10）: 規模適応 UI 層（Must UI 完動 → 発展機能 → 振る舞いテスト）

Scale Tier（Phase 0c）に応じて過剰分割を避ける：
- **Compact Tier（単一画面・〜8 ファイル）**: 最小 State を親（`App.tsx` 等）に置き、派生値は純粋関数で直接算出（`useState + useEffect` 二重管理禁止）。意味のある UI 責務単位（3〜5 コンポーネント）にのみ分割し、機械的な Container/Presentational 二重化や不要な `index.ts` バレルは作らない。
- **Standard Tier（複数画面・非同期 CRUD）**: 以下のレイヤ順で実装し、バレル（`index.ts`）は外部公開 API のみ Re-export する。

```
5. hooks/         — カスタムフック（外部 I/O 防御・非同期状態管理が必要な場合）
6. components/    — Must UI（耐久レイアウト・Empty State・実務 a11y）→ 発展 UI（Modal 等）
7. pages/         — ページコンポーネント（最小 State と派生値の接続・ルーティング）
8. styles/        — Tailwind 環境では不要（ユーティリティ完結）。CSS 環境のみトークン統合
9. index.ts       — Feature モジュール境界がある場合のみ公開 API を Re-export
10. *.test.ts(x)  — hooks / components / API route の振る舞いテスト（実装後）
```

---

## テストランナー規約（Vitest / Jest 等）

Phase 0a で検出したプロジェクトのパッケージ構成・パッケージマネージャ（`npm` / `pnpm` / `yarn` / `bun`）・テストランナーに従う（新規 TS プロジェクトで未選定の場合は `Vitest` を推奨）。

### 実行コマンド例

| 構成パターン | 単発実行の例 | TDD ウォッチ実行の例 |
|:-------------|:-------------|:---------------------|
| 単一パッケージ（root） | `npm test`（または `pnpm test`） | `npx vitest [test-file]` |
| モノレポ（例: `apps/web`, `backend`/`frontend`） | `cd <package> && npm test` | `cd <package> && npx vitest [test-file]` |

### テストファイル命名・配置

| 規約 | 例 |
|:-----|:---|
| コロケーション（推奨・既存慣習優先） | `utils/calculateDiscount.ts` → `utils/calculateDiscount.test.ts` |
| `tests/` 分離構成の場合 | `<package>/tests/unit/[module].test.ts` |
| 拡張子 | `.test.ts` / `.test.tsx` / `.spec.ts`（対象リポジトリの既存規約に従う） |

### TDD サイクル中の確認手順

1. **Red**: テストファイル作成 → 単一ファイル指定でテスト実行し **失敗** を確認
2. **Green**: 本番コード実装 → 同コマンドで **成功** を確認
3. **Refactor**: 構造改善 → 再度 **成功** を確認（振る舞い不変）
4. モジュール完了後: 対象パッケージのテストスイート全体を実行

---

## 検証実行（verify）規約

QE5 / Phase 6（QE6-0）の品質ゲートで、**Phase 0a で特定した検証コマンドをシェル上で実際に実行し、全て成功すること**を必須とする。口頭での「通ったはず」は不可。

### 検証プロファイルの構成要素

Phase 0a で対象パッケージの設定ファイル（`package.json` の `scripts`、`pyproject.toml` 等）を読み取り、以下の 3 軸でコマンドを確定する。

| 検証軸 | 典型コマンド例（TS/JS） | 典型コマンド例（Python 混在時） | 未定義時の扱い |
|:-------|:------------------------|:--------------------------------|:---------------|
| **1. Test** | `npm test` / `pnpm test` | `pytest` | スクリプト未整備なら整備または理由を Phase 0 に記録 |
| **2. Lint** | `npm run lint` / `npx biome check` | `ruff check .` | `N/A（lint スクリプト未定義）` と明記 |
| **3. Build / Typecheck** | `npm run build` / `npx tsc --noEmit` | `mypy .` / `pyright` | `N/A` の場合も TS は `tsc --noEmit` 等で型検証を実施 |

**実行順序**: `test` → `lint` → `build`（軽量な lint を build より先に実行）

**構成別の実行例**:

```bash
# 例 A: 単一パッケージ（Next.js / Vite 等）
npm test && npm run lint && npm run build

# 例 B: モノレポ（backend + frontend の両方変更時）
cd backend && npm test && npm run build
cd frontend && npm test && npm run lint && npm run build
```

### 対象パッケージの判定とスキップルール

Phase 0a で変更予定パッケージを記録し、実行時は **`git diff` の実変更範囲**で最終確定する。

- 変更のないパッケージの `build` / `lint` はスキップ可
- テストファイルのみ変更した場合でも、当該パッケージの `test` は必ず実行する
- Phase 0a の想定外パッケージにも変更が及んだ場合は、そのパッケージも `verify` 対象に追加する

### 実行タイミング（必須）

| タイミング | 実施箇所 | 内容 |
|:---|:---|:---|
| Phase 5 実装直後 | **QE5-0** | 検証実行（初回: 全対象パッケージの test / lint / build） |
| refactor 完了後 | **QE5-4** 完了条件 | 検証実行（退行検証 + 対応環境時は Runtime Smoke Check・R5 直前） |
| 最終統合レビュー前 | **QE6-0** | 最終確認（QE5-4 以降にコード変更があれば再実行必須、変更なしなら証跡照合） |

QE5-1（テスト修正）や QE5-3（`bug-triage-fix`）でコードを修正した場合も、その都度対象パッケージの検証コマンドを再実行する。

### Runtime Smoke Check 規約（UI / API 変更時・対応環境のみ）

単体テスト・ビルド成功だけでは検知できない実画面崩れや疎通不良を防ぐため、Phase 0a で特定した手段を用いて **QE5-4 退行検証時**（および QE6-0 前の再変更時）に軽量な動作確認を行う。

| 変更種別 | 確認内容 | 非対応環境時の扱い |
|:---|:---|:---|
| **UI 変更** | dev サーバー起動＋ブラウザ確認（または Playwright E2E）で、主要画面の表示・主要操作（入力/フィルタ/モーダル等）・レイアウト崩れなし・コンソールエラーなしを確認 | ヘッドレス等でブラウザ利用不可の場合は `N/A（理由）` を記録 |
| **API 変更** | ローカルサーバー起動＋`curl` 等の実リクエストで、正常系・異常系（400/401/404 等）のステータスとレスポンス形式を確認 | 外部依存でローカル起動不可の場合は `N/A（理由）` を記録し、統合テストで代替 |

### 永続ドキュメント（Docs Sync）と verify の関係

- `specs/` / `docs/` の Markdown は原則としてコードの `test` / `build` / `lint` 対象外
- **QE5-5 Docs Sync** は QE5-4 退行検証の後・R5 の直前に実施する（コード確定後）
- doc と実装の整合は **R5** および Phase 6 **A-5** でレビュー担保する
- 詳細は [docs-sync-guide.md](docs-sync-guide.md) を参照

---

## スタイリング実装ルール（Tailwind CSS / CSS 変数の自動適応）

Phase 0a で検出したプロジェクトのスタイル基盤を**単一情報源**として扱う。実データ耐久レイアウト（カード高さ揃え `h-full flex-col` + `mt-auto`、長文 `line-clamp` / `min-w-0`）の詳細は [frontend-engineering](../../frontend-engineering/SKILL.md) を参照。

### パターン A: Tailwind CSS プロジェクト（独自生 CSS ファイルの乱造禁止）

- Tailwind のスペーシング・カラー・ブレークポイント（`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` 等）・状態修飾子（`focus-visible:ring-2` 等）で一貫して組む。
- カスタムトークンが必要な場合のみ既存の Tailwind 設定（`@theme` または `tailwind.config.*`）に集約し、コンポーネントごとの独自 `:root` CSS を二重定義しない。

### パターン B: CSS Modules / Vanilla CSS プロジェクト（デザイントークンの CSS 変数化）

```css
:root {
  /* Phase 4 のデザイン仕様から転写 */
  --color-primary-500: #3b82f6;
  --color-neutral-100: #f3f4f6;
  --color-neutral-900: #111827;
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  --font-size-body: clamp(0.875rem, 0.8rem + 0.25vw, 1rem);
}
```

### フルード設計

```css
.container {
  width: clamp(320px, 90vw, 1200px);
  padding: clamp(var(--spacing-sm), 3vw, var(--spacing-xl));
  font-size: clamp(0.875rem, 0.8rem + 0.25vw, 1rem);
}
```

### アクセシビリティ対応

```css
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-neutral-100: #1f2937;
    --color-neutral-900: #f9fafb;
  }
}
```

---

## コンポーネント実装パターン

### Presentational コンポーネント

```typescript
type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps {
  readonly variant: ButtonVariant;
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

export function Button({ variant, label, onClick, disabled = false }: ButtonProps): JSX.Element {
  return (
    <button
      className={`btn btn--${variant}`}
      onClick={onClick}
      disabled={disabled}
      type="button"
    >
      {label}
    </button>
  );
}
```

### Container コンポーネント

```typescript
export function ProfileFormContainer(): JSX.Element {
  const { state, actions } = useProfileForm();

  switch (state.status) {
    case 'idle':
    case 'editing':
      return <ProfileForm data={state.data} onSubmit={actions.submit} />;
    case 'submitting':
      return <ProfileForm data={state.data} onSubmit={actions.submit} disabled />;
    case 'success':
      return <SuccessMessage message="保存しました" />;
    case 'error':
      return <ProfileForm data={state.data} onSubmit={actions.submit} error={state.error} />;
    default:
      return assertNever(state);
  }
}
```
