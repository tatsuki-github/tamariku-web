# State & Component Patterns（宣言的 UI 実践コードレシピ集）

[frontend-engineering](../SKILL.md) の原則 1・2・4・5 を即座にコードへ適用するための Bad / Good 対比レシピ集（React + TypeScript 表記）。

---

## 1. 派生状態の純粋関数切り出し（`useState + useEffect` 二重管理の排除）

### 純粋ドメイン関数の分離（単体テスト容易・UI 非依存）

```typescript
// utils/filterItems.ts
export type SortOrder = 'newest' | 'oldest';

export interface FilterCriteria<TCategory extends string> {
  readonly query: string;
  readonly category: TCategory | 'all';
  readonly sortOrder?: SortOrder;
}

export interface FilterableItem<TCategory extends string> {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly category: TCategory;
  readonly tags: readonly string[];
  readonly publishedAt: string;
}

export function filterAndSortItems<T extends FilterableItem<string>>(
  items: readonly T[],
  criteria: FilterCriteria<T['category']>,
): T[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  const matched = items.filter((item) => {
    const matchesCategory =
      criteria.category === 'all' || item.category === criteria.category;
    if (!matchesCategory) return false;

    if (normalizedQuery === '') return true;

    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery) ||
      item.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
  });

  if (!criteria.sortOrder) return matched;

  // 破壊的変更を避けるため新しい配列（matched は filter の新規配列）をソート
  return [...matched].sort((a, b) =>
    criteria.sortOrder === 'newest'
      ? b.publishedAt.localeCompare(a.publishedAt)
      : a.publishedAt.localeCompare(b.publishedAt),
  );
}
```

### コンポーネント側での最小 State と導出

```tsx
export function CatalogPage({ items }: { readonly items: readonly CaseStudy[] }) {
  // 最小入力のみを State として保持
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [favoriteIds, setFavoriteIds] = useLocalStorageStringList('catalog:favorites', []);
  const [activeId, setActiveId] = useState<string | null>(null);

  // すべてレンダー中に単一情報源から導出（useEffect 不要）
  const filteredItems = filterAndSortItems(items, {
    query,
    category: selectedCategory,
    sortOrder,
  });
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const activeItem = items.find((item) => item.id === activeId) ?? null;

  const handleToggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
  };

  // ... JSX 描画
}
```

---

## 2. クリック可能なカード × 内部アクションボタンのイベント分離

### ❌ Bad: `<button>` の入れ子、または伝播未制御

```tsx
// NG 1: HTML 仕様違反（button の中に button は置けない）
<button onClick={() => onOpenDetail(item.id)}>
  <h3>{item.title}</h3>
  <button onClick={() => onToggleFavorite(item.id)}>★</button>
</button>
```

### ✅ Good パターン A: セマンティック兄弟分離（Stretched Link 方式 — 最推奨）

HTML 構造上タイトルボタンとお気に入りボタンが兄弟になり、キーボードの Tab 移動順序も自然で、`stopPropagation` すら不要になる最も堅牢な設計。

```tsx
<article className="group relative flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
  <div className="mb-3 flex items-center justify-between gap-2">
    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {CATEGORY_LABELS[item.category]}
    </span>

    {/* relative z-10 により Stretched Link より前面で独立クリック可能 */}
    <button
      type="button"
      onClick={() => onToggleFavorite(item.id)}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `${item.title}をお気に入りから解除`
          : `${item.title}をお気に入りに登録`
      }
      className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <StarIcon filled={isFavorite} aria-hidden="true" />
    </button>
  </div>

  <h2 className="mb-2 text-lg font-semibold text-slate-900">
    {/* after:absolute after:inset-0 でカード全体をクリック領域に拡張 */}
    <button
      type="button"
      onClick={() => onOpenDetail(item.id)}
      className="text-left after:absolute after:inset-0 focus:outline-none focus-visible:underline"
    >
      {item.title}
    </button>
  </h2>

  <p className="mb-4 line-clamp-2 text-sm text-slate-600">{item.summary}</p>

  {/* mt-auto でカードの残り高さを吸収し、タグ領域を常にカード下端に揃える */}
  <ul className="mt-auto flex flex-wrap gap-1.5 pt-2" aria-label="タグ">
    {item.tags.map((tag) => (
      <li
        key={tag}
        className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
      >
        #{tag}
      </li>
    ))}
  </ul>
</article>
```

