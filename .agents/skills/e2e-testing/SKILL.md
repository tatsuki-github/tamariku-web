---
name: e2e-testing
description: >
  Playwright を標準リファレンスとしたブラウザ E2E テスト設計・フレーキーテスト根絶・認証状態再利用・
  並列安全なテストデータ戦略・API 契約テスト・CI シャーディングを体系的に支援するスキル。
  Critical User Journey への厳選、getByRole 等のユーザー視点ロケータと自動待機（固定 waitForTimeout 禁止）、
  storageState による高速ログイン再利用、外部決済/メール境界の適切なスタブ分離、失敗時 Trace/Screenshot 証跡設計を一貫ガイドする。
  Use when user says「E2Eテストを書いて」「Playwrightを設計・導入して」「E2Eテストがフレーキーで落ちるから直して」
  「ログイン状態のテストを高速化して」「E2Eのテストデータ戦略を決めたい」「重要な画面フローを自動テストしたい」
  「API契約テストを設計して」「PlaywrightをCIで並列実行したい」「e2e-testing で構築して」。
  Do NOT use for: ドメイン層・純粋関数の単体テストや TDD 設計（→ test）、
  負荷試験・Core Web Vitals 計測・ボトルネック最適化（→ performance-profiling）、
  UI コンポーネントや a11y 実装そのもの（→ frontend-engineering）。
metadata:
  author: Tatsuki Tsuchiyama
  version: 1.0.0
  category: quality
  pattern: "domain-specific"
  based-on: "Playwright Official Best Practices + Practical Test Pyramid + Testing Trophy"
---

# Skill: E2E Testing（フレーキーゼロ・並列安全なブラウザ E2E & 契約テスト）

> **壊れやすく遅い E2E を量産するな — 顧客の最重要導線だけを、ユーザー視点ロケータと独立データで揺るぎなく守れ**

## Instructions

### ワークフロー内の位置

[test](../test/SKILL.md) がドメイン層・関数の単体テスト（高速・網羅）を担うのに対し、本スキルは **「実ブラウザ + 実 API + 実 DB を貫通する最重要業務フロー（Critical User Journey）」の E2E テストおよび API 契約テスト** に特化する。

```text
単体テスト（test）でロジック網羅済み
  ↓
[e2e-testing]
  ├─ 原則 1: Critical User Journey 厳選（E2E を増やしすぎない・ピラミッド遵守）
  ├─ 原則 2: ユーザー視点ロケータ & 自動待機（getByRole 優先・waitForTimeout 禁止）
  ├─ 原則 3: テスト独立性 & 並列安全なテストデータ戦略（状態共有禁止・一意データ）
  ├─ 原則 4: 認証状態の高速再利用（storageState で毎回ログイン UI を叩かない）
  ├─ 原則 5: 外部境界の適切な分離（決済/メール等のみモック、自社バックエンドは実結合）
  └─ 原則 6: 診断可能性 & CI 並列高速化（on-first-retry Trace・シャーディング・隔離）
  ↓
信頼できて速いリリース前自動セーフティネット（ci-cd-devops と連携）
```

### 入力と出力

| 区分 | 項目 | 内容 |
|:---|:---|:---|
| **入力** | 対象アプリ & 業務フロー | 重要ユーザー導線（認証・購入・登録・検索等）、テスト環境構成、既存フレーキー課題 |
| **出力** | E2E テスト設計 & 実装 | テストスコープ選定、Playwright 設定・Fixture・テストコード、データ分離・CI 並列構成 |

---

## 原則 1: Critical User Journey 厳選（Test Pyramid 遵守）

- **全画面・全バリデーションパターンを E2E で書かない**。入力境界値・計算ロジックは単体テスト（[test](../test/SKILL.md)）へ押し下げ、E2E は **「これが壊れたら事業が止まる 5〜15 本の核心導線」**（サインイン、主要 CRUD、決済/申請完了、権限拒否、重要検索）に絞る（詳細は [test-pyramid-and-contract-testing.md](references/test-pyramid-and-contract-testing.md) 参照）。
- 1 テスト = 1 業務ゴールとし、巨大な「最初から最後まで 30 ステップの連鎖テスト」を避ける。

