import { describe, expect, it } from "vitest";
import {
	buildGoogleCalendarUrl,
	buildGoogleMapsUrl,
	buildIcsContent,
	buildPhotoHash,
	getGalleryThumbSrc,
	parsePhotoHash,
} from "../../src/domain/share";

describe("share, calendar, maps, and thumbnail helpers", () => {
	it("parses and builds photo lightbox hash fragments safely", () => {
		expect(parsePhotoHash("#photo-1", 95)).toBe(0);
		expect(parsePhotoHash("#photo-12", 95)).toBe(11);
		expect(parsePhotoHash("#photo-95", 95)).toBe(94);
		expect(parsePhotoHash("#photo-0", 95)).toBeNull();
		expect(parsePhotoHash("#photo-999", 95)).toBeNull();
		expect(parsePhotoHash("#invalid", 95)).toBeNull();
		expect(parsePhotoHash("", 95)).toBeNull();
		expect(buildPhotoHash(0)).toBe("#photo-1");
		expect(buildPhotoHash(11)).toBe("#photo-12");
	});

	it("builds Google Maps URLs while ignoring vague non-place venues", () => {
		expect(buildGoogleMapsUrl("おおはまふれあいセンター")).toContain(
			"https://www.google.com/maps/search/?api=1&query=",
		);
		expect(buildGoogleMapsUrl("おおはまふれあいセンター（選考は玉名いだてんマラソンコース）")).toContain(
			encodeURIComponent("おおはまふれあいセンター"),
		);
		expect(buildGoogleMapsUrl("指定大会・玉名市年末選考会")).toBeUndefined();
		expect(buildGoogleMapsUrl("—")).toBeUndefined();
		expect(buildGoogleMapsUrl("")).toBeUndefined();
	});

	it("builds all-day Google Calendar URLs for SimpleDate", () => {
		const url = buildGoogleCalendarUrl({
			title: "玉名市年末選考会",
			date: { year: 2026, month: 12, day: 30 },
			venue: "おおはまふれあいセンター",
			details: "集合 9:00",
		});
		expect(url).toContain("https://calendar.google.com/calendar/render?action=TEMPLATE");
		expect(url).toContain("dates=20261230%2F20261231");
		expect(url).toContain(encodeURIComponent("玉名市年末選考会"));
	});

	it("generates RFC5545-safe ICS content with escaped characters", () => {
		const ics = buildIcsContent([
			{
				uid: "yearend-2026",
				title: "玉名市年末選考会, 第2次",
				date: { year: 2026, month: 12, day: 30 },
				venue: "おおはまふれあいセンター",
				details: "集合 9:00\n雨天決行",
			},
		]);
		expect(ics).toContain("BEGIN:VCALENDAR");
		expect(ics).toContain("DTSTART;VALUE=DATE:20261230");
		expect(ics).toContain("DTEND;VALUE=DATE:20261231");
		expect(ics).toContain("SUMMARY:玉名市年末選考会\\, 第2次");
		expect(ics).toContain("DESCRIPTION:集合 9:00\\n雨天決行");
		expect(ics).toContain("END:VCALENDAR");
	});

	it("derives WebP and JPEG thumbnail paths only for local gallery media", () => {
		expect(
			getGalleryThumbSrc("/media/gallery/kanakuri-ekiden-2025-photos/photo-001.jpg"),
		).toEqual({
			webp: "/media/gallery/kanakuri-ekiden-2025-photos/thumb/photo-001.webp",
			jpg: "/media/gallery/kanakuri-ekiden-2025-photos/thumb/photo-001.jpg",
		});
		expect(getGalleryThumbSrc("https://example.com/photo.jpg")).toBeNull();
	});
});
