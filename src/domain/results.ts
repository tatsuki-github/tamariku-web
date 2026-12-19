import type {
	GalleryPhoto,
	GallerySection,
	ResultAction,
	ResultCategory,
	ResultItem,
	ResultPdfGroup,
	ResultPdfItem,
	YearGroup,
} from "./types";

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
	if (item.isUnavailable) {
		return {
			kind: "unavailable",
			href: `/results/${item.slug}`,
			label: "結果準備中",
		};
	}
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
		label: "結果を見る",
	};
}

export function classifyResultCategory(title: string): ResultCategory {
	if (title.includes("マラソン")) return "marathon";
	if (title.includes("駅伝")) return "ekiden";
	if (title.includes("選手権")) return "championship";
	return "other";
}

export function getResultCategoryLabel(category: ResultCategory): string {
	switch (category) {
		case "marathon":
			return "市民マラソン";
		case "ekiden":
			return "駅伝";
		case "championship":
			return "陸上選手権";
		case "other":
			return "その他";
	}
}

export function filterResults(
	items: readonly ResultItem[],
	options: {
		readonly year?: number | "all";
		readonly category?: ResultCategory | "all";
	},
): readonly ResultItem[] {
	return items.filter((item) => {
		if (options.year !== undefined && options.year !== "all" && item.year !== options.year) {
			return false;
		}
		if (
			options.category !== undefined &&
			options.category !== "all" &&
			classifyResultCategory(item.title) !== options.category
		) {
			return false;
		}
		return true;
	});
}

export function parseResultPdfGroups(raw: unknown): readonly ResultPdfGroup[] {
	if (!Array.isArray(raw)) {
		return [];
	}
	const groups: ResultPdfGroup[] = [];
	for (const entry of raw) {
		if (!entry || typeof entry !== "object") continue;
		const rec = entry as Record<string, unknown>;
		if (typeof rec.group !== "string" || !Array.isArray(rec.items)) continue;
		const items: ResultPdfItem[] = [];
		for (const item of rec.items) {
			if (!item || typeof item !== "object") continue;
			const itemRec = item as Record<string, unknown>;
			if (typeof itemRec.label !== "string" || typeof itemRec.url !== "string") continue;
			items.push({
				label: itemRec.label,
				url: itemRec.url,
				...(itemRec.broken === true ? { broken: true } : {}),
			});
		}
		groups.push({ group: rec.group, items });
	}
	return groups;
}

export function parseGallerySections(raw: unknown): readonly GallerySection[] {
	if (!Array.isArray(raw)) {
		return [];
	}
	const sections: GallerySection[] = [];
	for (const entry of raw) {
		if (!entry || typeof entry !== "object") continue;
		const rec = entry as Record<string, unknown>;
		if (typeof rec.heading !== "string" || !Array.isArray(rec.photos)) continue;
		const photos: GalleryPhoto[] = [];
		for (const photo of rec.photos) {
			if (!photo || typeof photo !== "object") continue;
			const photoRec = photo as Record<string, unknown>;
			if (typeof photoRec.src !== "string") continue;
			photos.push({
				src: photoRec.src,
				alt: typeof photoRec.alt === "string" ? photoRec.alt : "",
			});
		}
		sections.push({ heading: rec.heading, photos });
	}
	return sections;
}
