import type { ResultAction, ResultItem, YearGroup } from "./types";

export function groupByYearDesc<T extends { readonly year: number }>(
	items: readonly T[],
): readonly YearGroup<T>[] {
	const map = new Map<number, T[]>();
	for (const item of items) {
		const list = map.get(item.year);
		if (list) {
			list.push(item);
		} else {
			map.set(item.year, [item]);
		}
	}
	return [...map.entries()]
		.sort(([yearA], [yearB]) => yearB - yearA)
		.map(([year, groupItems]) => ({ year, items: groupItems }));
}

export function resolveResultAction(item: ResultItem): ResultAction {
	if (item.pdfUrl && item.pdfUrl.trim().length > 0) {
		return {
			kind: "external_pdf",
			href: item.pdfUrl,
			label: "結果PDFを見る",
		};
	}
	return {
		kind: "detail_page",
		href: `/results/${item.slug}`,
		label: "大会結果を見る",
	};
}
