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

export interface ResultItem {
	readonly slug: string;
	readonly title: string;
	readonly year: number;
	readonly eventDate?: string;
	readonly summary?: string;
	readonly pdfUrl?: string;
}

export type ResultAction =
	| { readonly kind: "external_pdf"; readonly href: string; readonly label: string }
	| { readonly kind: "detail_page"; readonly href: string; readonly label: string };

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
