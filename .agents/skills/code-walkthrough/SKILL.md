---
name: code-walkthrough
description: >
  日常のコードリーディング・特定機能の処理トレース・PR や git 履歴の意図解読・初見ディレクトリの最短オンボーディングに特化した軽量・読み取り専用のコード理解スキル。
  推測で処理フローを補完せず、すべての説明に実コードのファイルパス・行番号（file:line）を根拠として示し、
  3 行要約・Mermaid シーケンス図/フロー図・データ変換ステップ・初見でハマる罠（Gotchas：副作用・暗黙前提・エラー処理）を構造化して解説する。
  Use when user says「このコードを読んで解説して」「処理の流れを追って」「この機能がどう動いているか教えて」
  「この関数をわかりやすく説明して」「このPRの変更意図を読み解いて」「なぜこう書かれているか調べて」
  「このディレクトリを最初にどこから読めばいいか教えて」「ログイン処理のフローをトレースして」
  「コードリーディングを手伝って」「code-walkthrough で解説して」。
  Do NOT use for: リポジトリ全体の網羅的な仕様書・ドキュメント一式の逆生成（→ repo-spec）、
  バグ修正や機能実装などコード変更を伴う作業（→ bug-triage-fix / implementation-flow / improve-flow）、
  コードの品質監査・欠陥スキャン自体が目的の場合（→ review / bug-finder / improve-finder）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: documentation
  pattern: "domain-specific"
  secondary-pattern: "sequential"
  based-on: "シニアエンジニアの実務コードリーディング手法 + Vertical Slice Tracing + Chesterton's Fence"
---

# Skill: Code Walkthrough（証拠ベースの軽量コード読解・処理トレース）

> **推測で語るな、実コードの `file:line` で語れ — 3 分で処理の骨格と「初見でハマる罠」を掴め**

## Instructions

### ワークフロー内の位置

本スキルは **読み取り専用（Read-only）** でコード理解を加速する軽量スキルであり、網羅的な仕様書を逆生成する [repo-spec](../repo-spec/SKILL.md) と対になる。

