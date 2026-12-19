import { describe, expect, it } from "vitest";
import {
	computeEventStatus,
	findNextUpItem,
	getScheduleTimeState,
} from "../../src/domain/eventStatus";
import type { EventItem, PracticeItem, ScheduleItem } from "../../src/domain/types";

describe("eventStatus domain logic", () => {
	const today = { year: 2026, month: 12, day: 19 };

	it("marks event as open when deadline is more than 7 days away", () => {
		const status = computeEventStatus(
			{ eventDateText: "2027年2月1日", deadlineText: "2027年1月10日", hasEntryForm: true },
			today,
		);
		expect(status.kind).toBe("open");
		expect(status.isEntryAvailable).toBe(true);
		expect(status.daysUntilDeadline).toBe(22);
	});

	it("marks event as closing_soon on deadline day and up to 7 days prior", () => {
		const status7 = computeEventStatus(
			{ eventDateText: "2027年1月10日", deadlineText: "2026年12月26日", hasEntryForm: true },
			today,
		);
		expect(status7.kind).toBe("closing_soon");
		expect(status7.isEntryAvailable).toBe(true);

		const onDeadline = computeEventStatus(
			{ eventDateText: "2027年1月10日", deadlineText: "2026年12月19日", hasEntryForm: true },
			today,
		);
		expect(onDeadline.kind).toBe("closing_soon");
		expect(onDeadline.label).toBe("本日締切");
	});

	it("marks event as entry_closed right after deadline day while event is still upcoming", () => {
		const status = computeEventStatus(
			{ eventDateText: "2026年12月30日", deadlineText: "2026年12月18日", hasEntryForm: true },
			today,
		);
		expect(status.kind).toBe("entry_closed");
		expect(status.isEntryAvailable).toBe(false);
	});

	it("marks past event/practice as ended and disables entry", () => {
		const status = computeEventStatus(
			{
				eventDateText: "2026年9月22日（火祝） 午前8時集合",
				deadlineText: "2026年9月10日（木）",
				hasEntryForm: true,
			},
			today,
		);
		expect(status.kind).toBe("ended");
		expect(status.isEntryAvailable).toBe(false);
	});

	it("marks upcoming event without deadline as open if it has entry form, else scheduled", () => {
		const withForm = computeEventStatus(
			{ eventDateText: "令和8年12月30日（水） 集合 9:00", hasEntryForm: true },
			today,
		);
		expect(withForm.kind).toBe("open");
		expect(withForm.daysUntilEvent).toBe(11);

		const infoOnly = computeEventStatus(
			{ eventDateText: "令和8年12月30日（水）", hasEntryForm: false },
			today,
		);
		expect(infoOnly.kind).toBe("scheduled");
	});

	it("falls back safely to unknown when date cannot be parsed", () => {
		const status = computeEventStatus(
			{ eventDateText: "令和8年度 郡市対抗熊日駅伝大会に向けて", hasEntryForm: false },
			today,
		);
		expect(status.kind).toBe("unknown");
		expect(status.isEntryAvailable).toBe(false);
	});

	it("prefers explicit ISO startDate / entryDeadline over free-text", () => {
		const status = computeEventStatus(
			{
				eventDateText: "令和8年度 詳細は要項参照",
				startDate: "2026-12-25",
				entryDeadline: "2026-12-20",
				hasEntryForm: true,
			},
			today,
		);
		expect(status.kind).toBe("closing_soon");
		expect(status.daysUntilDeadline).toBe(1);
		expect(status.daysUntilEvent).toBe(6);
	});

	it("finds the nearest upcoming item across events, practices, and schedules", () => {
		const events: readonly EventItem[] = [
			{
				slug: "yearend",
				title: "＼ 玉名市年末選考会 ／",
				eventDate: "令和8年12月30日（水） 集合 9:00",
				venue: "おおはまふれあいセンター",
				entryFormUrl: "https://forms.gle/example",
			},
			{
				slug: "criteria",
				title: "【郡市対抗熊日駅伝 選考基準】",
				eventDate: "令和8年度 郡市対抗熊日駅伝大会に向けて",
				venue: "指定大会",
			},
		];
		const practices: readonly PracticeItem[] = [
			{
				slug: "summer",
				title: "夏季練習会",
				scheduleText: "2026年9月22日（火祝）",
				venue: "おおはまふれあいセンター",
				deadline: "2026年9月10日（木）",
				individualFormUrl: "https://forms.gle/past",
			},
		];
		const schedules: readonly ScheduleItem[] = [
			{
				slug: "s-future",
				fiscalYear: 2027,
				dateLabel: "3月14日（日）",
				title: "第55回金栗駅伝大会",
				sortOrder: 10,
			},
		];

		const next = findNextUpItem(events, practices, schedules, today);
		expect(next?.kind).toBe("event");
		expect(next?.title).toBe("玉名市年末選考会");
		expect(next?.daysUntil).toBe(11);
		expect(next?.status.isEntryAvailable).toBe(true);
	});

	it("classifies schedule rows into past, next, upcoming, or unknown", () => {
		const rows: readonly ScheduleItem[] = [
			{ slug: "aug", fiscalYear: 2026, dateLabel: "8月", title: "選手権", sortOrder: 10 },
			{ slug: "nov", fiscalYear: 2026, dateLabel: "11月29日（日）", title: "マラソン", sortOrder: 30 },
			{ slug: "dec", fiscalYear: 2026, dateLabel: "12月30日（水）", title: "選考会", sortOrder: 40 },
		];
		const states = getScheduleTimeState(rows, today);
		expect(states.statesBySlug.get("aug")).toBe("past");
		expect(states.statesBySlug.get("nov")).toBe("past");
		expect(states.statesBySlug.get("dec")).toBe("next");
		expect(states.todayInsertBeforeSlug).toBe("dec");
	});
});
