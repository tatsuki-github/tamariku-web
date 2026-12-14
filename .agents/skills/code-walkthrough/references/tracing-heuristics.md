# 静的トレース & 履歴読解ヒューリスティクス

[code-walkthrough](../SKILL.md) の Step 2（起点特定 & 実コード静的トレース）で、フレームワーク固有の暗黙結合や履歴を見落とさずに素早く追うための実践ガイド。

---

## 1. フレームワーク別・起点（Entry Point）探索マップ

| スタック | 最初に開くファイル | 暗黙に挟まる処理（見落とし注意） |
|:---|:---|:---|
| **Next.js (App Router)** | `app/**/page.tsx`, `app/api/**/route.ts`, `middleware.ts` | `layout.tsx`（共通認証/Provider）、`middleware.ts`（リダイレクト/ヘッダ）、Server Actions（`'use server'`） |
| **React (Vite / SPA)** | `main.tsx`, ルーター定義（`router.tsx` / `App.tsx`） | Context Provider 階層、Axios/Fetch インターセプタ、TanStack Query のデフォルト設定 |
| **Express / Hono / Fastify** | `server.ts` / `app.ts` → `routes/*.ts` | グローバルミドルウェア（CORS, auth, body parser, error handler の登録順） |
| **FastAPI / Python** | `main.py` → `routers/*.py` | `Depends(...)` による認証・DB セッション注入、例外ハンドラ（`@app.exception_handler`）、Pydantic validator |
| **バッチ / CLI / Worker** | `bin/*`, `scripts/*`, `jobs/*`, `package.json` の `scripts` | 環境変数読み込み順、リトライ/キュー設定、Cron スケジュール定義（GitHub Actions / Terraform 等） |

---

## 2. 追跡を速く正確にする 4 つのコツ

1. **上から下へ 1 本だけ追う（幅優先より深さ優先）**:
   - 関連ユーティリティを全部開くと迷子になる。まず「画面/API → サービス → DB/外部 API」の **1 本の主幹** を貫通させてから、枝葉を必要に応じて見る。
2. **型定義・スキーマを最初に読む**:
   - `types.ts` / `schema.prisma` / Zod / Pydantic モデルを最初に 30 秒読むだけで、処理が「何から何へ変換しているか」の 7 割が分かる。
3. **静的 import で追えない結合は文字列検索する**:
   - イベント駆動（`emit('order.created')`）、キュー名、環境変数名、API パス文字列は `grep` で購読側・呼び出し側を逆引きする。
4. **テストファイルを「生きた仕様例」として読む**:
   - 複雑な関数は本体より先に `*.test.ts` / `test_*.py` の入力と期待値を見ると、意図とエッジケースが一瞬で掴める。

---

## 3. Git Archeology（`git` 履歴から設計意図を読む）

「なぜこの一見不自然な条件分岐や回避コードがあるのか？」を調べるときは、以下のコマンドで背景を確認する（Chesterton's Fence）：

```bash
# 特定ファイルの直近変更意図を確認
git log -n 5 --oneline <file>

# 特定行（例: L80〜L95）を変更したコミット履歴を追う
git log -L 80,95:<file>

# 特定の変数・フラグがいつ・なぜ導入されたか検索する
git log -S "<symbol_or_flag>" --oneline

# 該当コミットの背景（メッセージと差分）を確認
git show --stat <commit_hash>
```

- **確認ポイント**: 「障害対応の暫定回避」「旧データ互換」「外部 API のバグ回避」などが履歴に出てきたら、必ず **Gotchas** として読者に共有する。