### ✅ Good パターン B: コンテナクリック時の明示的 `stopPropagation`

カード全体に直接 `onClick` を持たせる要件の場合は、子ボタンで必ず `e.stopPropagation()` を呼ぶ（その場合もタイトル等にキーボードフォーカス可能な `<button type="button">` を置くか、`tabIndex={0}` + `Enter`/`Space` ハンドラを補う）。

---

## 3. 防御的 `localStorage` カスタムフック（型ガード + 例外防御）

破損した JSON やプライベートブラウジング制限でも画面をクラッシュさせない実装。

```typescript
import { useEffect, useState } from 'react';

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function useLocalStorageStringList(
  key: string,
  initialValue: readonly string[],
): readonly [readonly string[], (updater: (prev: readonly string[]) => readonly string[]) => void] {
  const [stored, setStored] = useState<readonly string[]>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initialValue;
      const parsed: unknown = JSON.parse(raw);
      return isStringArray(parsed) ? parsed : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(stored));
    } catch {
      // QuotaExceededError やストレージ無効環境でも UI 操作自体は継続させる
    }
  }, [key, stored]);

  const update = (updater: (prev: readonly string[]) => readonly string[]) => {
    setStored((prev) => updater(prev));
  };

  return [stored, update] as const;
}
```

---

## 4. アクセシブルなモーダル（`Esc` キー・背景クリック・背面スクロール抑止）

```tsx
import { useEffect, useRef } from 'react';

interface ModalProps {
  readonly isOpen: boolean;
  readonly titleId: string;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}

export function Modal({ isOpen, titleId, onClose, children }: ModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="モーダルを閉じる"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span aria-hidden="true">×</span>
        </button>
        {children}
      </div>
    </div>
  );
}
```

---

## 5. 規模別ディレクトリ構成テンプレート

### Compact Tier（単一画面・小規模 UI 機能・60 分実技課題）

```text
src/
├── types/
│   └── caseStudy.ts          # ドメイン型・ユニオン型
├── data/
│   └── mockItems.ts          # 初期データ・カテゴリ表示名マップ（Record<Category, string>）
├── utils/
│   ├── filterCaseStudies.ts  # 純粋関数（検索・カテゴリ・ソート）
│   └── filterCaseStudies.test.ts
├── hooks/
│   └── useLocalStorage.ts    # 永続化がある場合のみ切り出し
├── components/
│   ├── Header.tsx
│   ├── FilterBar.tsx
│   ├── CaseStudyCard.tsx
│   ├── EmptyState.tsx
│   └── CaseStudyModal.tsx    # 発展機能がある場合
└── App.tsx                   # 最小 State 保持と派生値の受け渡し
```

### Standard Tier（複数画面・非同期 API 連携機能）

```text
src/features/catalog/
├── types.ts                  # 判別共用体（AsyncState 等）・ドメイン型
├── services/
│   └── catalogApi.ts         # API 通信 + DTO → Domain 変換
├── utils/
│   ├── catalogFilter.ts      # 純粋ドメイン関数
│   └── catalogFilter.test.ts
├── hooks/
│   └── useCatalog.ts         # 非同期状態・URL パラメータ連携
├── components/
│   ├── CatalogFilterBar.tsx
│   ├── CatalogGrid.tsx
│   ├── CatalogCard.tsx
│   └── CatalogEmptyState.tsx
└── index.ts                  # 外部公開コンポーネント・型のみ Re-export
```
