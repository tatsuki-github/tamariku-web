import { describe, expect, it } from "vitest";
import {
	clampLoopIndex,
	cleanDisplayTitle,
	getSafePdfLabel,
	isExternalHref,
	parseAwardLines,
	sanitizeHref,
	shortenNavLabel,
	toHalfWidthAlnum,
} from "../../src/domain/format";

describe("format domain utilities", () => {
	it("normalizes full-width alphanumerics and spaces", () => {
		expect(toHalfWidthAlnum("『第４７回玉名陸上競技選手権大会』")).toBe("『第47回玉名陸上競技選手権大会』");
		expect(toHalfWidthAlnum("令和８年　１２月")).toBe("令和8年 12月");
	});

	it("cleans decorative brackets and symbols from CMS titles", () => {
		expect(cleanDisplayTitle("＼　玉名市年末選考会　／")).toBe("玉名市年末選考会");
		expect(cleanDisplayTitle("【郡市対抗熊日駅伝　玉名市選考基準】")).toBe("郡市対抗熊日駅伝 玉名市選考基準");
		expect(cleanDisplayTitle("＼　夏季練習会＆BBQ開催！！　／")).toBe("夏季練習会＆BBQ開催！");
		expect(cleanDisplayTitle("第５３回（第５６回表記）金栗駅伝大会")).toBe("第53回（第56回表記）金栗駅伝大会");
		expect(cleanDisplayTitle("")).toBe("");
	});

	it("validates safe href schemes and rejects dangerous ones", () => {
		expect(sanitizeHref("https://example.com/form")).toBe("https://example.com/form");
		expect(sanitizeHref("http://example.com")).toBe("http://example.com");
		expect(sanitizeHref("mailto:tamana.rikujou@gmail.com")).toBe("mailto:tamana.rikujou@gmail.com");
		expect(sanitizeHref("/events")).toBe("/events");
		expect(sanitizeHref("//evil.example.com")).toBeUndefined();
		expect(sanitizeHref("javascript:alert(1)")).toBeUndefined();
		expect(sanitizeHref("data:text/html,<h1>x</h1>")).toBeUndefined();
		expect(sanitizeHref("   ")).toBeUndefined();
	});

	it("detects external http/https URLs accurately", () => {
		expect(isExternalHref("https://drive.google.com/file/d/123")).toBe(true);
		expect(isExternalHref("http://example.com")).toBe(true);
		expect(isExternalHref("/results")).toBe(false);
		expect(isExternalHref("mailto:test@example.com")).toBe(false);
	});

	it("shortens verbose legacy nav labels while preserving others", () => {
		expect(shortenNavLabel("大会申し込み＆お知らせ")).toBe("大会・申込");
		expect(shortenNavLabel("大会結果")).toBe("大会結果");
	});

	it("generates contextual PDF button labels without hardcoding a single event", () => {
		expect(getSafePdfLabel("郡市対抗熊日駅伝 玉名市選考基準")).toBe("選考要項・基準（PDF）");
		expect(getSafePdfLabel("第49回玉名市民マラソン大会")).toBe("要項・関連資料（PDF）");
	});

	it("parses decorated award strings into structured entries", () => {
		const raw = "＼最優秀選手賞／ 宮田大貴（天水中学校 3年）\n＼優秀選手賞／ 鹿子木歩（玉名高校附属中学校 1年）";
		expect(parseAwardLines(raw)).toEqual([
			{ label: "最優秀選手賞", recipient: "宮田大貴（天水中学校 3年）" },
			{ label: "優秀選手賞", recipient: "鹿子木歩（玉名高校附属中学校 1年）" },
		]);
		expect(parseAwardLines("MVP: 田中太郎")).toEqual([
			{ label: "受賞", recipient: "MVP: 田中太郎" },
		]);
		expect(parseAwardLines("  \n  ")).toEqual([]);
	});

	it("wraps loop indexes safely for carousel and lightbox navigation", () => {
		expect(clampLoopIndex(0, 5)).toBe(0);
		expect(clampLoopIndex(-1, 5)).toBe(4);
		expect(clampLoopIndex(5, 5)).toBe(0);
		expect(clampLoopIndex(0, 0)).toBe(0);
	});
});
