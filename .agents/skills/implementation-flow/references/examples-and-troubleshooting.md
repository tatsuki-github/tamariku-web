# Examples & Troubleshooting（implementation-flow 詳細リファレンス）

[implementation-flow](../SKILL.md) の実践シナリオ例（Full Path / Lite Path / バックエンド専任）とトラブルシューティング集。

---

## Examples

### Example 1: ダッシュボードに売上グラフを追加（Full Path / Recharts）

```text
「ダッシュボードに月次売上の推移グラフを追加して。棒グラフと折れ線グラフを
 切り替えられるようにしたい。直近12ヶ月分を表示」

→ Phase 0: 作業種別=greenfield-new（Full Path）、環境検出（package.json から Next.js + Vitest + ESLint を特定）
→ R0: フェーズレビュー（スコープ・検証プロファイル妥当性） → Approved
→ Phase 1: 受け入れ条件定義 + テストマッピング、Recharts vs Chart.js の技術調査
→ R1: フェーズレビュー → 要件の曖昧性 1 件指摘 → 受け入れ条件を具体化して Approved
→ Phase 2: グラフ切替の認知負荷分析（Hick's Law）、
           ホバー時のツールチップ設計（Doherty Threshold < 100ms）
→ R2: フェーズレビュー（UX フロー整合・倫理チェック） → Approved
→ Phase 3: SalesChart コンポーネント 3 層設計、API エンドポイント設計、
           ADR「Recharts を採用（バンドルサイズ vs 機能性のトレードオフ）」+ テスト戦略 ADR
→ R3: フェーズレビュー → データフロー境界の曖昧さ 1 件修正 → Approved
→ Phase 4: グラフカラー（CSS 変数 Primary 系 5 段階）、切替 UI（セグメントコントロール）、
           レスポンシブ対応（モバイルは横スクロール）、既存 UI コンポーネント活用計画
→ R4: フェーズレビュー（WCAG AA コントラスト確認） → Approved
→ Phase 5: 集計 utils を TDD（Red→Green→Refactor）、ChartType 型、useSalesData + コンポーネント実装後に振る舞いテスト
→ QE5: [QE5-0 verify] 合格 → [QE5-1 test] 4本柱確認 → [QE5-2 bug-finder] 境界値未処理 1 件
       → [QE5-3 bug-triage-fix] 修正 → [QE5-4 refactor + verify 退行検証] 合格 → [QE5-5 Docs Sync] 更新
→ R5: フェーズレビュー → Approved
→ Phase 6: [QE6-0 最終 verify] 合格 → 全 Phase 横断統合レビュー（Part A + Part B） → Approved
→ Phase 6e: git log スタイルに合わせたコミットメッセージ案
           「ダッシュボードに月次売上の推移グラフを追加し、棒グラフと折れ線グラフを切り替えられるようにした」を返却
```

### Example 2: ユーザープロフィール編集画面（Full Path / React Hook Form）

```text
「ユーザーが自分のプロフィール（名前、メール、アバター）を編集できる画面を作って」

→ Phase 0: スコープ=プロフィール編集 CRUD、環境検出（React + TypeScript + Vitest）
→ R0: フェーズレビュー → Approved
→ Phase 1: 要件分解（表示・編集・バリデーション・保存）、類似実装調査
→ R1: フェーズレビュー → Approved
→ Phase 2: Postel's Law 適用（柔軟なバリデーション + エラーリカバリパス）、Peak-End Rule（保存成功の演出）
→ R2: フェーズレビュー → Approved
→ Phase 3: ProfileForm / AvatarUploader / ProfileService の 3 層設計、
           ADR「楽観的更新を採用（UX > 整合性のトレードオフ）」+ テスト戦略 ADR
→ R3: フェーズレビュー → Approved
→ Phase 4: フォームレイアウト（ラベル上配置）、アバタープレビュー、エラー表示設計、
           UI 資産確認（既存コンポーネントまたは snippets/html/ui/ があれば Input / Avatar / Button 等を活用）
→ R4: フェーズレビュー → タッチターゲット 44px 未満の箇所を修正 → Approved
→ Phase 5: バリデーション utils を TDD、ProfileFormData 型、useProfileForm + UI 実装後に振る舞いテスト
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] メールバリデーション不備 Major 1 件
       → [QE5-3 bug-triage-fix] 修正 → [QE5-4 refactor + verify] 合格
→ R5: フェーズレビュー → Approved
→ Phase 6: [QE6-0 最終 verify] 合格 → 最終統合レビュー → Approved
```

