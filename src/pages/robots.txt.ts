import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ url }) => {
	const body = [
		"User-agent: *",
		"Allow: /",
		"Disallow: /_emdash/",
		`Sitemap: ${url.origin}/sitemap.xml`,
		"",
	].join("\n");

	return new Response(body, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=86400",
		},
	});
};
