---
name: frontend-engineering
description: >
  宣言的 UI（React / Next.js を標準リファレンスとし Vue / Svelte 等にも適用可能）における
  フロントエンド実装アーキテクチャ・状態設計・コンポーネント分割粒度・
  スタイル基盤適応（Tailwind CSS / CSS Modules / CSS 変数）・実データ耐久レイアウト・
  実務アクセシビリティ（ARIA / キーボード操作 / イベント衛生）を体系的に支援する。
  派生状態の useState + useEffect 二重管理の排除、規模に応じた過剰分割の回避、
  カード高さ不揃いや長文崩れの防止、ネスト対話要素・イベント伝播衝突の防止、
  4 状態（Default / Empty / Loading / Error）と外部ストレージ境界の防御を一貫して適用する。
  Use when user says「Reactコンポーネントを設計して」「フロントエンドを実装して」
  「状態管理を見直して」「useEffectを減らしたい」「Tailwindでレイアウトを組んで」
  「崩れないカードグリッドを作って」「検索・絞り込みUIを作って」「モーダルを実装して」
  「アクセシビリティ対応して」「UIのコンポーネント分割を整理して」「フロントのコードをレビューして」。
  Do NOT use for: 配色・タイポグラフィ・視覚的階層の理論設計のみ（→ ui-design / front-design）、
  純粋な TypeScript 型パズル・言語仕様のみ（→ effective-typescript）、
  UX 心理学の法則分析のみ（→ ux-psychology）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: development
  pattern: "domain-specific"
  based-on: "React 公式設計原則 (Thinking in React / You Might Not Need an Effect) + WAI-ARIA Authoring Practices + Defensive CSS"
---

# Skill: Frontend Engineering（宣言的 UI の状態設計・耐久レイアウト・実務 a11y）

> **最小の状態からすべてを導出し、どんな実データや操作でも崩れない UI を組め**

## Instructions

### ワークフロー内の位置

本スキルは [ux-psychology](../ux-psychology/SKILL.md) / [ui-design](../ui-design/SKILL.md)（心理・視覚理論）と [effective-typescript](../effective-typescript/SKILL.md)（言語の型安全性）の間をつなぐ **「宣言的 UI 実装エンジニアリング層」** を担う。

```text
UX / 視覚仕様（ux-psychology / ui-design）
  ↓
[frontend-engineering]
  ├─ 原則 1: 状態の最小化と単一情報源（派生値の useEffect 二重管理禁止）
  ├─ 原則 2: 規模適応型コンポーネント分割（Compact / Standard / Large）
  ├─ 原則 3: スタイル基盤適応（Tailwind / CSS 変数）と実データ耐久レイアウト
  ├─ 原則 4: 実務アクセシビリティ（HTML 属性 / ARIA / キーボード）とイベント衛生
  ├─ 原則 5: UI 全状態の網羅（Empty / Loading / Error）と外部 I/O 境界防御
  └─ 原則 6: 非同期通信の競合防御・フォーム状態遷移・パフォーマンス規律
  ↓
型安全で崩れず保守しやすいフロントエンド実装（effective-typescript + test と連携）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 画面・機能要件 | 実装または改善したい UI 仕様、データ型、インタラクション要件 |
| **入力** | 既存フロントエンド環境 | フレームワーク（React / Next.js 等）、CSS 基盤（Tailwind / CSS Modules / UI ライブラリ） |
| **出力** | 状態・コンポーネント設計 | 最小 State 定義、派生ロジック純粋関数、規模に見合ったコンポーネント境界 |
| **出力** | 耐久 UI 実装コード | 長文・0 件・キーボード操作・外部ストレージ異常に耐える宣言的 UI コード |

---

## 原則 1: State Minimalism & Single Source of Truth（状態の最小化と派生値原則）

### 1a. データの 3 分類（State にすべきもの・してはいけないもの）

画面で扱うすべてのデータを以下の 3 つに分類し、**② Minimal UI State と更新対象の ① のみを `useState`（またはストア）に保持**する。

| 分類 | 例 | 保持方法 |
|:---|:---|:---|
| **① Domain / Server Data** | API 取得リスト、マスタ配列、サーバーキャッシュ | TanStack Query / SWR / Props / トップレベル State |
| **② Minimal UI State** | 検索入力文字列 `query`、選択タブ `activeCategory`、お気に入り ID 集合 `favoriteIds`、選択中アイテム ID `selectedId` | `useState` / `useReducer` / URL Search Params |
| **③ Derived Values（派生値）** | 絞り込み後の配列、ソート済み配列、該当件数、お気に入り件数、`isEmpty` フラグ、選択中アイテム本体 | **レンダー中に純粋関数で毎回計算**（State に入れない） |

### 1b. 鉄則：派生状態を `useState + useEffect` で同期しない

既存の state や props から計算できる値を別 state に持ち、`useEffect` で更新するパターンは **状態の不整合バグ・不要な二重レンダリング・コード肥大化** の最大原因であるため禁止する。

```tsx
// ❌ Bad: 絞り込み結果を state + useEffect で二重管理している
const [items] = useState< readonly Item[] >(initialItems);
const [query, setQuery] = useState('');
const [category, setCategory] = useState<Category>('all');
const [filteredItems, setFilteredItems] = useState< readonly Item[] >(initialItems);

