---
name: implementation-flow
description: >
  エンドユーザーの機能要求を入力とし、調査・UX設計・アーキテクチャ設計・UI設計・
  フロントデザイン・コード実装・多層検証を一気通貫で実行する統合実装ワークフロー。
  Phase 0 で作業種別（新規/拡張/破壊的改修/レガシー統合）、規模・時間制約ティア（Compact / Standard）、
  およびワークスペースの環境プロファイル（パッケージ構成・CSS基盤・test/lint/build コマンド・実装言語）を動的検出し、
  バグ修正のみは bug-triage-fix、既存改善のみは improve-flow へリダイレクト、小規模・時間制約案件は Compact Design Brief + Must-First スライシングで高速かつ高品質に実行する。
  設計フェーズ（Phase 0〜4）は review スキルによるフェーズレビュー（R0〜R4 / Compact 時は R-Design）で早期に設計欠陥を排除し、曖昧さ・破壊的変更・大きな設計分岐がある場合のみ条件付きユーザー確認（HITL）で合意する。
  実装フェーズ（Phase 5）ではドメイン層 TDD（Red→Green→Refactor）と frontend-engineering / backend-engineering（最小 State・耐久レイアウト・認可境界・冪等性・Diff Hygiene）、
  および実装後品質強化（QE5: verify［静的 + Runtime Smoke］・test・bug-finder・bug-triage-fix・refactor・Docs Sync）を集中的に実行して品質を証明する（サブエージェント利用可能時は QE5-2 と Phase 6 の独立コンテキスト検証を推奨）。
  deep-research / ux-psychology / flow-architecture / software-architecture / decision-framework /
  ui-design / front-design / frontend-engineering / backend-engineering / effective-typescript / robust-python /
  test / bug-finder / bug-triage-fix / refactor / review を最適な順序で連鎖させる。
  完了時（Phase 6 Approved 後）に PR 説明に使える設計判断サマリー（Rationale・影響範囲・検証証跡・ロールバック方針）と対象リポジトリの git log スタイルに合わせたコミットメッセージ案を返す（自動コミットはしない）。
  Use when user says「機能を実装して」「この機能を作って」「要件から実装まで一気にやって」
  「フルスタックで機能を開発して」「implementation-flow で作って」「エンドツーエンドで実装して」
  「要件だけ伝えるから完成させて」「この画面を一から作って」「実装フローを実行して」
  「機能開発ワークフローを実行して」。
  Do NOT use for: バグ修正のみ（→ bug-triage-fix）、パフォーマンス/UX改善のみ（→ improve-flow）、
  既存コードのレビューのみ（→ review）、単独のテスト追加のみ（→ test）、
  調査のみ（→ deep-research）、デザインのみ（→ ui-design / front-design）、
  アーキテクチャ設計のみ（→ software-architecture / flow-architecture）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.12.0
  category: workflow
  pattern: "sequential"
  secondary-pattern: "iterative"
  based-on: "prompt-craft 設計手法に基づくマルチスキル統合ワークフロー"
---

# Skill: Implementation Flow（機能要求 → 完成品の一気通貫実装ワークフロー）

> **要件を受け取り、調査し、設計し、テストファーストで実装し、多層検証とレビューで品質を証明せよ — 「機能完成」がゴールだ**

## Instructions

### 品質ゲートサマリー

> **原則**:
> - **設計フェーズ（Phase 0〜4）**: 各フェーズのチェックリスト自己点検後、**review スキルによるフェーズレビュー（R0〜R4）**を実施して設計欠陥を早期排除する。単一画面・小規模・時間制約案件（**Compact Tier**）では Phase 1〜4 を 1 枚の `Compact Design Brief` に凝縮し、`R-Design`（1 回）で高速通過させる。会話出力は意思決定・差分表中心に簡潔に保ち、不要な定型文反復でコンテキストを圧迫しない。
> - **条件付きユーザー確認（HITL Checkpoint）**: 要件・設計が明確であれば確認待ちせず自走する。ただし「受け入れ条件の解消できない曖昧さ」「`modify-breaking`（互換性・移行方針）」「トレードオフが大きいアーキテクチャ分岐」がある場合は、`R1` / `R-Design` / `R3` 完了時点で停止してユーザー合意を取る。
> - **実装・統合フェーズ（Phase 5〜6）**: **Must-First スライシング**（純粋ロジック → Must UI → 発展機能）で常に動く状態を保ちつつ実装し、**QE5（verify［静的 + Runtime Smoke］→ test → bug-finder → bug-triage-fix → refactor → Docs Sync）** と **R5 / Phase 6 最終統合レビュー**で品質を証明する（Compact Tier でも QE5 と最終検証は省略しない）。サブエージェント利用可能時は、`QE5-2 (bug-finder)` と `Phase 6` を実装コンテキストから分離した独立エージェントで検証することを推奨する（確証バイアス防止・親コンテキスト節約）。
> - Rejected の場合は該当フェーズを修正し、ゲートを再通過してから次へ進む。

| ゲート | フロー | 検証・品質強化 | 通過条件 | 不合格時 |
|:---|:---|:---|:---|:---|
| **G-0** | Phase 0 → R0 → Phase 1 | `review` | スコープが 1 ワークフローに収まる + 作業種別・環境プロファイル記録完了 + R0 Approved（リダイレクト時は記録のみで完了） | 機能を分割 / 設定修正 |
| **G-1** | Phase 1 → R1 → Phase 2 | `review` | ユーザーストーリー + 受け入れ条件（3 つ以上）+ テストマッピング定義済み + R1 Approved | Phase 1 継続 |
| **G-2** | Phase 2 → R2 → Phase 3 | `review` | ユーザーフロー + デザイン原則 + エラー復旧パス + 倫理チェック合格 + R2 Approved | Phase 2 継続 |
| **G-3** | Phase 3 → R3 → Phase 4 | `review` | 3 層コンポーネント構成 + ADR 1 本以上 + テスト戦略 ADR + R3 Approved | Phase 3 継続 |
| **G-4** | Phase 4 → R4 → Phase 5 | `review` | UI 仕様 + スタイル正本（Tailwind スケールまたは CSS 変数）+ WCAG AA + UI 資産活用方針確定 + R4 Approved | Phase 4 継続 |
| **G-5** | Phase 5 → **QE5** → R5 → Phase 6 | `verify` + `test` + `bug-finder` + `bug-triage-fix` + `refactor` + `docs-sync` + `review` | 全コード実装 + **verify 全コマンド成功（対応環境時は Runtime Smoke 含む）** + Critical/High バグ=0 + 退行検証成功 + Docs Sync 完了（有効時）+ R5 Approved | Phase 5 / QE5 継続 |
| **G-6** | Phase 6 → Phase 6e | `verify`（最終確認）+ `review`（Part A + Part B） | 最終統合レビュー: Critical=0, Major=0, A-1〜A-5 / B-1〜B-7 合格, **最終 verify 成功（対応環境時は Runtime Smoke 含む）** | 差し戻し（最大 2 回） |

### ワークフロー全体像

