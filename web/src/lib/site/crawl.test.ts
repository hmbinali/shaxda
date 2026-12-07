import { describe, expect, it } from "vitest";
import { renderRobots, renderSitemap, sitemapPaths } from "./crawl";
import { absoluteUrl } from "./metadata";

describe("sitemap", () => {
  it("lists every public page as an absolute URL", () => {
    const sitemap = renderSitemap();

    expect(sitemap).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(sitemapPaths).toEqual(
      expect.arrayContaining(["/shax", "/shax-board-game", "/suaalo", "/faq"]),
    );
    for (const path of sitemapPaths) {
      expect(sitemap).toContain(`<loc>${absoluteUrl(path)}</loc>`);
    }
  });

  it("keeps private and account pages out", () => {
    const sitemap = renderSitemap();

    for (const path of ["/account", "/admin", "/history", "/login", "/u/"]) {
      expect(sitemap).not.toContain(absoluteUrl(path));
    }
  });
});

describe("robots.txt", () => {
  it("allows every crawler and points to the sitemap", () => {
    expect(renderRobots()).toBe(
      `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`,
    );
  });
});
