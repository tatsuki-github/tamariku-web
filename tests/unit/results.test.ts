import { describe, expect, it } from "vitest";
import {
	classifyResultCategory,
	filterResults,
	getResultCategoryLabel,
	groupByYearDesc,
	resolveResultAction,
} from "../../src/domain/results";
import type { ResultItem } from "../../src/domain/types";

describe("results domain logic", () => {
	it("groups items by year descending", () => {
		const items: readonly ResultItem[] = [
			{ slug: "2024-ekiden", title: "金栗駅伝2024", year: 2024 },
			{ slug: "2026-marathon", title: "市民マラソン2026", year: 2026 },
			{ slug: "2024-champ", title: "玉名選手権2024", year: 2024 },
		];

		const grouped = groupByYearDesc(items);
		expect(grouped.map((g) => g.year)).toEqual([2026, 2024]);
		expect(grouped[0]?.items.map((i) => i.slug)).toEqual(["2026-marathon"]);
		expect(grouped[1]?.items.map((i) => i.slug)).toEqual(["2024-ekiden", "2024-champ"]);
	});

	it("resolves external PDF action when pdfUrl is provided", () => {
		const action = resolveResultAction({
			slug: "2026-marathon",
			title: "市民マラソン",
			year: 2026,
			pdfUrl: "https://drive.google.com/file/d/example/view",
		});
		expect(action).toEqual({
			kind: "external_pdf",
			href: "https://drive.google.com/file/d/example/view",
			label: "結果PDFを見る",
		});
	});

	it("resolves internal detail page action when pdfUrl is absent", () => {
		const action = resolveResultAction({
			slug: "kanakuri-2026",
			title: "第54回金栗駅伝大会",
			year: 2026,
		});
		expect(action).toEqual({
			kind: "detail_page",
			href: "/results/kanakuri-2026",
			label: "結果を見る",
		});
	});

	it("classifies tournaments into marathon, ekiden, championship, or other", () => {
		expect(classifyResultCategory("第49回玉名市民マラソン大会")).toBe("marathon");
		expect(classifyResultCategory("第54回金栗駅伝大会")).toBe("ekiden");
		expect(classifyResultCategory("第47回玉名陸上競技選手権大会")).toBe("championship");
		expect(classifyResultCategory("特別記録会")).toBe("other");
		expect(getResultCategoryLabel("ekiden")).toBe("駅伝");
	});

	it("filters results by year and category", () => {
		const items: readonly ResultItem[] = [
			{ slug: "m26", title: "第49回玉名市民マラソン大会", year: 2026 },
			{ slug: "e26", title: "第54回金栗駅伝大会", year: 2026 },
			{ slug: "c25", title: "第47回玉名陸上競技選手権大会", year: 2025 },
		];
		expect(filterResults(items, { year: 2026, category: "ekiden" }).map((i) => i.slug)).toEqual([
			"e26",
		]);
		expect(filterResults(items, { year: "all", category: "marathon" }).map((i) => i.slug)).toEqual([
			"m26",
		]);
		expect(filterResults(items, { year: "all", category: "all" })).toHaveLength(3);
	});
});