useEffect(() => {
  setFilteredItems(filterItems(items, { query, category }));
}, [items, query, category]);

// ✅ Good: 最小入力のみを state に持ち、絞り込み結果や件数はレンダー中に導出する
const [query, setQuery] = useState('');
const [category, setCategory] = useState<Category>('all');

const filteredItems = filterItems(items, { query, category });
const totalCount = filteredItems.length;
```

- **`useMemo` の判断基準**: 数百件程度の配列フィルタや文字列結合では `useMemo` すら不要（純粋関数呼び出しのみで十分高速）。数千件以上の重い集計や参照同一性が子コンポーネントの最適化に不可欠な箇所にのみ `useMemo` を使う。
- **ID による参照保持**: 「詳細モーダルで表示中のアイテム」や「お気に入り一覧」はオブジェクトのコピーではなく **`selectedItemId: string | null`** や **`favoriteIds: ReadonlySet<string>`（または `readonly string[]`）** を保持し、元配列から導出する（元データ更新時の陳腐化を防ぐ）。

### 1c. State Ownership（状態の置き場所）マトリクス

| 要件・性質 | 推奨される置き場所 | 判断根拠 |
|:---|:---|:---|
| 単一コンポーネント内でのみ完結する開閉・入力途中の値 | **Local State（Colocation）** | 親や兄弟の不要な再レンダリングを防ぐ |
| 兄弟コンポーネント間で連動する値（例: ヘッダーの件数バッジと一覧のトグル） | **最小共通親への State Lift-up** | 単一情報源（SSOT）を維持しつつシンプルに連動できる |
| リロード・URL 共有・ブラウザバックで復元したい検索条件やタブ状態 | **URL Search Params** | ブックマーク性と履歴遷移を自然に満たせる |
| 端末単位で保持したいユーザー設定・お気に入り・下書き | **Web Storage（防御的ラッパー経由）** | サーバー不要で永続化可能（原則 5b の境界防御必須） |
| 非同期 API の取得・キャッシュ・再検証・楽観的更新 | **Server Cache（TanStack Query / SWR 等）** | ローディング・競合・キャッシュ無効化の自作バグを防ぐ |

**チェックリスト（原則 1）**:
- [ ] 各 `useState` が「他のどの state / props からも計算できない最小データか」を確認した
- [ ] 派生値（フィルタ結果・ソート結果・件数・空フラグ等）の同期に `useEffect` を使っていない
- [ ] 選択状態・お気に入り状態はオブジェクト複製ではなく ID（`string` 等）で保持している

---

## 原則 2: Scale-Adaptive Component Granularity（規模適応型コンポーネント分割）

案件の規模を無視して一律に多層ディレクトリや Container/Presentational 分離を適用すると、小規模案件では可読性を損ね（Over-engineering）、大規模案件では逆に責務が混ざる。以下の **3 ティア基準** で分割粒度を決定する。

### 2a. 規模別アーキテクチャ・分割基準

| 規模ティア | 目安 | 推奨ファイル・コンポーネント構成 | 避けるべきアンチパターン |
|:---|:---|:---|:---|
| **Compact**（単一画面・小規模機能・実技課題） | 1 画面、3〜8 ファイル | `types.ts` + データ/定数 + **純粋ドメイン関数（`utils/filter.ts` 等）** + 意味のある UI 部品（3〜5 個: Header / FilterBar / Card / EmptyState / Modal 等） | 1:1 の機械的 Container/Presentational 二重化、多段バレル `index.ts`、1 ファイル 500 行の God Component |
| **Standard**（複数画面・API 連携機能） | 8〜20 ファイル | 上記 + カスタムフック（`hooks/useXxx.ts` で状態・副作用分離）+ API Service / DTO 変換層 | UI コンポーネント内での直接 `fetch` と複雑なデータ変換の混在 |
| **Large**（複雑ドメイン・複数チーム） | Feature モジュール群 | `features/<name>/` 単位の 3 層構成（UI / Domain / Data Access）+ 公開 API のみを再エクスポートする `index.ts` | フィーチャー内部実装への外部からの直接 import、循環依存 |

### 2b. コンポーネント分割の 4 シグナル

以下のいずれかに該当した時点で子コンポーネントまたは純粋関数へ切り出す（行数だけでなく**責務の境界**で切る）：

1. **反復単位**: `map()` で描画されるリスト項目（例: `CaseStudyCard`）。
2. **独立した操作領域**: 検索窓＋カテゴリタブ＋ソート等のフィルター領域（例: `FilterBar`）、またはモーダル・ドロワー（例: `DetailModal`）。
3. **明確な状態分岐ビュー**: データ 0 件時の `EmptyState`、エラー時の `ErrorBanner`。
4. **UI 非依存の計算ロジック**: 検索・複合フィルタ・ソート・日付整形などは React から切り離した **純粋関数（`filterItems(items, criteria)`）** にする（単体テストが即座に書け、コンポーネントの見通しが劇的に良くなる）。

### 2c. Props 設計の規律

- データとイベントコールバックを明確に命名する（値: `selectedCategory`, コールバック: `onSelectCategory` / `onToggleFavorite`）。
- 配列やオブジェクトの Props には `readonly` を付与して意図しない破壊的変更（`Array.prototype.sort` の直接呼び出し等 — 必ず `[...items].sort(...)` または `toSorted` を使う）を型レベルで防ぐ。

**チェックリスト（原則 2）**:
- [ ] 検索・絞り込み・ソート・集計ロジックが React コンポーネント外の純粋関数に切り出されている
- [ ] 元の配列を破壊するメソッド（`sort`, `splice`, `reverse`）を直接呼ばずイミュータブルに処理している
- [ ] 案件規模に対して過剰なラッパー層や無意味な 10 行コンポーネント乱造をしていない

---

## 原則 3: Styling Adaptation & Content-Resilient Layout（スタイル基盤適応と耐久レイアウト）

### 3a. プロジェクトのスタイル基盤への自動適応（単一情報源）

実装前にプロジェクトの設定を検出し、**既存のスタイル方式を唯一の正本（Single Source of Truth）** として扱う。

| 検出した環境 | 実装ルール | 禁止事項 |
|:---|:---|:---|
| **Tailwind CSS**（`tailwindcss` 依存 / `@import "tailwindcss"` / `tailwind.config.*`） | Tailwind のスペーシング・カラー・ブレークポイント・状態修飾子（`hover:`, `focus-visible:`）で完結させる | Tailwind プロジェクト内に不要な独自 `.css` や `:root` 色変数を二重作成すること |
| **既存 UI ライブラリ / デザインシステム**（shadcn/ui, Radix, MUI 等） | 既存プリミティブ（`Button`, `Dialog`, `Badge` 等）とトークンを最優先で再利用する | 既存プリミティブがあるのに素の DOM と独自スタイルで車輪の再発明をすること |
| **CSS Modules / Vanilla CSS** | `:root` に CSS 変数（カラー・4px 倍数スペーシング・タイポグラフィ）を定義し、`var(--*)` で参照する | コンポーネント内での `#3b82f6` 等のカラーコード直書き（ハードコード） |

