# Phase 0 作業種別ルーター（work-type-routing）

implementation-flow Phase 0b で適用する作業種別判定・Lite Path・リダイレクトの詳細リファレンス。

---

## 作業種別一覧

| コード | 名称 | 実行パス | 扱い |
|:---|:---|:---|:---|
| `bug-fix` | バグ修正のみ | Redirected | [bug-triage-fix](../../bug-triage-fix/SKILL.md) へリダイレクト |
| `perf-only` | パフォーマンス/UX改善のみ | Redirected | [improve-flow](../../improve-flow/SKILL.md) へリダイレクト |
| `greenfield-new` | 新規機能（グリーンfield） | Full | Phase 1〜6 フル実行 |
| `extend` | 既存機能の非破壊拡張 | Lite | Phase 1/3 簡略化、回帰テスト必須 |
| `modify-breaking` | 破壊的 API/契約変更 | Lite | 互換性計画 + 互換性 ADR 必須 |
| `legacy-integration` | レガシーへの段階的組み込み | Lite | Strangler/Adapter ADR + スライス単位完了 |

---

## 判定手順（4 問）

Phase 0a の直後に実施。**上から順に評価し、最初に該当した種別で確定**する。

```
Q1: 再現可能な不具合か？（期待動作 vs 実際の乖離、再現手順またはログがある）
  └─ Yes → bug-fix → implementation-flow 中断 → bug-triage-fix

Q2: 新機能追加なし、既存の速さ / UX / 品質 / コード構造の改善のみか？
  └─ Yes → perf-only → implementation-flow 中断 → improve-flow

Q3: 既存コードベースへの変更か？（新規ファイル・新規モジュール追加を含む既存プロジェクト内の変更）
  └─ No → greenfield-new → Full Path

Q4: 既存の契約（API レスポンス / 型 / DB スキーマ / 公開インターフェース）を破壊するか？
  └─ Yes → modify-breaking → Lite Path
  └─ No かつレガシー層へ段階的に差し込む（Strangler / Adapter が必要）→ legacy-integration → Lite Path
  └─ それ以外 → extend → Lite Path
```

### 判定のヒント

| シグナル | 向き |
|:---|:---|
| 「〜するとエラーになる」「以前は動いていた」 | bug-fix |
| 「遅い」「使いにくい」「きれいにしたい」（新機能なし） | perf-only |
| 新規画面・新規 API・新規ドメイン概念 | greenfield-new |
| 既存 API にフィールド追加（optional）、後方互換あり | extend |
| レスポンス形式変更、必須フィールド削除、URL 変更 | modify-breaking |
| 古いモジュールを触らず新層で置き換え、段階移行 | legacy-integration |

### 迷ったとき

- バグと機能要求が混在 → **再現手順が取れる不具合部分を bug-triage-fix**、残りを別ワークフロー
- 改善 + 小さな機能追加 → **extend**（新機能は拡張として扱う）
- レガシー全置換を 1 ワークフローに → **分割**（legacy-integration をスライスごとに複数回）

---

## Lite Path: extend（非破壊拡張）

### Phase 別マトリクス

| Phase | 実行 | 内容 |
|:---|:---|:---|
| 0 | 必須 | 作業種別 `extend` 記録、既存コード調査 |
| 1 | 簡略化 | 既存実装調査 + **差分**受け入れ条件 + テストマッピング + **回帰テスト要件** |
| 2 | 部分 | **新規 UI タッチ箇所のみ**。全体 UX 再設計は不要 |
| 3 | 簡略化 | 差分コンポーネント + ADR（既存パターン踏襲）+ テスト戦略 ADR |
| 4 | 部分 | 既存デザインシステム準拠（新規トークン最小） |
| 5 | 必須 | TDD + **既存テスト Green 維持** |
| 6 | 必須 | A-1 に「**既存振る舞い退行なし**」を追加検証 |

### チェックリスト

- [ ] 既存 API / UI の契約を破壊していない
- [ ] 受け入れ条件に「既存機能が従来通り動く」が含まれる
- [ ] テストマッピングに回帰テスト（既存テストスイート Green）が含まれる
- [ ] Phase 3 ADR に「既存パターン踏襲」の根拠がある
- [ ] QE5-5（Docs Sync）: 変更箇所の doc 更新 + 回帰として既存 doc の矛盾がない

