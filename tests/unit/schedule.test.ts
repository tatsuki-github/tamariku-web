import { describe, expect, it } from "vitest";
import {
	extractMonthLabel,
	filterSchedules,
	filterSchedulesByYear,
	getAvailableFiscalYears,
	isHostedByAssociation,
	stripExternalMarker,
} from "../../src/domain/schedule";
import type { ScheduleItem } from "../../src/domain/types";

describe("schedule domain logic", () => {
	const items: readonly ScheduleItem[] = [
		{ slug: "s2", fiscalYear: 2026, dateLabel: "8月", title: "玉名選手権", sortOrder: 20 },
		{ slug: "s1", fiscalYear: 2026, dateLabel: "5月", title: "記録会", sortOrder: 10 },
		{ slug: "s3", fiscalYear: 2025, dateLabel: "11月", title: "市民マラソン", sortOrder: 10 },
	];

	it("extracts unique fiscal years sorted descending", () => {
		expect(getAvailableFiscalYears(items)).toEqual([2026, 2025]);
	});

	it("filters schedules by fiscal year and sorts by sortOrder ascending", () => {
		const filtered = filterSchedulesByYear(items, 2026);
		expect(filtered.map((item) => item.slug)).toEqual(["s1", "s2"]);
	});

	it("returns empty array for year with no entries", () => {
		expect(filterSchedulesByYear(items, 2020)).toEqual([]);
	});

	it("identifies association-hosted events and filters accordingly", () => {
		const mixed: readonly ScheduleItem[] = [
			{ slug: "h1", fiscalYear: 2023, dateLabel: "3月12日（日）", title: "金栗駅伝大会", note: "主催大会", sortOrder: 50 },
			{ slug: "e1", fiscalYear: 2023, dateLabel: "1月15日（日）", title: "玉名駅伝大会※", note: "※は本協会主催ではないものです", sortOrder: 10 },
		];
		expect(isHostedByAssociation(mixed[0]!)).toBe(true);
		expect(isHostedByAssociation(mixed[1]!)).toBe(false);
		expect(stripExternalMarker("玉名駅伝大会※")).toBe("玉名駅伝大会");
		expect(filterSchedules(mixed, 2023, true).map((i) => i.slug)).toEqual(["h1"]);
		expect(filterSchedules(mixed, 2023, false).map((i) => i.slug)).toEqual(["e1", "h1"]);
	});

	it("extracts month labels for mobile timeline grouping", () => {
		expect(extractMonthLabel("11月29日（日）")).toBe("11月");
		expect(extractMonthLabel("8月")).toBe("8月");
		expect(extractMonthLabel("9月17～18日（土日）")).toBe("9月");
		expect(extractMonthLabel("未定")).toBe("未定");
	});
});
