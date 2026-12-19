import type { APIRoute } from "astro";
import { fetchSchedulesList } from "../../data/cms";
import { parseFlexibleDate } from "../../domain/dates";
import { filterSchedulesByYear, stripExternalMarker } from "../../domain/schedule";
import { buildIcsContent, type CalendarEventInput } from "../../domain/share";

export const GET: APIRoute = async ({ params }) => {
	const rawYear = params.year ?? "";
	const year = Number.parseInt(rawYear, 10);
	if (Number.isNaN(year) || year < 2000 || year > 2100) {
		return new Response("Invalid year", { status: 400 });
	}

	const allSchedules = await fetchSchedulesList();
	const items = filterSchedulesByYear(allSchedules, year);

	const events: CalendarEventInput[] = [];
	for (const item of items) {
		const date = parseFlexibleDate(item.dateLabel, item.fiscalYear);
		if (!date) continue;
		events.push({
			uid: `${item.slug}-${item.fiscalYear}`,
			title: stripExternalMarker(item.title),
			date,
			venue: item.venue,
			details: item.note,
		});
	}

	const ics = buildIcsContent(events);
	return new Response(ics, {
		headers: {
			"Content-Type": "text/calendar; charset=utf-8",
			"Content-Disposition": `attachment; filename="tamariku-schedule-${year}.ics"`,
			"Cache-Control": "public, max-age=3600",
		},
	});
};