### Docs Sync 必須範囲（extend）

| 変更 | 更新対象 |
|:---|:---|
| 既存 API フィールド追加 | 該当 API doc |
| 既存 UI 変更 | 該当 page / component doc |
| 新規ファイル追加 | 新規 doc + インデックス |

---

## Lite Path: modify-breaking（破壊的変更）

### Phase 1 必須: 互換性計画

- 影響 consumer 一覧（frontend / 外部 API 利用者 / 内部呼び出し元）
- バージョニング方針（URL パス / ヘッダ / 並行稼働期間）
- マイグレーション手順とロールバック条件
- 受け入れ条件: **旧契約 deprecate** + **新契約動作** の両方

### Phase 3 必須: 互換性 ADR

テスト戦略 ADR と併記可。含める項目:

- 並行稼働（v1/v2）or 一括切替の判断と根拠
- Feature flag / 段階ロールアウトの要否
- 非採用案と理由

### Phase 別マトリクス

| Phase | 実行 | 内容 |
|:---|:---|:---|
| 1 | 必須（拡張） | 互換性計画 + テストマッピング（契約テスト / マイグレーションテスト） |
| 2 | スキップ可 | API のみ変更で UI 不変の場合 |
| 3 | 必須（拡張） | 互換性 ADR + テスト戦略 ADR |
| 4 | スキップ可 | UI 変更なしの場合 |
| 5 | 必須 | 契約テスト / マイグレーションテスト（TDD または実装後） |
| 6 | 必須（強化） | B-3: 旧クライアント互換期間中の境界値 |

### チェックリスト

- [ ] 互換性計画が Phase 1 に記載されている
- [ ] 互換性 ADR が Phase 3 に記載されている
- [ ] 並行稼働期間と deprecate スケジュールが明確
- [ ] 契約テストで新旧両方の期待値が検証されている
- [ ] QE5-5（Docs Sync）: API doc に新旧契約・deprecate スケジュールを反映。互換性 ADR を永続化

### Docs Sync 必須範囲（modify-breaking）

| 変更 | 更新対象 |
|:---|:---|
| API 契約変更 | 該当 API doc（旧契約は履歴節） |
| 互換性計画 | 互換性 ADR + 関連 architecture doc |

---

## Lite Path: legacy-integration（段階的組み込み）

### Phase 1 必須: 現状アーキテクチャ診断

- レガシー境界（触ってはいけない層）
- **最初の Strangler スライス**（1 ワークフロー分に収まる範囲）
- 完了定義（全部置換ではなく **スライス単位**）
- Out of Scope: 次スライス以降の置換

### Phase 3 必須: Strangler / Adapter ADR

- Humble Object / Anti-Corruption Layer の配置
- 新旧データフロー（テキストまたは diagram スキル参照）
- 次スライスへの拡張ポイント

### Phase 5 実装順序（上書き）

```
1. adapter/       — レガシー境界のアダプタ（TDD: Red→Green→Refactor）
2. 新モジュール    — utils/services（TDD）
3. 既存呼び出し側  — 最小差分でアダプタ経由に切替
4. UI             — 触る場合のみ（hooks/components）
5. 振る舞いテスト  — 新旧経路の切替確認
```

### Phase 別マトリクス

| Phase | 実行 | 内容 |
|:---|:---|:---|
| 1 | 必須（拡張） | レガシー境界 + Strangler スライス定義 |
| 2 | スキップ可 | レガシー UI を触らないスライス |
| 3 | 必須（拡張） | Strangler/Adapter ADR + テスト戦略 ADR |
| 4 | スキップ可 | 新 UI 表面がないスライス |
| 5 | 必須 | adapter 先行 TDD、段階切替 |
| 6 | 必須 | スライス完了定義の充足 + 次スライスは Out of Scope 確認 |

### チェックリスト

- [ ] 1 スライスに収まっている（全置換を試みていない）
- [ ] レガシー層への直接変更が最小限
- [ ] アダプタ経由のデータフローが ADR に記載されている
- [ ] 次スライスが Out of Scope に明記されている
- [ ] QE5-5（Docs Sync）: スライス範囲の doc のみ更新（全置換を doc に書かない）