```text
エンドユーザーの機能要求（自然言語）
  │
  ▼
Phase 0: ワークフロー初期化 ──────── 環境プロファイル動的検出・作業種別判定・スキップ判定・Docs Root 検出
  │     ├─ bug-fix   ──→ [bug-triage-fix] へリダイレクト（workflow 終了）
  │     ├─ perf-only ──→ [improve-flow]   へリダイレクト（workflow 終了）
  │     ├─ extend / modify-breaking / legacy-integration ──→ Lite Path
  │     └─ greenfield-new ─────────────────────────────────→ Full Path
  ▼
★ R0: フェーズレビュー [review] ─── スコープ・作業種別・Scale Tier・環境プロファイル・スキップ判定の妥当性検証
  │
  ├─ [Compact Tier] ──→ Compact Design Brief（Phase 1〜4 統合）→ ★ R-Design [review] → (条件付きユーザー確認) ──┐
  │                                                                                                               │
  ▼ [Standard Tier]                                                                                               │
Phase 1: 要求分析 & 調査 ─────────── [deep-research]（深さ: 概要〜標準）                                           │
  ▼                                                                                                               │
★ R1: フェーズレビュー [review] ─── 要件完全性・受け入れ条件・テストマッピング・要件矛盾の検証                     │
  │     └─ [条件付きユーザー確認]: 曖昧さ / 破壊的変更（modify-breaking）がある場合のみ停止確認                    │
  ▼                                                                                                               │
Phase 2: UX 設計 ─────────────────── [ux-psychology]（関連 2-4 法則の焦点評価）                                    │
  ▼                                                                                                               │
★ R2: フェーズレビュー [review] ─── UX 整合性・デッドエンド有無・応答性目標・倫理チェック検証                      │
  ▼                                                                                                               │
Phase 3: アーキテクチャ設計 ────────── [flow-architecture + software-architecture + decision-framework]              │
  ▼                                                                                                               │
★ R3: フェーズレビュー [review] ─── 3 層分離・循環依存/データフロー欠陥・ADR・テスト戦略の検証                     │
  │     └─ [条件付きユーザー確認]: 大きな設計分岐・互換性 ADR がある場合のみ停止確認                               │
  ▼                                                                                                               │
Phase 4: UI / ビジュアル設計 ─────── [ui-design + front-design]                                                    │
  ▼                                                                                                               │
★ R4: フェーズレビュー [review] ─── スタイル正本・WCAG AA・レスポンシブ・既存 UI 資産整合の検証                    │
  ▼◄──────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
Phase 5: コード実装 & テスト ─────── [effective-typescript / frontend-engineering / robust-python + test]
  │     Must-First スライシング: ① 型 & ドメイン層 TDD → ② Must UI & エッジケース完動 → ③ 発展機能 + 振る舞いテスト
  ▼
◆ QE5: コード品質強化 ────────────── QE5-0: [verify]         test / lint / build 初回実行
  │                                  QE5-1: [test]           4 本柱レビュー・アンチパターン修正
  │                                  QE5-2: [bug-finder]     静的型・Null・競合・セキュリティ欠陥スキャン（独立コンテキスト推奨）
  │                                  QE5-3: [bug-triage-fix] 検出バグの原因特定・最小修正（検出時のみ）
  │                                  QE5-4: [refactor]       本番・テストの構造改善 + verify 退行検証 & Runtime Smoke（対応環境時）
  │                                  QE5-5: [docs-sync]      specs/ or docs/ 差分更新 + ADR 永続化（有効時）
  ▼
★ R5: フェーズレビュー [review] ─── コード品質・設計準拠・テスト品質・verify 実績・Docs 整合の検証
  ▼
Phase 6: 最終統合レビュー ─────────── QE6-0: 最終 verify 確認 + [review] 全 Phase 横断検証（Part A + Part B / 独立コンテキスト推奨）
  │     ├─ Approved ──→ Phase 6e へ
  │     └─ Rejected ──→ 該当 Phase に差し戻し（最大 2 回）
  ▼
Phase 6e: 完了サマリー ───────────── 設計判断サマリー（Rationale 4〜5行）+ git log 準拠コミットメッセージ案（自動コミットしない）
```

### 入力と出力

| 区分 | 項目 | 内容 / 形式 |
|:---|:---|:---|
| **入力** | 機能要求（必須） | エンドユーザーが求める機能の自然言語記述（例: 「ダッシュボードに売上グラフを追加して」） |
| **入力** | プロジェクト情報・制約（任意） | 技術スタック、既存デザインシステム、対応デバイス、パフォーマンス要件（未指定時は Phase 0a でワークスペースから自動検出） |
| **出力** | Phase 0: 作業種別・環境記録 | 作業種別（Full / Lite / Redirected）、検出したパッケージ構成と `verify` コマンド、Docs Sync 設定 |
| **出力** | Phase 1〜4: 設計成果物 | 調査レポート、UX 設計書、アーキテクチャ設計書 + ADR（テスト戦略 ADR 含む）、UI デザイン仕様 + CSS トークン |
| **出力** | Phase 5 + QE5: 実装・品質証跡 | 実装コード + テストコード、QE5 品質強化結果（verify 実績・bug-finder・refactor）、永続ドキュメント差分 & 永続 ADR |
| **出力** | Phase 6 + 6e: 最終承認・完了出力 | 横断統合レビュー結果（A-1〜A-5 / B-1〜B-7）、**設計判断サマリー（Rationale）**、コピー用コミットメッセージ案 |

各 Phase の出力テンプレートは [phase-output-templates.md](references/phase-output-templates.md)、永続ドキュメント同期は [docs-sync-guide.md](references/docs-sync-guide.md) を参照。

---

## Phase 0: ワークフロー初期化

機能要求を受け取り、ワークスペースの環境プロファイル・作業種別・スキップ範囲・Docs Sync 設定を確定する。

### 0a. 要求と環境プロファイルの動的検出

対象リポジトリのプロジェクト固有指示書（`AGENTS.md` / `CLAUDE.md` 等）および設定ファイル（`package.json`、`pnpm-workspace.yaml`、`tsconfig.json`、`pyproject.toml` 等）と既存ディレクトリを実際に確認し、固定前提を置かずに環境プロファイルを確定する。