### 3b. 実データ耐久レイアウト（Content Resilience — どんなデータでも崩れない設計）

モックが綺麗な短い文字列のときだけ整って見え、実データ（長文タイトル、1 行要約と 5 行要約の混在、タグ 10 個、0 文字）が入った瞬間に崩れる UI を防ぐ。詳細な CSS / Tailwind レシピは [resilient-layout-and-a11y.md](references/resilient-layout-and-a11y.md) を参照。

| 崩れやすい箇所 | 耐久レイアウトの定石（Tailwind 例 / CSS 原則） |
|:---|:---|
| **カードグリッドの高さ不揃い・下部ボタン位置ズレ** | グリッド項目（カード）を `h-full flex flex-col` にし、可変長の本文領域に `flex-1`（または下部フッター/タグ領域に `mt-auto`）を付与して下端ラインを揃える |
| **長い要約文・タイトルによるカード肥大化** | 要約には `line-clamp-2`（または `line-clamp-3`）を適用。1 行省略（`truncate`）や Flex 横並び内のテキストには親要素へ必ず **`min-w-0`** を入れて横はみ出しを防ぐ |
| **タグ一覧やフィルタタブの画面外はみ出し** | タグ群は `flex flex-wrap gap-1.5` で自然に折り返す。水平タブ群はモバイルで `flex-wrap` または `overflow-x-auto` を明示設計する |
| **レスポンシブ列数と余白のリズム** | モバイルファーストで列数を段階拡張（例: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6`）し、**カード内 padding ≦ カード間 gap ≦ セクション間余白** の視覚リズムを守る |
| **ボタンやバッジのテキスト折り返し崩れ** | バッジ・件数ピル・短ラベルボタンには `shrink-0 whitespace-nowrap` を付与し、隣の長文タイトルに押し潰されないようにする |

**チェックリスト（原則 3）**:
- [ ] グリッド内の隣り合うカードで要約文の長さが異なっても、カード高さとフッター位置が揃っている
- [ ] 極端に長いタイトル・要約・多数のタグを入れても横スクロール爆発やバッジ潰れが起きない
- [ ] モバイル（1 列）・タブレット（2 列）・デスクトップ（3 列等）の全幅で余白と階層が破綻しない

---

## 原則 4: Interactive Accessibility & Event Hygiene（実務 a11y とイベント衛生）

### 4a. インタラクティブ要素の必須 HTML / ARIA 規律

視覚的に動くだけでなく、キーボード操作・スクリーンリーダー・フォーム誤送信防止の基本規律を標準で満たす。

| UI 要素 | 必須の実装規律 |
|:---|:---|
| **すべての非送信ボタン** | **`type="button"` を必ず明示**する（省略時のデフォルト `type="submit"` による意図しないフォーム送信・ページリロードを防止） |
| **アイコン単独ボタン**（お気に入り星/ハート、閉じる `×` 等） | 何に対する何の操作かが分かる **`aria-label`**（例: `aria-label={`${item.title}をお気に入りに登録`}`）を付与し、装飾 SVG には `aria-hidden="true"` を付ける |
| **トグルボタン**（お気に入り ON/OFF 等） | **`aria-pressed={isFavorite}`** を付与し、色だけでなくアイコン形状（塗り/線）やラベルでも状態差を表現する |
| **検索窓・セレクト・フォーム入力** | `<label htmlFor="...">`（視覚的に隠す場合は `sr-only`）または明示的な `aria-label` を紐付ける。`type="search"` またはクリア導線を検討する |
| **カテゴリ切替タブ / フィルタピル** | 現在の選択状態を `aria-pressed={isSelected}`（フィルタボタン群）または `role="tablist"` + `role="tab"` + `aria-selected`（タブ切替）で明示する |
| **キーボードフォーカス** | `outline: none` のみでフォーカス表示を消さない。`focus-visible:ring-2` 等でキーボード到達位置を常に視認可能にする |

### 4b. ネスト対話要素の禁止とイベント伝播の衛生管理

**重大バグ・HTML 規約違反の典型例**: カード全体を `<button>` や `<a>` で囲み、その内部にお気に入り `<button>` を入れ子にすること（HTML 仕様違反であり、支援技術とクリックイベントが破綻する）。

**正しい実装パターン（2 択）** — コード例は [state-and-component-patterns.md](references/state-and-component-patterns.md) を参照：
1. **セマンティック分離（最推奨）**: カード外枠は `<article>` とし、タイトルボタン（詳細を開くトリガー、必要なら `after:absolute after:inset-0` の Stretched Link でカード全体をクリック領域化）とお気に入り `<button type="button" className="relative z-10">` を**兄弟関係**として分離する。
2. **コンテナクリック時の明示的伝播停止**: やむを得ずカード要素に `onClick` を置く場合は、内部のお気に入りボタン側で **`e.stopPropagation()`** を呼び、カード外枠にもキーボード操作手段（タイトル内の `<button type="button">` 等）を必ず用意する。

### 4c. モーダル / ダイアログの三原則

詳細モーダルや確認ダイアログを実装する際は、以下をセットで実装する：
1. **3 つの閉じ手段**: ① 閉じるボタン（`type="button"` + `aria-label="閉じる"`）、② **`Escape` キー押下**、③ **背景オーバーレイクリック**（モーダル本体クリックでは閉じない）。
2. **ダイアログ属性**: ネイティブ `<dialog>` 要素（`showModal()`）、または `role="dialog"` + `aria-modal="true"` + `aria-labelledby`（タイトル見出し ID）。
3. **背面スクロール抑止とクリーンアップ**: 開いている間の `document.body.style.overflow = 'hidden'` や `keydown` リスナーは `useEffect` のクリーンアップ関数で確実に解除する。

**チェックリスト（原則 4）**:
- [ ] 全非送信 `<button>` に `type="button"` があり、`<button>` や `<a>` の入れ子が存在しない
- [ ] アイコンボタンに具体的な `aria-label`、トグルに `aria-pressed`、入力欄にラベル紐付けがある
- [ ] カード内サブアクション（お気に入り等）をクリックした際、親カードの詳細モーダル等が誤発火しない
- [ ] モーダルがある場合、`Esc` キー・背景クリック・閉じるボタンの全てで閉じ、リスナー解除漏れがない

---

## 原則 5: Complete UI States & Defensive Boundaries（UI 全状態網羅と外部境界防御）

### 5a. データ表示 UI の状態網羅と入力正規化

- **Empty State（0 件表示）の必須設計**:
  - 初期データ 0 件と「検索・フィルタ結果 0 件」を区別し、後者では **「条件に一致する項目が見つかりません」等の明確なメッセージ ＋ ワンクリックで検索語・カテゴリを初期化する「条件をリセット」ボタン（`type="button"`）** を配置する。
- **検索・フィルタの入力正規化**:
  - `query.trim().toLowerCase()` で前後空白と大文字・小文字を正規化する。空白のみの入力時は全件一致（フィルタ未適用）として扱う。
  - 複数フィールド横断検索（タイトル・要約・タグ配列の `some(...)` 部分一致）は純粋関数として切り出し、境界値（空文字、記号、空タグ配列）でも例外を出さないようにする。

### 5b. 外部 I/O・永続化境界の防御（`localStorage` / URL / JSON）

`localStorage` や外部 JSON は**常に破損・未定義・アクセス拒否（プライベートブラウジングや SSR、容量超過）になり得る外部境界（`unknown`）**として扱う。

- 読み込み時: `typeof window !== 'undefined'` 確認 + `try / catch` + `JSON.parse` 結果を **`unknown` として受け取り型ガード（例: `Array.isArray(parsed) && parsed.every(x => typeof x === 'string')`）で検証**してから初期値に採用する。不正値なら安全なデフォルト値（`[]` 等）にフォールバックする。
- 書き込み時: `try / catch` で囲み、`QuotaExceededError` 等が発生しても UI 全体のレンダリングをクラッシュさせない。

**チェックリスト（原則 5）**:
- [ ] 検索・絞り込み 0 件時の Empty State とリセット導線が実装されている
- [ ] 検索キーワードの前後空白無視（`trim`）と大文字小文字を区別しない部分一致が機能する
- [ ] `localStorage` や `JSON.parse` を使う箇所が `try/catch` と実行時型ガードで防御されている

---

## 原則 6: Async Race Defense, Form Lifecycle & Rendering Discipline（非同期競合・フォーム・描画規律）

単一画面の静的データだけでなく、API 通信・検索サジェスト・CRUD フォームを伴うあらゆる実務案件でバグを防ぐ原則。

### 6a. 非同期状態の判別共用体表現と競合リクエスト（Race Condition）防御

boolean フラグ（`isLoading`, `isError`）の組み合わせで非同期状態を管理すると「ローディング中かつエラー表示」などの不正状態が生まれる。必ず **判別共用体（Discriminated Union）** または TanStack Query / SWR 等の確立されたキャッシュ層で管理する。

```tsx
// ✅ Good: 不正な状態の組み合わせが型レベルで不可能な AsyncState
type AsyncState<T> =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: T }
  | { readonly status: 'error'; readonly message: string };
