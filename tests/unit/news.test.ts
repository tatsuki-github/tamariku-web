import { describe, expect, it } from "vitest";
import { formatDisplayDate, getLatestNews, sortNewsByDateDesc } from "../../src/domain/news";
import type { NewsItem } from "../../src/domain/types";

describe("news domain logic", () => {
	const sample: readonly NewsItem[] = [
		{ slug: "a", title: "古いお知らせ", publishedDate: "2025-03-10" },
		{ slug: "b", title: "最新のお知らせ", publishedDate: "2026.10.29." },
		{ slug: "c", title: "中間のお知らせ", publishedDate: "2025.12.01" },
	];

	it("sorts news items by publishedDate descending without mutating input", () => {
		const sorted = sortNewsByDateDesc(sample);
		expect(sorted.map((item) => item.slug)).toEqual(["b", "c", "a"]);
		expect(sample.map((item) => item.slug)).toEqual(["a", "b", "c"]);
	});

	it("returns at most limit latest news items", () => {
		const latest = getLatestNews(sample, 2);
		expect(latest.map((item) => item.slug)).toEqual(["b", "c"]);
	});

	it("returns empty array when limit is 0 or negative", () => {
		expect(getLatestNews(sample, 0)).toEqual([]);
		expect(getLatestNews(sample, -1)).toEqual([]);
	});

	it("formats ISO or dotted dates consistently as YYYY.MM.DD.", () => {
		expect(formatDisplayDate("2026-10-29")).toBe("2026.10.29.");
		expect(formatDisplayDate("2026.10.29.")).toBe("2026.10.29.");
		expect(formatDisplayDate("2025.3.5")).toBe("2025.03.05.");
	});
});