| 確認項目 | 検出・決定ルール |
|:---|:---|
| **プロジェクト固有ルール（最優先）** | リポジトリルートおよび変更対象パッケージ配下の `AGENTS.md`、`CLAUDE.md`、`.cursor/rules/*`、`.github/copilot-instructions.md` 等を確認し、検出した固有の禁止事項・コーディング規約・テスト/PR ルールは**本スキルの汎用デフォルトより優先適用**する（セキュリティ・`verify` 実行義務など必須安全ゲートと矛盾する場合のみユーザーに確認）。未存在時は `なし` を記録 |
| **既存コード読解（Blast Radius）** | 既存コードベースへの変更（Lite Path）時は、変更対象モジュールの**呼び出し元（`grep`）と変更履歴（`git log`）**を事前確認し、既存ロジックの意図（Chesterton's Fence）と波及範囲を把握してから設計に入る |
| **機能スコープ** | 1 ワークフローの目安（コンポーネント 10 個・ファイル 20 個以内）に収まるか。超える場合は分割 |
| **パッケージ構成** | 単一パッケージ（リポジトリ root）かモノレポ（`apps/*`, `packages/*`, `backend`+`frontend` 等）かを検出し、変更対象パッケージを特定 |
| **検証プロファイル（verify）** | 対象パッケージの設定ファイルから **`test` / `lint` / `build`（または `typecheck`）の実行コマンド**と、UI/API 変更時の **Runtime Smoke 手段**（dev サーバー + ブラウザ確認 / Playwright E2E / API 実疎通コマンド）を特定して記録。未定義・環境非対応の項目は `N/A（理由）` を記録 |
| **技術スタック & 実装委譲先** | TS/JS 系は [effective-typescript](../effective-typescript/SKILL.md)、宣言的 UI（React/Next.js 等）を含む場合は [frontend-engineering](../frontend-engineering/SKILL.md)、API・DB・認可・外部 I/O・バッチ層を含む場合は [backend-engineering](../backend-engineering/SKILL.md) を併用、Python 系モジュールには [robust-python](../robust-python/SKILL.md) を割り当てる |
| **スタイリング基盤 & UI 資産** | Tailwind CSS / 既存 UI ライブラリ（shadcn/ui, MUI 等）/ CSS Modules / Vanilla CSS、`snippets/html/ui/` の有無を検出し、**単一のスタイル正本**を確定する |
| **対象デバイス・優先特性** | 未指定時はレスポンシブ（Mobile + Desktop）、優先順位は UX > パフォーマンス > 開発速度 |
| **開発方式** | ドメイン層 TDD（Red → Green → Refactor）を**デフォルト有効** |

### 0b. 作業種別ルーター

Phase 0a の直後に上から順で 4 問を評価し、最初に該当した種別で確定する。詳細と Lite Path マトリクスは [work-type-routing.md](references/work-type-routing.md) を参照。

| # | 質問 | Yes 時の判定 | 扱い |
|:--|:---|:---|:---|
| 1 | 再現可能な不具合か？（期待 vs 実際の乖離） | `bug-fix` | **中断** → [bug-triage-fix](../bug-triage-fix/SKILL.md) へリダイレクト |
| 2 | 新機能追加なし、既存の速さ/UX/品質改善のみか？ | `perf-only` | **中断** → [improve-flow](../improve-flow/SKILL.md) へリダイレクト |
| 3 | 既存コードベースへの変更か？ | No → `greenfield-new` | **Full Path**（Phase 1〜6 フル実行） |
| 4a | 既存契約（API / 型 / DB / 公開 IF）を破壊するか？ | Yes → `modify-breaking` | **Lite Path**（互換性計画 + 互換性 ADR 必須） |
| 4b | レガシー層へ段階的に差し込むか（Strangler / Adapter）？ | Yes → `legacy-integration` | **Lite Path**（アダプタ先行 TDD + スライス単位完了） |
| 4c | 上記以外の既存変更 | `extend` | **Lite Path**（差分設計 + 既存テスト回帰防止） |

- **リダイレクト時**: 作業種別記録を残し、**implementation-flow は Phase 0 で終了**（G-0 完了）。
- **エスカレーション**: `bug-triage-fix` / `improve-flow` 実行中に新規設計や契約変更が必要と判明した場合は本ルーターを再実行し Lite Path へ移行する。

### 0c. Scale Tier（規模・時間制約ティア）& フェーズスキップ判定

作業種別（Full / Lite）と直交する軸として **Scale Tier** を判定し、案件規模に見合った設計粒度を適用して過剰設計（Over-engineering）と時間切れを防ぐ（詳細は [work-type-routing.md](references/work-type-routing.md) 参照）。

| Scale Tier | 適用条件 | 設計・実装の適応ルール |
|:---|:---|:---|
| **Compact Tier** | 単一画面・小規模機能（目安 1〜8 ファイル、外部契約・DB 破壊なし）、または明示的な時間制約（実技試験・ライブコーディング・プロトタイプ等） | Phase 1〜4 を 1 枚の **Compact Design Brief**（受け入れ条件 + 最小 State/派生値 + 責務別コンポーネント表 + UI 状態/スタイル方針）に凝縮し、`R1〜R4` を 1 回の **`R-Design`** で通過。Phase 5 は過剰なラッパー層を作らず Must-First で実装（**QE5 と Phase 6 は省略しない**） |
| **Standard Tier** | 複数画面・複数レイヤ（Frontend + Backend/DB）・外部 API 契約変更・レガシー段階移行 | Phase 1〜4 の個別設計書 + ADR と `R1〜R4` を順次実行（下表の条件付きスキップを適用） |

| 条件（Standard / Lite 共通） | スキップ・簡略化対象 |
|:---|:---|
| 要求が十分に明確で技術的にシンプル | Phase 1（調査）を簡略化 |
| バックエンドのみの機能（UI なし） | Phase 2（UX）・Phase 4（UI）および `frontend-engineering` をスキップ（**ドメイン層 TDD はスキップしない**） |
| 既存アーキテクチャへの小規模追加 / Lite `extend` | Phase 1・3 を差分のみに簡略化、Phase 2・4 は新規 UI タッチ箇所のみ |
| 既存デザインシステムまたは Tailwind 設定がある | Phase 4（UI/ビジュアル）を既存トークン・スケール準拠で簡略化 |
| Lite `modify-breaking`（API のみ）/ `legacy-integration`（UI 非接触） | Phase 2・4 スキップ可 |

### 0d. Docs Root 検出（Docs Sync）

`specs/` または `docs/` が存在する場合、永続ドキュメント同期（Docs Sync）を**有効**にする。詳細は [docs-sync-guide.md](references/docs-sync-guide.md) を参照。

1. リポジトリルートの `specs/`・`docs/` の有無を確認（両方なく新規作成も Out of Scope の場合は**無効**）
2. マッピング参照を特定（優先順: `specs/INVENTORY.md` → `docs/INVENTORY.md` → 各 `README.md` の目次 + ディレクトリ慣例）
3. ADR 永続化先を特定（最初に見つかったもの: `specs/backend/decisions/`、`docs/adr/`、`docs/decisions/`、`docs/architecture/decisions/` 等。併存時は 1 箇所を正本とし他方はリンク）

**Phase 0 チェックリスト**:
- [ ] プロジェクト固有ルール（`AGENTS.md` / `CLAUDE.md` / `.cursor/rules/*` 等）の有無を確認し、優先適用方針を記録した
- [ ] 設定ファイルからパッケージ構成・技術スタック・`verify` コマンド（test / lint / build）を検出し記録した
- [ ] 作業種別（6 種）を判定し、`bug-fix` / `perf-only` の場合は中断して適切スキルへ誘導した
- [ ] フェーズスキップ・Lite Path の対象と理由を記録した（迷ったらスキップしない）
- [ ] 機能要求を検証可能なゴールとして言語化し、1 ワークフロー規模に収まることを確認した
- [ ] Docs Sync の有効/無効、Docs Root(s)、マッピング参照、ADR 永続化先を記録した

### R0: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **スコープとゴールの明確性** | 1 ワークフローに収まる規模か、検証可能なゴールとして言語化されているか |
| **作業種別・スキップ判定の妥当性** | 4 問の判定と一致しているか、破壊的変更を `extend` と誤判定していないか、不当なフェーズ省略がないか |
| **環境・verify プロファイルと固有ルール** | `AGENTS.md` / `CLAUDE.md` 等のプロジェクト固有ルールを確認・優先方針化し、実在するパッケージとスクリプトに基づいて `test` / `lint` / `build` コマンドおよび実装委譲先が定義されているか |
| **Docs Sync 設定** | Docs Root と ADR 正本ディレクトリの検出および有効/無効の理由が妥当か |

