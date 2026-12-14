import { describe, expect, it } from "vitest";
import { filterSchedulesByYear, getAvailableFiscalYears } from "../../src/domain/schedule";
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
});