**原則 1 チェックリスト**:
- [ ] 単体・統合テストで検証すべき細かい境界値テストを E2E に持ち込んでいない
- [ ] 事業上の最重要ユーザー導線（Critical User Journey）が過不足なく選ばれている

---

## 原則 2: ユーザー視点ロケータ & 自動待機（Anti-Flaky 鉄則）

- **CSS クラス（`.btn-primary`）や XPath（`div > div:nth-child(3)`）禁止**。見た目変更で即壊れる。必ずユーザーや支援技術が見る属性（`getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` → 最終手段 `getByTestId`）を使う（詳細は [playwright-anti-flaky-patterns.md](references/playwright-anti-flaky-patterns.md) 参照）。
- **固定スリープ（`waitForTimeout(3000)`）全面禁止**: マシン負荷で落ちる最大のフレーキー原因。必ず `await expect(locator).toBeVisible()` や `waitForResponse` のような **条件ベースの自動待機（Web-First Assertions）** を使う。

```ts
// ❌ Bad: 壊れやすいセレクタ + 固定待機
await page.click('.submit-btn');
await page.waitForTimeout(2000);
expect(await page.isVisible('.toast')).toBe(true);

// ✅ Good: アクセシビリティ準拠ロケータ + Web-First Assertion（自動リトライ待機）
await page.getByRole('button', { name: '保存する' }).click();
await expect(page.getByRole('status')).toContainText('保存しました');
```

**原則 2 チェックリスト**:
- [ ] `getByRole` / `getByLabel` 等のユーザー視点ロケータを最優先で使用している
- [ ] `waitForTimeout` や `sleep` が 1 箇所も含まれておらず、Web-First Assertion を使っている

---

## 原則 3: テスト独立性 & 並列安全なテストデータ戦略

- **テスト同士の実行順序依存・共有レコード更新を禁止**: 「テスト A が作ったデータをテスト B が削除する」構成は並列実行やリトライで必ず壊れる。
- **テストごとの一意データ分離**: テスト開始時に API（または DB シードヘルパー）で一意のプレフィックス（`test-${workerIndex}-${crypto.randomUUID()}`）付きデータを作成し、テスト終了後にクリーンアップする（UI 操作で前準備データを毎回作らない）。

**原則 3 チェックリスト**:
- [ ] 全テストが任意の順序・並列実行（`fullyParallel: true`）で互いに干渉せず通過する
- [ ] 前準備データが UI 操作ではなく API / Fixture で高速・独立に用意されている

---

## 原則 4: 認証状態の高速再利用（`storageState`）

- ログイン機能自体のテスト 1〜2 本を除き、他すべての E2E テストで毎回ログイン画面を操作しない。
- Playwright の **Setup Project** で 1 回だけログインして Cookie / `localStorage` を `.auth/user.json`（`.gitignore` 必須）へ保存し、各テストは `storageState` で認証済み状態から即開始する。ロール別（`admin` / `member`）も同様に分離する。

**原則 4 チェックリスト**:
- [ ] 認証済みテストが `storageState`（または API トークン注入）で高速開始している
- [ ] 保存された認証ファイル（`.auth/*`）が `.gitignore` に登録されている

---

## 原則 5: 外部境界の適切な分離

- **自社フロント ↔ 自社 API ↔ テスト DB は実結合**で通す（ここをモックすると E2E の意味が失われる）。
- **外部サードパーティ（Stripe 決済、送信メール、SMS、外部 LLM/OAuth）** のみをサンドボックスまたはネットワーク境界（`page.route` / MSW / ローカルモックサーバー）で制御し、外部障害によるフレーキー化を防ぐ。

**原則 5 チェックリスト**:
- [ ] 自社スタック間の通信は実結合で検証し、不安定な外部サードパーティのみ境界分離している