### Example 3: EC サイトの検索フィルタ機能（Lite Path `extend` / URL 駆動）

```text
「商品一覧に価格帯・カテゴリ・在庫ありの3つのフィルタを追加して」

→ Phase 0: extend（Lite Path）— 既存商品一覧への非破壊追加、既存デザインシステムあり → Phase 4 簡略化
→ R0: フェーズレビュー → Approved
→ Phase 1: 差分フィルタ要件定義 + 回帰テスト要件、URL クエリパラメータ状態管理の調査
→ R1: フェーズレビュー → Approved
→ Phase 2: Hick's Law（フィルタ段階的開示）、Jakob's Law（EC 標準フィルタ UI 準拠）
→ R2: フェーズレビュー → Approved
→ Phase 3: FilterPanel + useProductFilters + API クエリ設計、
           ADR「URL パラメータで状態管理（ブックマーク・共有性のため）」+ テスト戦略 ADR（URL エンコーディング考慮）
→ R3: フェーズレビュー → Approved
→ Phase 4: 既存デザインシステム準拠、モバイルはボトムシートで表示
→ R4: フェーズレビュー → Approved
→ Phase 5: URL パース utils を TDD、FilterState 型、useProductFilters 実装後に統合テスト + 既存テスト Green 維持
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] 問題なし → [QE5-4 refactor + verify] 合格
→ R5: フェーズレビュー → Approved
→ Phase 6: [QE6-0 最終 verify] + 最終統合レビュー（既存振る舞い退行なし確認） → Approved
```

### Example 4: リアルタイム通知センター（ポーリング方式）

```text
「ヘッダーに通知ベルを追加して、未読通知の一覧をドロップダウンで表示して」

→ Phase 0: 新規コンポーネント追加、WebSocket 要否は Phase 3 で判断
→ R0: フェーズレビュー → Approved
→ Phase 1: 通知の種類分析、既読管理、リアルタイム vs ポーリングの調査
→ R1: フェーズレビュー → Approved
→ Phase 2: Von Restorff（未読バッジの視覚的強調）、Miller's Law（種別グルーピング）
→ R2: フェーズレビュー → Approved
→ Phase 3: NotificationBell / NotificationList / NotificationItem 設計、
           ADR「ポーリング 30s + 重複リクエスト抑止を採用（WebSocket 運用コスト vs UX のトレードオフ）」
→ R3: フェーズレビュー → Approved
→ Phase 4: ドロップダウン位置（右端基準）、未読/既読の視覚的区別、空の状態デザイン
→ R4: フェーズレビュー → Approved
→ Phase 5: Notification 型、polling utils を TDD、useNotifications 実装後に振る舞いテスト
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] 問題なし → [QE5-4 refactor + verify] 合格
→ R5: フェーズレビュー → Minor「空の状態コピー改善可能」→ Info 記録 → Approved
→ Phase 6: [QE6-0 最終 verify] + 最終統合レビュー → Approved
```

### Example 5: マルチステップウィザードフォーム（Zod バリデーション）

