import { describe, expect, it } from "vitest";
import {
	countResultsByCategory,
	normalizeSearchText,
	searchSiteItems,
	type SearchIndexItem,
} from "../../src/domain/search";
import type { ResultItem } from "../../src/domain/types";

const sampleIndex: readonly SearchIndexItem[] = [
	{
		id: "res:kanakuri-2026",
		kind: "result",
		kindLabel: "大会結果",
		title: "第54回金栗駅伝大会",
		meta: "2026年 / 2026年3月15日（日）",
		href: "/results/kanakuri-ekiden-2026",
		keywords: "駅伝 金栗 2026 6部門",
	},
	{
		id: "res:marathon-2026",
		kind: "result",
		kindLabel: "大会結果",
		title: "第49回玉名市民マラソン大会",
		meta: "2026年 / 2026年11月29日（日）",
		href: "https://drive.google.com/file/d/example",
		external: true,
		keywords: "市民マラソン 2026 PDF",
	},
	{
		id: "gal:champ-2025",
		kind: "gallery",
		kindLabel: "ギャラリー",
		title: "第47回玉名陸上競技選手権大会",
		meta: "2025年 / 95枚",
		href: "/gallery/tamana-championship-2025-photos",
		keywords: "写真 陸上選手権 2025",
	},
	{
		id: "ev:selection-2026",
		kind: "event",
		kindLabel: "大会・申込",
		title: "玉名市年末選考会",
		meta: "令和8年12月30日（水） / おおはまふれあいセンター",
		href: "/events",
		keywords: "熊日駅伝 選考会 エントリー",
	},
];

describe("normalizeSearchText", () => {
	it("normalizes full-width alphanumerics, katakana to hiragana, case, and spaces", () => {
		expect(normalizeSearchText("　第４７回　玉名市民マラソン　PDF ")).toBe("第47回 玉名市民まらそん pdf");
		expect(normalizeSearchText("  ")).toBe("");
	});
});

describe("searchSiteItems", () => {
	it("matches full-width numbers and hiragana queries against katakana titles", () => {
		const res1 = searchSiteItems(sampleIndex, "４７回");
		expect(res1.map((i) => i.id)).toEqual(["gal:champ-2025"]);

		const res2 = searchSiteItems(sampleIndex, "まらそん");
		expect(res2.map((i) => i.id)).toEqual(["res:marathon-2026"]);
	});

	it("supports multi-token AND matching across title, meta, and keywords", () => {
		const res = searchSiteItems(sampleIndex, "2026 金栗");
		expect(res.map((i) => i.id)).toEqual(["res:kanakuri-2026"]);
	});

	it("returns empty array when no item matches all tokens", () => {
		expect(searchSiteItems(sampleIndex, "2026 存在しない大会")).toEqual([]);
	});

	it("returns initial items up to limit when query is blank", () => {
		const res = searchSiteItems(sampleIndex, "   ", 2);
		expect(res).toHaveLength(2);
	});
});

describe("countResultsByCategory", () => {
	it("counts items accurately without mutating input", () => {
		const items: readonly ResultItem[] = [
			{ slug: "a", title: "第49回玉名市民マラソン大会", year: 2026 },
			{ slug: "b", title: "第54回金栗駅伝大会", year: 2026 },
			{ slug: "c", title: "第53回金栗駅伝大会", year: 2025 },
			{ slug: "d", title: "第47回玉名陸上競技選手権大会", year: 2025 },
		];
		expect(countResultsByCategory(items)).toEqual({
			all: 4,
			marathon: 1,
			ekiden: 2,
			championship: 1,
			other: 0,
		});
	});
});
