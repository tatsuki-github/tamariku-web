import { getEmDashCollection, getEmDashEntry } from "emdash";
import type {
	EventItem,
	GalleryItem,
	NewsItem,
	PracticeItem,
	ResultItem,
	ScheduleItem,
} from "../domain/types";

interface CacheLike {
	readonly enabled?: boolean;
	set(hint: unknown): void;
}

function registerCacheHint(cache: CacheLike | undefined, hint: unknown): void {
	if (cache?.enabled && hint) {
		cache.set(hint);
	}
}

export async function fetchNewsList(cache?: CacheLike): Promise<readonly NewsItem[]> {
	const result = await getEmDashCollection("news", { limit: 100 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		title: String(entry.data.title ?? ""),
		publishedDate: String(entry.data.published_date ?? ""),
		categoryLabel: entry.data.category_label ? String(entry.data.category_label) : undefined,
		linkUrl: entry.data.link_url ? String(entry.data.link_url) : undefined,
	}));
}

function readOptionalString(data: object, key: string): string | undefined {
	if (key in data) {
		const value = (data as Record<string, unknown>)[key];
		if (typeof value === "string" && value.trim().length > 0) {
			return value;
		}
	}
	return undefined;
}

export async function fetchEventsList(cache?: CacheLike): Promise<readonly (EventItem & { content?: unknown })[]> {
	const result = await getEmDashCollection("events", { limit: 50 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		title: String(entry.data.title ?? ""),
		eventDate: String(entry.data.event_date ?? ""),
		venue: String(entry.data.venue ?? ""),
		details: entry.data.details ? String(entry.data.details) : undefined,
		entryFormUrl: entry.data.entry_form_url ? String(entry.data.entry_form_url) : undefined,
		guidelinePdfUrl: entry.data.guideline_pdf_url ? String(entry.data.guideline_pdf_url) : undefined,
		startDate: readOptionalString(entry.data, "start_date"),
		entryDeadline: readOptionalString(entry.data, "entry_deadline"),
		content: entry.data.content,
	}));
}

export async function fetchResultsList(cache?: CacheLike): Promise<readonly ResultItem[]> {
	const result = await getEmDashCollection("results", { limit: 100 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		title: String(entry.data.title ?? ""),
		year: Number(entry.data.year ?? new Date().getFullYear()),
		eventDate: entry.data.event_date ? String(entry.data.event_date) : undefined,
		summary: entry.data.summary ? String(entry.data.summary) : undefined,
		awards: entry.data.awards ? String(entry.data.awards) : undefined,
		pdfUrl: entry.data.pdf_url ? String(entry.data.pdf_url) : undefined,
		isUnavailable: Boolean(entry.data.is_unavailable),
		pdfGroupCount: Array.isArray(entry.data.pdf_groups) ? entry.data.pdf_groups.length : 0,
	}));
}

export async function fetchResultDetail(slug: string, cache?: CacheLike) {
	const result = await getEmDashEntry("results", slug);
	registerCacheHint(cache, result.cacheHint);
	return result.entry;
}

export async function fetchGalleriesList(cache?: CacheLike): Promise<
	readonly (GalleryItem & {
		coverImage?: { id: string; src?: string; alt?: string };
		coverSrc?: string;
		eventDate?: string;
	})[]
> {
	const result = await getEmDashCollection("galleries", { limit: 100 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		title: String(entry.data.title ?? ""),
		year: Number(entry.data.year ?? new Date().getFullYear()),
		eventDate: entry.data.event_date ? String(entry.data.event_date) : undefined,
		photoCountLabel: entry.data.photo_count_label
			? String(entry.data.photo_count_label)
			: undefined,
		notes: entry.data.notes ? String(entry.data.notes) : undefined,
		coverSrc: entry.data.cover_src ? String(entry.data.cover_src) : undefined,
		coverImage: entry.data.cover_image as
			| { id: string; src?: string; alt?: string }
			| undefined,
	}));
}

export async function fetchGalleryDetail(slug: string, cache?: CacheLike) {
	const result = await getEmDashEntry("galleries", slug);
	registerCacheHint(cache, result.cacheHint);
	return result.entry;
}

export async function fetchPracticesList(cache?: CacheLike): Promise<
	readonly (PracticeItem & { description?: string; content?: unknown })[]
> {
	const result = await getEmDashCollection("practices", { limit: 50 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		title: String(entry.data.title ?? ""),
		scheduleText: String(entry.data.schedule_text ?? ""),
		venue: String(entry.data.venue ?? ""),
		feeText: entry.data.fee_text ? String(entry.data.fee_text) : undefined,
		deadline: entry.data.deadline ? String(entry.data.deadline) : undefined,
		description: entry.data.description ? String(entry.data.description) : undefined,
		individualFormUrl: entry.data.individual_form_url
			? String(entry.data.individual_form_url)
			: undefined,
		groupSheetUrl: entry.data.group_sheet_url ? String(entry.data.group_sheet_url) : undefined,
		startDate: readOptionalString(entry.data, "start_date"),
		entryDeadline: readOptionalString(entry.data, "entry_deadline"),
		content: entry.data.content,
	}));
}

export async function fetchSchedulesList(cache?: CacheLike): Promise<readonly ScheduleItem[]> {
	const result = await getEmDashCollection("schedules", { limit: 200 });
	registerCacheHint(cache, result.cacheHint);
	return result.entries.map((entry) => ({
		slug: entry.id,
		fiscalYear: Number(entry.data.fiscal_year ?? new Date().getFullYear()),
		dateLabel: String(entry.data.date_label ?? ""),
		title: String(entry.data.title ?? ""),
		venue: entry.data.venue ? String(entry.data.venue) : undefined,
		note: entry.data.note ? String(entry.data.note) : undefined,
		sortOrder: Number(entry.data.sort_order ?? 100),
	}));
}
