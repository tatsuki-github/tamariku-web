import type { APIRoute } from "astro";
import { fetchGalleriesList, fetchResultsList } from "../data/cms";

function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

export const GET: APIRoute = async ({ url }) => {
	const origin = url.origin;
	const [results, galleries] = await Promise.all([
		fetchResultsList(),
		fetchGalleriesList(),
	]);

	const paths = [
		"/",
		"/events",
		"/results",
		"/gallery",
		"/practice",
		"/schedule",
		"/contact",
		...results.map((r) => `/results/${r.slug}`),
		...galleries.map((g) => `/gallery/${g.slug}`),
	];

	const uniquePaths = [...new Set(paths)];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniquePaths
	.map((p) => `  <url><loc>${escapeXml(`${origin}${p}`)}</loc></url>`)
	.join("\n")}
</urlset>
`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};