```text
「この処理どう動いてる？」「この関数/PR の意図は？」「どこから読めばいい？」
  ↓
[code-walkthrough]（Read-only・軽量）
  ├─ Step 1: モード判定（Mode A〜D）& 読者レベル設定
  ├─ Step 2: 起点特定 & 実コード静的トレース（推測禁止・file:line 収集）
  ├─ Step 3: 構造化解説（3 行要約 → Mermaid 図 → file:line ステップ表）
  ├─ Step 4: 落とし穴（Gotchas）・副作用・暗黙前提の抽出
  └─ Step 5: 次のアクション導線（深掘り候補 or 実装/修正スキルへ橋渡し）
  ↓
理解完了 →（必要時）implementation-flow / bug-triage-fix / improve-flow / repo-spec へ接続
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 読解対象（必須） | 機能名・エンドポイント・ファイル/関数・PR/コミット差分・初見ディレクトリのいずれか |
| **入力** | 読者レベル・観点（任意） | 概要（初心者/オンボーディング）/ 標準（通常開発）/ 深掘り（PR レビュー・改修前調査）。未指定時は「標準」 |
| **出力** | 構造化ウォークスルー | 3 行要約、Mermaid 図、`file:line` 付きトレース/分解表、データ・状態変化、Gotchas（1〜3 点）、次に読む候補 |

### 鉄則（全モード共通）

1. **証拠主義（推測禁止）**: 読んでいない関数や想像でフローを繋がず、必ず実際のファイルを開いて確認した **`file:line`** を添える。確認できなかった外部ライブラリ内部や未読範囲は「未確認（理由）」と正直に明記する。
2. **軽量・焦点化**: リポジトリ全体を網羅しようとせず、質問された 1 本のスライス・1 モジュール・1 差分に集中する（全体仕様書が必要なら [repo-spec](../repo-spec/SKILL.md) を提案する）。
3. **Read-only 原則**: コード理解が目的の間はファイルを一切変更しない。改修・修正が必要と分かったら明示的に次スキルへ引き継ぐ。

---

## 4 つの読解モード（用途別ルート）

リクエストの性質から最も合う 1 モードを選ぶ（テンプレートは [output-templates.md](references/output-templates.md) 参照）。

| モード | 名称 | 使う場面 | 主な出力構成 |
|:---|:---|:---|:---|
| **Mode A** | **処理トレース（Vertical Slice Trace）** | 「ログイン処理の流れを追って」「このボタン押下から DB 保存まで」 | 3 行要約 + Mermaid `sequenceDiagram` + `file:line` ステップ表 + 異常系分岐 + Gotchas |
| **Mode B** | **モジュール / 関数解読（Deep Read）** | 「この複雑な関数・フック・状態機械を噛み砕いて」 | 3 行要約 + 入力/出力・型契約 + 処理ステップ分解（`file:line`）+ 副作用/エッジケース + Gotchas |
| **Mode C** | **変更意図・履歴解読（Diff & Git Archeology）** | 「この PR の意図は？」「なぜこの変な条件分岐があるの？」 | 変更の背景（`git log`/`blame`）+ 何が変わったか（Before/After）+ 波及範囲（Blast Radius）+ レビュー注目点 |
| **Mode D** | **最短オンボーディング地図（Quick Reading Map）** | 「このディレクトリ初見なんだけどどこから読めばいい？」 | 責務マップ + **最初に読むべき 3〜5 ファイル（Reading Order）** + データの流れ概要 + Gotchas |

---

## Step 1: モード & 読者レベル判定

1. ユーザーの発言から **Mode A〜D** を決定する（迷ったら「特定処理の質問 → Mode A」「単一ファイル/関数 → Mode B」「差分/歴史 → Mode C」「フォルダ全体 → Mode D」）。
2. 読者レベルを設定する：
   - **概要（オンボーディング向け）**: 専門用語・フレームワーク規約を噛み砕き、大枠の責務と読む順番を優先。
   - **標準（日常開発・デフォルト）**: 3 行要約 + `file:line` トレース + データ変換 + Gotchas をバランスよく提示。
   - **深掘り（改修前調査・PR レビュー）**: 呼び出し元（Blast Radius）、境界条件、並行性・エラー経路、過去の変更理由（`git log`）まで掘り下げる。

**Step 1 チェックリスト**:
- [ ] Mode A〜D のいずれか 1 つを特定し、スコープを 1 機能 / 1 モジュール / 1 差分に絞った
- [ ] 全体仕様書が求められている場合は `repo-spec` への切り替えを検討した

---

## Step 2: 起点特定 & 実コード静的トレース

フレームワーク別の探索のコツは [tracing-heuristics.md](references/tracing-heuristics.md) を参照。

1. **起点（Entry Point）を特定する**:
   - Mode A: UI イベントハンドラ / ルーティング定義 / API エンドポイント / CLI・Cron エントリから開始。
   - Mode B: 対象ファイル・関数本体に加え、**呼び出し元（`grep`）と入出力の型定義**を確認。
   - Mode C: `git diff` / `git show` に加え、`git log -n 5 -p <file>` や `git log -S <symbol>` で「なぜ今こうなっているか（Chesterton's Fence）」を確認。
   - Mode D: ディレクトリ一覧 + エントリファイル（`index.*`, `page.*`, `routes.*`, `main.*`）+ 型定義ファイルを確認。
2. **実コードを追跡する**:
   - 正常系だけでなく、**認証/ミドルウェア・バリデーション・エラーハンドリング・外部 I/O・状態更新**を飛ばさずに確認する。
   - 重要な分岐点ごとに `path/to/file.ts#L42-L60` の形式で根拠を控える。

**Step 2 チェックリスト**:
- [ ] エントリポイントまたは対象シンボルの実ファイルを直接読んで確認した
- [ ] 暗黙に挟まるミドルウェア・フック・グローバル設定・呼び出し元を確認した
- [ ] 読んでいない箇所を推測で補完していない（未読箇所は範囲外として明記）

---

## Step 3: 構造化出力生成

[output-templates.md](references/output-templates.md) の該当モードテンプレートを使い、**上から順に「結論 → 全体像 → 詳細」** で出力する。

1. **3 行要約（TL;DR）**: 何を入力に受け取り、何をして、何を返す（または変える）のかを最初に 3 行以内で言い切る。
2. **視覚化（Mermaid 図）**:
   - 処理トレース（Mode A）は `sequenceDiagram`、状態遷移や分岐（Mode B）や構成図（Mode D）は `flowchart TD` / `flowchart LR` を 1 枚だけ簡潔に添える（ノード数は 5〜12 個以内に抑える）。
3. **`file:line` 付きステップ表**:
   - 順序・ファイル（クリック可能な `file://` リンク + 行範囲）・処理内容・データ/状態の変化を表形式で整理する。

**Step 3 チェックリスト**:
- [ ] 冒頭に 3 行以内の TL;DR 要約がある
- [ ] すべてのステップに実コードの `file:line` 根拠が付いている
- [ ] Mermaid 図（必要時）がシンプルで破綻していない

---

## Step 4: 落とし穴（Gotchas）& 暗黙前提の抽出