### Docs Sync 必須範囲（legacy-integration）

| 変更 | 更新対象 |
|:---|:---|
| アダプタ / 新モジュール | スライス範囲の API・サービス doc |
| Strangler ADR | 永続 ADR ファイル |

---

## Scale Tier（規模・時間制約ティア）× 作業種別マトリクス

Phase 0c で判定する **Scale Tier** は、作業種別（`greenfield-new` / `extend` 等）と直交して「設計ドキュメントの粒度と実装スライシング」を制御する。これにより小規模案件や時間制限付き課題での過剰設計（Over-engineering）を防ぐ。

### Scale Tier 判定基準

| Scale Tier | 該当条件 | 代表シナリオ |
|:---|:---|:---|
| **Compact Tier** | ・変更/新規ファイル目安 1〜8 個の単一画面または単一エンドポイント<br>・外部 API 契約破壊や DB マイグレーションを伴わない<br>・または時間制約（60〜90 分の実技課題、ライブコーディング、迅速プロトタイプ）がある | 検索・絞り込み付きカタログ画面、単機能ウィジェット追加、小規模ユーティリティ API 追加 |
| **Standard Tier** | ・複数画面または Frontend + Backend + DB を横断する変更<br>・`modify-breaking`（契約破壊）または `legacy-integration`（レガシー段階移行）<br>・長期運用に向けた個別 ADR の永続化が重要な中〜大規模機能 | 新規 CRUD サブシステム、認証連携変更、v1→v2 API 移行、レガシーモジュールの Strangler 置換 |

### Compact Tier の実行フロー（設計凝縮 + 品質ゲート維持）

1. **Compact Design Brief（Phase 1〜4 統合）**:
   - 調査レポート・UX 設計書・アーキ設計書・UI 仕様書を 4 本別々に書く代わりに、1 枚の `Compact Design Brief`（テンプレートは [phase-output-templates.md](phase-output-templates.md) 参照）に凝縮する。
   - フェーズレビュー `R1〜R4` を 1 回の **`R-Design`（統合設計ゲート）** で実施し、要件漏れ・派生 state 二重管理の芽・レイアウト/a11y 方針を確認して即 Phase 5 へ進む。
2. **Must-First スライシング（Phase 5）**:
   - **Slice 1**: 型定義 + 純粋ドメイン関数（検索・フィルタ・集計等）の実装と単体テスト。
   - **Slice 2**: 最小 State + Must UI 完動（レスポンシブ・カード高さ揃え・Empty State・`type="button"` / `aria-label` / イベント分離）。
   - **Slice 3**: 発展機能（詳細モーダル・防御的 `localStorage`・ソート等）の段階追加 + 振る舞い検証。
   - ※ 機械的な Container/Presentational 二重化や多段バレル `index.ts` は作らず、[frontend-engineering](../../frontend-engineering/SKILL.md) の Compact 構成に従う。
3. **品質強化・完了出力（QE5 + Phase 6 + Phase 6e）**:
   - **QE5（`verify`・`test`・`bug-finder`・`refactor`）および Phase 6 横断確認は省略しない**。
   - Phase 6e で **設計判断サマリー（Rationale 4〜5 行）** とコミットメッセージ案を出力する。

---

## リダイレクト時の G-0 完了条件

`bug-fix` / `perf-only` と判定した場合:

1. 作業種別記録テンプレートに **Redirected** を記録
2. リダイレクト先スキルと理由をユーザーに明示
3. **implementation-flow は Phase 0 で終了**（G-0 完了 = リダイレクト記録済み）

---

## エスカレーション（姉妹スキル → implementation-flow）

| 元スキル | エスカレーション条件 | 先の Lite Path |
|:---|:---|:---|
| bug-triage-fix | Step 5 で設計変更・新規コンポーネントが必要と判明 | extend / modify-breaking |
| improve-flow | Phase 2 で新規機能追加が必要と判明 | extend |
| improve-flow | 既存 API 契約の破壊的変更が必要 | modify-breaking |

エスカレーション時は Phase 0b を **再実行**し、作業種別を確定してから Phase 1 へ。
