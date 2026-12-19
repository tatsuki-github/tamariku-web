import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const GALLERY_DIR = path.join(ROOT, "public", "media", "gallery");
const THUMB_WIDTH = 480;

async function generateThumbnails() {
	if (!fs.existsSync(GALLERY_DIR)) {
		console.log("No gallery directory found, skipping.");
		return;
	}

	const albums = fs
		.readdirSync(GALLERY_DIR, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();

	let totalFiles = 0;
	let generated = 0;
	let skipped = 0;
	let origBytes = 0;
	let webpBytes = 0;

	for (const album of albums) {
		const albumDir = path.join(GALLERY_DIR, album);
		const thumbDir = path.join(albumDir, "thumb");
		fs.mkdirSync(thumbDir, { recursive: true });

		const files = fs
			.readdirSync(albumDir, { withFileTypes: true })
			.filter((f) => f.isFile() && /\.(jpe?g|png)$/i.test(f.name))
			.map((f) => f.name)
			.sort();

		for (const file of files) {
			totalFiles += 1;
			const srcPath = path.join(albumDir, file);
			const baseName = file.replace(/\.(jpe?g|png)$/i, "");
			const webpOut = path.join(thumbDir, `${baseName}.webp`);
			const jpgOut = path.join(thumbDir, `${baseName}.jpg`);

			const srcStat = fs.statSync(srcPath);
			origBytes += srcStat.size;

			const needsWebp = !fs.existsSync(webpOut) || fs.statSync(webpOut).mtimeMs < srcStat.mtimeMs;
			const needsJpg = !fs.existsSync(jpgOut) || fs.statSync(jpgOut).mtimeMs < srcStat.mtimeMs;

			if (!needsWebp && !needsJpg) {
				skipped += 1;
				webpBytes += fs.statSync(webpOut).size;
				continue;
			}

			const pipeline = sharp(srcPath).rotate().resize({
				width: THUMB_WIDTH,
				withoutEnlargement: true,
			});

			if (needsWebp) {
				await pipeline.clone().webp({ quality: 78 }).toFile(webpOut);
			}
			if (needsJpg) {
				await pipeline.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(jpgOut);
			}

			generated += 1;
			webpBytes += fs.statSync(webpOut).size;
		}
	}

	const ratio = origBytes > 0 ? Math.round((1 - webpBytes / origBytes) * 100) : 0;
	console.log(
		`Thumbnails complete: ${totalFiles} photos (${generated} generated, ${skipped} up-to-date)`,
	);
	console.log(
		`Size: ${(origBytes / 1024 / 1024).toFixed(2)} MB -> ${(webpBytes / 1024 / 1024).toFixed(2)} MB WebP (-${ratio}%)`,
	);
}

async function generateBrandAssets() {
	const publicDir = path.join(ROOT, "public");
	const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop stop-color="#062547"/>
      <stop offset="1" stop-color="#115094"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#bg)"/>
  <path d="M10 44C20 44 26 20 54 20" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M10 53C24 53 32 31 54 31" stroke="#f26b49" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="46" cy="14" r="5" fill="#f26b49"/>
</svg>
`;
	fs.writeFileSync(path.join(publicDir, "favicon.svg"), faviconSvg, "utf8");

	// Generate apple-touch-icon.png (180x180)
	await sharp(Buffer.from(faviconSvg))
		.resize(180, 180)
		.png()
		.toFile(path.join(publicDir, "apple-touch-icon.png"));

	// Generate og-default.jpg (1200x630) from home-01.jpg with brand scrim overlay
	const heroPath = path.join(publicDir, "media", "home", "home-01.jpg");
	if (fs.existsSync(heroPath)) {
		const overlaySvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#041930" stop-opacity="0.90"/>
      <stop offset="60%" stop-color="#0b3b6e" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#041930" stop-opacity="0.72"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#scrim)"/>
  <rect x="72" y="476" width="140" height="8" rx="4" fill="#d94826"/>
  <text x="72" y="218" font-family="Hiragino Sans, Noto Sans JP, sans-serif" font-size="26" font-weight="700" fill="#ffb09c" letter-spacing="4">TAMANA CITY TRACK &amp; FIELD</text>
  <text x="72" y="318" font-family="Hiragino Sans, Noto Sans JP, sans-serif" font-size="76" font-weight="800" fill="#ffffff">玉名市陸上競技協会</text>
  <text x="72" y="392" font-family="Hiragino Sans, Noto Sans JP, sans-serif" font-size="30" font-weight="500" fill="#e2e8f0">大会申込・結果速報・写真ギャラリー・練習会・年間予定</text>
  <text x="72" y="538" font-family="Hiragino Sans, Noto Sans JP, sans-serif" font-size="22" font-weight="700" fill="#cbd5e1">熊本県玉名市陸上競技協会 公式情報ポータル</text>
</svg>`);

		await sharp(heroPath)
			.resize(1200, 630, { fit: "cover", position: "center" })
			.composite([{ input: overlaySvg, top: 0, left: 0 }])
			.jpeg({ quality: 84, mozjpeg: true })
			.toFile(path.join(publicDir, "og-default.jpg"));
		console.log("Generated brand assets: favicon.svg, apple-touch-icon.png, og-default.jpg");
	}
}

await generateThumbnails();
await generateBrandAssets();
