import type { CategoryTone, NewsItem } from "./types";

function parseDateKey(dateStr: string): number {
	const cleaned = dateStr.trim().replace(/\.$/, "");
	const parts = cleaned.split(/[./-]/).map((part) => Number.parseInt(part, 10));
	const [year = 0, month = 1, day = 1] = parts;
	if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
		return 0;
	}
	return year * 10000 + month * 100 + day;
}

export function sortNewsByDateDesc(items: readonly NewsItem[]): readonly NewsItem[] {
	return [...items].sort((a, b) => parseDateKey(b.publishedDate) - parseDateKey(a.publishedDate));
}

export function getLatestNews(
	items: readonly NewsItem[],
	limit: number,
): readonly NewsItem[] {
	if (limit <= 0) {
		return [];
	}
	return sortNewsByDateDesc(items).slice(0, limit);
}

export function formatDisplayDate(dateStr: string): string {
	const cleaned = dateStr.trim().replace(/\.$/, "");
	const parts = cleaned.split(/[./-]/);
	if (parts.length !== 3) {
		return dateStr;
	}
	const [year, month, day] = parts;
	if (!year || !month || !day) {
		return dateStr;
	}
	return `${year}.${month.padStart(2, "0")}.${day.padStart(2, "0")}.`;
}

export function getNewsCategories(items: readonly NewsItem[]): readonly string[] {
	const seen = new Set<string>();
	const categories: string[] = [];
	for (const item of items) {
		const label = item.categoryLabel?.trim();
		if (label && !seen.has(label)) {
			seen.add(label);
			categories.push(label);
		}
	}
	return categories;
}

export function filterNewsByCategory(
	items: readonly NewsItem[],
	category: string,
): readonly NewsItem[] {
	if (!category || category === "all") {
		return items;
	}
	return items.filter((item) => item.categoryLabel?.trim() === category);
}

export function getCategoryTone(categoryLabel: string | undefined): CategoryTone {
	switch (categoryLabel?.trim()) {
		case "大会案内":
		case "選考会":
			return "accent";
		case "大会結果":
			return "brand";
		case "練習会":
			return "success";
		case "ギャラリー":
			return "info";
		default:
			return "neutral";
	}
}
