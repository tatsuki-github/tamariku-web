import { diffCalendarDays, parseFlexibleDate } from "./dates";
import { cleanDisplayTitle, sanitizeHref } from "./format";
import { stripExternalMarker } from "./schedule";
import type {
	EventItem,
	EventStatus,
	NextUpItem,
	PracticeItem,
	ScheduleItem,
	SimpleDate,
} from "./types";

export interface EventStatusInput {
	readonly eventDateText?: string;
	readonly deadlineText?: string;
	readonly startDate?: string;
	readonly entryDeadline?: string;
	readonly hasEntryForm?: boolean;
}

export function computeEventStatus(
	input: EventStatusInput,
	today: SimpleDate,
): EventStatus {
	const eventDate =
		parseFlexibleDate(input.startDate) ?? parseFlexibleDate(input.eventDateText);
	const deadlineDate =
		parseFlexibleDate(input.entryDeadline) ?? parseFlexibleDate(input.deadlineText);

	if (!eventDate && !deadlineDate) {
		return {
			kind: "unknown",
			label: "",
			tone: "neutral",
			isEntryAvailable: false,
		};
	}

	const daysUntilEvent = eventDate ? diffCalendarDays(today, eventDate) : undefined;
	const daysUntilDeadline = deadlineDate ? diffCalendarDays(today, deadlineDate) : undefined;

	// Event already happened
	if (daysUntilEvent !== undefined && daysUntilEvent < 0) {
		return {
			kind: "ended",
			label: "終了しました",
			tone: "neutral",
			daysUntilEvent,
			daysUntilDeadline,
			isEntryAvailable: false,
		};
	}

	// Deadline passed while event is still upcoming
	if (daysUntilDeadline !== undefined && daysUntilDeadline < 0) {
		return {
			kind: "entry_closed",
			label: "受付終了",
			tone: "neutral",
			daysUntilEvent,
			daysUntilDeadline,
			isEntryAvailable: false,
		};
	}

	// Deadline is soon (0..7 days)
	if (input.hasEntryForm && daysUntilDeadline !== undefined && daysUntilDeadline <= 7) {
		return {
			kind: "closing_soon",
			label: daysUntilDeadline === 0 ? "本日締切" : `締切まであと${daysUntilDeadline}日`,
			tone: "accent",
			daysUntilEvent,
			daysUntilDeadline,
			isEntryAvailable: true,
		};
	}

	// Open with entry form
	if (input.hasEntryForm) {
		return {
			kind: "open",
			label: "受付中",
			tone: "success",
			daysUntilEvent,
			daysUntilDeadline,
			isEntryAvailable: true,
		};
	}

	return {
		kind: "scheduled",
		label: daysUntilEvent === 0 ? "本日開催" : "開催予定",
		tone: "brand",
		daysUntilEvent,
		daysUntilDeadline,
		isEntryAvailable: false,
	};
}

export function findNextUpItem(
	events: readonly EventItem[],
	practices: readonly PracticeItem[],
	schedules: readonly ScheduleItem[],
	today: SimpleDate,
): NextUpItem | null {
	const candidates: NextUpItem[] = [];

	for (const ev of events) {
		const date = parseFlexibleDate(ev.startDate) ?? parseFlexibleDate(ev.eventDate);
		if (!date) continue;
		const daysUntil = diffCalendarDays(today, date);
		if (daysUntil < 0) continue;
		const status = computeEventStatus(
			{
				eventDateText: ev.eventDate,
				startDate: ev.startDate,
				entryDeadline: ev.entryDeadline,
				hasEntryForm: Boolean(sanitizeHref(ev.entryFormUrl)),
			},
			today,
		);
		candidates.push({
			kind: "event",
			slug: ev.slug,
			title: cleanDisplayTitle(ev.title),
			dateLabel: ev.eventDate,
			venue: ev.venue,
			href: "/events",
			entryUrl: status.isEntryAvailable ? sanitizeHref(ev.entryFormUrl) : undefined,
			date,
			daysUntil,
			status,
		});
	}

	for (const pr of practices) {
		const date = parseFlexibleDate(pr.startDate) ?? parseFlexibleDate(pr.scheduleText);
		if (!date) continue;
		const daysUntil = diffCalendarDays(today, date);
		if (daysUntil < 0) continue;
		const status = computeEventStatus(
			{
				eventDateText: pr.scheduleText,
				deadlineText: pr.deadline,
				startDate: pr.startDate,
				entryDeadline: pr.entryDeadline,
				hasEntryForm: Boolean(sanitizeHref(pr.individualFormUrl)),
			},
			today,
		);
		candidates.push({
			kind: "practice",
			slug: pr.slug,
			title: cleanDisplayTitle(pr.title),
			dateLabel: pr.scheduleText,
			venue: pr.venue,
			href: "/practice",
			entryUrl: status.isEntryAvailable ? sanitizeHref(pr.individualFormUrl) : undefined,
			date,
			daysUntil,
			status,
		});
	}

	for (const sc of schedules) {
		const date = parseFlexibleDate(sc.dateLabel, sc.fiscalYear);
		if (!date) continue;
		const daysUntil = diffCalendarDays(today, date);
		if (daysUntil < 0) continue;
		candidates.push({
			kind: "schedule",
			slug: sc.slug,
			title: stripExternalMarker(sc.title),
			dateLabel: `${sc.fiscalYear}年 ${sc.dateLabel}`,
			venue: sc.venue,
			href: `/schedule?year=${sc.fiscalYear}`,
			date,
			daysUntil,
			status: computeEventStatus({ eventDateText: `${sc.fiscalYear}年${sc.dateLabel}` }, today),
		});
	}

	if (candidates.length === 0) return null;

	const kindPriority: Record<NextUpItem["kind"], number> = {
		event: 0,
		practice: 1,
		schedule: 2,
	};

	candidates.sort((a, b) => {
		if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
		return kindPriority[a.kind] - kindPriority[b.kind];
	});

	return candidates[0] ?? null;
}

export type ScheduleRowTimeState = "past" | "next" | "upcoming" | "unknown";

export function getScheduleTimeState(
	rows: readonly ScheduleItem[],
	today: SimpleDate,
): {
	readonly statesBySlug: ReadonlyMap<string, ScheduleRowTimeState>;
	readonly todayInsertBeforeSlug: string | null;
} {
	const statesBySlug = new Map<string, ScheduleRowTimeState>();
	let nextAssigned = false;
	let hasPast = false;
	let todayInsertBeforeSlug: string | null = null;

	const ordered = [...rows].sort((a, b) => a.sortOrder - b.sortOrder);

	for (const row of ordered) {
		const parsed = parseFlexibleDate(row.dateLabel, row.fiscalYear);
		if (!parsed) {
			statesBySlug.set(row.slug, "unknown");
			continue;
		}
		const diff = diffCalendarDays(today, parsed);
		if (diff < 0) {
			hasPast = true;
			statesBySlug.set(row.slug, "past");
		} else if (!nextAssigned) {
			nextAssigned = true;
			statesBySlug.set(row.slug, "next");
			if (hasPast) {
				todayInsertBeforeSlug = row.slug;
			}
		} else {
			statesBySlug.set(row.slug, "upcoming");
		}
	}

	return { statesBySlug, todayInsertBeforeSlug };
}