コードリーディングで最も価値が高いのは「パッと見では気づかない罠」を先に知ることである。以下の観点から **1〜3 点** を必ず抜き出す（該当なしの場合は「特記すべき暗黙罠なし」と明記）：

| チェック観点 | 典型的な落とし穴の例 |
|:---|:---|
| **副作用・状態汚染** | 引数配列の破壊的変更、キャッシュ更新、暗黙の `localStorage` / Cookie 書き込み |
| **暗黙の前提・規約** | 特定ミドルウェアが先に走っている前提、環境変数の暗黙デフォルト、ファイル名ベース自動ルーティング |
| **エラー処理・握りつぶし** | `catch` で空配列を返して失敗を隠蔽、一部例外だけリトライしない |
| **非同期・順序依存** | レースコンディション、イベント発火順序依存、トランザクション外の副作用 |
| **セキュリティ・認可境界** | 権限チェックがハンドラ側かサービス側か、公開ルート例外の条件 |

**Step 4 チェックリスト**:
- [ ] 正常系の説明だけで終わらず、異常系・副作用・暗黙前提を点検した
- [ ] 初見エンジニアがハマりやすいポイントを `file:line` 付きで 1〜3 点抽出した

---

## Step 5: 次のアクション導線

解説の最後に、読者の次の一歩を 1〜2 行で提示して締める：
- **さらに理解を深めたい場合**: 次に読むべき関連ファイル 1〜2 個（理由付き）。
- **改修・修正へ進む場合**:
  - バグ原因が見つかった → [bug-triage-fix](../bug-triage-fix/SKILL.md)
  - 機能追加・改修に入る → [implementation-flow](../implementation-flow/SKILL.md)
  - 既存コードの改善・リファクタ → [improve-flow](../improve-flow/SKILL.md) / [refactor](../refactor/SKILL.md)
  - リポジトリ全体の仕様書として残したい → [repo-spec](../repo-spec/SKILL.md)

---

## Decision Criteria（類似スキルとの使い分け）

| ユーザーの意図 | 使うべきスキル |
|:---|:---|
| 特定機能・1 エンドポイント・1 関数・PR 差分を素早く理解したい | **`code-walkthrough`** |
| 初見ディレクトリで最初に読む 3〜5 ファイルを知りたい | **`code-walkthrough`（Mode D）** |
| リポジトリ全体の網羅的な仕様書を Markdown ファイルとして永続化したい | → **[repo-spec](../repo-spec/SKILL.md)** |
| 編集可能な draw.io 図面（`.drawio`）を生成したい | → **[diagram](../diagram/SKILL.md)** |
| 潜在バグや品質改善点を網羅的にスキャンしたい | → **[bug-finder](../bug-finder/SKILL.md)** / **[improve-finder](../improve-finder/SKILL.md)** |
| 理解したうえでコードを変更・実装したい | → **[implementation-flow](../implementation-flow/SKILL.md)** / **[bug-triage-fix](../bug-triage-fix/SKILL.md)** |

---

## Examples（実践適用例）

### Example 1: 認証・ログイン処理の縦切りトレース（Mode A）
- **依頼**: 「サインインボタンを押してからダッシュボードが表示されるまでの流れを追って」
- **出力**: 3 行要約 → `LoginForm` → `POST /api/auth/login` → `AuthService` → Cookie 設定 → リダイレクトの `sequenceDiagram` → 全 6 ステップの `file:line` 表 → Gotcha（「`401` 時にリフレッシュトークン自動再試行ミドルウェアが走る箇所」）。

### Example 2: 複雑なカスタムフックの状態遷移解読（Mode B）
- **依頼**: 「`useCheckoutFlow.ts` が長すぎて追えないので構造を解説して」
- **出力**: 入力 Props / 内部 State / 派生値 / 副作用（`useEffect`）を分類 → 状態遷移 `flowchart LR` → 各ハンドラの `file:line` 要約 → Gotcha（「決済成功後に `cart` クリアより先に遷移すると残骸が残る順序依存」）。

### Example 3: 謎の条件分岐の歴史を掘る（Mode C: Git Archeology）
- **依頼**: 「`pricing.ts#L84` の `if (legacyFlag && taxRate === 0)` がなぜあるのか調べて」
- **出力**: `git log -S legacyFlag` と該当コミットメッセージから「2024 年の旧料金プラン移行時の免税特例」と特定 → 現在の呼び出し元（Blast Radius）3 箇所を列挙 → 消してよいかの判断材料を提示。

### Example 4: PR 差分のレビュー前ウォークスルー（Mode C）
- **依頼**: 「今のブランチの `git diff` の変更意図とレビュー観点をまとめて」
- **出力**: 変更の主目的を 3 行要約 → ファイル群を「コアロジック / UI / テスト」にグルーピングして Before/After 解説 → 影響範囲と重点レビュー箇所 3 点を提示。