---

## Phase 1: 要求分析 & 調査（deep-research に委譲）

> **深さレベル「概要〜標準」で、機能実装に必要十分な調査と受け入れ条件定義を行う**

### 1a. 要求の分解と明確化

| 分解軸 | 確認内容 | 出力 |
|:---|:---|:---|
| **ユーザーストーリー** | 誰が・何を・なぜ | 「〇〇として、△△したい、なぜなら□□」 |
| **受け入れ条件** | どうなったら完了か | 検証可能な条件リスト（3 つ以上。Lite Path は既存回帰・互換条件を含む） |
| **テストマッピング** | 各条件をどのテストで検証するか | 単体（TDD） / 統合・振る舞い（実装後）の対応表 |
| **スコープ境界 & 依存関係** | 何を含み何を含まないか、外部依存 | In / Out of Scope テーブル、依存一覧 |
| **影響ドキュメント一覧** | 変更コードに対応する永続 doc（Docs Sync 有効時） | `INVENTORY.md` またはディレクトリ慣例から列挙 |

### 1b. 技術・UX パターン調査 & 不確実性スパイク判定（deep-research 適用）

- 類似実装のベストプラクティス、選定技術・ライブラリの制約や落とし穴、類似 UI の UX パターン、WCAG 準拠ポイントを「概要〜標準」レベルで調査する。
- **最小実装・可逆性チェック**: 新規コードを書く前に「既存機能・設定変更・既存ライブラリの標準機能で解けないか」「要件変更時に捨てやすい（可逆な）最小構造は何か」を点検する。
- **不確実性スパイク判定**: 外部 API の挙動、未知ライブラリの制約、性能上限など**実装の前提を覆し得る高リスクな不確実性**がある場合は、全設計を固め切る前に最小検証（スパイク）で成立性を確認してから本実装へ進む。

**Phase 1 チェックリスト**:
- [ ] ユーザーストーリーが「誰が・何を・なぜ」の形式で記述されている
- [ ] 検証可能な受け入れ条件が 3 つ以上列挙され、全条件にテストマッピングが定義されている
- [ ] In / Out of Scope と技術的アプローチ（1 つ以上）が明確である
- [ ] Docs Sync 有効時、更新・新規作成対象の影響ドキュメント一覧が定義されている

### R1: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **要件完全性・矛盾排除** | ユーザーストーリーと受け入れ条件に曖昧さ・論理矛盾・エッジケース欠落がないか |
| **受け入れ条件とテストマッピング** | 全受け入れ条件が検証可能であり、テスト種別（単体 TDD / 統合）と対象層が漏れなく対応しているか |
| **スコープ整合・調査十分性** | Phase 0 のゴールと In/Out of Scope が一致し、次フェーズの設計に足る技術・UX 調査があるか |

#### 条件付きユーザー確認（HITL Checkpoint — R1 / R-Design / R3 共通）

| 状態 | アクション |
|:---|:---|
| 要件・受け入れ条件が明確で、既存パターン踏襲または設計の迷いがない | **自走**（ユーザー確認で止めずに次フェーズへ進む） |
| ① 受け入れ条件に解消できない曖昧さがある、② `modify-breaking`（互換性・移行方針の合意が必要）、③ トレードオフが大きいアーキテクチャ分岐（ライブラリ・データモデル等）がある | **停止してユーザー確認**（選択肢と推奨案を簡潔に提示し、合意後に再開） |

---

## Phase 2: UX 設計（ux-psychology に委譲）

> **Laws of UX 10 法則から機能に関連する 2-4 法則を選び、焦点評価で UX 設計を行う**

### 2a. 適用法則の選定とコンテキスト分析

全 10 法則を網羅しようとせず、機能タイプに合わせて 2-4 法則を選定する。対応マトリクスと感情設計テンプレートは [ux-architecture-integration.md](references/ux-architecture-integration.md) を参照。

| 機能タイプ | 推奨法則 | 主な設計反映 |
|:---|:---|:---|
| データ表示系（一覧、ダッシュボード） | Miller's Law, Von Restorff, Doherty | 情報のチャンキング、重要指標の強調、400ms 以内の応答設計 |
| フォーム入力系（登録、編集） | Postel's Law, Miller's Law, Peak-End | 寛容な入力受付と明確なエラー表示、完了時の安心感演出 |
| 検索・フィルタ・ナビゲーション系 | Hick's Law, Jakob's Law, Fitts's Law | 選択肢の段階的開示、標準メンタルモデル準拠、操作ターゲット確保 |
| ウィザード・通知フィードバック系 | Tesler's Law, Von Restorff, Peak-End | 複雑さのシステム側吸収、重要通知の識別性、ステップ達成感 |

### 2b. ユーザーフロー・感情設計・応答性・倫理チェック

- **ユーザーフロー**: エントリーポイント → 操作列 → 完了状態に加え、**エラーリカバリパス（デッドエンド防止）**を必ず定義する。
- **感情設計**: Peak-End Rule に基づき各ステップに感情スコア（`-3` 〜 `+3`）を付与し、ポジティブピーク配置とネガティブピーク軽減策を設計する。
- **応答性**: Doherty Threshold 準拠（クリック反応 `< 100ms`、データ取得 `< 400ms`、重処理 `< 10s` + 進捗明示）。
- **倫理チェック**: ダークパターン（退出困難な動線、誤誘導ダイアログ）および過度な行動操作（通知乱用等）がないこと。

**Phase 2 チェックリスト**:
- [ ] 全ステップのユーザーフローとエラーリカバリパスが定義され、Laws of UX（2-4 法則）の根拠が紐付いている
- [ ] ピーク体験と Doherty Threshold に基づく応答性目標値が設定されている
- [ ] 倫理チェック（ダークパターンなし・過度な行動操作なし）に合格している

### R2: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **UX フロー整合・デッドエンド検証** | Phase 1 の受け入れ条件を満たし、異常系・キャンセル・空データ時に行き止まりがないか |
| **法則適用・感情設計・応答性の妥当性** | 選定法則（2-4 個）とピーク配置が自然で、応答性目標値が現実的か |
| **倫理チェック** | ダークパターンや不適切な行動誘導が含まれていないか |

---

## Phase 3: アーキテクチャ設計（flow-architecture + software-architecture + decision-framework に委譲）

> **「全てはトレードオフ」— アーキテクチャ特性を 7 個以内に絞り、3 層分離と ADR で判断根拠を残す**

### 3a. アーキテクチャ特性の抽出と 3 層コンポーネント設計

Phase 1-2 の要件・UX からアーキテクチャ特性を 7 個以内（Must / Should / Could）で導出する（[ux-architecture-integration.md](references/ux-architecture-integration.md) 参照）。既存プロジェクトへの追加時は既存のディレクトリ規約・スタイルに準拠しつつ責務を 3 層に分離する。

