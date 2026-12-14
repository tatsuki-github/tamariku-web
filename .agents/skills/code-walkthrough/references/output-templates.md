# Code Walkthrough 出力テンプレート集

[code-walkthrough](../SKILL.md) の 4 モードそれぞれで使用する軽量・構造化出力テンプレート。

---

## Mode A: 処理トレース（Vertical Slice Trace）

```markdown
## 3 行要約（TL;DR）
- **起点**: [UI 操作 / API エンドポイント / CLI コマンド]
- **中心処理**: [何を検証・変換・永続化しているか]
- **結果**: [レスポンス / 画面遷移 / 副作用]

## 処理フロー図

\`\`\`mermaid
sequenceDiagram
    participant UI as [呼び出し元]
    participant API as [コントローラ/ルート]
    participant SVC as [サービス/ドメイン]
    participant DB as [DB/外部API]
    UI->>API: [リクエスト]
    API->>SVC: [呼び出し]
    SVC->>DB: [クエリ/通信]
    DB-->>UI: [結果返却]
\`\`\`

## ステップ詳細（`file:line` 根拠付き）

| # | レイヤ | 箇所 | 処理内容 | データ / 状態変化 |
|:--|:--|:---|:---|:---|
| 1 | Entry | [file.ts](file:///abs/path#L10-L25) | [処理] | [入力 → 変化] |
| 2 | Domain | [service.ts](file:///abs/path#L40-L68) | [処理] | [状態遷移] |
| 3 | Data | [repo.ts](file:///abs/path#L15-L30) | [処理] | [永続化] |

## 異常系・分岐
- **[条件 1]**: [どこで捕捉され、どう返るか（`file:line`）]

## 初見でハマる罠（Gotchas）
1. **[罠タイトル]**（[file.ts#L50](file:///abs/path#L50)）: [何が暗黙に起きているか]

## 次のアクション
- さらに深掘りするなら: [関連ファイル]
- 改修・修正に進む場合: `implementation-flow` / `bug-triage-fix`
```

---

## Mode B: モジュール / 関数解読（Deep Read）

```markdown
## 3 行要約（TL;DR）
- **責務**: [このモジュール/関数が担う 1 つの役割]
- **入出力**: `[InputType]` → `[OutputType]`
- **主な呼び出し元**: [呼び出し元 1〜3 箇所（`file:line`）]

## 内部構造と処理ステップ
1. **前提チェック / 正規化**（[file.ts#L12-L24](file:///abs/path#L12-L24)）: [内容]
2. **コア変換 / 分岐**（[file.ts#L26-L55](file:///abs/path#L26-L55)）: [内容]
3. **副作用 / 戻り値生成**（[file.ts#L57-L70](file:///abs/path#L57-L70)）: [内容]

## 副作用 & エッジケース
- **副作用**: [DB / State / 外部通信 / なし]
- **境界条件**: [null / 空 / 0 / 例外時の挙動]

## 初見でハマる罠（Gotchas）
1. **[罠タイトル]**（[file.ts#L42](file:///abs/path#L42)）: [注意点]
```

---

## Mode C: 変更意図・履歴解読（Diff & Git Archeology）

```markdown
## 3 行要約（TL;DR）
- **変更の目的（Why）**: [コミット / PR / 履歴から読み取れる背景]
- **何が変わったか（What）**: [Before → After の核心]
- **影響範囲（Blast Radius）**: [影響を受ける機能・呼び出し元]

## 変更マップ（関心事別）

| 区分 | ファイル | Before → After | 意図 |
|:---|:---|:---|:---|
| コア | [file.ts](file:///abs/path) | [変更概要] | [なぜ必要か] |
| テスト | [file.test.ts](file:///abs/path) | [検証追加] | [退行防止対象] |

## 履歴・設計背景（Chesterton's Fence）
- 導入コミット `[hash]`（YYYY-MM-DD）: [元の制約や障害対応の文脈]

## レビュー / 改修時の注目点（Gotchas）
1. **[注目点]**: [確認すべき境界条件や暗黙の依存]
```

---

## Mode D: 最短オンボーディング地図（Quick Reading Map）

```markdown
## 3 行要約（TL;DR）
- **この領域の役割**: [ディレクトリ/機能群が担当する責務]
- **アーキテクチャの型**: [例: Route → Service → Repository / Page → Hook → Pure Utils]
- **把握の目安**: まず下の 3〜5 ファイルを読めば全体像が掴めます

## 最初に読むべき順番（Reading Order）

| 順 | ファイル | 役割 | ここで押さえる 1 点 |
|:--:|:---|:---|:---|
| 1 | [types.ts](file:///abs/path) | 型・ドメインモデル | [中心となるエンティティ/状態] |
| 2 | [routes.ts](file:///abs/path) | エントリポイント | [公開エンドポイント/画面一覧] |
| 3 | [service.ts](file:///abs/path) | ビジネスロジック | [核となるルール・認可境界] |
| 4 | [client.ts](file:///abs/path) | 外部 I/O / DB | [永続化・外部 API の境界] |

## 全体データフロー（簡易）
`[Entry]` → `[Validation/Auth]` → `[Domain Logic]` → `[DB/External]`

## 初見でハマる罠（Gotchas）
1. **[罠タイトル]**（[file.ts#L10](file:///abs/path#L10)）: [暗黙の規約や例外ルール]
```
