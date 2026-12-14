# OWASP Top 10 / API Security 実践検査チェックリスト

[security-audit](../SKILL.md) Step 2 で使用するコード検査パターン集。

---

## 1. 頻出脆弱性 Bad / Good 検査パターン

### IDOR / Broken Object Level Authorization（API1）
- **検査ポイント**: `req.params.id` だけで DB 検索・更新・削除していないか。
- **コマンド例**: `grep -rnE "findUnique|findById|findByPk|delete\(" src/` で `tenantId` / `userId` 条件の有無を全件点検。

### SQL / Command Injection（A03）
```ts
// ❌ Bad: テンプレートリテラルで SQL を直接組み立て
await db.$queryRawUnsafe(`SELECT * FROM users WHERE email = '${email}'`);

// ✅ Good: タグ付きテンプレート／プレースホルダでパラメータ化
await db.$queryRaw`SELECT * FROM users WHERE email = ${email}`;
```

### SSRF（A10）
- **検査ポイント**: ユーザー入力由来の URL に対する `fetch` / `axios` / `requests.get`。
- **防御**:
  1. スキームを `https:`（必要時 `http:`）のみ許可（`file://`, `gopher://` 拒否）
  2. DNS 解決後の IP がループバック（`127.0.0.0/8`, `::1`）、リンクローカル（`169.254.0.0/16` クラウドメタデータ）、プライベート帯域（`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`）に該当したら拒否
  3. リダイレクト（`redirect: 'manual'`）先も同様に再検証

### パストラバーサル（A01）
```ts
import path from 'node:path';

// ✅ Good: 正規化後にベースディレクトリ配下であることを検証
const baseDir = path.resolve('/var/app/uploads');
const resolved = path.resolve(baseDir, userFilename);
if (!resolved.startsWith(baseDir + path.sep)) {
  throw new AppError('INVALID_PATH', 'Invalid file path', 400);
}
```

### タイミング攻撃に強い署名比較
```ts
import crypto from 'node:crypto';

export function verifyHmacSignature(rawBody: Buffer, expectedHex: string, secret: string): boolean {
  const actualHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(actualHex, 'utf8');
  const b = Buffer.from(expectedHex, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

---

## 2. クイック自動スキャンコマンド（環境に応じて実行）

```bash
# 依存パッケージの既知脆弱性確認
npm audit --omit=dev            # Node.js (npm)
pnpm audit --prod               # Node.js (pnpm)
pip-audit                       # Python

# ハードコード鍵・危険関数の簡易 grep
grep -rnE "dangerouslySetInnerHTML|eval\(|new Function|rejectUnauthorized:\s*false|verify=False" src/
grep -rnE "(AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC )?PRIVATE KEY-----)" .
```