```text
[機能モジュール]/
├── UI / Presentation Layer — Page / Container / Presentational（または API Route / Controller）
├── Business Logic Layer    — ドメインモデル / 型定義 / ユースケース / バリデーション
├── Data Access Layer       — API クライアント / リポジトリ / キャッシュ / DTO 変換
└── Shared                  — 共有型 / 純粋ユーティリティ / 定数
```

**依存方向ルール**: `UI / Controller → Business Logic → Data Access`（逆方向の依存および循環依存を禁止）。

### 3b. 意思決定記録（ADR）とテスト戦略 ADR

主要な設計判断ごとに ADR を作成し、**テスト戦略 ADR を最低 1 本**含める（テンプレートは [phase-output-templates.md](references/phase-output-templates.md) 参照）。
- **テスト戦略 ADR 必須項目**: [test](../test/SKILL.md) Step 1 による 4 分類（ドメイン / コントローラ / 取るに足らない / 過度に複雑）、テスト・ピラミッド配分、対象リポジトリの慣習に沿ったテスト配置規約。
- **永続 ADR（Docs Sync 有効時）**: Phase 3 で会話内ドラフトを確定し、実装確定後の **QE5-5（Docs Sync）** で Phase 0d の ADR ディレクトリに `NNN-<slug>.md`（既存最大番号 + 1）として永続化する。

**Phase 3 チェックリスト**:
- [ ] アーキテクチャ特性（7 個以内・優先順位付き）と 3 層コンポーネント構成・ファイル構成計画（テストファイル含む）が定義されている
- [ ] 主要設計判断の ADR（採用根拠と不採用案の理由を明記）およびテスト戦略 ADR が記録されている
- [ ] 既存プロジェクトの構造・規約と整合し、循環依存がない

### R3: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **責務分離・データフロー健全性** | 3 層構造の依存方向が守られ、循環依存・状態不整合・セキュリティ境界の欠陥がないか |
| **ADR とテスト戦略の品質** | トレードオフと不採用理由が具体的か、テスト戦略 ADR が Phase 1 のテストマッピングと整合しているか |
| **既存プロジェクト・前 Phase 整合** | Phase 1-2 の要件・応答性目標および既存コードベースの規約と矛盾しないか |

---

## Phase 4: UI / ビジュアル設計（ui-design + front-design に委譲）

> **Refactoring UI の原則で視覚的階層を設計し、既存 UI 資産を活かしつつスタイル正本（Tailwind スケールまたは CSS 変数）でトークンを統一する**

### 4a. 既存デザインシステム・UI 資産の優先順位（3 段階フォールバック）

特定のスニペットパスの存在を前提とせず、Phase 0a の検出結果に従い以下の優先順で UI 資産を活用する。

| 優先順 | 条件 | アクション |
|:---:|:---|:---|
| **1** | プロジェクト既存の UI コンポーネント / デザインシステムがある | 既存のトークン・共通コンポーネント（`components/ui/` 等）に最優先で準拠し、不足分のみ補完 |
| **2** | ワークスペース内に `snippets/html/ui/` が存在する | 該当 HTML スニペット（Input, DataTable, Modal, Toast 等）をベースに対象フレームワークへ変換・トークン適用 |
| **3** | 上記いずれも存在しない（新規設計） | `front-design` でビジュアル戦略を策定し、`ui-design` の原則に従いセマンティック HTML + CSS 変数で新規設計 |

### 4b. 視覚的階層・スタイル基盤適応・耐久レイアウト設計

- **視覚的階層 & スタイル単一情報源**: Primary / Secondary / Tertiary の 3 段階。**Tailwind CSS 環境では Tailwind のテーマ・ユーティリティスケールを正本**とし（不要な生 `:root` CSS を二重作成しない）、CSS Modules / Vanilla CSS 環境では CSS 変数で全色・余白を定義する（ハードコード色値禁止、WCAG AA コントラスト比 `4.5:1` 以上）。
- **実データ耐久レイアウト（[frontend-engineering](../frontend-engineering/SKILL.md) 連携）**:
  - カードグリッドは本文長やタグ数が異なっても高さと下端が揃う構造（`h-full flex-col` + `mt-auto`、要約 `line-clamp`、横並び `min-w-0`）を設計に含める。
  - 一括操作バーは選択有無で一覧を押し下げない（sticky / フローティング配置 + 下端余白確保）。長時間処理 UI は「閉じても処理継続」を明示。`position: fixed` ツールチップは [ui-design](../ui-design/SKILL.md) `component-patterns.md` §9 に準拠。
- **レスポンシブ**: Mobile First → Tablet（`768px`）→ Desktop（`1024px+`）。タッチターゲット `44px`（アイコンボタン最小 `36px`）以上、スペーシングは `4px` スケール基準。

**Phase 4 チェックリスト**:
- [ ] 視覚的階層（3 段階）とプロジェクトのスタイル正本（Tailwind スケールまたは CSS 変数）が定義され、ハードコード色値がない
- [ ] WCAG AA（コントラスト比 4.5:1 以上）およびタッチターゲット（44px 以上）を満たしている
- [ ] 全コンポーネントの状態（デフォルト/ホバー/フォーカス/ローディング/空/エラー）とレスポンシブ（2 ブレイクポイント以上）が設計されている
- [ ] 4a の優先順位に従い、既存 UI 資産またはスニペット（存在時）の活用方針が特定されている

### R4: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **スタイル正本 & WCAG AA 準拠** | プロジェクトのスタイル正本（Tailwind スケールまたは CSS 変数）に統一されハードコード色値がなく、コントラスト比 4.5:1 以上・タッチターゲット 44px 以上・状態表現漏れがないか |
| **Phase 2-3 および既存 UI 資産との整合** | UX 原則・Phase 3 コンポーネント構成と 1:1 対応し、既存デザインシステム等との統一感があるか |

---

## Phase 5: コード実装 & テスト（effective-typescript / frontend-engineering / robust-python + test に委譲）

> **Must-First スライシングで常に動く状態を保ち、ドメイン層 TDD と宣言的 UI 原則で品質を証明する**

### 5a. スタック・レイヤ別実装ルール

Phase 0a で特定したスタックに応じ、以下の核心ルールを適用する（TS 詳細は [typescript-implementation-guide.md](references/typescript-implementation-guide.md) 参照）。

| レイヤ / スタック | 委譲スキル | 核心ルール |
|:---|:---|:---|
| **TypeScript 型・ロジック基盤** | [effective-typescript](../effective-typescript/SKILL.md) | 判別共用体で有効な状態のみ表現（boolean フラグ乱立禁止）、`any`・`enum` 禁止、公開 API 戻り値型明示、`readonly` による非破壊保証、`never` 網羅性チェック |
| **宣言的 UI・状態・a11y（React 等）** | [frontend-engineering](../frontend-engineering/SKILL.md) | **最小 State + 派生値の純粋関数導出（`useState + useEffect` 二重管理禁止）**、規模適応の分割粒度、耐久レイアウト（`h-full flex-col` / `line-clamp` / `min-w-0`）、非送信 `<button type="button">`・`aria-label`・`<button>` 非ネスト/伝播分離、Empty State & 外部ストレージ `try/catch` + 型ガード防御 |
| **バックエンド・API・DB・認可（Node.js / Python 等）** | [backend-engineering](../backend-engineering/SKILL.md) | **AuthN デフォルト拒否 & AuthZ/テナント境界（IDOR 防止）**、スキーマ単一情報源・統一エラー（内部情報非露出）、Tx 内外部 HTTP 禁止・条件付き更新/冪等性、Expand & Contract 無停止マイグレーション・`limit` 上限・N+1 排除、外部 I/O タイムアウト、構造化ログ・起動時環境変数検証 |
| **Python バックエンド等**（検出時） | [robust-python](../robust-python/SKILL.md) | 全公開境界の型アノテーション必須、`dataclass(frozen=True)` / `Enum` / `Protocol` による不変式保護、`Optional` の早期絞り込み |

