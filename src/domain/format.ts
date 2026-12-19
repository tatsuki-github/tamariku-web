import type { AwardEntry } from "./types";

export function toHalfWidthAlnum(text: string): string {
	return text
		.replace(/[Ａ-Ｚａ-ｚ０-９]/g, (char) =>
			String.fromCharCode(char.charCodeAt(0) - 0xfee0),
		)
		.replace(/\u3000/g, " ");
}

export function cleanDisplayTitle(text: string): string {
	let cleaned = toHalfWidthAlnum(text).trim();
	if (!cleaned) return "";

	// Strip Google Sites style wrapping decorations like "＼ タイトル ／" or "【タイトル】"
	cleaned = cleaned
		.replace(/^[＼\\/\s]+|[／\\/\s]+$/g, "")
		.replace(/^【(.+)】$/, "$1")
		.replace(/^『(.+)』$/, "$1")
		.replace(/！{2,}/g, "！")
		.replace(/!{2,}/g, "!")
		.replace(/\s{2,}/g, " ")
		.trim();

	return cleaned;
}

export function sanitizeHref(url: string | undefined | null): string | undefined {
	if (!url) return undefined;
	const trimmed = url.trim();
	if (!trimmed) return undefined;
	if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
		return trimmed;
	}
	if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
		return trimmed;
	}
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === "https:" || parsed.protocol === "http:") {
			return trimmed;
		}
	} catch {
		return undefined;
	}
	return undefined;
}

export function isExternalHref(url: string | undefined | null): boolean {
	if (!url) return false;
	return /^https?:\/\//i.test(url.trim());
}

const NAV_LABEL_MAP: Readonly<Record<string, string>> = {
	"大会申し込み＆お知らせ": "大会・申込",
	"大会申し込み&お知らせ": "大会・申込",
};

export function shortenNavLabel(label: string): string {
	const trimmed = label.trim();
	return NAV_LABEL_MAP[trimmed] ?? trimmed;
}

export function getSafePdfLabel(eventTitle: string): string {
	const normalized = cleanDisplayTitle(eventTitle);
	if (normalized.includes("選考")) {
		return "選考要項・基準（PDF）";
	}
	return "要項・関連資料（PDF）";
}

export function parseAwardLines(rawAwards: string | undefined | null): readonly AwardEntry[] {
	if (!rawAwards) return [];
	const lines = rawAwards
		.split(/\r?\n/)
		.map((line) => toHalfWidthAlnum(line).trim())
		.filter((line) => line.length > 0);

	return lines.map((line) => {
		const match = line.match(/^[＼【]([^／】]+)[／】]\s*(.+)$/);
		if (match && match[1] && match[2]) {
			return {
				label: match[1].trim(),
				recipient: match[2].trim(),
			};
		}
		return {
			label: "受賞",
			recipient: line,
		};
	});
}

export function clampLoopIndex(index: number, length: number): number {
	if (length <= 0) return 0;
	return ((index % length) + length) % length;
}
