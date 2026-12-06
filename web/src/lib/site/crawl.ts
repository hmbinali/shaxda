import { articles } from "@shaxda/i18n/articles";
import { absoluteUrl } from "./metadata";

/**
 * Public pages that search engines and AI assistants should index. Account,
 * admin and per-player pages stay out: they are private, thin, or reached
 * through links.
 */
export const sitemapPaths = [
  "/",
  "/learn",
  ...articles.map(({ path }) => path),
  "/local",
  "/online",
  "/legal",
] as const;

export function renderSitemap(): string {
  const urls = sitemapPaths
    .map((path) => `  <url><loc>${absoluteUrl(path)}</loc></url>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function renderRobots(): string {
  return `User-agent: *
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml")}
`;
}