### 5b. 実装順序（Must-First スライシング + ドメイン層 TDD）

途中で仕様調整や時間制約に達しても常に完動する状態を保つため、以下の 3 スライス順で積み上げる。

1. **Slice 1 — 型・定数 & ドメイン純粋関数の TDD**:
   - `types`（判別共用体・ブランド型）・`constants` を定義し型チェック通過を確認（TDD 対象外）。
   - 検索・フィルタ・ソート・集計・バリデーション等のドメイン純粋関数（`utils/`・`services/`）を **Red → Green → Refactor** で実装（[test](../test/SKILL.md) Step 1 で「取るに足らない」コードは TDD 対象外）。
2. **Slice 2 — 最小 State & Must UI 完動（耐久レイアウト・実務 a11y・エッジケース）**:
   - 規模ティアに見合った粒度で UI / コントローラ層を実装（Compact Tier では機械的な Container/Presentational 二重化や不要なバレル `index.ts` を避け、責務単位でシンプルに分割）。
   - 0 件時の Empty State（リセット導線付き）、長文耐性、`<button type="button">`、アイコン `aria-label` / `aria-pressed`、イベント伝播分離を最初から組み込む。
3. **Slice 3 — 発展機能・永続化・振る舞い/統合テスト**:
   - 詳細モーダル（`Esc` & 背景クリック閉じ）、防御的 `localStorage` / URL 同期、ソート拡張などの Should/Could 要素を段階追加。
   - UI / コントローラ層および Phase 1 テストマッピングの振る舞い・統合テストを追加し、全テスト Green を確認する。
4. **Diff Hygiene（変更の局所化 — 全スライス & QE5-4 共通）**:
   - **スコープ外の既存コードへのついでリファクタ（Drive-by Refactoring）や無関係なフォーマット変更を混ぜない**。変更差分を最小・局所化し、PR レビュー容易性とロールバック安全性を保つ。

**Phase 5 チェックリスト**:
- [ ] 型設計ルール（判別共用体、ゼロ `any`、非破壊 `readonly`、網羅性チェック / 不変式保護）を満たしている
- [ ] UI がある場合、派生状態の `useEffect` 二重管理がなく、耐久レイアウト・Empty State・実務 a11y（`type="button"`, `aria-label`, 非ネスト）・外部 I/O 防御を満たしている
- [ ] ドメイン層の公開ロジックに Red ファーストの単体テストがあり、受け入れ条件に対応する統合・振る舞いテストが実装されている
- [ ] ファイル構成と分割粒度が Phase 0c の Scale Tier および設計計画に準拠している

---

### QE5: コード品質強化ステップ（verify + test + bug-finder + bug-triage-fix + refactor + docs-sync）

実装完了後、R5 レビューに進む前に以下の順序でコード品質強化を一括実行する。

| ステップ | スキル / 手順 | 実施内容 |
|:---|:---|:---|
| **QE5-0: 検証実行（初回）** | `verify` | Phase 0a で確定し変更のある全対象パッケージに対し、`test` → `lint` → `build`（または `typecheck`）を**シェルで実際に実行**し全て成功させる（口頭合格不可） |
| **QE5-1: テスト品質レビュー** | [test](../test/SKILL.md) Step 6 | Khorikov の 4 本柱（退行保護・リファクタリング耐性・迅速性・保守性）で偽陽性や過剰モックを検出し、問題があれば修正して `verify` 再実行 |
| **QE5-2: 潜在バグ検出** | [bug-finder](../bug-finder/SKILL.md) | 新規・変更ファイルを中心に Null 安全性・境界値・ロジック・非同期競合・セキュリティ欠陥を能動スキャン（サブエージェント利用可能時は独立コンテキストでの実行を推奨） |
| **QE5-3: バグ修正** | [bug-triage-fix](../bug-triage-fix/SKILL.md) | QE5-2 で発見されたバグ（特に Critical / High）の原因特定 → 最小修正 → 回帰テスト追加を実施（0 件ならスキップ） |
| **QE5-4: 構造改善 & 退行検証** | [refactor](../refactor/SKILL.md) + `verify` | 今回変更スコープ内の本番・テストコードのコードスメルを振る舞い不変で解消し（**スコープ外へのついでリファクタ禁止**）、**完了条件として QE5-0 と同じ `verify` 全コマンドをシェルで再実行して成功を確認**。UI/API 変更があり対応環境の場合は **Runtime Smoke Check**（実画面表示・主要操作・コンソールエラーなし / API 実疎通）も実施（非対応環境は `N/A（理由）` を記録） |
| **QE5-5: Docs Sync** | [docs-sync-guide.md](references/docs-sync-guide.md) | Phase 0d で Docs Sync 有効時、コード確定後のタイミングで永続 doc（`specs/` / `docs/`）の差分更新・ADR ファイル永続化・インデックス更新を実施 |

> **役割分担**: ドメイン層の退行防止は TDD 単体テストが主役、`bug-finder` は非同期競合・セキュリティ・境界抜けの補完および UI/コントローラ層のリスク検出を担う。

### R5: フェーズレビュー（review に委譲）

| レビュー観点 | 検証内容 |
|:---|:---|
| **設計準拠（Semantic Drift）& 要件充足** | Phase 1 の全受け入れ条件を満たし、Phase 3-4 の設計・ADR・デザイントークンから逸脱していないか |
| **型安全・コード品質・アクセシビリティ** | 型規約違反や不適切なエラー処理がなく、セマンティック HTML・コントラスト・モーション配慮が実装されているか |
| **テスト品質 & verify 実行証跡** | 振る舞いベースのテストで境界値・異常系が網羅され、対象パッケージの `test` / `lint` / `build` がシェル実行で全て exit 0 になっているか |
| **Docs ↔ 実装整合** | Docs Sync 有効時、QE5-5 で対応 doc・永続 ADR・インデックスが実装と一致しているか |

---

## Phase 6: 最終統合レビュー & コミットメッセージ案

> **「完璧であると論理的に証明できない限り承認しない」— Trust, but Verify**

R0〜R5 と QE5 を通過した全成果物に対し、最終動作確認と Phase 横断の統合レビューを実施する（サブエージェント利用可能時は、`git diff`・受け入れ条件・チェック基準のみを渡した**独立コンテキストでのレビュー**を推奨）。詳細基準は [review-criteria-detail.md](references/review-criteria-detail.md) を参照。

### 6a. 最終検証確認（QE6-0）

QE5-5（Docs Sync）や R5 指摘の微修正後に取りこぼしがないことを保証するため、変更対象パッケージの `verify`（`test` / `lint` / `build` および対応環境時の Runtime Smoke Check）が最新状態で全て成功していることを最終確認する（QE5-4 以降にコード変更が一切ない場合はその結果証跡の照合、1 行でもコード変更があればシェルで再実行必須）。

