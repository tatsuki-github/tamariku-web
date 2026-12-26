import { toHalfWidthAlnum } from "./format";
import { classifyResultCategory } from "./results";
import type { ResultCategory, ResultItem } from "./types";

export type SearchItemKind = "event" | "result" | "gallery" | "practice" | "schedule" | "news";

export interface SearchIndexItem {
	readonly id: string;
	readonly kind: SearchItemKind;
	readonly kindLabel: string;
	readonly title: string;
	readonly meta: string;
	readonly href: string;
	readonly external?: boolean;
	readonly keywords?: string;
}

function katakanaToHiragana(text: string): string {
	return text.replace(/[\u30a1-\u30f6]/g, (ch) =>
		String.fromCharCode(ch.charCodeAt(0) - 0x60),
	);
}

export function normalizeSearchText(raw: string): string {
	return katakanaToHiragana(toHalfWidthAlnum(raw))
		.toLowerCase()
		.replace(/[\s\u3000]+/g, " ")
		.trim();
}

export function searchSiteItems(
	items: readonly SearchIndexItem[],
	rawQuery: string,
	limit = 20,
): readonly SearchIndexItem[] {
	if (limit <= 0) return [];
	const normalized = normalizeSearchText(rawQuery);
	if (!normalized) {
		return items.slice(0, limit);
	}

	const tokens = normalized.split(" ").filter(Boolean);
	const scored: { readonly item: SearchIndexItem; readonly score: number }[] = [];

	for (const item of items) {
		const normTitle = normalizeSearchText(item.title);
		const normMeta = normalizeSearchText(item.meta);
		const normKeywords = normalizeSearchText(item.keywords ?? "");
		const haystack = `${normTitle} ${normMeta} ${normKeywords}`;

		if (!tokens.every((token) => haystack.includes(token))) {
			continue;
		}

		let score = 0;
		for (const token of tokens) {
			if (normTitle.includes(token)) score += 3;
			else if (normMeta.includes(token)) score += 2;
			else score += 1;
		}
		scored.push({ item, score });
	}

	scored.sort((a, b) => b.score - a.score);
	return scored.slice(0, limit).map((entry) => entry.item);
}

export type CategoryCounts = Readonly<Record<ResultCategory | "all", number>>;

export function countResultsByCategory(items: readonly ResultItem[]): CategoryCounts {
	const counts: Record<ResultCategory | "all", number> = {
		all: items.length,
		marathon: 0,
		ekiden: 0,
		championship: 0,
		other: 0,
	};
	for (const item of items) {
		const cat = classifyResultCategory(item.title);
		counts[cat] += 1;
	}
	return counts;
}
