export interface NewsItem {
	readonly slug: string;
	readonly title: string;
	readonly publishedDate: string;
	readonly categoryLabel?: string;
	readonly linkUrl?: string;
}

export interface EventItem {
	readonly slug: string;
	readonly title: string;
	readonly eventDate: string;
	readonly venue: string;
	readonly details?: string;
	readonly entryFormUrl?: string;
	readonly guidelinePdfUrl?: string;
}

export interface ResultPdfItem {
	readonly label: string;
	readonly url: string;
	readonly broken?: boolean;
}

export interface ResultPdfGroup {
	readonly group: string;
	readonly items: readonly ResultPdfItem[];
}

export type ResultCategory = "marathon" | "ekiden" | "championship" | "other";

export type CategoryTone = "brand" | "accent" | "success" | "info" | "neutral";

export interface AwardEntry {
	readonly label: string;
	readonly recipient: string;
}

export interface ResultItem {
	readonly slug: string;
	readonly title: string;
	readonly year: number;
	readonly eventDate?: string;
	readonly summary?: string;
	readonly awards?: string;
	readonly pdfUrl?: string;
	readonly isUnavailable?: boolean;
	readonly pdfGroupCount?: number;
}

export type ResultAction =
	| { readonly kind: "external_pdf"; readonly href: string; readonly label: string }
	| { readonly kind: "detail_page"; readonly href: string; readonly label: string }
	| { readonly kind: "unavailable"; readonly href: string; readonly label: string };

export interface GalleryPhoto {
	readonly src: string;
	readonly alt: string;
}

export interface GallerySection {
	readonly heading: string;
	readonly photos: readonly GalleryPhoto[];
}

export interface GalleryItem {
	readonly slug: string;
	readonly title: string;
	readonly year: number;
	readonly photoCountLabel?: string;
	readonly notes?: string;
}

export interface PracticeItem {
	readonly slug: string;
	readonly title: string;
	readonly scheduleText: string;
	readonly venue: string;
	readonly feeText?: string;
	readonly deadline?: string;
	readonly individualFormUrl?: string;
	readonly groupSheetUrl?: string;
}

export interface ScheduleItem {
	readonly slug: string;
	readonly fiscalYear: number;
	readonly dateLabel: string;
	readonly title: string;
	readonly venue?: string;
	readonly note?: string;
	readonly sortOrder: number;
}

export interface YearGroup<T> {
	readonly year: number;
	readonly items: readonly T[];
}