### 6b. 設計・ドキュメント横断レビュー（review Part A）

- **A-1 要件カバレッジ**: Phase 1 の全受け入れ条件（Lite `extend` は既存回帰なし、Lite `modify-breaking` は新旧互換条件）が実装・テストと 1:1 で満たされているか。
- **A-2 章間整合性**: Phase 1〜5 の全成果物（フロー・ADR・トークン・実装）間に矛盾がないか。
- **A-3 数値・データの妥当性**: 応答性目標値・ブレイクポイント・コントラスト比（4.5:1 以上）に根拠があるか。
- **A-4 可読性**: 第三者が設計意図と ADR の判断根拠を追跡できるか。
- **A-5 Docs ↔ Code 整合**: Docs Sync 有効時、永続ドキュメントと実装に乖離や幽霊仕様がないか（無効時は N/A）。

### 6c. コード横断レビュー（review Part B）

- **B-1 Semantic Drift**: ファイル構成・命名・データフロー・UI 状態が Phase 3-4 設計と一致しているか。
- **B-2 Accounting Integrity**: 通貨・集計・丸め・タイムゾーン処理に浮動小数点誤差や二重計上がないか。
- **B-3 Edge Case Attack**: Null/空データ・境界値・並行操作（二重送信等）・不正入力（XSS / インジェクション）に耐えるか。
- **B-4 Privacy Violation**: ログに PII、エラー出力に内部情報、クライアント側にシークレットが露出していないか。
- **B-5 Performance**: N+1 クエリ、不要な再レンダリング、未制御の大量データ読み込みがないか。
- **B-6 Test Coverage**: ドメイン層テスト・異常系/境界値・振る舞い検証・テスト全件パス（Red 残存なし）を満たすか。
- **B-7 Build, Lint & Runtime Smoke**: `git diff` 上の全変更対象パッケージで `verify`（test / lint / build）がシェル実行済みかつ成功し、UI/API 変更時は対応環境で Runtime Smoke Check を実施済み（非対応環境は N/A 記録）であるか。

### 6d. 判定と差し戻しフロー（最大 2 回）

| 判定 / 差し戻し事由 | アクション |
|:---|:---|
| **Approved**（Critical = 0, Major = 0） | **Phase 6e**（コミットメッセージ案生成）へ進む |
| **Rejected — コード / テスト不備** | Phase 5 へ差し戻し → 修正 → **QE5 再実行** → R5 → Phase 6 再審査 |
| **Rejected — 設計不整合** | Phase 3 または 4 へ差し戻し → 該当 R レビュー → Phase 5 + QE5 → Phase 6 再審査 |
| **Rejected — 永続 doc 不整合** | QE5-5（Docs Sync）へ差し戻し → doc 修正 → R5 → Phase 6 再審査 |
| **Rejected — 要件不足** | Phase 1 へ差し戻し → R1 → 後続 Phase 再実行（差し戻し 3 回目発生時は Phase 0 でスコープ再合意） |

### Phase 6e: 設計判断サマリー（Rationale）& コミットメッセージ案生成

Phase 6 `Approved` 後、最終応答の末尾に **① 設計判断サマリー** と **② コピー可能なコミットメッセージ案** を含める（品質ゲート対象外。**ユーザーが明示依頼するまで `git commit` は実行しない**。Phase 0b リダイレクト時は出力しない）。

1. **設計判断サマリー（PR レビュー説明兼用 — 4〜6 行）**:
   - PR レビュー説明・顧客への納品共有・ライブコーディングの口頭解説にそのまま使えるよう、以下を簡潔に要約する：
     - **状態・データ・契約設計**: 何を単一情報源（最小 State / API スキーマ境界）とし、何を純粋関数・派生値として導出したか。
     - **分割粒度・影響範囲（Blast Radius）**: なぜこのモジュール/コンポーネント境界にしたか、既存機能への波及範囲と最小差分の確認結果。
     - **エッジケース・本番耐性（a11y / Production Readiness）**: 0 件・長文・a11y・認可境界・冪等性・タイムアウト・外部 I/O 異常への防御点。
     - **検証証跡 & ロールバック方針**: 実行した `verify`（test/lint/build/Runtime Smoke）の結果、および DB・契約・本番影響がある場合の安全な戻し方。
     - **優先順位とトレードオフ**: スコープ・時間制約の中で何を優先し、何を意図的にシンプルに保った（または次フェーズへ切り分けた）か。
2. **コミットメッセージ案（`git diff` が空でない場合）**:
   - `git status`、`git diff`、`git log -10 --oneline` を確認し、対象リポジトリの直近 `git log` の言語（日本語 / 英語）および規約（Conventional Commits の有無）に合わせて 1〜2 文で「なぜ・何の価値を追加/変更したか」を記述する（`.env` 等の除外対象があれば注記）。
   - `## 設計判断サマリー` と `## コミットメッセージ案`（コードブロック + `> コミットは行っていません。...`）を出力する（テンプレートは [phase-output-templates.md](references/phase-output-templates.md) 参照）。

**Phase 6 チェックリスト**:
- [ ] QE5（bug-finder Critical/High=0、refactor 後の退行 verify 合格、有効時の Docs Sync）および QE6-0 最終確認が完了している
- [ ] Part A（A-1〜A-5）および Part B（B-1〜B-7、UI 実装時は Frontend State & Interaction 基準、API/DB/サーバー実装時は Backend & Production Readiness 基準含む）に全て合格し、Critical = 0 件・Major = 0 件である
- [ ] Phase 1 の全受け入れ条件が満たされ、成果物に機密情報（PII / シークレット）が含まれていない
- [ ] 設計判断サマリー（4〜5 行）および（`git diff` がある場合）対象リポジトリの `git log` スタイルに合わせたコミットメッセージ案を最終応答に含めた

---

## Quick Examples

詳細な 9 シナリオ（Full Path / Lite `extend` / `modify-breaking` / `legacy-integration` / バックエンド専任）および Troubleshooting 全表は [examples-and-troubleshooting.md](references/examples-and-troubleshooting.md) を参照。

- **例 1: 新規 UI + ロジック追加（Full Path）** — 「ダッシュボードに月次売上グラフ（棒/折れ線切替）を追加して」
  `Phase 0`（`greenfield-new`、環境検出で Next.js + Vitest + ESLint 特定）→ `R0` → `Phase 1`（受け入れ条件 + テストマッピング + グラフライブラリ調査）→ `R1` → `Phase 2`（Hick's Law + Doherty `< 100ms`）→ `R2` → `Phase 3`（3 層設計 + Recharts 採用 ADR + テスト戦略 ADR）→ `R3` → `Phase 4`（CSS 変数トークン + 既存 UI 資産活用）→ `R4` → `Phase 5`（集計 `utils` を TDD、`SalesChart` 実装後に振る舞いテスト）→ `QE5`（verify → test 4本柱 → bug-finder → refactor + verify → Docs Sync）→ `R5` → `Phase 6`（横断レビュー Approved）→ `Phase 6e`（コミットメッセージ案出力）。