---

## 原則 6: 診断可能性 & CI 並列高速化

- **失敗時に即原因が分かる設定**: `trace: 'on-first-retry'`、`screenshot: 'only-on-failure'`、`video: 'retain-on-failure'` を設定し、CI 失敗時は Trace ファイルをアーティファクト保存する。
- **CI 実行時間の維持（目安 5〜10 分以内）**: テスト増加時は Playwright シャーディング（`--shard=1/4`）で並列分割し、PR ではスモーク E2E、`main` / 夜間ではフル E2E の 2 層運用を検討する。

**原則 6 チェックリスト**:
- [ ] CI で失敗時に Trace・Screenshot がアーティファクト保存される設定になっている
- [ ] フレーキーが常態化したテストを放置せず、原因修正または一時隔離＋追跡チケット化する運用がある

---

## Step-by-Step 構築・改善手順

1. **対象導線選定**: 事業インパクトの大きい 5〜10 本の Critical User Journey をリスト化。
2. **基盤設定**: `playwright.config.ts`（`baseURL`, `webServer`, `trace: 'on-first-retry'`, `retries: process.env.CI ? 2 : 0`）と `storageState` 認証 Setup を構築。
3. **データ Fixture 整備**: テストごとに独立データを作る API ヘルパー／Fixture を用意。
4. **テスト実装**: Page Object は肥大化させすぎず、ユーザー視点ロケータと Web-First Assertion で記述。
5. **安定性検証**: ローカルで `--repeat-each=5`（5 回連続並列実行）をすべて Green にしてから CI へ統合。

---

## Decision Criteria（テスト層の判断基準）

| 検証したいこと | 最適なテスト層 |
|:---|:---|
| 計算・バリデーション・状態遷移・エッジケース網羅 | 単体テスト（[test](../test/SKILL.md)） |
| API ステータス・認可境界・DB 整合性・IDOR 拒否 | API 統合テスト（[backend-engineering](../backend-engineering/SKILL.md)） |
| フロント↔バック間の JSON スキーマ破壊検知 | API 契約テスト（OpenAPI / Zod 共有検証） |
| 画面操作 → API → DB → 画面反映の最重要業務導線 | **E2E テスト（`e2e-testing`）** |

---

## Examples（実践適用例）

### Example 1: SaaS ログイン + ダッシュボード操作の高速化（8 分 → 90 秒）
- 全 25 テストで行っていたログイン UI 操作を `auth.setup.ts` + `storageState` へ集約し、4 ワーカー並列実行へ移行。

### Example 2: フレーキーなモーダル保存テストの根絶
- `.modal-save` クリック後の `waitForTimeout(1500)` を `Promise.all([page.waitForResponse(...), page.getByRole('button', { name: '保存' }).click()])` + `await expect(dialog).toBeHidden()` へ修正し、`--repeat-each=10` 全勝。

### Example 3: 並列実行で競合していた一覧削除テストの分離
- 共通の固定レコード `"Sample Item"` を全テストが触っていた問題を、テストごとに API で `Item-${randomUUID()}` を生成・検証する独立 Fixture へ修正。

### Example 4: 権限別（Admin / Member）アクセス制御の E2E 検証
- `admin.json` と `member.json` の 2 種の `storageState` を用意し、一般メンバーが管理画面 URL へ直接遷移すると 403/リダイレクトされることを自動検証。

### Example 5: 外部決済ゲートウェイ境界の決定論的テスト
- 自社注文 API は実結合しつつ、外部決済画面リダイレクトのみテスト用サンドボックス/スタブで成功・決済失敗の 2 経路を再現。

### Example 6: GitHub Actions での 4 シャード並列 E2E + Trace 保存
- PR では重要スモーク 5 本（2 分）、`main` マージ時は 4 シャード並列で全 E2E を実行し、失敗時のみ `playwright-report/` と `trace.zip` をアップロード。

---

## E2E テスト納品・PR 前セルフレビュー（10 項目）

