import { addCalendarDays, formatCompactDate } from "./dates";
import type { SimpleDate } from "./types";

export function parsePhotoHash(hash: string, totalPhotos: number): number | null {
	if (!hash || totalPhotos <= 0) return null;
	const match = hash.trim().match(/^#photo-(\d+)$/);
	if (!match || !match[1]) return null;
	const num = Number.parseInt(match[1], 10);
	if (Number.isNaN(num) || num < 1 || num > totalPhotos) return null;
	return num - 1;
}

export function buildPhotoHash(index: number): string {
	return `#photo-${index + 1}`;
}

const NON_PLACE_PATTERNS = [/指定大会/, /未定/, /要項/, /各会場/, /^[—\-]+$/];

export function buildGoogleMapsUrl(venue: string | undefined | null): string | undefined {
	if (!venue) return undefined;
	const primary = venue.trim().replace(/[（(][^）)]*[）)]/g, "").trim();
	if (!primary) return undefined;
	if (NON_PLACE_PATTERNS.some((pattern) => pattern.test(primary))) return undefined;
	const query = primary.includes("玉名") || primary.includes("熊本")
		? primary
		: `熊本県玉名市 ${primary}`;
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface CalendarEventInput {
	readonly uid?: string;
	readonly title: string;
	readonly date: SimpleDate;
	readonly venue?: string;
	readonly details?: string;
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
	const endDate = addCalendarDays(event.date, 1);
	const params = new URLSearchParams({
		action: "TEMPLATE",
		text: event.title,
		dates: `${formatCompactDate(event.date)}/${formatCompactDate(endDate)}`,
	});
	if (event.venue) params.set("location", event.venue);
	if (event.details) params.set("details", event.details.slice(0, 400));
	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(text: string): string {
	return text
		.replace(/\\/g, "\\\\")
		.replace(/\r?\n/g, "\\n")
		.replace(/,/g, "\\,")
		.replace(/;/g, "\\;");
}

export function buildIcsContent(events: readonly CalendarEventInput[]): string {
	const lines: string[] = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Tamana City Track & Field Association//tamariku-web//JA",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		"X-WR-CALNAME:玉名市陸上競技協会 スケジュール",
		"X-WR-TIMEZONE:Asia/Tokyo",
	];

	for (const ev of events) {
		const endDate = addCalendarDays(ev.date, 1);
		const uid = `${ev.uid ?? `${formatCompactDate(ev.date)}-${ev.title.slice(0, 12)}`}@tamariku.local`;
		lines.push("BEGIN:VEVENT");
		lines.push(`UID:${escapeIcsText(uid)}`);
		lines.push(`DTSTAMP:${formatCompactDate(ev.date)}T000000Z`);
		lines.push(`DTSTART;VALUE=DATE:${formatCompactDate(ev.date)}`);
		lines.push(`DTEND;VALUE=DATE:${formatCompactDate(endDate)}`);
		lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
		if (ev.venue) lines.push(`LOCATION:${escapeIcsText(ev.venue)}`);
		if (ev.details) lines.push(`DESCRIPTION:${escapeIcsText(ev.details)}`);
		lines.push("END:VEVENT");
	}

	lines.push("END:VCALENDAR");
	return `${lines.join("\r\n")}\r\n`;
}

export interface ThumbSources {
	readonly webp: string;
	readonly jpg: string;
}

export function getGalleryThumbSrc(src: string | undefined | null): ThumbSources | null {
	if (!src) return null;
	const match = src.trim().match(/^(\/media\/gallery\/[^/]+)\/([^/]+)\.(jpe?g|png)$/i);
	if (!match || !match[1] || !match[2]) return null;
	return {
		webp: `${match[1]}/thumb/${match[2]}.webp`,
		jpg: `${match[1]}/thumb/${match[2]}.jpg`,
	};
}