- **例 2: 既存 API への後方互換フィールド追加（Lite Path `extend`）** — 「ユーザー API に `lastLoginAt` を追加して」
  `Phase 0`（`extend`、Phase 2/4 スキップ、Phase 1/3 差分簡略化）→ `R0` → `Phase 1`（差分条件 + 既存回帰テスト要件）→ `R1` → `Phase 3`（DTO 拡張 ADR + テスト戦略 ADR）→ `R3` → `Phase 5`（DTO 変換 TDD + 既存テスト Green 維持 + 契約テスト）→ `QE5`（verify + bug-finder + refactor + API 仕様書 Docs Sync）→ `R5` → `Phase 6`（既存契約退行なし確認 Approved）→ `Phase 6e`。

---

## Decision Criteria

| 要求の性質・条件 | 推奨スキル / パス |
|:---|:---|
| 新規機能の要件定義 → UX/アーキ/UI 設計 → 実装 → 検証まで一括実行（1-3 日規模） | **implementation-flow（Full: `greenfield-new`）** |
| 既存機能への非破壊拡張 / API 契約破壊 / レガシー段階移行 | **implementation-flow（Lite: `extend` / `modify-breaking` / `legacy-integration`）** |
| 再現可能な不具合の調査・修正のみ | → **[bug-triage-fix](../bug-triage-fix/SKILL.md)**（Phase 0b でリダイレクト） |
| 新機能なしのパフォーマンス・UX・コード品質改善のみ | → **[improve-flow](../improve-flow/SKILL.md)**（Phase 0b でリダイレクト） |
| 複数機能の大規模バックログ分解・MVP 策定 | → 先に **[story-map](../story-map/SKILL.md)** / **[distill](../distill/SKILL.md)** で分解後、機能ごとに本スキルを実行 |
| 調査のみ / デザインのみ / アーキ評価のみ / 単体レビューのみ | → `deep-research` / `ui-design` / `software-architecture` / `review` を個別実行 |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [work-type-routing.md](references/work-type-routing.md) | Phase 0b 作業種別判定・Lite Path 3 種マトリクス・エスカレーション規則 |
| [phase-output-templates.md](references/phase-output-templates.md) | Phase 0〜6e の全成果物テンプレート・ADR テンプレート集 |
| [typescript-implementation-guide.md](references/typescript-implementation-guide.md) | 型設計パターン・TDD 実装順序・汎用 `verify`（静的 + Runtime Smoke）実行規約・CSS/コンポーネント実装例 |
| [review-criteria-detail.md](references/review-criteria-detail.md) | Phase 6 横断レビュー詳細基準（Part A: A-1〜A-5 / Part B: B-1〜B-7 / TS・UI 品質） |
| [ux-architecture-integration.md](references/ux-architecture-integration.md) | Laws of UX 適用マトリクス・感情設計・アーキテクチャ特性導出・3 層構成テンプレート |
| [docs-sync-guide.md](references/docs-sync-guide.md) | Phase 0d Docs Root 検出、QE5-5 差分同期、ADR 永続化規則 |
| [examples-and-troubleshooting.md](references/examples-and-troubleshooting.md) | 実践シナリオ 9 例（Full / Lite / バックエンド専任）とトラブルシューティング全表 |

### Phase 別の委譲・連携スキル

| スキル | 連携タイミング | 役割 |
|:---|:---|:---|
| [deep-research](../deep-research/SKILL.md) | Phase 1 | 類似実装・技術制約・UX パターン調査（深さ: 概要〜標準） |
| [ux-psychology](../ux-psychology/SKILL.md) | Phase 2 | Laws of UX 2-4 法則に基づくユーザーフロー・感情・応答性・倫理設計 |
| [flow-architecture](../flow-architecture/SKILL.md) / [software-architecture](../software-architecture/SKILL.md) / [decision-framework](../decision-framework/SKILL.md) | Phase 3 | ドメイン境界分析、アーキテクチャ特性抽出・3 層設計、トレードオフ分析・ADR 記録 |
| [ui-design](../ui-design/SKILL.md) / [front-design](../front-design/SKILL.md) | Phase 4 | 視覚的階層・デザイントークン（Tailwind スケールまたは CSS 変数）・レスポンシブ設計 |
| [frontend-engineering](../frontend-engineering/SKILL.md) | Phase 4, 5, R5, Phase 6 | 最小 State・派生値導出（`useEffect` 二重管理禁止）・規模別コンポーネント粒度・実データ耐久レイアウト・実務 a11y・外部境界防御 |
| [backend-engineering](../backend-engineering/SKILL.md) | Phase 3, 5, R5, Phase 6 | 認証/認可・テナント境界（IDOR 防止）・API 契約・トランザクション/冪等性・Expand & Contract マイグレーション・タイムアウト・構造化ログ |
| [effective-typescript](../effective-typescript/SKILL.md) / [robust-python](../robust-python/SKILL.md) | Phase 5 | スタックに応じた型安全設計・不変式保護・イディオム準拠の実装 |
| [test](../test/SKILL.md) | Phase 1, 3, 5, QE5-1, Phase 6 | テストマッピング、テスト戦略 ADR、ドメイン層 TDD、振る舞いテスト、4 本柱レビュー |
| [bug-finder](../bug-finder/SKILL.md) / [bug-triage-fix](../bug-triage-fix/SKILL.md) | Phase 0b / QE5-2〜3 | `bug-fix` リダイレクト先、および実装コードの潜在バグ能動検出と最小修正 |
| [refactor](../refactor/SKILL.md) | Phase 5b / QE5-4 | TDD Refactor ステップおよびバグ修正後の構造改善（完了後に verify 退行検証） |
| [review](../review/SKILL.md) | R0〜R5, Phase 6 | 各フェーズゲート（R0〜R5）と最終横断統合レビュー（Part A + Part B） |
| [improve-flow](../improve-flow/SKILL.md) | Phase 0b（姉妹連携） | `perf-only`（新機能なしの既存改善）リダイレクト先、および新規設計判明時の相互エスカレーション |
| [story-map](../story-map/SKILL.md) / [distill](../distill/SKILL.md) / [diagram](../diagram/SKILL.md) / [code-walkthrough](../code-walkthrough/SKILL.md) / [repo-spec](../repo-spec/SKILL.md) | 前段・補助 | 大規模要件分解（story-map/distill）、図解生成（diagram）、既存コード・特定処理の軽量読解（code-walkthrough）、広範な陳腐化仕様の初期逆生成（repo-spec） |
| [sql-database-design](../sql-database-design/SKILL.md) / [llm-app-engineering](../llm-app-engineering/SKILL.md) / [e2e-testing](../e2e-testing/SKILL.md) / [security-audit](../security-audit/SKILL.md) / [performance-profiling](../performance-profiling/SKILL.md) / [ci-cd-devops](../ci-cd-devops/SKILL.md) / [cloud-iac](../cloud-iac/SKILL.md) / [incident-response](../incident-response/SKILL.md) | 専門補助・運用連携 | OLTP 設計（sql-database-design）、AI/RAG 実装（llm-app-engineering）、E2E 自動化（e2e-testing）、セキュリティ監査（security-audit）、定量性能計測（performance-profiling）、CI/CD（ci-cd-devops）、クラウド IaC（cloud-iac）、本番障害止血（incident-response） |