1. Critical User Journey に絞られ、単体テスト領域と重複していないか
2. CSS クラスや脆い XPath ではなく `getByRole` / `getByLabel` 等を使っているか
3. `waitForTimeout` / `sleep` がゼロで Web-First Assertion を使っているか
4. テスト間に実行順序依存や共有データの競合がないか
5. `storageState` 等で不要な毎回ログインを避けているか（かつ `.auth/*` が `.gitignore` 済みか）
6. 自社 API/DB は実結合し、外部サードパーティのみ適切に境界分離しているか
7. 失敗時 Trace / Screenshot の収集設定があるか
8. `--repeat-each=3` 以上の連続並列実行でフレーキーが発生しないか
9. テスト失敗時のエラーメッセージから原因画面・操作が即特定できるか
10. CI 上の実行時間が開発を阻害しない範囲（シャーディング含む）に収まっているか

---

## Troubleshooting

| 問題・症状 | 典型的な原因 | 解決策 |
|:---|:---|:---|
| ローカルでは通るのに CI だけたまに落ちる | `waitForTimeout` 依存、アニメーション未完了、CI の CPU 遅延 | 固定待機を撤廃し `expect(locator).toBeVisible()` 等の自動待機へ置換、Trace で失敗瞬間を確認 |
| 並列実行（workers > 1）にするとランダムに失敗する | 複数テストが同じユーザー設定や同一レコードを変更している | テストごとに一意 ID のデータを作成・操作する完全独立設計にする |
| UI のスタイル変更のたびに E2E が大量に壊れる | Tailwind クラス名や DOM 階層セレクタに依存している | `getByRole`（セマンティック HTML + `aria-label`）へ統一（a11y 品質も同時に向上） |
| E2E スイート全体が 30 分かかり誰も見なくなった | 全画面の細かいエラー表示まで E2E で書いている | 単体/統合テストへ降格し、E2E は最重要導線 + シャーディング並列化へ再編 |
| `strict mode violation: resolved to 2 elements` | 画面内に同じテキストのボタンが複数ある | 親領域（`page.getByRole('dialog').getByRole('button', ...)`）でスコープを絞る |
| 認証トークンがテスト途中で期限切れになる | 長期保存した固定 `.auth/user.json` を使い回している | 実行ごとに `auth.setup.ts` で新しいテストセッションを生成する |
| テスト実行後にゴミデータがテスト DB に溜まり続ける | クリーンアップ漏れ、テスト中断時の後始末なし | テスト Fixture の teardown または専用テスト DB の実行前リセットを導入 |
| ネットワークエラー表示の E2E が再現できない | テスト環境で外部 API を意図的に落とせない | 当該テストのみ `page.route('**/api/...', route => route.abort())` で異常系を注入 |

---

## References & Related Skills

### 詳細リファレンス（Progressive Disclosure）

| ファイル | 内容 |
|:---|:---|
| [playwright-anti-flaky-patterns.md](references/playwright-anti-flaky-patterns.md) | ロケータ優先順位、`storageState` 認証共有、並列安全 Fixture、Trace 設定の実践コード集 |
| [test-pyramid-and-contract-testing.md](references/test-pyramid-and-contract-testing.md) | テストピラミッド境界判断、API 契約テスト、GitHub Actions シャーディング構成例 |

### 関連スキル

| スキル | 連携内容 |
|:---|:---|
| [test](../test/SKILL.md) | 単体テスト・ドメイン層 TDD との明確な役割分担 |
| [frontend-engineering](../frontend-engineering/SKILL.md) | `getByRole` / `aria-label` が通るアクセシブルな UI 実装との相乗効果 |
| [ci-cd-devops](../ci-cd-devops/SKILL.md) | E2E シャーディング実行と失敗時 Trace アーティファクト保存の CI 統合 |
| [implementation-flow](../implementation-flow/SKILL.md) | QE5-4 Runtime Smoke Check の自動化・E2E 発展連携 |