```text
「3ステップの申込フォームを作って。個人情報→プラン選択→確認の流れで」

→ Phase 0: スコープ=3 ステップウィザード、環境検出（Next.js + Zod + React Hook Form）
→ R0: フェーズレビュー → Approved
→ Phase 1: 各ステップの入力項目定義、戻る・進む・保存の状態遷移調査
→ R1: フェーズレビュー → Approved
→ Phase 2: Miller's Law（1 ステップ 5±2 項目）、Tesler's Law（複雑さの引き受け）、
           Peak-End Rule（確認画面での安心感設計）
→ R2: フェーズレビュー → Approved
→ Phase 3: WizardContainer / StepForm / StepIndicator 設計、
           ADR「ステップ間状態を Context + useReducer（判別共用体アクション）で管理」
→ R3: フェーズレビュー → Approved
→ Phase 4: ステップインジケーター（完了/現在/未到達の 3 状態）、プログレスバー設計
→ R4: フェーズレビュー → Approved
→ Phase 5: バリデーション utils を TDD、WizardStep 型、useWizard + UI 実装後に振る舞いテスト
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] ブラウザバック時の状態復元漏れ Major 1 件
       → [QE5-3 bug-triage-fix] 修正 → [QE5-4 refactor + verify] 合格
→ R5: フェーズレビュー → Approved
→ Phase 6: [QE6-0 最終 verify] + 最終統合レビュー → Approved
```

### Example 6: バックエンド API のみ（UI スキップ / TypeScript または Python）

```text
「ユーザーの行動ログを集計する API エンドポイントを作って」

→ Phase 0: バックエンドのみ → Phase 2（UX）、Phase 4（UI）をスキップ。
           環境検出（TS なら effective-typescript + vitest/jest、Python なら robust-python + pytest）
→ R0: フェーズレビュー（スキップ判定・検証プロファイル妥当性確認） → Approved
→ Phase 1: 集計対象の行動イベント定義、時間粒度（日/週/月）とタイムゾーン境界の調査
→ R1: フェーズレビュー → Approved
→ Phase 3: ActivityLog / AggregationService / TimeSeriesRepository 設計、
           ADR「時間粒度ごとにプリアグリゲーションテーブルを用意（クエリ高速化のため）」+ テスト戦略 ADR
→ R3: フェーズレビュー → Approved
→ Phase 5: ドメイン型定義、AggregationService を TDD（集計ロジック Red→Green→Refactor）、API ルート実装後に統合テスト
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] N+1 問題 Major 1 件
       → [QE5-3 bug-triage-fix] バッチクエリに変更 → [QE5-4 refactor + verify] 合格
→ R5: フェーズレビュー → Approved
→ Phase 6: [QE6-0 最終 verify] + 最終統合レビュー → Approved
```

### Example 7: 既存 API にフィールド追加（Lite Path `extend`）

```text
「ユーザー API のレスポンスに lastLoginAt フィールドを追加して（後方互換）」

→ Phase 0b: extend（Lite Path）— 契約非破壊、既存 consumer 影響なし
→ Phase 1: 既存 API 調査 + 差分受け入れ条件 + 回帰テストマッピング
→ R1: フェーズレビュー → Approved
→ Phase 3（簡略化）: DTO 拡張 ADR + テスト戦略 ADR → R3: Approved
→ Phase 5: DTO 変換 utils を TDD、API route 更新、既存テスト Green 維持 + 契約テスト追加
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] 問題なし → [QE5-4 refactor + verify] 合格
       → [QE5-5 Docs Sync] 対応 API 仕様書に lastLoginAt 追記 + インデックス確認
→ R5 + Phase 6: 既存振る舞い退行なし確認 → Approved
→ Phase 6e: コミットメッセージ案を返却
```

### Example 8: API レスポンス形式の破壊的変更（Lite Path `modify-breaking`）

```text
「/api/orders のレスポンスを { items, total } から { data, pagination } に変更したい」

→ Phase 0b: modify-breaking（Lite Path）— Phase 2/4 スキップ（API のみ）
→ Phase 1: 互換性計画（v1/v2 並行 3 ヶ月、影響 consumer 一覧） → R1: Approved
→ Phase 3: 互換性 ADR（並行稼働採用）+ テスト戦略 ADR → R3: Approved
→ Phase 5: 新 DTO utils を TDD、/api/v2/orders 追加、契約テスト（v1 退行 + v2 新形式）
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] 確認 → [QE5-5 Docs Sync] 旧契約 deprecate 反映 + 互換性 ADR 永続化
→ R5 + Phase 6: B-3 互換期間境界値検証 → Approved
```

### Example 9: レガシー集計ロジックの段階移行（Lite Path `legacy-integration`）

