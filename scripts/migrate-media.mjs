import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const HEADERS = {
	Referer: "https://sites.google.com/",
	"User-Agent":
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

const HOME_URL = "https://sites.google.com/view/tamariku/%E3%83%9B%E3%83%BC%E3%83%A0";

const GALLERY_PAGES = [
	{
		slug: "tamana-championship-2025-photos",
		url: "https://sites.google.com/view/tamariku/%E7%8E%89%E5%90%8D%E9%81%B8%E6%89%8B%E6%A8%A9%E5%A4%A7%E4%BC%9A2025%E5%86%99%E7%9C%9F",
		title: "第47回玉名陸上競技選手権大会",
		sections: ["【短距離】", "【中・長距離】", "【跳躍】"],
	},
	{
		slug: "kanakuri-ekiden-2025-photos",
		url: "https://sites.google.com/view/tamariku/%E9%87%91%E6%A0%97%E9%A7%85%E4%BC%9D%E5%A4%A7%E4%BC%9A2025%E5%86%99%E7%9C%9F",
		title: "第53回（第56回表記）金栗駅伝大会",
		sections: ["【開会式】", "【レース】", "【閉会式】"],
	},
	{
		slug: "tamana-championship-2024-photos",
		url: "https://sites.google.com/view/tamariku/%E7%8E%89%E5%90%8D%E9%81%B8%E6%89%8B%E6%A8%A9%E5%A4%A7%E4%BC%9A2024%E5%86%99%E7%9C%9F",
		title: "第46回玉名陸上競技選手権大会",
		sections: [],
	},
	{
		slug: "tamana-championship-2023-photos",
		url: "https://sites.google.com/view/tamariku/%E7%8E%89%E5%90%8D%E9%81%B8%E6%89%8B%E6%A8%A9%E5%86%99%E7%9C%9F",
		title: "第45回玉名陸上競技選手権大会",
		sections: ["【１００ｍ】", "【８００ｍ】", "【１５００ｍ】", "【３０００ｍ】", "【走り幅跳び】", "【その他】"],
	},
	{
		slug: "tamana-marathon-2022-photos",
		url: "https://sites.google.com/view/tamariku/%E7%8E%89%E5%90%8D%E5%B8%82%E6%B0%91%E3%83%9E%E3%83%A9%E3%82%BD%E3%83%B3%E5%A4%A7%E4%BC%9A2022_1",
		title: "玉名市民マラソン大会 2022",
		sections: [
			"２ｋｍ（小学男子）",
			"２ｋｍ（小学女子）",
			"３ｋｍ（中学女子）",
			"５ｋｍ（中学男子・一般男子）",
			"１０ｋｍ（高校男子・一般男子）",
			"閉会式の様子",
		],
	},
];

function extractImageUrls(html) {
	const matches = html.match(/https:\/\/sites\.google\.com\/sitesv-images-rt\/[A-Za-z0-9_=-]+/g) || [];
	const seen = new Set();
	const unique = [];
	for (const url of matches) {
		const base = url.replace(/=w\d+$/, "");
		if (!seen.has(base)) {
			seen.add(base);
			unique.push(`${base}=w1600`);
		}
	}
	return unique;
}

function extFromContentType(ct) {
	if (!ct) return "jpg";
	if (ct.includes("png")) return "png";
	if (ct.includes("webp")) return "webp";
	if (ct.includes("gif")) return "gif";
	return "jpg";
}

async function downloadFile(url, outDir, fileStem) {
	const res = await fetch(url, { headers: HEADERS });
	if (!res.ok) {
		throw new Error(`Failed to fetch ${url}: ${res.status}`);
	}
	const ext = extFromContentType(res.headers.get("content-type"));
	const filename = `${fileStem}.${ext}`;
	const outPath = path.join(outDir, filename);
	if (!existsSync(outPath)) {
		const buf = Buffer.from(await res.arrayBuffer());
		await writeFile(outPath, buf);
	}
	return filename;
}

async function mapWithConcurrency(items, limit, fn) {
	const results = new Array(items.length);
	let index = 0;
	async function worker() {
		while (index < items.length) {
			const i = index++;
			results[i] = await fn(items[i], i);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return results;
}

function extractSectionsAndImages(html, expectedSections) {
	// Extract all sitesv-images-rt tokens + positions, and section headings + positions
	const imgRegex = /https:\/\/sites\.google\.com\/sitesv-images-rt\/([A-Za-z0-9_-]+)(?:=w\d+)?/g;
	const images = [];
	const seenBase = new Set();
	let m;
	while ((m = imgRegex.exec(html)) !== null) {
		const base = `https://sites.google.com/sitesv-images-rt/${m[1]}`;
		if (!seenBase.has(base)) {
			seenBase.add(base);
			images.push({ url: `${base}=w1200`, index: m.index });
		}
	}

	// First image on Google Sites pages is typically the top header banner if there are >1 images
	// Check if there are expectedSections in the HTML
	const sectionPositions = [];
	for (const heading of expectedSections) {
		const pos = html.indexOf(heading);
		if (pos !== -1) {
			sectionPositions.push({ heading, pos });
		}
	}
	sectionPositions.sort((a, b) => a.pos - b.pos);

	return { images, sectionPositions };
}

async function main() {
	const publicMedia = path.resolve("public/media");
	await mkdir(publicMedia, { recursive: true });

	// 1. Home page images
	console.log("Fetching Home page...");
	const homeHtml = await (await fetch(HOME_URL, { headers: HEADERS })).text();
	const homeUrls = extractImageUrls(homeHtml);
	const homeDir = path.join(publicMedia, "home");
	await mkdir(homeDir, { recursive: true });

	const homeFiles = await mapWithConcurrency(homeUrls, 6, async (url, idx) => {
		const filename = await downloadFile(url, homeDir, `home-${String(idx + 1).padStart(2, "0")}`);
		return `/media/home/${filename}`;
	});
	console.log(`Downloaded ${homeFiles.length} home images.`);

	// 2. Gallery pages
	const galleriesManifest = {};
	let totalGalleryPhotos = 0;

	for (const gallery of GALLERY_PAGES) {
		console.log(`Fetching gallery: ${gallery.slug}...`);
		const html = await (await fetch(gallery.url, { headers: HEADERS })).text();
		const { images, sectionPositions } = extractSectionsAndImages(html, gallery.sections);
		// Skip index 0 if it's the shared header banner (when sectionPositions[0] is after images[0], or > 10 images)
		const firstSectionPos = sectionPositions[0]?.pos ?? 0;
		const photoEntries = images.filter((img, idx) => {
			if (idx === 0 && images.length > 5 && (firstSectionPos === 0 || img.index < firstSectionPos)) {
				return false;
			}
			return true;
		});

		const galleryDir = path.join(publicMedia, "gallery", gallery.slug);
		await mkdir(galleryDir, { recursive: true });

		const downloaded = await mapWithConcurrency(photoEntries, 8, async (entry, idx) => {
			const filename = await downloadFile(
				entry.url,
				galleryDir,
				`photo-${String(idx + 1).padStart(3, "0")}`,
			);
			return {
				src: `/media/gallery/${gallery.slug}/${filename}`,
				index: entry.index,
			};
		});

		// Group into sections
		let sections = [];
		if (sectionPositions.length === 0) {
			sections = [
				{
					heading: "大会写真",
					photos: downloaded.map((d, i) => ({
						src: d.src,
						alt: `${gallery.title} 写真 ${i + 1}`,
					})),
				},
			];
		} else {
			sections = sectionPositions.map((sec, sIdx) => {
				const nextPos = sectionPositions[sIdx + 1]?.pos ?? Number.POSITIVE_INFINITY;
				const inSection = downloaded.filter((d) => d.index >= sec.pos && d.index < nextPos);
				return {
					heading: sec.heading,
					photos: inSection.map((d, i) => ({
						src: d.src,
						alt: `${gallery.title} ${sec.heading} ${i + 1}`,
					})),
				};
			}).filter((s) => s.photos.length > 0);
		}

		totalGalleryPhotos += downloaded.length;
		galleriesManifest[gallery.slug] = {
			count: downloaded.length,
			coverSrc: downloaded[0]?.src ?? null,
			sections,
		};
		console.log(`  -> ${downloaded.length} photos in ${sections.length} section(s).`);
	}

	const manifest = {
		generatedAt: new Date().toISOString(),
		home: homeFiles,
		galleries: galleriesManifest,
		totalGalleryPhotos,
	};

	await writeFile(
		path.resolve("scripts/media-manifest.json"),
		JSON.stringify(manifest, null, 2),
		"utf8",
	);
	console.log(`Done! Total gallery photos downloaded: ${totalGalleryPhotos}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
