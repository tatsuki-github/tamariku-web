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