```text
「legacy/aggregateLogs.ts の集計を新 AggregationService に段階的に移行して」

→ Phase 0b: legacy-integration（Lite Path）— スライス 1: 日次集計のみ
→ Phase 1: レガシー境界診断 + Strangler スライス定義（全置換は Out of Scope） → R1: Approved
→ Phase 3: Strangler/Adapter ADR + テスト戦略 ADR → R3: Approved
→ Phase 5: adapter/ を TDD → 新 AggregationService TDD → 呼び出し 1 箇所を adapter 経由に切替
→ QE5: [QE5-0 verify] 合格 → [QE5-2 bug-finder] 確認 → [QE5-4 refactor + verify] 合格 → [QE5-5 Docs Sync] スライス範囲更新
→ R5 + Phase 6: スライス完了定義の充足確認 → Approved
```

### Example 10: 時間制約付き・単一画面カタログ UI 実装（Compact Tier × Tailwind × Must-First）

```text
「導入事例一覧ページ（検索・カテゴリ絞り込み・お気に入り件数連動・レスポンシブ 3/2/1 列、余裕があれば詳細モーダルと localStorage 永続化）を Vite + React + TS + Tailwind で実装して」

→ Phase 0: greenfield-new × Compact Tier、環境検出（Vite + React + Tailwind CSS 特定 → 生 CSS 不要）
→ Compact Design Brief + R-Design（1回で高速通過）:
  - Minimal State: query, selectedCategory, favoriteIds, activeId, sortOrder（絞り込み配列と件数は派生導出、useEffect 同期なし）
  - 分割粒度: types + mockItems + 純粋関数 filterCaseStudies + FilterBar / CaseStudyCard / EmptyState / CaseStudyModal
→ Phase 5（Must-First スライシング）:
  - Slice 1: CaseStudy 型（Exclude<Category, 'all'>）+ filterCaseStudies 純粋関数を TDD で実装
  - Slice 2: Must UI 完動（カード h-full flex-col + line-clamp-2 + mt-auto、全ボタン type="button"、お気に入り aria-pressed/aria-label & イベント分離、0件 EmptyState + リセット導線）
  - Slice 3: 防御的 useLocalStorage（try/catch + 型ガード）と詳細モーダル（Esc & 背景クリック閉じ）を追加
→ QE5 + R5 + Phase 6: verify（test / lint / build）合格、Frontend State & Interaction チェック全項目クリア → Approved
→ Phase 6e: 設計判断サマリー（4行）+ コミットメッセージ案を出力
```

---

## Troubleshooting