```

`useEffect` 内で直接データフェッチを行う場合（ライブラリ不使用時）は、高速なタブ切替や連続検索で **「先に発火した遅いレスポンスが最新のレスポンスを上書きするバグ（Race Condition）」** を防ぐため、必ず `AbortController` または `ignore` フラグでクリーンアップする。

```tsx
useEffect(() => {
  const controller = new AbortController();
  setState({ status: 'loading' });

  fetchItems(category, { signal: controller.signal })
    .then((data) => setState({ status: 'success', data }))
    .catch((err: unknown) => {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setState({ status: 'error', message: 'データの取得に失敗しました' });
    });

  return () => controller.abort();
}, [category]);
```

### 6b. フォーム送信ライフサイクルと二重送信防止

| 観点 | 実装規律 |
|:---|:---|
| **ネイティブ `<form>` の活用** | 送信を伴う入力群は `<form onSubmit={handleSubmit}>` で囲み、`Enter` キー送信を自然にサポートしつつ `e.preventDefault()` を呼ぶ（検索リアルタイム絞り込みのみで送信不要な場合も `onSubmit={(e) => e.preventDefault()}` でリロードを防ぐ） |
| **二重送信（ダブルクリック）防止** | `status === 'submitting'` の間は送信ボタンを `disabled`（または `aria-disabled="true"` + 早期 return）にし、処理中ラベル（「保存中...」等）を表示する |
| **バリデーション表示タイミング** | 入力開始前の初期表示で赤字エラーを出さない。「送信試行後」または「一度フォーカスを外した後（`onBlur`）」にエラーを表示し、修正されたら即座に解除する（Reward Early, Punish Late） |
| **エラーとの関連付け** | フィールドエラーがある場合、入力要素に `aria-invalid={Boolean(error)}` と `aria-describedby="field-error-id"` を付与する |

### 6c. リスト描画の安定 `key` とレンダリングパフォーマンス規律

- **`key` に配列インデックス（`index`）を使わない**: フィルタ・ソート・追加・削除が行われるリストで `key={index}` を使うと、DOM 状態やフォーカス位置が別のアイテムにズレるバグが起きる。必ずデータ固有の安定 ID（`key={item.id}`）を使う。
- **早すぎる最適化を避け、計測可能なボトルネックに対処する**:
  - すべての関数に機械的に `useCallback` / `React.memo` を貼らない（コードのノイズが増え依存配列バグの温床になる）。
  - 入力ごとに数百〜数千件のリストがカクつく場合は、① 状態の Colocation（入力 state を下位または別コンポーネントへ局所化）、② `useDeferredValue(query)` による検索描画の非緊急化、③ 1,000 件超の DOM 描画に対する仮想スクロール（Virtualization）の順で検討する。

**チェックリスト（原則 6）**:
- [ ] 非同期フェッチがある場合、判別共用体またはデータフェッチライブラリを使い、連続操作時の競合（`AbortController`）を防いでいる
- [ ] フォーム送信時に二重送信防止と適切なエラー露出タイミング（初期赤字なし）が守られている
- [ ] 動的に並び替わる・絞り込まれるリストの `key` に一意で安定した `id` を使用している

---

## Step-by-Step 実装・レビュー手順（Must-First スライシング）

フロントエンド機能を実装する際は、最初から全機能を一気に書かず、以下の **4 スライス** で段階的に完成度を積み上げる（途中で時間切れや仕様変更が起きても常に動作可能な状態を維持できる）。

```text
Slice 1: 型定義 & 純粋ドメイン関数（UI 非依存）
  └─ ドメイン型（Union / Interface）+ 検索・フィルタ・ソート・集計の純粋関数 + 単体検証
