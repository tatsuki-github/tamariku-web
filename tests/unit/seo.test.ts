import { describe, expect, it } from "vitest";
import {
	buildEventJsonLd,
	buildOrganizationJsonLd,
	resolveAbsoluteUrl,
	resolveOgTitle,
} from "../../src/domain/seo";

describe("seo domain helpers", () => {
	it("formats OG title consistently with site name without double suffix", () => {
		expect(resolveOgTitle("大会結果", "玉名市陸上競技協会")).toBe(
			"大会結果 | 玉名市陸上競技協会",
		);
		expect(resolveOgTitle("ホーム", "玉名市陸上競技協会")).toBe(
			"玉名市陸上競技協会 公式情報ポータル",
		);
		expect(resolveOgTitle("大会結果 | 玉名市陸上競技協会", "玉名市陸上競技協会")).toBe(
			"大会結果 | 玉名市陸上競技協会",
		);
	});

	it("resolves absolute URLs cleanly", () => {
		expect(resolveAbsoluteUrl("/og-default.jpg", "https://tamariku.example")).toBe(
			"https://tamariku.example/og-default.jpg",
		);
		expect(resolveAbsoluteUrl("https://cdn.example/a.jpg", "https://tamariku.example")).toBe(
			"https://cdn.example/a.jpg",
		);
	});

	it("builds valid SportsOrganization and SportsEvent JSON-LD objects", () => {
		const org = buildOrganizationJsonLd({
			name: "玉名市陸上競技協会",
			url: "https://tamariku.example",
			email: "tamana.rikujou@gmail.com",
			sameAs: ["https://www.instagram.com/tama_ri.ku/"],
		});
		expect(org["@type"]).toBe("SportsOrganization");
		expect(org["@context"]).toBe("https://schema.org");

		const ev = buildEventJsonLd({
			name: "玉名市年末選考会",
			startDate: { year: 2026, month: 12, day: 30 },
			venue: "おおはまふれあいセンター",
			url: "https://tamariku.example/events",
			organizerName: "玉名市陸上競技協会",
		});
		expect(ev["@type"]).toBe("SportsEvent");
		expect(ev.startDate).toBe("2026-12-30");
		expect(ev.location.name).toBe("おおはまふれあいセンター");
	});
});
