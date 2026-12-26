import type { APIRoute } from "astro";
import {
	fetchEventsList,
	fetchGalleriesList,
	fetchNewsList,
	fetchPracticesList,
	fetchResultsList,
	fetchSchedulesList,
} from "../../data/cms";
import { cleanDisplayTitle, isExternalHref, sanitizeHref } from "../../domain/format";
import { formatDisplayDate } from "../../domain/news";
import {
	classifyResultCategory,
	getResultCategoryLabel,
	resolveResultAction,
} from "../../domain/results";
import { stripExternalMarker } from "../../domain/schedule";
import type { SearchIndexItem } from "../../domain/search";

export const GET: APIRoute = async () => {
	const [events, results, galleries, practices, schedules, news] = await Promise.all([
		fetchEventsList(),
		fetchResultsList(),
		fetchGalleriesList(),
		fetchPracticesList(),
		fetchSchedulesList(),
		fetchNewsList(),
	]);

	const items: SearchIndexItem[] = [];

	for (const ev of events) {
		const title = cleanDisplayTitle(ev.title);
		items.push({
			id: `event:${ev.slug}`,
			kind: "event",
			kindLabel: "大会・申込",
			title,
			meta: [ev.eventDate, ev.venue].filter(Boolean).join(" / "),
			href: "/events",
			keywords: [ev.details ?? "", "申込", "エントリー", "要項"].join(" "),
		});
	}

	for (const pr of practices) {
		const title = cleanDisplayTitle(pr.title);
		items.push({
			id: `practice:${pr.slug}`,
			kind: "practice",
			kindLabel: "練習会",
			title,
			meta: [pr.scheduleText, pr.venue].filter(Boolean).join(" / "),
			href: "/practice",
			keywords: [pr.description ?? "", pr.feeText ?? "", "練習会", "個人", "団体"].join(" "),
		});
	}

	const sortedResults = [...results].sort((a, b) => b.year - a.year);
	for (const res of sortedResults) {
		const title = cleanDisplayTitle(res.title);
		const action = resolveResultAction(res);
		const safeHref = sanitizeHref(action.href) ?? `/results/${res.slug}`;
		const catLabel = getResultCategoryLabel(classifyResultCategory(res.title));
		items.push({
			id: `result:${res.slug}`,
			kind: "result",
			kindLabel: "大会結果",
			title,
			meta: [`${res.year}年`, catLabel, res.eventDate].filter(Boolean).join(" / "),
			href: safeHref,
			external: isExternalHref(safeHref),
			keywords: [res.summary ?? "", res.awards ?? "", "結果", "リザルト", "PDF"].join(" "),
		});
	}

	const sortedGalleries = [...galleries].sort((a, b) => b.year - a.year);
	for (const gal of sortedGalleries) {
		const title = cleanDisplayTitle(gal.title);
		items.push({
			id: `gallery:${gal.slug}`,
			kind: "gallery",
			kindLabel: "ギャラリー",
			title,
			meta: [`${gal.year}年`, gal.photoCountLabel, gal.eventDate].filter(Boolean).join(" / "),
			href: `/gallery/${gal.slug}`,
			keywords: [gal.notes ?? "", "写真", "アルバム", "ギャラリー"].join(" "),
		});
	}

	const sortedSchedules = [...schedules].sort(
		(a, b) => b.fiscalYear - a.fiscalYear || a.sortOrder - b.sortOrder,
	);
	for (const sc of sortedSchedules) {
		const title = stripExternalMarker(sc.title);
		items.push({
			id: `schedule:${sc.slug}`,
			kind: "schedule",
			kindLabel: "スケジュール",
			title,
			meta: [`${sc.fiscalYear}年 ${sc.dateLabel}`, sc.venue].filter(Boolean).join(" / "),
			href: `/schedule?year=${sc.fiscalYear}`,
			keywords: [sc.note ?? "", "日程", "予定", "年間スケジュール"].join(" "),
		});
	}

	for (const n of news) {
		const title = cleanDisplayTitle(n.title);
		const safeHref = sanitizeHref(n.linkUrl) ?? "/";
		items.push({
			id: `news:${n.slug}`,
			kind: "news",
			kindLabel: "新着情報",
			title,
			meta: [formatDisplayDate(n.publishedDate), n.categoryLabel].filter(Boolean).join(" / "),
			href: safeHref,
			external: isExternalHref(safeHref),
			keywords: [n.categoryLabel ?? "", "お知らせ"].join(" "),
		});
	}

	return new Response(JSON.stringify({ items }), {
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "public, max-age=300, stale-while-revalidate=600",
			"X-Content-Type-Options": "nosniff",
		},
	});
};