### Example 5: 初見バックエンドディレクトリの 5 分オンボーディング（Mode D）
- **依頼**: 「`backend/src/billing/` を初めて触るんだけど、どこから読めばいい？」
- **出力**: Reading Order 4 ファイル（① `types.ts` ② `routes.ts` ③ `billingService.ts` ④ `stripeClient.ts`）を「読む順番と各ファイルで押さえる 1 点」付きで提示 → Gotcha（「Webhook だけ認証ミドルウェアをバイパスして HMAC 署名検証している点」）。

### Example 6: 全体仕様書へのエスカレーション判断
- **依頼**: 「このリポジトリ全体の全 API と全画面の仕様書を `specs/` に作って」
- **対応**: 軽量ウォークスルーの範囲を超えるため、[repo-spec](../repo-spec/SKILL.md) の利用を提案して適切に誘導。

---

## 出力品質セルフレビュー（8 項目）

1. **Read-only 遵守**: ファイルを 1 行も変更していないか
2. **3 行要約**: 冒頭 3 行だけで処理の全体像が伝わるか
3. **根拠 `file:line`**: すべての重要ステップに実コードのパス・行番号が付いているか
4. **推測ゼロ**: 読んでいない箇所を想像で繋いでいないか
5. **軽量性**: 聞かれていないモジュールまで脱線して冗長になっていないか
6. **異常系・副作用**: 正常系だけでなくエラー経路・状態変化に触れているか
7. **Gotchas 抽出**: 初見でハマる罠を 1〜3 点具体的に挙げているか
8. **次の導線**: 次に読むファイルまたは改修スキルへの橋渡しがあるか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| トレースが広すぎて出力が長大になる | 呼び出し先のユーティリティやライブラリ内部まで深追いしている | 業務上重要な 1 本の縦切り（5〜10 ステップ）に絞り、下位ヘルパーは 1 行要約に留める |
| どこから処理が始まっているか見つからない | フレームワークのファイルベース規約や DI で暗黙結合されている | [tracing-heuristics.md](references/tracing-heuristics.md) のフレームワーク別起点探索を使う |
| 説明が抽象的すぎてコードと結びつかない | `file:line` や具体的な関数名・型名を省略している | 全ステップにクリック可能なファイルリンク・行範囲・実際のシンボル名を入れる |
| 「なぜこう書かれているか」がコードだけでは分からない | 過去の障害修正や移行経緯がコメントに書かれていない | `git log -n 5 -p <file>` / `git blame` で導入コミットと PR 文脈を確認する |
| 正常系しか説明できず実務で役に立たない | `try/catch`・ミドルウェア・ガード節を読み飛ばしている | Step 4 の Gotchas 観点（副作用・エラー握りつぶし・認可境界）を必ずチェックする |
| 動的ディスパッチやイベント駆動で呼び出し先が追えない | 静的 import ではなくイベント名・文字列キーで紐付いている | イベント名・トピック名・ルート文字列でリポジトリ全体を `grep` して購読側を特定する |
| 全体仕様書を求められているのに断片解説になってしまう | `repo-spec` と `code-walkthrough` の役割を混同している | 永続ドキュメント化・全体網羅が目的なら [repo-spec](../repo-spec/SKILL.md) へ切り替える |
| 読んでみたら明確なバグを見つけてしまった | 読解中に不具合を発見した | Read-only を守り、事実と `file:line` を報告したうえで [bug-triage-fix](../bug-triage-fix/SKILL.md) での修正を提案する |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [output-templates.md](references/output-templates.md) | Mode A（処理トレース）・Mode B（モジュール解読）・Mode C（Diff/履歴解読）・Mode D（Quick Reading Map）の出力テンプレート集 |
| [tracing-heuristics.md](references/tracing-heuristics.md) | フレームワーク別起点探索、暗黙ミドルウェア発見、`git log`/`blame` による履歴読解のコツ |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [repo-spec](../repo-spec/SKILL.md) | 対になる網羅型ドキュメント逆生成スキル（全体仕様書化が必要なときのエスカレーション先） |
| [diagram](../diagram/SKILL.md) | 編集可能な draw.io 図面（`.drawio`）として視覚化・共有したいときの連携先 |
| [implementation-flow](../implementation-flow/SKILL.md) | Phase 0a の Blast Radius / 既存コード意図読解の前段補助、および理解後の実装移行先 |
| [bug-triage-fix](../bug-triage-fix/SKILL.md) / [improve-flow](../improve-flow/SKILL.md) | 読解中に発見したバグ修正・改善の引き継ぎ先 |
