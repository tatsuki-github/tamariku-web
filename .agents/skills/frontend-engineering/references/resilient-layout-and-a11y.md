# Resilient Layout & Practical Accessibility（耐久レイアウト & 実務 a11y リファレンス）

[frontend-engineering](../SKILL.md) の原則 3・4・5 に基づき、Tailwind CSS 環境と CSS 変数（Vanilla CSS / CSS Modules）環境の双方で「実データによるレイアウト崩れ」と「アクセシビリティ欠落」を防ぐリファレンス。

---

## 1. 実データ耐久レイアウト（Defensive Layout）対応表

| レイアウト課題 | Tailwind CSS パターン | CSS 変数 / 標準 CSS パターン |
|:---|:---|:---|
| **レスポンシブ 1→2→3 列グリッド** | `grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3` | `display: grid; gap: var(--spacing-lg); grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));` |
| **カード高さ揃え + 下部要素固定** | カード: `flex h-full flex-col` / フッター: `mt-auto pt-3` | カード: `display: flex; flex-direction: column; height: 100%;` / フッター: `margin-top: auto;` |
| **複数行テキスト省略（2 行）** | `line-clamp-2 break-words` | `display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere;` |
| **Flex 横並び内の 1 行テキスト省略** | 親: `flex items-center gap-2` / テキスト側: `min-w-0 flex-1 truncate` / バッジ側: `shrink-0` | テキスト側: `min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` |
| **多タグ・ピルの安全な折り返し** | `flex flex-wrap items-center gap-1.5` | `display: flex; flex-wrap: wrap; gap: var(--spacing-xs);` |
| **ページ最大幅と左右ガター** | `mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8` | `max-width: 72rem; margin-inline: auto; padding-inline: clamp(1rem, 3vw, 2rem);` |

---

## 2. Empty State / Loading / Error の必須構成

### 検索・絞り込み 0 件時の Empty State パターン

単に「データがありません」とだけ出すのではなく、**① 何が起きたか（現在の条件で 0 件）、② どうすれば復帰できるか（条件リセットボタン）** をセットで提示する。

```tsx
interface EmptyStateProps {
  readonly query: string;
  readonly hasActiveFilter: boolean;
  readonly onReset: () => void;
}

export function EmptyState({ query, hasActiveFilter, onReset }: EmptyStateProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center"
    >
      <p className="text-base font-semibold text-slate-900">
        条件に一致する項目が見つかりません
      </p>
      <p className="mt-1 max-w-md text-sm text-slate-600">
        {query.trim() !== ''
          ? `「${query.trim()}」に一致する結果はありませんでした。別のキーワードをお試しください。`
          : '選択中のカテゴリに該当する項目がありません。'}
      </p>
      {hasActiveFilter && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          絞り込み条件をリセット
        </button>
      )}
    </div>
  );
}
```

---

## 3. インタラクティブ要素別 HTML / ARIA・キーボードチェックマトリクス

レビュー（R4 / R5 / Phase 6）および実装完了直前に確認する実務必須項目。

| コンポーネント種別 | 必須 HTML 属性 / セマンティクス | ARIA 属性 | キーボード / 操作要件 |
|:---|:---|:---|:---|
| **通常アクションボタン** | `<button type="button">`（`<div onClick>` 禁止） | テキストがあれば不要 | `Tab` で到達、`Enter`/`Space` で発火、`focus-visible` リング表示 |
| **アイコン単独ボタン** | `<button type="button">` + 内側 SVG に `aria-hidden="true"` | `aria-label="具体的な対象と動作"` | タッチターゲット最小 `36px〜44px` 四方を確保 |
| **お気に入り等のトグル** | `<button type="button">` | `aria-pressed={boolean}` + `aria-label` | 色だけでなく塗り/線アイコン等で ON/OFF を視覚識別可能にする |
| **検索入力フィールド** | `<label htmlFor="id">` + `<input id="id" type="search">` | ラベル非表示時は `<label className="sr-only">` または `aria-label` | 前後空白 `trim()`、大文字小文字正規化、クリア操作の提供 |
| **カテゴリ絞り込みピル群** | `role="group"`（または `<nav>`/`<div>`）内の `<button type="button">` 群 | フィルタ群なら `aria-pressed={isSelected}`、タブパネル切替なら `role="tablist"` / `role="tab"` + `aria-selected` | アクティブ項目がコントラスト比 4.5:1 以上で明確に区別できる |
| **件数バッジ / 結果通知** | `<span>` または結果件数テキスト | 動的変化を伝える場合は `aria-live="polite"`（過度な読み上げは避ける） | `shrink-0` で数値が増えても折り返さない |
| **モーダル / ダイアログ** | `<dialog>` または `<div role="dialog">` | `aria-modal="true"` + `aria-labelledby="heading-id"` | 開閉時のフォーカス移動、`Escape` キー閉じ、背景クリック閉じ |

---

## 4. 視覚リズムと余白のクイック監査（Refactoring UI × Tailwind 連携）

1. **強弱の 3 段階**:
   - **Primary（タイトル・主要数値）**: `text-lg`〜`text-2xl font-semibold/bold text-slate-900`
   - **Secondary（本文・要約）**: `text-sm leading-relaxed text-slate-600`
   - **Tertiary（日付・カテゴリ補足・件数ラベル）**: `text-xs font-medium text-slate-500`
2. **近接の法則（余白の内＜外ルール）**:
   - タグ同士の間隔（`gap-1.5` = `6px`） ＜ カード内要素間の間隔（`space-y-3` = `12px`） ＜ カードの内側余白（`p-5` = `20px`） ≦ カード同士の間隔（`gap-6` = `24px`） ＜ セクション間の余白（`mb-8`〜`mb-10` = `32px〜40px`）。
   - 内側の余白が外側の間隔より大きくなるとグループ境界が崩壊するため、常に **`内側 ≦ 外側`** を維持する。