Slice 2: 最小 State 設計 & Must UI 骨格（耐久レイアウト）
  └─ 最小 State 確定 → 派生値接続 → レスポンシブ骨格（h-full flex-col / line-clamp / min-w-0）
Slice 3: 実務 a11y・イベント衛生・エッジケース仕上げ
  └─ Empty State（リセット導線） / type="button" / aria-label & aria-pressed / イベント伝播確認
Slice 4: 発展機能・永続化・体験向上（Should / Could）
  └─ モーダル（Esc & 背景閉じ） / 防御的 localStorage / URL 同期 / ソート拡張
```

### 完了時の設計意図言語化（Design Rationale 4 項目）

PR 説明・設計レビュー・ライブコーディングの口頭補足では、以下の 4 点を簡潔に説明できるように整理する：
1. **State 設計**: 何を最小 State として持ち、何を派生値として計算したか（なぜ `useEffect` を使わなかったか）。
2. **コンポーネント粒度**: どの責務境界でコンポーネントと純粋関数を分割したか。
3. **UI 耐久性 & a11y**: 長文・0 件・キーボード操作・イベント衝突に対してどう防御したか。
4. **優先順位とトレードオフ**: 制約の中で何を最優先し、何を次フェーズ（または発展枠）に切り分けたか。

---

## Decision Criteria（実装方針の判断基準）

| 判断ポイント | 条件 A | 条件 B |
|:---|:---|:---|
| **派生値のメモ化** | 数百件以下のフィルタ/ソート → **素の純粋関数呼び出し**（`useMemo` 不要） | 数千件超の重い計算 or メモ化子要素への参照渡し → **`useMemo` 適用** |
| **状態管理手段** | 状態が独立した 2〜4 個のプリミティブ → **個別の `useState`** | 複数状態が 1 アクションで同時遷移する（ウィザード等） → **`useReducer` + 判別共用体 Action** |
| **モーダル実装** | 標準ブラウザ対象・自前実装 → **ネイティブ `<dialog>` または軽量 Portal + `Esc`/背景閉じ** | 既存プロジェクトに Radix / Headless UI / shadcn がある → **既存 Dialog プリミティブを使用** |
| **分割粒度** | 単一画面（〜8 ファイル） → **純粋関数 + 3〜5 個の責務別 UI コンポーネント** | 複数画面・非同期 CRUD → **カスタムフック + Domain/Service + Presentational 分離** |

---

## Examples（案件タイプ別の実践適用例）

詳細な Bad/Good コードレシピは [state-and-component-patterns.md](references/state-and-component-patterns.md) を参照。

### Example 1: 検索・カテゴリ絞り込み・お気に入り付きカタログ画面（Compact 構成）

```text
要件: 導入事例・商品のカード一覧（PC 3列/タブレット 2列/モバイル 1列）、キーワード×カテゴリ絞り込み、
     お気に入り件数連動、0件表示、（発展）詳細モーダル・localStorage 永続化・公開日ソート

