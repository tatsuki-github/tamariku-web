import { toHalfWidthAlnum } from "./format";
import type { SimpleDate } from "./types";

function isValidCalendarDate(year: number, month: number, day: number): boolean {
	if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
		return false;
	}
	const dt = new Date(Date.UTC(year, month - 1, day));
	return (
		dt.getUTCFullYear() === year &&
		dt.getUTCMonth() === month - 1 &&
		dt.getUTCDate() === day
	);
}

function makeValidDate(year: number, month: number, day: number): SimpleDate | null {
	if (!isValidCalendarDate(year, month, day)) return null;
	return { year, month, day };
}

export function parseFlexibleDate(
	raw: string | undefined | null,
	fallbackYear?: number,
): SimpleDate | null {
	if (!raw) return null;
	const text = toHalfWidthAlnum(raw).trim();
	if (!text) return null;

	// 1. Japanese Reiwa era: 令和8年12月30日 / 令和元年5月1日
	const reiwaMatch = text.match(/令和\s*(元|\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
	if (reiwaMatch) {
		const eraYear = reiwaMatch[1] === "元" ? 1 : Number.parseInt(reiwaMatch[1]!, 10);
		const year = 2018 + eraYear;
		const month = Number.parseInt(reiwaMatch[2]!, 10);
		const day = Number.parseInt(reiwaMatch[3]!, 10);
		return makeValidDate(year, month, day);
	}

	// 2. Western explicit date: 2026年9月22日
	const westernJpMatch = text.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
	if (westernJpMatch) {
		return makeValidDate(
			Number.parseInt(westernJpMatch[1]!, 10),
			Number.parseInt(westernJpMatch[2]!, 10),
			Number.parseInt(westernJpMatch[3]!, 10),
		);
	}

	// 3. ISO / slash / dot date: 2026-12-30 / 2026.10.29. / 2026/3/5
	const delimitedMatch = text.match(/(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
	if (delimitedMatch) {
		return makeValidDate(
			Number.parseInt(delimitedMatch[1]!, 10),
			Number.parseInt(delimitedMatch[2]!, 10),
			Number.parseInt(delimitedMatch[3]!, 10),
		);
	}

	// 4. Month/day with fallback year: 11月29日（日） / 9月17～18日
	if (fallbackYear !== undefined) {
		const mdMatch = text.match(/^(\d{1,2})\s*月\s*(\d{1,2})/);
		if (mdMatch) {
			return makeValidDate(
				fallbackYear,
				Number.parseInt(mdMatch[1]!, 10),
				Number.parseInt(mdMatch[2]!, 10),
			);
		}
		// 5. Month only with fallback year: 8月 -> 1st day of month
		const monthOnlyMatch = text.match(/^(\d{1,2})\s*月$/);
		if (monthOnlyMatch) {
			return makeValidDate(fallbackYear, Number.parseInt(monthOnlyMatch[1]!, 10), 1);
		}
	}

	return null;
}

export function toJstToday(now: Date = new Date()): SimpleDate {
	const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
	const jst = new Date(jstMs);
	return {
		year: jst.getUTCFullYear(),
		month: jst.getUTCMonth() + 1,
		day: jst.getUTCDate(),
	};
}

export function diffCalendarDays(from: SimpleDate, to: SimpleDate): number {
	const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
	const toUtc = Date.UTC(to.year, to.month - 1, to.day);
	return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function addCalendarDays(date: SimpleDate, days: number): SimpleDate {
	const dt = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
	return {
		year: dt.getUTCFullYear(),
		month: dt.getUTCMonth() + 1,
		day: dt.getUTCDate(),
	};
}

export function formatSimpleDate(date: SimpleDate): string {
	const y = String(date.year).padStart(4, "0");
	const m = String(date.month).padStart(2, "0");
	const d = String(date.day).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

export function formatCompactDate(date: SimpleDate): string {
	return `${date.year}${String(date.month).padStart(2, "0")}${String(date.day).padStart(2, "0")}`;
}

export function formatShortJpDate(date: SimpleDate): string {
	return `${date.month}/${date.day}`;
}

export function isWithinRecentDays(
	dateStr: string | undefined | null,
	today: SimpleDate,
	windowDays: number,
): boolean {
	const parsed = parseFlexibleDate(dateStr);
	if (!parsed) return false;
	const age = diffCalendarDays(parsed, today);
	return age >= 0 && age <= windowDays;
}
