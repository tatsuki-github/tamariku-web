# 構造化出力・ACL 付き RAG & モデルルーティング実装パターン

[llm-app-engineering](../SKILL.md) の原則 1・2・5 の実践コードパターン集。

---

## 1. 構造化出力のスキーマ強制 + フォールバック（TypeScript / Zod）

```ts
import { z } from 'zod';

export const TicketClassificationSchema = z.object({
  category: z.enum(['billing', 'bug', 'feature_request', 'account', 'unknown']),
  priority: z.enum(['low', 'medium', 'high']),
  confidence: z.number().min(0).max(1),
  summary: z.string().min(1).max(200),
});

export type TicketClassification = z.infer<typeof TicketClassificationSchema>;

export async function classifyTicketSafe(
  llm: StructuredLlmClient,
  inputText: string,
  requestId: string,
): Promise<TicketClassification> {
  try {
    const raw = await llm.generateObject({
      model: 'fast-tier-model',
      schema: TicketClassificationSchema,
      promptVersion: 'ticket-classify-v2',
      maxTokens: 300,
      timeoutMs: 10_000,
      input: inputText.slice(0, 4_000), // 入力長上限を強制
      requestId,
    });
    const parsed = TicketClassificationSchema.parse(raw);
    if (parsed.confidence < 0.7) {
      return { ...parsed, category: 'unknown' }; // 低信頼度は人手トリアージへ劣化
    }
    return parsed;
  } catch (err) {
    logger.warn({ event: 'llm_classify_fallback', requestId, err });
    return {
      category: 'unknown',
      priority: 'medium',
      confidence: 0,
      summary: '自動分類に失敗したため手動確認が必要です',
    };
  }
}
```

---

## 2. ACL 付きハイブリッド RAG と引用検証

```ts
// ✅ Good: 検索クエリ自体に tenantId と閲覧ロールを強制し、権限外ドキュメントを LLM へ一切渡さない
const docs = await searchIndex.hybridSearch({
  query: userQuestion,
  topK: 20,
  filter: {
    tenantId: auth.tenantId,
    allowedRoles: { in: auth.roles },
  },
});

const topDocs = await reranker.rerank(userQuestion, docs, { topN: 5 });
if (topDocs.length === 0) {
  return { answer: '該当する社内資料が見つかりませんでした。', citations: [] };
}

// 生成後に、LLM が返した引用 ID が実際に取得した topDocs に実在するか検証する
const validDocIds = new Set(topDocs.map((d) => d.id));
const verifiedCitations = llmOutput.citationIds.filter((id) => validDocIds.has(id));
```

---

## 3. モデルルーティング指針

| タスク種別 | 推奨モデル層 | 目的 |
|:---|:---|:---|
| 分類・タグ付け・意図判定・単純抽出 | 軽量高速モデル（Flash / Mini） | 低遅延・低コスト（最上位比 1/5〜1/10） |
| 根拠文書ありの RAG 要約・定型生成 | 軽量〜標準モデル | 検索品質とキャッシュで精度・コスト両立 |
| 複雑な多段推論・設計判断・難解コード生成 | 上位推論モデル（Pro 等） | 精度最優先のピンポイント投入 |
