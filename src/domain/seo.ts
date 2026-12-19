import { formatSimpleDate } from "./dates";
import type { SimpleDate } from "./types";

export function resolveOgTitle(pageTitle: string, siteTitle: string): string {
	const cleanPage = pageTitle.trim();
	const cleanSite = siteTitle.trim();
	if (!cleanPage || cleanPage === "ホーム" || cleanPage === cleanSite) {
		return `${cleanSite} 公式情報ポータル`;
	}
	if (cleanPage.endsWith(` | ${cleanSite}`)) {
		return cleanPage;
	}
	return `${cleanPage} | ${cleanSite}`;
}

export function resolveAbsoluteUrl(pathOrUrl: string, origin: string): string {
	if (/^https?:\/\//i.test(pathOrUrl)) {
		return pathOrUrl;
	}
	const base = origin.replace(/\/$/, "");
	const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
	return `${base}${path}`;
}

export function buildOrganizationJsonLd(params: {
	readonly name: string;
	readonly url: string;
	readonly email: string;
	readonly sameAs: readonly string[];
	readonly logoUrl?: string;
}) {
	return {
		"@context": "https://schema.org",
		"@type": "SportsOrganization",
		name: params.name,
		sport: "Track and Field",
		url: params.url,
		email: params.email,
		address: {
			"@type": "PostalAddress",
			addressLocality: "玉名市",
			addressRegion: "熊本県",
			addressCountry: "JP",
		},
		sameAs: [...params.sameAs],
		...(params.logoUrl ? { logo: params.logoUrl } : {}),
	};
}

export function buildEventJsonLd(params: {
	readonly name: string;
	readonly startDate: SimpleDate;
	readonly venue?: string;
	readonly description?: string;
	readonly url: string;
	readonly organizerName: string;
}) {
	return {
		"@context": "https://schema.org",
		"@type": "SportsEvent",
		name: params.name,
		startDate: formatSimpleDate(params.startDate),
		eventStatus: "https://schema.org/EventScheduled",
		eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
		...(params.description ? { description: params.description } : {}),
		url: params.url,
		location: {
			"@type": "Place",
			name: params.venue || "玉名市内会場",
			address: {
				"@type": "PostalAddress",
				addressLocality: "玉名市",
				addressRegion: "熊本県",
				addressCountry: "JP",
			},
		},
		organizer: {
			"@type": "SportsOrganization",
			name: params.organizerName,
		},
	};
}
