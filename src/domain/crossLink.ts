import { cleanDisplayTitle } from "./format";
import { classifyResultCategory } from "./results";
import type { EventItem, GalleryItem, NextUpItem, ResultItem } from "./types";

function stripPhotosSuffix(slug: string): string {
	return slug.replace(/-photos$/, "");
}

export function findRelatedGalleryForResult<T extends GalleryItem>(
	result: Pick<ResultItem, "slug" | "title" | "year">,
	galleries: readonly T[],
): T | null {
	const exact = galleries.find(
		(g) => g.slug === `${result.slug}-photos` || stripPhotosSuffix(g.slug) === result.slug,
	);
	if (exact) return exact;

	const resultCategory = classifyResultCategory(result.title);
	if (resultCategory === "other") return null;

	return (
		galleries.find(
			(g) => g.year === result.year && classifyResultCategory(g.title) === resultCategory,
		) ?? null
	);
}

export function findRelatedResultForGallery<T extends ResultItem>(
	gallery: Pick<GalleryItem, "slug" | "title" | "year">,
	results: readonly T[],
): T | null {
	const stem = stripPhotosSuffix(gallery.slug);
	const exact = results.find((r) => r.slug === stem);
	if (exact) return exact;

	const galleryCategory = classifyResultCategory(gallery.title);
	if (galleryCategory === "other") return null;

	return (
		results.find(
			(r) => r.year === gallery.year && classifyResultCategory(r.title) === galleryCategory,
		) ?? null
	);
}

export function excludeNextUpDuplicate<T extends Pick<EventItem, "slug" | "title">>(
	events: readonly T[],
	nextUp: NextUpItem | null,
): readonly T[] {
	if (!nextUp || nextUp.kind !== "event") {
		return events;
	}
	const nextUpCleanTitle = cleanDisplayTitle(nextUp.title);
	return events.filter((ev) => {
		if (nextUp.slug && ev.slug === nextUp.slug) return false;
		if (cleanDisplayTitle(ev.title) === nextUpCleanTitle) return false;
		return true;
	});
}
