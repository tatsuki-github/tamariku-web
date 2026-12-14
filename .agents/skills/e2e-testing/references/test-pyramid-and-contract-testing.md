# テストピラミッド境界・API 契約テスト & CI シャーディング

[e2e-testing](../SKILL.md) の原則 1・5・6 を支えるテスト戦略リファレンス。

---

## 1. テスト層ごとの責務とコスト比較

| 層 | 実行速度 | 主な検証対象 | 担当スキル |
|:---|:---|:---|:---|
| **単体テスト（Unit）** | ミリ秒 | ドメイン計算、バリデーション、エッジケース網羅 | [test](../../test/SKILL.md) |
| **統合・API テスト** | 秒 | DB クエリ、トランザクション、認可/IDOR 拒否、HTTP ステータス | [backend-engineering](../../backend-engineering/SKILL.md) |
| **API 契約テスト** | 秒 | OpenAPI / Zod スキーマに対するリクエスト・レスポンス互換性 | **`e2e-testing`** / `backend-engineering` |
| **ブラウザ E2E** | 数十秒〜数分 | 事業上最重要の 5〜15 導線（実ブラウザ + 実 API + 実 DB） | **`e2e-testing`** |

---

## 2. GitHub Actions 並列シャーディング構成例

```yaml
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shardIndex: [1, 2, 3, 4]
        shardTotal: [4]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() && failure() }}
        with:
          name: playwright-trace-${{ matrix.shardIndex }}
          path: |
            playwright-report/
            test-results/
          retention-days: 7
```
