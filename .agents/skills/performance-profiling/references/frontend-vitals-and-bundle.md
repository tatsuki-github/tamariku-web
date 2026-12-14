# フロントエンド Core Web Vitals & バンドル計測ガイド

[performance-profiling](../SKILL.md) のフロントエンド計測・診断リファレンス。

---

## 1. Core Web Vitals 診断早見表

| 指標 | 良好ライン | 主な原因 | 優先度の高い打ち手 |
|:---|:---:|:---|:---|
| **LCP**（最大コンテンツ描画） | `<= 2.5s` | 巨大初期 JS、ヒーロー画像の遅延/未圧縮、API ウォーターフォール、遅い TTFB | ヒーロー画像に `fetchpriority="high"` + WebP/AVIF、ルート外コードの `dynamic import`、API 並列化 |
| **INP**（操作応答性） | `<= 200ms` | 50ms 超の Long Tasks、巨大 DOM（1,500+ ノード）一括更新、重い同期計算 | 仮想スクロール、重い UI 更新を `startTransition` / `useDeferredValue` で非ブロッキング化 |
| **CLS**（レイアウトずれ） | `<= 0.1` | `width`/`height` 未指定の画像・広告、非同期データ到着で上部の高さが跳ねる、Web フォント置換 | 画像に明示サイズ/`aspect-ratio`、スケルトン高さ固定、`font-display: swap` + サイズ調整 |

---

## 2. 計測コマンド & ツール手順

```bash
# 1. 必ず本番ビルドで計測
npm run build

# 2. バンドル内訳の可視化（例: Vite / Next.js）
# Vite: rollup-plugin-visualizer / npx vite-bundle-visualizer
# Next.js: ANALYZE=true npm run build (@next/bundle-analyzer)

# 3. Lighthouse CLI（本番プレビューに対して 3 回計測して中央値確認）
npx lighthouse http://localhost:4173 --only-categories=performance --output=json --output-path=./lighthouse-before.json
```

### React 再レンダリング計測のチェックポイント
1. React DevTools Profiler の **「Record why each component rendered」** を ON にする。
2. 操作 1 回あたりの Commit 時間と、変化していないのに再描画された大きなサブツリーを特定する。
3. まず「State の置き場所を下げられるか（State Colocation）」「`useEffect` による二重レンダリングがないか（[frontend-engineering](../../frontend-engineering/SKILL.md)）」を直し、`React.memo` / `useMemo` はその後で計測効果がある場合のみ使う。
