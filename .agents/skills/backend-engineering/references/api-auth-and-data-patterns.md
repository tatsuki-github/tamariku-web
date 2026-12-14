# API・認証認可・データ整合性 実装パターン集

[backend-engineering](../SKILL.md) の原則 1〜3 を TypeScript（Node.js / Zod）および Python（FastAPI / Pydantic）で実装するためのリファレンス。

---

## 1. 認証・認可・IDOR 防止パターン

### TypeScript（サービス層でテナント・所有者境界を強制）

```ts
export interface AuthContext {
  readonly userId: string;
  readonly tenantId: string;
  readonly role: 'member' | 'admin';
}

export async function getInvoice(
  db: DbClient,
  auth: AuthContext,
  invoiceId: string,
): Promise<InvoiceDto> {
  const invoice = await db.invoice.findFirst({
    where: {
      id: invoiceId,
      tenantId: auth.tenantId, // 境界外アクセス（IDOR）をクエリレベルで遮断
    },
  });
  if (!invoice) {
    throw new AppError('INVOICE_NOT_FOUND', 'Invoice not found', 404);
  }
  return toInvoiceDto(invoice);
}
```

### Python（FastAPI Depends による認証コンテキスト注入）

```python
from dataclasses import dataclass
from fastapi import Depends, HTTPException

@dataclass(frozen=True)
class AuthContext:
    user_id: str
    tenant_id: str
    role: str

def get_invoice(
    invoice_id: str,
    auth: AuthContext = Depends(require_auth),
    repo: InvoiceRepo = Depends(get_invoice_repo),
) -> InvoiceResponse:
    invoice = repo.find_by_id_and_tenant(invoice_id=invoice_id, tenant_id=auth.tenant_id)
    if invoice is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return InvoiceResponse.model_validate(invoice)
```

---

## 2. API 契約（単一情報源）と統一エラーレスポンス（RFC 9457）

### Zod による境界バリデーション & Mass Assignment 防止

```ts
import { z } from 'zod';

export const UpdateProfileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(300).optional(),
}).strict(); // 未定義フィールド（role, tenantId 等）の混入を拒否

export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;
```

### 統一エラーレスポンス形式（内部情報非露出）

```ts
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly requestId: string;
  readonly errors?: readonly { readonly field: string; readonly message: string }[];
}

export function toHttpErrorResponse(err: unknown, requestId: string, logger: Logger): ProblemDetails {
  if (err instanceof AppError) {
    logger.warn({ event: 'app_error', code: err.code, status: err.status, requestId });
    return {
      type: `https://api.example.com/errors/${err.code.toLowerCase()}`,
      title: err.code,
      status: err.status,
      detail: err.publicMessage,
      requestId,
      errors: err.fieldErrors,
    };
  }
  // 予期しない例外: 詳細とスタックトレースはログのみに出し、クライアントには汎用応答
  logger.error({ event: 'unhandled_error', requestId, err });
  return {
    type: 'https://api.example.com/errors/internal',
    title: 'INTERNAL_SERVER_ERROR',
    status: 500,
    detail: 'An unexpected error occurred. Please contact support with the requestId.',
    requestId,
  };
}
```

---

## 3. トランザクション境界・楽観ロック・冪等性（Idempotency Key）

### トランザクションと外部 HTTP の分離

```ts
// ✅ Good: DB トランザクション外で外部決済を実行し、状態遷移で整合性を保つ
export async function createPaidOrder(
  db: DbClient,
  paymentGateway: PaymentGateway,
  auth: AuthContext,
  input: CreateOrderInput,
  idempotencyKey: string,
): Promise<OrderDto> {
  // 1. 冪等性チェック + PENDING 注文作成（短い Tx 1）
  const existingOrCreated = await db.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey } },
    });
    if (existing) return { order: existing, isReplay: true };

    const updatedCount = await tx.$executeRaw`
      UPDATE inventory
      SET available_qty = available_qty - ${input.quantity}, version = version + 1
      WHERE item_id = ${input.itemId} AND tenant_id = ${auth.tenantId} AND available_qty >= ${input.quantity}
    `;
    if (updatedCount === 0) {
      throw new AppError('OUT_OF_STOCK', 'Insufficient stock', 409);
    }

    const order = await tx.order.create({
      data: {
        tenantId: auth.tenantId,
        userId: auth.userId,
        idempotencyKey,
        status: 'PENDING',
        amount: input.amount,
      },
    });
    return { order, isReplay: false };
  });

  if (existingOrCreated.isReplay) {
    return toOrderDto(existingOrCreated.order);
  }

  // 2. トランザクション外で外部決済（明示タイムアウト + 同一 idempotencyKey 伝播）
  const chargeResult = await paymentGateway.charge({
    orderId: existingOrCreated.order.id,
    amount: input.amount,
    idempotencyKey,
  });

  // 3. 決済結果の反映（短い Tx 2）
  const finalOrder = await db.order.update({
    where: { id: existingOrCreated.order.id },
    data: { status: chargeResult.ok ? 'CONFIRMED' : 'PAYMENT_FAILED' },
  });
  return toOrderDto(finalOrder);
}
```
