# 📂 Skills Index

> `.agents/skills/` に収録されたスキルのカテゴリマップ。
> エンジニアリングワークフロー（Phase 0〜4）に沿った 10 カテゴリで整理しています。
>
> 本リポジトリ（[tatsuki-github/implementation](https://github.com/tatsuki-github/implementation) / Author: Tatsuki Tsuchiyama）で管理する、
> アジャイル開発・実装向けの汎用スキルセット（45 スキル）です。

---

## カテゴリ俯瞰

```mermaid
flowchart LR
    subgraph CAP["📥 capture"]
        S1[pdf-convert]
    end
    subgraph DES["📐 design"]
        S36[req-elicit]
        S2[distill]
        S12[story-map]
        S4[diagram]
        S15[data-arch]
        S17[software-architecture]
        S18[flow-architecture]
        S19[decision-framework]
        S20[prompt-craft]
        S21[html-slide-gen]
        S28[article-craft]
    end
    subgraph DOC["📚 documentation"]
        S34[repo-spec]
        S45[code-walkthrough]
    end
    subgraph DEV["🔨 develop"]
        S6[effective-typescript]
        S7[robust-python]
        S43[frontend-engineering]
        S44[backend-engineering]
        S46[sql-database-design]
        S51[llm-app-engineering]
        S11[ui-design]
        S16[front-design]
        S26[ux-psychology]
    end
    subgraph QA["🛡️ quality"]
        S8[data-validation]
        S9[test]
        S52[e2e-testing]
        S10[review]
        S31[bug-triage-fix]
        S32[bug-finder]
        S42[improve-finder]
        S35[refactor]
        S47[security-audit]
        S48[performance-profiling]
    end
    subgraph OPS["⚙️ operations"]
        S49[ci-cd-devops]
        S50[incident-response]
        S53[cloud-iac]
    end
    subgraph DBX["🔷 data-platform"]
        S22[databricks]
        S23[databricks-cloud-arch]
        S24[delta-lake]
        S25[unity-catalog]
    end
    subgraph RSC["🔍 research"]
        S29[deep-research]
    end
    subgraph TLG["🔧 tooling"]
        S14[agent-craft]
        S27[skill-forge]
    end
    subgraph WFL["🚀 workflow"]
        S30[implementation-flow]
        S33[improve-flow]
    end

    S36 --> S12
    S36 --> S2
    S36 -.->|補助| S15
    S29 --> S28
    S29 --> S2
    S29 -.->|補助| S15
    S1 --> S2
    S2 --> S12
    S2 --> S4
    S12 --> S10
    S6 --> S10
    S7 --> S10
    S11 --> S6
    S11 --> S16
    S11 --> S10
    S26 --> S11
    S26 --> S16
    S26 --> S10
    S9 --> S10
    S8 -.->|補助| S2
    S8 -.->|補助| S10
    S15 --> S22
    S22 --> S24
    S22 --> S25
    S22 --> S23
    S15 --> S4
    S27 -.->|補助| S14
    S27 -.->|補助| S10
    S2 --> S28
    S2 --> S34
    S34 --> S10
    S34 -.->|後工程| S33
    S45 -.->|補助| S30
    S45 -.->|全体化| S34
    S28 --> S10
    S4 -.->|補助| S28
    S29 --> S30
    S26 --> S30
    S11 --> S30
    S16 --> S30
    S6 --> S30
    S43 --> S30
    S43 --> S33
    S43 --> S10
    S44 --> S30
    S44 --> S33
    S44 --> S10
    S46 --> S44
    S46 --> S30
    S47 -.->|監査| S44
    S47 -.->|監査| S49
    S48 -.->|DB接続| S46
    S48 --> S33
    S50 -.->|恒久修正| S31
    S50 -.->|再発防止| S49
    S51 --> S44
    S51 -.->|監査| S47
    S52 -.->|CI統合| S49
    S53 --> S49
    S53 -.->|監査| S47
    S10 --> S30
    S31 --> S10
    S31 --> S9
    S9 -.->|委譲| S31
    S32 --> S31
    S32 --> S9
    S35 --> S9
    S35 --> S31
    S35 -.->|後工程| S32
    S32 -.->|前工程| S35
    S30 -.->|品質ゲート| S32
    S32 --> S33
    S26 --> S33
    S11 --> S33
    S16 --> S33
    S6 --> S33
    S10 --> S33
    S29 -.->|補助| S33
    S31 --> S33
    S33 -.->|姉妹| S30

    style CAP fill:#3498db,color:#fff,stroke:#2980b9
    style RSC fill:#e74c3c,color:#fff,stroke:#c0392b
    style DES fill:#9b59b6,color:#fff,stroke:#8e44ad
    style DOC fill:#8e44ad,color:#fff,stroke:#6c3483
    style DEV fill:#e67e22,color:#fff,stroke:#d35400
    style QA fill:#27ae60,color:#fff,stroke:#1e8449
    style DBX fill:#2c3e50,color:#fff,stroke:#1a252f
    style TLG fill:#7f8c8d,color:#fff,stroke:#6c7a7d
    style WFL fill:#1abc9c,color:#fff,stroke:#16a085
```

---

## 📥 capture — 情報取り込み

顧客から受領した資料をテキスト化し、後続工程で分析可能な形にする。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [pdf-convert](pdf-convert/SKILL.md) | v2.0.0 | PDF/DOCX/PPTX を Markdown に変換。Docling によるローカル処理、OCR 対応 | 「PDF を変換して」「inbox に取り込んで」 |

---

## 🔍 research — 調査・リサーチ

テーマに対して多段階の自律調査を行い、エビデンスベースの調査レポートを生成する。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [deep-research](deep-research/SKILL.md) | v1.0.0 | Web 検索・文献探索を多段階に自律実行し、ChatGPT/Gemini Deep Research 相当の包括的調査レポートを生成。ソース信頼性評価・バイアス検出付き | 「Deep Research して」「徹底的に調査して」「市場調査して」 |

---

## 📐 design — 上流設計

要件の整理・構造化からアーキテクチャ設計、図面生成まで。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [req-elicit](req-elicit/SKILL.md) | v1.0.0 | 曖昧な要求・要望から要件定義に必要な詳細を引き出す優先度別質問リストを生成。機能・非機能・データ・制約の 5 軸で網羅 | 「要件ヒアリングの質問を作って」「ざっくりした要求から質問リストを出して」「要望を要件にして」 |
| [distill](distill/SKILL.md) | v5.0.0 | ソース資料（inbox）→ 構造化仕様（notes）への蒸留。用語集・ドメインモデル・ビジネスルール策定 | 「inbox を notes に蒸留して」「ドメインモデルを作成して」 |
| [story-map](story-map/SKILL.md) | v2.0.0 | Jeff Patton 型ユーザーストーリーマッピング。ペルソナ抽出・フィーチャー洗い出し・リリース計画策定 | 「ストーリーマップを作成して」「MVP を定義して」「リリース計画を策定して」 |
| [diagram](diagram/SKILL.md) | v2.0.0 | draw.io 図面（.drawio）の自動生成。Azure/AWS クラウドアイコン対応 | 「アーキテクチャ図を描いて」「ER 図を作って」 |
| [data-arch](data-arch/SKILL.md) | v1.0.0 | 『Deciphering Data Architectures』に基づく 6 種アーキテクチャ比較評価・ADS 実施・データモデリング | 「データアーキテクチャを選定して」「DWH を設計して」 |
| [software-architecture](software-architecture/SKILL.md) | v1.1.0 | 『Fundamentals of Software Architecture』に基づく 9 種スタイル選定・特性抽出・Quantum 分析・ADR | 「アーキテクチャを設計して」「モノリスかマイクロサービスか判断したい」 |
| [flow-architecture](flow-architecture/SKILL.md) | v1.1.0 | Wardley Mapping × DDD × Team Topologies 統合による変更フロー最適化・社会技術システム設計 | 「フローアーキテクチャを設計して」「チームとアーキテクチャを最適化して」 |
| [decision-framework](decision-framework/SKILL.md) | v1.1.0 | ADR ライフサイクル管理、重み付き多軸トレードオフ比較、DACI/RACI、リスクストーミング | 「ADR を管理したい」「トレードオフを分析して」「リスク評価をして」 |
| [prompt-craft](prompt-craft/SKILL.md) | v1.0.0 | LLM プロンプトの目的分析・ペルソナ・構造設計・Few-shot 作成・反復テスト・品質検証 | 「プロンプトを作って」「システムプロンプトを設計して」 |
| [article-craft](article-craft/SKILL.md) | v1.0.0 | 記事全般（ブログ、解説、オピニオン、ケーススタディ等）の企画・構成・執筆・品質検証 | 「記事を書いて」「ブログを作成して」「コラムを書いて」 |
| [html-slide-gen](html-slide-gen/SKILL.md) | v1.0.0 | プレゼン用 HTML スライドを単一 HTML で生成。snippets/html/ui のコンポーネントを参照して Tailwind CDN で出力 | 「HTMLスライドを作って」「プレゼン用スライドを生成して」「html-slide-gen でスライドを」 |

---

## 📚 documentation — 仕様書生成・文書化

既存コードベースや成果物を解析し、保守・引き継ぎ可能な仕様書を体系的に生成する。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [repo-spec](repo-spec/SKILL.md) | v1.0.0 | 既存リポジトリをリバースエンジニアリングし、システム概要・アーキテクチャ・API・データモデル・設定・デプロイメントの仕様書を生成 | 「このリポジトリの仕様書を作って」「コードから仕様を起こして」「レガシーコードの仕様を把握したい」 |
| [code-walkthrough](code-walkthrough/SKILL.md) | v1.0.0 | 日常のコードリーディング・特定機能の処理トレース・PR/git 履歴解読・初見ディレクトリの最短オンボーディング（Read-only・`file:line` 根拠付き） | 「このコードを読んで解説して」「処理の流れを追って」「このPRの変更意図を読み解いて」「どこから読めばいい？」 |

---

## 🔨 develop — 実装支援

書籍ベースのベストプラクティスを適用し、保守性の高いコードを書く。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [effective-typescript](effective-typescript/SKILL.md) | v1.0.0 | 『Effective TypeScript 第 2 版』（83 項目）に基づく TS 設計・レビュー | 「TS のコードをレビューして」「any を減らしたい」 |
| [frontend-engineering](frontend-engineering/SKILL.md) | v1.0.0 | 宣言的 UI（React/Next.js 等）の最小 State・派生値導出（`useEffect` 二重管理禁止）・規模別コンポーネント粒度・Tailwind/CSS 耐久レイアウト・実務 a11y 規約 | 「React コンポーネントを設計して」「状態管理を見直して」「崩れないカードグリッドを作って」 |
| [backend-engineering](backend-engineering/SKILL.md) | v1.0.0 | バックエンド・API・DB の認証認可（IDOR 防止）・API 契約・トランザクション/冪等性・無停止マイグレーション・外部 I/O タイムアウト・構造化ログ | 「バックエンドを実装して」「認可チェックを入れて」「冪等性を実装して」「安全なDBマイグレーションを設計して」 |
| [sql-database-design](sql-database-design/SKILL.md) | v1.0.0 | OLTP（PostgreSQL/MySQL）の論理・物理設計、複合インデックス、`EXPLAIN ANALYZE` 最適化、ロック・デッドロック回避、Keyset ページネーション | 「DBスキーマを設計して」「インデックスを設計して」「EXPLAIN ANALYZEを読み解いて」「デッドロックを解消して」 |
| [llm-app-engineering](llm-app-engineering/SKILL.md) | v1.0.0 | 本番 LLM/AI アプリの構造化出力・ACL 付きハイブリッド RAG・Eval 駆動開発・インジェクション/Tool Call 防御・モデルルーティングとコスト制御 | 「LLMアプリを実装して」「RAGを設計・改善して」「AI機能のEval基盤を作って」「プロンプトインジェクション対策を入れて」 |
| [robust-python](robust-python/SKILL.md) | v1.0.0 | 『ロバスト Python』（24 章）に基づく型設計・クラス設計・拡張性改善 | 「Python のコードをレビューして」「型を設計して」 |
| [ui-design](ui-design/SKILL.md) | v1.1.0 | 『Refactoring UI』に基づく UI 設計・レビュー・改善。視覚的階層、カラー、タイポグラフィ | 「UI を改善して」「配色を決めて」 |
| [front-design](front-design/SKILL.md) | v1.1.0 | LP・ウェブサイトのフロントエンドデザイン戦略・アセット生成。カラー・タイポ・レイアウト・CSS・画像リソースガイド | 「LP を作りたい」「ウェブサイトのデザイン」「画像素材を探して」 |
| [ux-psychology](ux-psychology/SKILL.md) | v1.1.0 | 『Laws of UX』10 法則に基づく UX 心理学レビュー・設計。認知負荷・メンタルモデル・倫理デザイン | 「UX 心理学でレビューして」「認知負荷を減らしたい」 |

---

## 🛡️ quality — 品質保証

データ・テスト・成果物の品質を多角的に検証し、品質ゲートを通過させる。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [data-validation](data-validation/SKILL.md) | v3.0.0 | テーブル構造・データ品質・スキーマ整合・ルール整合・数値整合の 5 種検証 | 「テーブルの整合性をチェックして」「CSV を検証して」 |
| [test](test/SKILL.md) | v1.0.0 | Khorikov の 4 本柱で価値の高い単体テストを設計・生成・レビュー | 「単体テストを書いて」「モックの使い方を見直して」 |
| [e2e-testing](e2e-testing/SKILL.md) | v1.0.0 | Playwright 標準の E2E テスト設計・フレーキー根絶・`storageState` 認証再利用・並列安全なテストデータ分離・API 契約テスト・CI シャーディング | 「E2Eテストを書いて」「Playwrightを設計・導入して」「フレーキーなE2Eを直して」「API契約テストを設計して」 |
| [review](review/SKILL.md) | v6.0.0 | 成果物（ドキュメント・コード・設計書）のクリティカルレビュー（A-1〜A-4 / B-1〜B-6） | 「ドキュメントをレビューして」「要件カバレッジをチェックして」 |
| [bug-triage-fix](bug-triage-fix/SKILL.md) | v1.0.0 | エンドユーザーのバグ報告を受け取り、STAR 形式で構造化 → 仮説ツリーで原因特定 → 最小変更で修正 → 回帰テスト追加までの一貫したデバッグ支援 | 「バグを調査して」「ユーザーからバグ報告が来た」「エラーの原因を特定して」 |
| [bug-finder](bug-finder/SKILL.md) | v1.0.0 | バグ報告を待たず、指定リポジトリ・ディレクトリ・ファイルを能動スキャン。Null参照・競合状態・セキュリティ欠陥・ロジックエラーを検出し、重大度付き発見レポートを出力 | 「コードのバグを探して」「リポジトリを監査して」「脆弱性を探して」 |
| [improve-finder](improve-finder/SKILL.md) | v1.0.0 | 指定リポジトリ・ディレクトリ・ファイルを 7 次元（可読性・アーキ・型安全・性能・UX/UI・テスト・観測性）で能動スキャンし、優先度付き改善機会マップを出力 | 「このコードの改善点を探して」「技術的負債の場所を特定して」 |
| [refactor](refactor/SKILL.md) | v1.0.0 | コードスメル検出・技術的負債評価・Fowler パターン選定・段階的安全変更・動作検証まで一貫して実施。振る舞いを変えずに内部構造を改善 | 「リファクタリングして」「技術的負債を解消して」「DRY にして」「God Class を分割して」 |
| [security-audit](security-audit/SKILL.md) | v1.0.0 | STRIDE 脅威モデリング・OWASP Top 10/API Security 監査（IDOR・SQLi・SSRF・CSP/CORS/CSRF・シークレット・依存 SCA）を証拠付きで実施 | 「セキュリティ監査をして」「脆弱性チェックをして」「脅威モデリングをして」「CORSやCSP設定を確認して」 |
| [performance-profiling](performance-profiling/SKILL.md) | v1.0.0 | 計測駆動（Measure → Hypothesize → Change → Re-measure）で Core Web Vitals・バンドル・サーバー CPU/メモリを Before/After 定量改善 | 「パフォーマンスを計測・最適化して」「画面が重い原因を特定して」「メモリリークを調査して」 |

---

## ⚙️ operations — CI/CD・SRE・本番運用

デリバリー自動化・コンテナ基盤・本番障害の止血と再発防止を支援。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [ci-cd-devops](ci-cd-devops/SKILL.md) | v1.0.0 | GitHub Actions 高速化・OIDC 最小権限・SHA ピン留め・マルチステージ非 root Dockerfile・イミュータブル昇格と自動ロールバック設計 | 「CI/CDを設計して」「GitHub Actionsを書いて」「CIが遅いから高速化して」「Dockerfileを最適化して」 |
| [incident-response](incident-response/SKILL.md) | v1.0.0 | 本番障害の Severity 判定・止血最優先（ロールバック/Flag OFF）・観測切り分け・関係者報告・Blameless ポストモーテム作成 | 「本番障害が起きた」「500エラーが急増している」「障害の初報を書いて」「ポストモーテムを作って」 |
| [cloud-iac](cloud-iac/SKILL.md) | v1.0.0 | AWS/GCP/Azure 汎用アプリ基盤と Terraform IaC（Remote State・環境分離・Private Subnet・最小権限 IAM・破壊変更ガード・FinOps） | 「Terraformを書いて」「クラウドインフラを設計して」「IAM権限を最小化して」「terraform planをレビューして」 |

---

## 🔷 data-platform — データプラットフォーム

Databricks を中心としたデータプラットフォームの設計・構築・最適化を支援。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [databricks](databricks/SKILL.md) | v1.0.0 | Databricks プラットフォーム設計・構築（Workspace、コンピュート、Medallion Architecture、DLT/Lakeflow、MLflow、DBSQL、CI/CD） | 「Databricks の設計をして」「Medallion Architecture を設計して」 |
| [databricks-cloud-arch](databricks-cloud-arch/SKILL.md) | v1.0.0 | Databricks × AWS/Azure クラウドインフラアーキテクチャ（VPC/VNet、PrivateLink、IAM/Entra ID、Terraform、DR） | 「Databricks の VPC を設計して」「Databricks の Terraform を書いて」 |
| [delta-lake](delta-lake/SKILL.md) | v1.0.0 | Delta Lake テーブル設計・最適化・運用（Liquid Clustering、MERGE、Medallion、OPTIMIZE/VACUUM） | 「Delta Lake のテーブルを設計して」「MERGE のパフォーマンスを改善して」 |
| [unity-catalog](unity-catalog/SKILL.md) | v1.0.0 | Unity Catalog 設計・構築・移行（カタログ戦略、ABAC、Delta Sharing、Hive 移行、Terraform） | 「Unity Catalog を設計して」「Hive から UC に移行したい」 |

---

## 🔧 tooling — メタ・横断ツール

開発プロセス自体を改善するメタスキル。スキルやエージェントの設計・生成を支援。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [agent-craft](agent-craft/SKILL.md) | v1.0.0 | Claude Code カスタムエージェント（.claude/agents/）の設計・生成 | 「カスタムエージェントを作って」「エージェントを設計して」 |
| [skill-forge](skill-forge/SKILL.md) | v1.3.0 | 知識ソース（PDF/書籍）から高品質な Agent Skill（SKILL.md + references/）を一貫工程で鋳造・品質監査 | 「スキルを作って」「新しいスキルを鋳造して」「SKILL.md を生成して」 |

---

## 🚀 workflow — 統合ワークフロー

複数スキルを最適な順序で連鎖させ、エンドツーエンドの成果物を一気通貫で生成する。

| スキル | バージョン | 概要 | トリガー例 |
|:---|:---:|:---|:---|
| [implementation-flow](implementation-flow/SKILL.md) | v1.12.0 | 機能要求 → 固有ルール・Blast Radius・環境動的検出 & 作業種別×Scale Tier 判定 → 設計（R0〜R4 / R-Design + 条件付き HITL）→ Must-First & Diff Hygiene + TDD 実装 → QE5 多層品質強化（静的 + Runtime Smoke）→ PR 説明・ロールバック方針出力の一気通貫ワークフロー（16 スキル連携） | 「機能を実装して」「要件から実装まで一気にやって」「implementation-flow で作って」 |
| [improve-flow](improve-flow/SKILL.md) | v1.0.0 | 既存機能・見た目の改善要求 → 現状診断 → 課題優先付け → 改善設計 → 実装 → Before/After検証の一気通貫ワークフロー（10スキル統合） | 「このUIを改善して」「コードをリファクタリングして」「UXを洗練させたい」「improve-flow で改善して」 |

---

## Tier 分類

| Tier | スキル数 | 使用タイミング | スキル一覧 |
|:---|:---:|:---|:---|
| **Tier 1: コア** | 17 | 毎スプリント | distill, story-map, diagram, code-walkthrough, robust-python, effective-typescript, frontend-engineering, backend-engineering, sql-database-design, test, data-validation, review, bug-finder, bug-triage-fix, improve-finder, refactor, security-audit |
| **Tier 2: 設計・調査・運用** | 20 | 案件タイプ・運用局面に応じて | pdf-convert, req-elicit, data-arch, software-architecture, flow-architecture, decision-framework, prompt-craft, ui-design, ux-psychology, front-design, html-slide-gen, article-craft, repo-spec, deep-research, ci-cd-devops, incident-response, performance-profiling, cloud-iac, e2e-testing, llm-app-engineering |
| **Tier 3: データ基盤** | 4 | データ基盤案件 | databricks, databricks-cloud-arch, delta-lake, unity-catalog |
| **Tier 4: ツーリング** | 2 | レトロスペクティブ改善 / スキル生成 | agent-craft, skill-forge |
| **Tier 5: ワークフロー** | 2 | 機能開発・改善の一気通貫 | implementation-flow, improve-flow |

---

## 案件固有スキル（自動探索パス外へ分離）

他案件への横展開時に誤参照を防ぐため、特定プロジェクト専用のスキルは `.agents/project-skills/` に分離して保管しています（自動スキル探索対象外）。

| プロジェクト | 分離先 | 収録スキル |
|:---|:---|:---|
| `narekomu-ai-chatbot` | [`.agents/project-skills/narekomu-ai-chatbot/`](../project-skills/narekomu-ai-chatbot/) | `dev-workflow`, `menus-model-ops`, `ops-runbook`, `release-notes`, `workspace-env-setup` |
