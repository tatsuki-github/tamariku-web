# Playwright Anti-Flaky パターン & Fixture 設計集

[e2e-testing](../SKILL.md) の原則 2〜4・6 を実装するための Playwright コード集。

---

## 1. ロケータ優先順位（壊れにくい順）

1. `page.getByRole('button', { name: '注文を確定' })` — **最優先**（a11y 契約の検証も兼ねる）
2. `page.getByLabel('メールアドレス')` — フォーム入力
3. `page.getByPlaceholder('キーワードで検索')` — ラベル非表示の検索欄
4. `page.getByText('該当する結果はありません')` — 静的テキスト・Empty State
5. `page.getByTestId('order-summary-total')` — 上記で一意特定できない動的領域の最終手段

---

## 2. `playwright.config.ts` 推奨ベース設定

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
});
```

---

## 3. 認証 Setup（`storageState`）と独立テストデータ Fixture

```ts
// e2e/auth.setup.ts
import { test as setup, expect } from '@playwright/test';

setup('authenticate as standard user', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('メールアドレス').fill(process.env.E2E_USER_EMAIL!);
  await page.getByLabel('パスワード').fill(process.env.E2E_USER_PASSWORD!);
  await page.getByRole('button', { name: 'ログイン' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.context().storageState({ path: 'e2e/.auth/user.json' });
});
```

```ts
// e2e/fixtures/projectFixture.ts — テストごとに独立データを作成・自動削除
import crypto from 'node:crypto';
import { test as base } from '@playwright/test';

export const test = base.extend<{ seededProject: { id: string; name: string } }>({
  seededProject: async ({ request }, use) => {
    const name = `E2E-Project-${crypto.randomUUID().slice(0, 8)}`;
    const res = await request.post('/api/projects', { data: { name } });
    const project = (await res.json()) as { id: string; name: string };
    await use(project);
    await request.delete(`/api/projects/${project.id}`); // 確実な後始末
  },
});
```
