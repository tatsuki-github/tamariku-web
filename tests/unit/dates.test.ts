import { describe, expect, it } from "vitest";
import {
	diffCalendarDays,
	formatSimpleDate,
	isWithinRecentDays,
	parseFlexibleDate,
	toJstToday,
} from "../../src/domain/dates";

describe("dates domain logic (JST-safe)", () => {
	it("parses Japanese Reiwa era dates including full-width digits and time suffixes", () => {
		expect(parseFlexibleDate("令和8年12月30日（水） 集合 9:00 ／ 終了 12:30（予定）")).toEqual({
			year: 2026,
			month: 12,
			day: 30,
		});
		expect(parseFlexibleDate("令和元年5月1日")).toEqual({ year: 2019, month: 5, day: 1 });
		expect(parseFlexibleDate("令和８年１月１５日")).toEqual({ year: 2026, month: 1, day: 15 });
	});

	it("parses Western dates, ISO dates, and dotted news dates", () => {
		expect(parseFlexibleDate("2026年9月22日（火祝） 午前8時集合")).toEqual({
			year: 2026,
			month: 9,
			day: 22,
		});
		expect(parseFlexibleDate("2026年9月10日（木）")).toEqual({ year: 2026, month: 9, day: 10 });
		expect(parseFlexibleDate("2026-12-30")).toEqual({ year: 2026, month: 12, day: 30 });
		expect(parseFlexibleDate("2026.10.29.")).toEqual({ year: 2026, month: 10, day: 29 });
	});

	it("parses schedule month/day labels using fallbackYear", () => {
		expect(parseFlexibleDate("11月29日（日）", 2026)).toEqual({
			year: 2026,
			month: 11,
			day: 29,
		});
		expect(parseFlexibleDate("9月17～18日（土日）", 2022)).toEqual({
			year: 2022,
			month: 9,
			day: 17,
		});
		expect(parseFlexibleDate("8月", 2026)).toEqual({
			year: 2026,
			month: 8,
			day: 1,
		});
	});

	it("returns null for unparseable or vague date strings", () => {
		expect(parseFlexibleDate("令和8年度 郡市対抗熊日駅伝大会に向けて")).toBeNull();
		expect(parseFlexibleDate("未定")).toBeNull();
		expect(parseFlexibleDate("")).toBeNull();
		expect(parseFlexibleDate("2026-02-31")).toBeNull();
		expect(parseFlexibleDate("11月29日")).toBeNull();
	});

	it("converts UTC timestamp to JST calendar date accurately", () => {
		// 2026-12-19 15:30 UTC == 2026-12-20 00:30 JST
		expect(toJstToday(new Date("2026-12-19T15:30:00Z"))).toEqual({
			year: 2026,
			month: 12,
			day: 20,
		});
		// 2026-12-19 14:59 UTC == 2026-12-19 23:59 JST
		expect(toJstToday(new Date("2026-12-19T14:59:00Z"))).toEqual({
			year: 2026,
			month: 12,
			day: 19,
		});
	});

	it("calculates signed calendar day differences across year boundaries", () => {
		expect(
			diffCalendarDays({ year: 2026, month: 12, day: 19 }, { year: 2026, month: 12, day: 30 }),
		).toBe(11);
		expect(
			diffCalendarDays({ year: 2026, month: 12, day: 30 }, { year: 2027, month: 1, day: 2 }),
		).toBe(3);
		expect(
			diffCalendarDays({ year: 2026, month: 12, day: 19 }, { year: 2026, month: 9, day: 22 }),
		).toBe(-88);
	});

	it("checks whether a news date is within recent days", () => {
		const today = { year: 2026, month: 12, day: 19 };
		expect(isWithinRecentDays("2026.12.10.", today, 14)).toBe(true);
		expect(isWithinRecentDays("2026.10.29.", today, 14)).toBe(false);
		expect(isWithinRecentDays("2026.12.25.", today, 14)).toBe(false);
	});

	it("formats SimpleDate as YYYY-MM-DD", () => {
		expect(formatSimpleDate({ year: 2026, month: 9, day: 5 })).toBe("2026-09-05");
	});
});