| 問題 | 原因 | 解決策 |
|:---|:---|:---|
| 機能要求が大きすぎて 1 ワークフローに収まらない | Phase 0 のスコープ定義不足 | 機能を独立した小機能（コンポーネント 10 個・ファイル 20 個以内目安）に分割し個別実行 |
| Phase 1 の調査が長すぎる | deep-research の深さレベル誤判定 | 機能実装の調査は「概要〜標準」レベルで実施。「徹底」は不要 |
| Phase 2 で全 10 法則を適用しようとする | スコープの拡大 | 機能に関連する 2-4 法則に絞り焦点評価で実施 |
| Phase 3 でアーキテクチャを大幅変更しようとする | 既存アーキテクチャとの乖離 | 既存への段階的追加を原則。大規模変更は別ワークフロー |
| Phase 4 で既存デザインと統一感がない | 既存トークン・コンポーネント非参照 | Phase 0 で既存の CSS 変数・UI コンポーネント資産を確認し Phase 4 で最優先準拠 |
| `snippets/html/ui/` がリポジトリに存在しない | 汎用プロジェクトでの実行 | フォールバックに従い「既存 UI コンポーネント資産 → `ui-design` + `front-design` 原則での新規実装」で進める |
| `backend/` や `frontend/` ディレクトリが存在しない | 単一パッケージまたは別構成のモノレポ | Phase 0a で検出した実際のパッケージパスとスクリプト（verify プロファイル）を使用する |
| 単一画面や時間制限付き課題で設計書作成に時間を取られる | Standard Tier のまま全設計書を個別作成している | Phase 0c で `Compact Tier` を選択し、`Compact Design Brief`（1枚）+ `Must-First スライシング` で進める |
| 絞り込み結果を `useState + useEffect` で管理してバグや二重描画が起きる | 派生状態と最小 State の混同 | [frontend-engineering](../../frontend-engineering/SKILL.md) 原則 1 に従い、レンダー中に純粋関数で導出する |
| Tailwind 環境なのに独自 `:root` CSS ファイルを作ってスタイルが競合する | スタイル正本の二重化 | Tailwind 検出時は Tailwind スケールを正本とし、不要な生 CSS を作らない |
| Phase 5 の型設計が複雑すぎる（5 行超の条件型ネスト） | 過度な型レベルプログラミング | 実用的な判別共用体を優先。Conditional Type の多段ネストは避ける |
| Phase 6 で差し戻しが 3 回以上 | 要件理解の根本的な齟齬 | Phase 0 に戻り、ユーザーとスコープ・受け入れ条件を再合意 |
| Phase 間の整合性が取れない | フェーズ間の受け渡し情報が不足 | [phase-output-templates.md](phase-output-templates.md) に従い必要情報を漏れなく記録 |
| レビューが形骸化する | 全て Minor/Info で通過させる | 「完璧であると論理的に証明できない限り承認しない」原則を厳守 |
| フェーズレビュー（R0〜R5）で繰り返し Rejected になる | 前フェーズの入力品質不足 | 前フェーズの成果物を再確認し、不足があれば前フェーズに遡る |
| フェーズレビューに時間がかかりすぎる | レビュー観点が過多 | R0〜R4 は該当設計フェーズ固有の観点に絞る。コード品質強化は QE5、全体横断検証は Phase 6 で実施 |
| Phase 5 で implementation drift が発生 | Phase 3-4 の設計書を参照せず実装 | 実装開始前に Phase 3 の ADR と Phase 4 の UI 仕様を再読する |
| bug-finder が大量の偽陽性を出す | スキャンスコープが広すぎる | QE5-2 のスキャン対象を本ワークフローの新規・変更ファイルと直接の依存境界に絞る |
| bug-triage-fix が別のバグを生むリグレッション | 修正後の検証不足 | 修正後に verify（test / lint / build）を再実行し、退行がないことを確認する |
| テストは通るがデプロイで失敗する | build / lint を検証していない | QE5-0 / QE5-4 退行検証 / QE6-0 で対象パッケージの test・lint・build をシェル実行 |
| refactor 後に型エラーや lint エラーが残る | refactor 後の退行検証未実施 | QE5-4 完了条件として verify 全コマンドの再実行を必須化 |
| TDD で UI コンポーネントまで Red ファーストにする | TDD スコープの誤解 | ドメイン層（utils/services）のみ TDD。hooks/components は実装後に振る舞いテスト |
| テストが実装詳細に結合して壊れやすい | HOW を検証している | test スキル Step 6（QE5-1）でリファクタリング耐性を評価し、観察可能な振る舞いのみ検証 |
| バグ修正や改善のみなのに全 Phase を実行 | Phase 0b ルーター未実施 | `bug-fix` → bug-triage-fix、`perf-only` → improve-flow へ即リダイレクト |
| 破壊的変更で `extend` を選択 | 作業種別の誤判定 | R0 で差し戻し、`modify-breaking` に変更して互換性計画を要求 |
| レガシー全置換を 1 ワークフローに詰め込む | スコープ過大 | スライス分割し `legacy-integration` を複数回実行 |
| 変更がないのにコミットメッセージ案を出してしまう | 実装が既にコミット済み | `git diff` が空の場合は「変更なし」と明記し、メッセージ案は出さない |
| `specs/` も `docs/` もない | Docs Root 未整備 | Phase 0d で Docs Sync 無効化、または greenfield でルート作成を In Scope に含める |
| マッピングファイルがない | INVENTORY 未作成 | README 構造 + コード慣例で推定。初回は [repo-spec](../../repo-spec/SKILL.md) 検討 |
| `specs/` と `docs/` の両方に似た仕様が存在 | 正本が不明 | Phase 0d で正本を決め、QE5-5 は正本のみ更新し他方はリンク |
