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
	readonly startDate?: string;
	readonly entryDeadline?: string;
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
	readonly startDate?: string;
	readonly entryDeadline?: string;
}

export type EventStatusKind =
	| "open"
	| "closing_soon"
	| "entry_closed"
	| "scheduled"
	| "ended"
	| "unknown";

export interface EventStatus {
	readonly kind: EventStatusKind;
	readonly label: string;
	readonly tone: CategoryTone;
	readonly daysUntilEvent?: number;
	readonly daysUntilDeadline?: number;
	readonly isEntryAvailable: boolean;
}

export interface SimpleDate {
	readonly year: number;
	readonly month: number;
	readonly day: number;
}

export interface NextUpItem {
	readonly kind: "event" | "practice" | "schedule";
	readonly slug?: string;
	readonly title: string;
	readonly dateLabel: string;
	readonly venue?: string;
	readonly href: string;
	readonly entryUrl?: string;
	readonly date: SimpleDate;
	readonly daysUntil: number;
	readonly status: EventStatus;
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