→ Slice 1（型・純粋関数）:
  - `Category = 'all' | 'web' | 'ai' | 'design'`、アイテム側は `Exclude<Category, 'all'>` で不正値を型排除
  - `filterAndSortItems(items, { query, category, sortOrder })` を純粋関数で実装（`trim()` + 大小文字無視 + 非破壊ソート）
→ Slice 2（最小 State & 耐久 UI）:
  - State は `query` / `selectedCategory` / `favoriteIds` / `activeId` / `sortOrder` のみ。絞り込み配列と件数は派生計算
  - カードは `h-full flex flex-col`、要約 `line-clamp-2`、タグ群 `mt-auto flex-wrap` で高さと下端を完全整列
→ Slice 3（a11y & エッジケース）:
  - 非送信ボタン全てに `type="button"`、お気に入りに `aria-pressed` + 動的 `aria-label`、カードクリックとの伝播分離
  - 0 件時に条件リセットボタン付き `EmptyState`（`role="status"`）を表示
→ Slice 4（発展機能）:
  - `try/catch` + `isStringArray` 型ガード付きの `useLocalStorage`、および `Esc`・背景クリック対応モーダルを追加
```

### Example 2: 非同期 API ダッシュボードとフィルタ URL 同期（Standard 構成）

```text
要件: 期間・ステータスで絞り込める売上管理テーブルと KPI カード群。URL 共有と再読み込み復元に対応

