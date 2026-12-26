import { describe, expect, it } from "vitest";
import {
	excludeNextUpDuplicate,
	findRelatedGalleryForResult,
	findRelatedResultForGallery,
} from "../../src/domain/crossLink";
import type { EventItem, GalleryItem, NextUpItem, ResultItem } from "../../src/domain/types";

const results: readonly ResultItem[] = [
	{ slug: "tamana-championship-2025", title: "第47回玉名陸上競技選手権大会", year: 2025 },
	{ slug: "kanakuri-ekiden-2025", title: "第53回金栗駅伝大会", year: 2025 },
	{ slug: "tamana-marathon-2025", title: "第48回玉名市民マラソン大会", year: 2025 },
	{ slug: "tamana-marathon-2022", title: "玉名市民マラソン大会（2022）", year: 2022 },
];

const galleries: readonly GalleryItem[] = [
	{
		slug: "tamana-championship-2025-photos",
		title: "第47回玉名陸上競技選手権大会",
		year: 2025,
		photoCountLabel: "95枚",
	},
	{
		slug: "kanakuri-ekiden-2025-photos",
		title: "第53回（第56回表記）金栗駅伝大会",
		year: 2025,
		photoCountLabel: "34枚",
	},
	{
		slug: "custom-marathon-album-2022",
		title: "玉名市民マラソン大会 2022",
		year: 2022,
		photoCountLabel: "35枚",
	},
];

describe("findRelatedGalleryForResult", () => {
	it("matches by slug stem (<slug>-photos)", () => {
		const found = findRelatedGalleryForResult(results[0]!, galleries);
		expect(found?.slug).toBe("tamana-championship-2025-photos");
	});

	it("falls back to same year and race category when slug differs", () => {
		const found = findRelatedGalleryForResult(results[3]!, galleries);
		expect(found?.slug).toBe("custom-marathon-album-2022");
	});

	it("returns null when no matching year+category gallery exists", () => {
		const found = findRelatedGalleryForResult(results[2]!, galleries);
		expect(found).toBeNull();
	});
});

describe("findRelatedResultForGallery", () => {
	it("matches by stripping -photos suffix", () => {
		const found = findRelatedResultForGallery(galleries[1]!, results);
		expect(found?.slug).toBe("kanakuri-ekiden-2025");
	});

	it("falls back to same year and race category when slug differs", () => {
		const found = findRelatedResultForGallery(galleries[2]!, results);
		expect(found?.slug).toBe("tamana-marathon-2022");
	});
});

describe("excludeNextUpDuplicate", () => {
	const events: readonly EventItem[] = [
		{
			slug: "tamana-yearend-selection-2026",
			title: "＼　玉名市年末選考会　／",
			eventDate: "令和8年12月30日（水）",
			venue: "おおはまふれあいセンター",
		},
		{
			slug: "kumanichi-ekiden-selection-criteria",
			title: "【郡市対抗熊日駅伝　玉名市選考基準】",
			eventDate: "令和8年度",
			venue: "指定大会",
		},
	];

	it("omits the event already highlighted in NextUpCard", () => {
		const nextUp: NextUpItem = {
			kind: "event",
			slug: "tamana-yearend-selection-2026",
			title: "玉名市年末選考会",
			dateLabel: "令和8年12月30日（水）",
			href: "/events",
			date: { year: 2026, month: 12, day: 30 },
			daysUntil: 4,
			status: { kind: "open", label: "受付中", tone: "success", isEntryAvailable: true },
		};
		const filtered = excludeNextUpDuplicate(events, nextUp);
		expect(filtered.map((e) => e.slug)).toEqual(["kumanichi-ekiden-selection-criteria"]);
	});

	it("keeps all events when NextUpCard is not an event or is null", () => {
		expect(excludeNextUpDuplicate(events, null)).toHaveLength(2);
	});
});
