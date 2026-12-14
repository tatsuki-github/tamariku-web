import type {
	GalleryPhoto,
	GallerySection,
	ResultAction,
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
			label: "未掲載（元サイト404）",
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
		label: "大会結果を見る",
	};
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