→ 状態境界:
  - フィルタ条件（期間・ステータス・ページ番号）は URL Search Params を単一情報源として保持
  - API 通信は TanStack Query（または `AsyncState<T>` + `AbortController`）で管理し、連続フィルタ変更時の競合を防止
→ UI 4 状態:
  - Loading 時はレイアウトシフト（CLS）を起こさない Skeleton、Error 時は再試行ボタン、Empty 時はフィルタ解除導線を描画
  - テーブル数値列は `tabular-nums text-right`、長い顧客名は `max-w-xs truncate` で列崩れを防止
```

### Example 3: マルチフィールド編集フォーム（楽観的/送信制御 & a11y）

```text
要件: プロフィール設定フォーム（バリデーション・保存中ロック・未保存警告）

→ フォーム規律:
  - `<form onSubmit>` でラップし、補助ボタン（アバター削除・キャンセル等）には全て `type="button"` を付与
  - 送信状態は `'idle' | 'submitting' | 'saved' | 'error'` のユニオン型で表現し、`submitting` 中は二重送信をブロック
  - 各エラーメッセージは `onBlur` または初回 submit 後にのみ表示し、`aria-invalid` と `aria-describedby` で入力欄と接続
```

### Example 4: レガシー React コンポーネントの `useEffect` 連鎖リファクタリング

```text
課題: 5 個の `useState` と 3 個の `useEffect` が連鎖して検索・集計・選択状態を同期しており、表示チラつきとバグが多発

→ 診断と改善:
  1. `filteredList`, `selectedCount`, `isAllSelected` の 3 state を削除し、レンダー中の派生変数へ置換
  2. `selectedItems: Item[]`（オブジェクト複製）を `selectedIds: ReadonlySet<string>` に変更しデータ陳腐化を解消
  3. 結果、3 個の `useEffect` がすべて不要になり、再レンダリング回数と状態不整合バグが半減
```

### Example 5: 一覧テーブルの一括選択アクション & 確認モーダル（レイアウトシフト防止）

```text
要件: ユーザー管理テーブルで複数行をチェック選択し、一括削除をモーダル確認付きで実行する

→ 状態 & レイアウト耐久設計:
  - 選択状態は `selectedIds: readonly string[]`、全選択状態 `isAllSelected`・一部選択 `isIndeterminate` は派生値で算出
  - 一括操作バーは選択有無でテーブル全体を押し下げないよう `sticky bottom-4`（フローティング）で配置し、下端 padding を常時確保
  - 削除確認モーダルは Danger ボタン階層を適用し、処理中はボタン無効化、完了後に存在しない ID を選択集合からクリーンアップ
