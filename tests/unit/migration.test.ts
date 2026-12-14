import { describe, expect, it } from "vitest";
import { parseGallerySections, parseResultPdfGroups, resolveResultAction } from "../../src/domain/results";

describe("migration domain logic", () => {
	it("returns unavailable action when isUnavailable is true", () => {
		const action = resolveResultAction({
			slug: "tamana-championship-2024",
			title: "第46回玉名陸上競技選手権大会",
			year: 2024,
			isUnavailable: true,
		});
		expect(action).toEqual({
			kind: "unavailable",
			href: "/results/tamana-championship-2024",
			label: "未掲載（元サイト404）",
		});
	});

	it("parses valid pdf_groups JSON safely", () => {
		const raw = [
			{
				group: "【１部】",
				items: [
					{ label: "小学男子", url: "https://drive.google.com/file/d/abc/view" },
					{ label: "小学女子", url: "https://drive.google.com/file/d/def/view", broken: true },
				],
			},
		];
		expect(parseResultPdfGroups(raw)).toEqual(raw);
		expect(parseResultPdfGroups("invalid")).toEqual([]);
		expect(parseResultPdfGroups(null)).toEqual([]);
	});

	it("parses valid gallery sections JSON safely", () => {
		const raw = [
			{
				heading: "【短距離】",
				photos: [
					{ src: "/_emdash/api/media/file/img1.jpg", alt: "短距離 1" },
				],
			},
		];
		expect(parseGallerySections(raw)).toEqual(raw);
		expect(parseGallerySections(undefined)).toEqual([]);
	});
});
