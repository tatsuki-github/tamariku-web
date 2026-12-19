import type { ScheduleItem } from "./types";

export function getAvailableFiscalYears(items: readonly ScheduleItem[]): readonly number[] {
	const years = new Set<number>();
	for (const item of items) {
		years.add(item.fiscalYear);
	}
	return [...years].sort((a, b) => b - a);
}

export function filterSchedulesByYear(
	items: readonly ScheduleItem[],
	fiscalYear: number,
): readonly ScheduleItem[] {
	return items
		.filter((item) => item.fiscalYear === fiscalYear)
		.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function isHostedByAssociation(item: ScheduleItem): boolean {
	if (item.title.includes("※")) return false;
	if (item.note && item.note.includes("主催ではない")) return false;
	return true;
}

export function stripExternalMarker(title: string): string {
	return title.replace(/[※＊]\s*$/g, "").trim();
}

export function filterSchedules(
	items: readonly ScheduleItem[],
	fiscalYear: number,
	hostedOnly: boolean,
): readonly ScheduleItem[] {
	const byYear = filterSchedulesByYear(items, fiscalYear);
	if (!hostedOnly) {
		return byYear;
	}
	return byYear.filter(isHostedByAssociation);
}

export function extractMonthLabel(dateLabel: string): string {
	const match = dateLabel.trim().match(/^(\d{1,2})月/);
	if (match && match[1]) {
		return `${match[1]}月`;
	}
	return dateLabel.trim();
}
