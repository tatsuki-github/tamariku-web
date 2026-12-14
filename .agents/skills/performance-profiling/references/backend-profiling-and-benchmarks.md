# バックエンド プロファイリング & ベンチマーク記録ガイド

[performance-profiling](../SKILL.md) のサーバー側計測コマンドと Before/After 記録テンプレート。

---

## 1. CPU / メモリ プロファイリングコマンド

### Node.js / TypeScript
```bash
# CPU プロファイル取得（Chrome DevTools Performance で .cpuprofile を開いて Flamegraph 解析）
node --cpu-prof dist/server.js

# 負荷試験（10 同時接続・20 秒間の p50/p95/p99 と RPS を取得）
npx autocannon -c 10 -d 20 http://127.0.0.1:3000/api/items

# メモリリーク調査（--inspect で起動し Chrome DevTools Memory の Heap Snapshot を 3 時点で差分比較）
node --inspect dist/server.js
```

### Python / FastAPI
```bash
# 本番相当プロセスをサンプリングプロファイル（オーバーヘッド極小で Flamegraph 生成）
py-spy record -o profile.svg --pid <PID>

# 関数単位の cProfile
python3 -m cProfile -s cumtime scripts/target_job.py | head -n 30

# メモリリーク追跡（tracemalloc でスナップショット差分を取得）
python3 -X tracemalloc=10 scripts/target_job.py
```

---

## 2. 区間タイマーによる内訳分解

「API が 1.2 秒遅い」ときに、まず 1 リクエスト内の時間内訳をログに出すだけで 9 割の迷いが消える：

| 区間 | Before | 割合 | 次のアクション |
|:---|---:|---:|:---|
| Auth / Middleware | 8 ms | 1% | 問題なし |
| DB クエリ合計（14 本） | 980 ms | 82% | **最大ボトルネック** → N+1 統合 & `EXPLAIN ANALYZE` |
| 外部 API 呼び出し | 160 ms | 13% | 並列化またはキャッシュ検討 |
| JSON シリアライズ / アプリ計算 | 52 ms | 4% | 現時点では触らない |

---

## 3. Before / After ベンチマーク記録テンプレート

```markdown
## パフォーマンス改善結果（Before / After）

- **計測条件**: [例: 本番ビルド / データ 10 万件 / autocannon -c 20 -d 30 / Apple M3]
- **実施した変更**: [1 仮説 1 変更の要約]

| 指標 | Before | After | 改善率 | 目標 SLO |
|:---|---:|---:|---:|:---:|
| p50 レイテンシ | 420 ms | 35 ms | -91.7% | < 100 ms |
| p95 レイテンシ | 1,240 ms | 88 ms | -92.9% | < 300 ms |
| スループット（RPS） | 45 req/s | 510 req/s | +1033% | > 200 req/s |
| メモリ RSS（定常） | 480 MB | 210 MB | -56.3% | < 512 MB |
```