```

---

## フロントエンド納品・PR 前セルフレビュー総覧（12 項目）

実装完了時およびコードレビュー時に上から順で確認する最終ゲート：

1. **派生値の純粋導出**: 絞り込み・ソート・件数・空フラグ等の計算に `useState + useEffect` を使っていないか。
2. **非破壊データ操作**: `Array.prototype.sort` / `reverse` / `splice` を元配列や Props に直接呼んでいないか。
3. **適正な分割粒度**: 純粋ロジック関数が UI から分離され、案件規模に見合ったコンポーネント数（過剰ラッパーなし・God Component なし）になっているか。
4. **スタイル単一情報源**: Tailwind 環境で不要な独自生 CSS を作っていないか（CSS 環境ではハードコード色値がないか）。
5. **カード・グリッド耐久性**: 要約文の長短やタグ数の差があってもカード高さと下部位置が揃い（`h-full flex-col` + `mt-auto`）、長文はみ出し（`line-clamp` / `min-w-0`）がないか。
6. **ボタン属性の徹底**: 送信以外の全 `<button>` に `type="button"` があり、`<div onClick>` の誤用がないか。
7. **対話要素の非ネスト & 伝播分離**: `<button>` / `<a>` の入れ子がなく、カード内アクションボタン押下時に親クリックが誤発火しないか。
8. **実務 ARIA 付与**: アイコン単独ボタンに具体的な `aria-label`、トグルに `aria-pressed`、入力欄に `<label>` 紐付けがあるか。
9. **モーダル操作三原則**: 閉じるボタン・`Escape` キー・背景クリックの全てで閉じ、リスナーや背面スクロール固定が解除されるか。
10. **Empty / Loading / Error 網羅**: 0 件時に明確なメッセージと条件リセット導線（フィルタがある場合）が表示されるか。
11. **外部 I/O 境界防御**: `localStorage` や `JSON.parse` が `try/catch` と型ガードで保護され、破損データで白画面にならないか。
12. **設計意図の言語化**: 状態の持ち方・分割理由・エッジケース配慮・優先順位を 4〜5 行で明快に説明できるか。

---

## Troubleshooting

| 問題 | 原因 | 解決策 |
|:---|:---|:---|
| フィルタ変更時に一瞬古い一覧が出る / 無限ループする | 派生結果を `useState + useEffect` で更新している | 派生 state と `useEffect` を削除し、レンダー中に純粋関数で直接算出する |
| カードのお気に入りボタンを押すと詳細モーダルまで開く | 親カードの `onClick` にイベントがバブリングしている / `<button>` が入れ子 | `<button>` 入れ子を解消し、兄弟要素分離または子ボタンで `e.stopPropagation()` を呼ぶ |
| 要約文の長さによってカードの高さやタグ位置がガタガタになる | カードが通常ブロック要素のままになっている | カードに `h-full flex flex-col`、要約に `line-clamp-2`、下部領域に `mt-auto` を適用する |
| ボタンを押すとページ全体がリロードされる | `<form>` 内の `<button>` に `type="button"` がなく submit 発火 | 送信ボタン以外のすべての `<button>` に `type="button"` を明示する |
| ソート切替をしたら「すべて」表示の元の並び順まで壊れた | `items.sort(...)` で state/元配列を破壊的に変更した | `[...items].sort(...)` でシャローコピーしてからソートする（引数型を `readonly T[]` にする） |
| `localStorage` に不正値が入っていると画面が真っ白になる | `JSON.parse` の例外未捕捉または戻り値を `as` で盲信している | `try/catch` と `Array.isArray` 等の型ガードを通し、失敗時は初期値にフォールバックする |

---

## References & Related Skills

### 詳細リファレンス

| ファイル | 用途 |
|:---|:---|
| [state-and-component-patterns.md](references/state-and-component-patterns.md) | 派生 state・規模別コンポーネント分割・イベント分離・防御的 `useLocalStorage`・モーダルの Bad/Good コード集 |
| [resilient-layout-and-a11y.md](references/resilient-layout-and-a11y.md) | Tailwind / CSS 変数両対応の耐久レイアウトパターン（高さ揃えカード・長文制御・Empty State）と実務 ARIA チェック表 |

### 関連スキル

| スキル | 関係 | 連携内容 |
|:---|:---|:---|
| **[effective-typescript](../effective-typescript/SKILL.md)** | 言語基盤 | 判別共用体・`Exclude`/`Pick`・型ガード・`readonly`・ゼロ `any` を本スキルの Props/State に適用 |
| **[ui-design](../ui-design/SKILL.md)** / **[front-design](../front-design/SKILL.md)** | 視覚設計（前段） | Refactoring UI の視覚的階層・余白スケール・配色定義を受け取り、耐久レイアウトとして実装 |
| **[ux-psychology](../ux-psychology/SKILL.md)** | 体験設計（前段） | Hick's Law（フィルタ設計）・Doherty Threshold・Postel's Law を状態・入力仕様へ落とし込む |
| **[test](../test/SKILL.md)** | 品質検証 | 純粋関数に切り出したフィルタ/ソートロジックを単体テスト、UI コンポーネントを振る舞いテストで検証 |
| **[implementation-flow](../implementation-flow/SKILL.md)** / **[improve-flow](../improve-flow/SKILL.md)** | 統合ワークフロー | Phase 4-5（実装）および既存 UI/コード改善フェーズのフロントエンド実装規約として連動 |
