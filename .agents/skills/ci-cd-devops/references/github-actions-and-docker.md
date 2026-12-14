# GitHub Actions & Dockerfile 実践パターン集

[ci-cd-devops](../SKILL.md) の原則 1〜3・5〜6 をすぐ導入できる最小権限テンプレート集。

---

## 1. 高速・最小権限 GitHub Actions（PR 品質ゲート）

```yaml
name: CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read # デフォルト最小権限

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4 # 本番パイプラインでは SHA ピン留め推奨
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm test

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
```

### Expression Injection を防ぐ書き方

```yaml
# ❌ Bad: PR タイトルに `$(...)` 等が入るとシェルインジェクションになる
- run: echo "PR: ${{ github.event.pull_request.title }}"

# ✅ Good: 環境変数経由で渡し、ダブルクォートで参照する
- env:
    PR_TITLE: ${{ github.event.pull_request.title }}
  run: printf 'PR: %s\n' "$PR_TITLE"
```

---

## 2. OIDC 認証によるクラウドデプロイジョブ例（AWS 例）

```yaml
  deploy-production:
    needs: [lint-and-typecheck, test, build]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production # GitHub Environments で承認・ブランチ保護を設定
    permissions:
      contents: read
      id-token: write # OIDC トークン発行に必要な最小権限のみ
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_DEPLOY_ROLE_ARN }}
          aws-region: ap-northeast-1
      - run: ./scripts/deploy.sh "${{ needs.build.outputs.image_digest }}"
```

---

## 3. マルチステージ・非 root Dockerfile（Node.js / TypeScript 例）

```dockerfile
# syntax=docker/dockerfile:1.7

FROM node:22.12-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22.12-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
```

### 必須 `.dockerignore`

```text
.git
.github
node_modules
dist
coverage
.env
.env.*
*.log
```
