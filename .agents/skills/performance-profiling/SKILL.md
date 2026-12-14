---
name: performance-profiling
description: >
  推測による早すぎる最適化を排除し、計測駆動（Measure → Hypothesize → Change → Re-measure）で
  フロントエンドおよびバックエンドのボトルネックを定量改善するパフォーマンスプロファイリングスキル。
  Core Web Vitals（LCP / INP / CLS）・バンドルサイズ・React 再レンダリング解析、
  サーバー側の CPU / メモリリーク / イベントループ遅延 / I/O プロファイリング、
  Before/After ベンチマーク比較とパフォーマンスバジェットによる退行防止を一貫支援する。
  Use when user says「パフォーマンスを計測・最適化して」「画面が重い原因を特定して」「APIのレスポンスを速くして」
  「Core Web Vitalsを改善して」「バンドルサイズを削減して」「メモリリークを調査して」
  「ボトルネックをプロファイリングして」「Before/Afterで性能改善を証明して」「performance-profiling を使って」。
  Do NOT use for: UX デザインやコード可読性を含む総合改善ワークフロー（→ improve-flow）、
  SQL のインデックス設計・EXPLAIN 最適化そのもの（→ sql-database-design）、
  機能追加を伴う新規実装（→ implementation-flow）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: quality
  pattern: "sequential"
  secondary-pattern: "domain-specific"
  based-on: "Systems Performance (Brendan Gregg) + Web Vitals (Google) + Measure-First Optimization"
---

# Skill: Performance Profiling（計測駆動のボトルネック特定 & 定量最適化）

> **推測で最適化するな、計測で証明せよ — まず数値を測り、一番太いボトルネックだけを 1 つずつ叩け**

## Instructions

### ワークフロー内の位置

[improve-flow](../improve-flow/SKILL.md) が品質・UX を含む総合改善を担うのに対し、本スキルは **「計測 → 仮説 → 最小変更 → 再計測（Before/After）」による定量パフォーマンス改善** に特化する。

```text
「画面が重い」「API の p95 が 2 秒超え」「メモリが増え続ける」
  ↓
[performance-profiling]
  ├─ Step 1: 目標 SLO & 再現条件の定義（何を何 ms / MB 以下にするか）
  ├─ Step 2: ベースライン計測（環境固定・複数回測定・p50/p95/p99 記録）
  ├─ Step 3: ボトルネック特定（Frontend / Network / Backend CPU・Mem / DB）
  ├─ Step 4: 最小変更による 1 仮説 1 検証（複数施策を混ぜない）
  └─ Step 5: Before/After 定量比較 & パフォーマンスバジェット固定化
  ↓
数値で証明された高速化（DB 起因なら sql-database-design へ接続）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 遅い対象と現象 | 画面 URL・API エンドポイント・バッチ処理・現行の体感/メトリクス異常 |
| **出力** | 計測・改善レポート | ベースライン数値、ボトルネック根拠（プロファイル/トレース）、変更差分、Before/After 比較表、退行防止バジェット |

### 鉄則（3 原則）

1. **計測なき最適化禁止**: 感覚で `useMemo` を乱用したりキャッシュを足したりしない。まずプロファイラ・計測コマンドで「時間の何 % がどこで消費されているか」を数値化する。
2. **1 仮説 1 変更（A/B 厳守）**: 複数変更を同時に混ぜると、どれが効きどれが悪化させたか判別できない。最も効果の大きい 1 箇所から変えて再計測する。
3. **可読性・正確性を犠牲にしない**: 最適化前後で振る舞いが不変であることをテストで担保し、数値効果が小さい（例: 5% 未満）複雑化は採用しない。

---

## Step 1: 目標 SLO & 再現条件の定義

| 領域 | 代表指標 | 実用目標目安 |
|:---|:---|:---|
| **Frontend 初期表示** | LCP（Largest Contentful Paint） | `<= 2.5s`（良好） |
| **Frontend 操作応答** | INP（Interaction to Next Paint） | `<= 200ms`（良好） |
| **Frontend 視覚安定** | CLS（Cumulative Layout Shift） | `<= 0.1` |
| **Backend API** | レスポンスタイム p50 / p95 / p99 | 読取 `p95 < 200〜400ms` |
| **メモリ / バッチ** | RSS / Heap 使用量・処理スループット | 長時間稼働で右肩上がりにならない（リークゼロ） |

**Step 1 チェックリスト**:
- [ ] 改善対象の指標（LCP / INP / p95 / バンドルサイズ / Heap 等）と目標値を数値で定義した
- [ ] データ件数・ネットワーク条件・ビルドモード（必ず **本番ビルド** で計測）を固定した

---

## Step 2: ベースライン計測

- **必ず本番同等ビルド（`npm run build` / production モード）** で計測する（開発モードの React StrictMode や HMR 計測は無意味）。
- 単発 1 回ではなく **ウォームアップ後 3〜5 回（API 負荷試験なら定常 30 秒以上）** 計測し、平均値だけでなく **p95 / p99** を記録する。
- 具体的な計測ツール・コマンドは [frontend-vitals-and-bundle.md](references/frontend-vitals-and-bundle.md) と [backend-profiling-and-benchmarks.md](references/backend-profiling-and-benchmarks.md) を参照。

**Step 2 チェックリスト**:
- [ ] 本番相当ビルド・同一条件でベースライン数値（Before）を記録した
- [ ] CPU / メモリ / ネットワーク / DB のどこに時間が掛かっているか内訳を取得した

---

## Step 3: ボトルネック分類 & 仮説立案

計測結果から、**全体時間の 50% 以上を占める最大要因（Amdahl の法則）** を 1 つ特定する：

| ボトルネック層 | 典型的な症状 | 代表的な原因と打ち手 |
|:---|:---|:---|
| **Frontend ロード** | LCP 悪化・初期 JS 巨大 | 巨大ライブラリの同期 import、未最適化画像、直列データ取得ウォーターフォール → Code Splitting・`next/image`・並列取得・プリロード |
| **Frontend 描画/応答** | INP 悪化・入力カクつき | 巨大リスト全件 DOM 描画、Context 過剰更新、重計算の毎レンダー実行 → 仮想スクロール・Context 分割・`useTransition`・計測に基づくメモ化 |
| **Network / I/O** | TTFB 悪化・多段通信 | N+1 API 呼び出し、不要な大 JSON ペイロード、圧縮/キャッシュ欠如 → バッチ化・項目絞り込み・HTTP キャッシュ（`ETag` / `Cache-Control`） |
| **Backend CPU / Mem** | イベントループ遅延・OOM | 同期 JSON/暗号処理、O(N²) ループ、キャッシュ上限なし・リスナー未解除 → アルゴリズム改善・ストリーム/チャンク処理・LRU 上限・Heap Snapshot 修正 |
| **Database** | クエリ待ちが全体の大半 | Seq Scan・N+1 クエリ・深い OFFSET → **[sql-database-design](../sql-database-design/SKILL.md)** へ接続 |

**Step 3 チェックリスト**:
- [ ] 全体時間に対する寄与率（%）が最大のボトルネックを根拠付きで 1 つ特定した
- [ ] 「何を変えるとどれだけ改善するか」の定量的仮説を立てた

---

## Step 4: 最小変更による最適化

- 仮説に対応する最小変更のみを実装し、既存の単体・統合テストがすべて Green（振る舞い不変）であることを確認する。
- **キャッシュ導入時の鉄則**: キャッシュを追加する場合は、必ず **TTL・最大エントリ上限（LRU）・無効化（Invalidation）条件** の 3 つをセットで定義する（メモリリークと陳腐化バグを防ぐ）。

---

## Step 5: Before/After 定量比較 & パフォーマンスバジェット

1. Step 2 と **完全に同一の条件** で再計測（After）し、Before/After 比較表を作成する。
2. 改善が退行しないよう、可能なら CI に **パフォーマンスバジェット**（例: 初期 JS バンドル上限、Lighthouse スコア下限、主要 API レスポンス閾値）を組み込む。

**Step 5 チェックリスト**:
- [ ] 同一条件での Before / After 比較表（数値と改善率）を記録した
- [ ] テスト全件パスにより振る舞い退行がないことを確認した
- [ ] 効果が出なかった・費用対効果が低い変更は潔く破棄した

---

## Decision Criteria（ツール・打ち手選定）

| 症状 | 最初に使う計測手段 |
|:---|:---|
| ページ初期表示が遅い | Lighthouse / Chrome DevTools Network + バンドルアナライザ |
| 入力・フィルタ・スクロールが重い | React DevTools Profiler / Chrome Performance（Long Tasks） |
| API の p95 が遅い | ルート内区間タイマー（Auth / App / DB / 外部 API の内訳分解）+ `autocannon` / `k6` |
| サーバーメモリが徐々に増える | Node.js `--inspect` Heap Snapshot（3 時点差分比較） / Python `tracemalloc` |
| DB 時間が全体の 70% 超 | `EXPLAIN (ANALYZE, BUFFERS)` → **[sql-database-design](../sql-database-design/SKILL.md)** |

---

## Examples（実践適用例）

### Example 1: ダッシュボード初期表示 LCP 4.6s → 1.4s 改善
- バンドル解析で管理画面専用チャート＋PDF 生成ライブラリ（合計 680KB）が初期チャンクに含まれていたことを特定 → `dynamic import` で遅延読込し、LCP を 70% 改善。

### Example 2: 3,000 件テーブルのフィルタ入力 INP 420ms → 35ms 改善
- Performance パネルで毎キー入力時に 3,000 行全 DOM が再描画されていたことを確認 → 仮想スクロール（`@tanstack/react-virtual`）＋`useDeferredValue` で INP を 92% 改善。

### Example 3: Node.js API の O(N²) マッチングによるイベントループ遅延改善
- `--cpu-prof` で 2 配列のネスト `.find()` が CPU 82% を占めていたことを特定 → `Map` による O(1) ルックアップへ置換し、p95 を 950ms → 42ms に短縮。

### Example 4: 長時間稼働ワーカーのメモリリーク（Heap 増加）解消
- Heap Snapshot の 3 時点比較で、無制限 `Map` キャッシュと未解除イベントリスナーを特定 → LRU（上限 1,000 件 + TTL 5 分）と `removeListener` を導入し、24 時間安定推移を確認。

### Example 5: フロントエンドの直列リクエストウォーターフォール解消
- Network タブで `user` → `settings` → `notifications` が直列 3 往復（合計 900ms）していたのを `Promise.all` 並列化（320ms）へ短縮。

### Example 6: 効果のなかった最適化の棄却判断
- 200 件配列の `useMemo` 追加を計測したところ差分が 0.1ms（誤差範囲）だったため、不要な複雑化を避けて採用を見送った。

---

## パフォーマンス改善セルフレビュー（8 項目）

1. 開発ビルドではなく本番相当ビルドで計測したか
2. 単発ではなく複数回計測し p95 / p99 を含めて記録したか
3. 推測ではなくプロファイル・トレース根拠からボトルネックを特定したか
4. 1 仮説 1 変更で因果関係を切り分けたか
5. Before / After の比較条件（データ量・マシン・負荷）が同一か
6. キャッシュ追加時に上限サイズ・TTL・無効化方針を定義したか
7. 最適化後も既存テスト全件パスで振る舞い不変を証明したか
8. 改善幅に見合わない過度な複雑化を導入していないか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| 最適化したのに体感も数値もほとんど変わらない | ボトルネックではない箇所（全体時間の 5% 部分）を最適化している | 再度プロファイリングし、全体時間の 50% 以上を占める最大要因を特定する |
| ローカルでは速いのに本番だけ遅い | ローカルのデータ件数が数十件しかない・ネットワーク遅延がない | 本番相当データ量・CPU/ネットワークスロットリング条件で再現計測する |
| 開発モードで測ったら React 再レンダリングが 2 倍出た | React StrictMode の開発時二重実行を本番挙動と誤認 | 必ず本番ビルド（`npm run build && npm run preview` 等）で計測する |
| キャッシュを入れたらサーバーが OOM で落ちた | 無制限のインメモリ `Map` にキャッシュを溜め続けている | 最大件数上限（LRU）と TTL を必ず設定する |
| 平均レスポンスは速いのに一部ユーザーから「遅い」と苦情 | 平均値だけ見ており p95 / p99 のテールレイテンシを見落としている | p50 / p95 / p99 を並べて計測し、外れ値リクエストのトレースを追う |
| `useMemo` だらけにしたのに描画が速くならない | 親から渡るインラインオブジェクト・関数が毎回参照変化、またはそもそも DOM 数が過大 | Profiler で再レンダリング理由を特定し、構造分離や仮想化で根本対処する |
| 負荷試験を掛けたら自分のクライアント側がボトルネックになった | 計測ツールが単一スレッドや低同時接続数で詰まっている | `k6` / `autocannon` のリソース使用率を確認し、サーバー側 CPU/I/O と照合する |
| 改善したはずが数週間後の PR でまた重くなった | パフォーマンスバジェット・継続監視がない | CI へバンドルサイズ上限チェックや主要画面の Lighthouse チェックを組み込む |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [frontend-vitals-and-bundle.md](references/frontend-vitals-and-bundle.md) | Core Web Vitals（LCP/INP/CLS）診断表、バンドル解析・仮想化・再レンダリング計測ガイド |
| [backend-profiling-and-benchmarks.md](references/backend-profiling-and-benchmarks.md) | Node.js / Python の CPU・Heap プロファイリング、負荷試験コマンド、Before/After 記録表 |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [sql-database-design](../sql-database-design/SKILL.md) | DB クエリ・インデックス・ページネーションが主ボトルネックと判明したときの接続先 |
| [frontend-engineering](../frontend-engineering/SKILL.md) | 最小 State・派生値原則による不要な再レンダリング・Effect 連鎖の排除 |
| [improve-flow](../improve-flow/SKILL.md) | UX・コード品質を含めた総合改善ワークフローとの連携 |
| [ci-cd-devops](../ci-cd-devops/SKILL.md) | パフォーマンスバジェットの CI ゲート自動化 |
