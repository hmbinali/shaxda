import type { RouteId } from "$app/types";
import { siteContent } from "@shaxda/i18n";
import {
  articles,
  type Article,
  type ArticleBlock,
  type InlinePart,
} from "@shaxda/i18n/articles";
import { describe, expect, it } from "vitest";
import { loadArticle } from "../server/loadArticle";
import { articleMetadata } from "./articleMetadata";
import { renderSitemap } from "./crawl";
import { absoluteUrl, jsonLdScript } from "./metadata";
import { pageLanguage } from "./pageLanguage";

const articleRouteModules = import.meta.glob<Record<string, unknown>>(
  "../../routes/*/+page.server.ts",
  { eager: true },
);

const routes = Object.keys(
  import.meta.glob("../../routes/**/+page.svelte"),
).map(
  (file) => file.slice("../../routes".length, -"/+page.svelte".length) || "/",
);

function partsOf(block: ArticleBlock): InlinePart[] {
  if (block.kind === "list") return block.items.flat();
  if (block.kind === "sources") return block.items;
  return "parts" in block ? block.parts : [];
}

function articleAnchors(article: Article): string[] {
  const ids = [article.heading.id];
  for (const block of article.blocks) {
    if (block.kind === "heading" || block.kind === "sources")
      ids.push(block.id);
    if (block.kind === "sources")
      ids.push(...block.items.map((_, i) => `source-${i + 1}`));
  }
  return ids;
}

describe("published articles", () => {
  it("keeps angle brackets inside JSON-LD script data", () => {
    const payload = { headline: "</script><span>" };
    const html = jsonLdScript(payload);
    expect(html).toContain("\\u003c/script>\\u003cspan>");
    expect(
      JSON.parse(html.slice(html.indexOf(">") + 1, -"</script>".length)),
    ).toEqual(payload);
  });

  it("loads both editions of both articles", () => {
    expect(
      articles
        .filter((a) => a.pair)
        .map((a) => a.path)
        .sort(),
    ).toEqual(["/faq", "/shax", "/shax-board-game", "/suaalo"]);
  });

  for (const article of articles) {
    it(`validates metadata, citations, and link destinations in ${article.path}`, () => {
      expect(routes).toContain(article.path);
      expect(pageLanguage(article.path)).toBe(article.lang);
      expect(renderSitemap()).toContain(
        `<loc>${absoluteUrl(article.path)}</loc>`,
      );
      if (article.pair) {
        expect(articles.find((a) => a.path === article.pair)).toMatchObject({
          slug: article.slug,
          pair: article.path,
          lang: article.lang === "en" ? "so" : "en",
        });
      } else {
        expect(article.lang).toBe("so");
      }
      expect([...article.title].length).toBeLessThanOrEqual(60);
      expect([...article.description].length).toBeLessThanOrEqual(155);
      const updated = article.blocks.find((block) => block.kind === "updated");
      const date = new Date(article.updated);
      const month = date.toLocaleString(article.lang, {
        month: "long",
        timeZone: "UTC",
      });
      expect(updated?.dateText).toBe(
        `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`,
      );
      const anchors = new Map<string, string[]>(
        articles.map((a) => [a.path, articleAnchors(a)]),
      );
      anchors.set(
        "/learn",
        siteContent.so.pages.learn.sections.map((section) => section.id),
      );
      anchors.set(
        "/legal",
        siteContent.so.pages.legal.sections.map((section) => section.id),
      );
      for (const part of [article.heading, ...article.blocks].flatMap(
        partsOf,
      )) {
        if (part.kind === "citation")
          expect(anchors.get(article.path)).toContain(`source-${part.number}`);
        if (part.kind !== "link") continue;
        const target = new URL(part.href, "https://shaxda.app");
        if (target.origin !== "https://shaxda.app") continue;
        expect(routes, part.href).toContain(target.pathname);
        if (target.hash)
          expect(anchors.get(target.pathname), part.href).toContain(
            target.hash.slice(1),
          );
      }
    });

    it(`links to the other same-language articles from ${article.path}`, () => {
      const { related } = loadArticle({
        route: { id: article.path as RouteId },
      }).article;
      expect(related).toEqual(
        articles
          .filter((a) => a.lang === article.lang && a.path !== article.path)
          .map(({ path, title }) => ({ path, title })),
      );
    });

    it(`generates metadata from ${article.path}`, () => {
      const meta = articleMetadata(article);
      if (article.pair) {
        const so = article.lang === "so" ? article.path : article.pair;
        expect(meta.alternates).toEqual({
          so,
          en: article.lang === "en" ? article.path : article.pair,
          "x-default": so,
        });
      } else {
        expect(meta.alternates).toBeUndefined();
      }
      expect(meta.structuredData.inLanguage).toBe(article.lang);
      if (
        "mainEntity" in meta.structuredData &&
        meta.structuredData.mainEntity
      ) {
        const questions = article.blocks.filter(
          (b) => b.kind === "heading" && b.level === 2,
        );
        expect(article.slug).toBe("faq");
        expect(meta.structuredData.mainEntity).toHaveLength(questions.length);
        for (const item of meta.structuredData.mainEntity) {
          expect(item.name).toMatch(/\?$/);
          expect(item.acceptedAnswer.text).toMatch(/\S/);
          expect(item.acceptedAnswer.text).not.toMatch(
            /\*\*|\]\(|Last updated:|La cusboonaysiiyay:/,
          );
        }
      } else {
        expect(meta.structuredData).toMatchObject({
          "@type": "Article",
          description: article.description,
          dateModified: article.updated,
          mainEntityOfPage: absoluteUrl(article.path),
          publisher: { "@type": "Organization", name: "Shaxda" },
        });
      }
    });
  }

  it("uses Somali for other paths and tolerates a trailing slash", () => {
    for (const path of [
      "/",
      "/learn",
      "/faq/other",
      "/faqish",
      "/local",
      "/online",
    ]) {
      expect(pageLanguage(path)).toBe("so");
    }
    expect(pageLanguage("/faq/")).toBe("en");
  });

  it("renders article pages per request so account navigation stays current", () => {
    for (const article of articles) {
      const route =
        articleRouteModules[`../../routes${article.path}/+page.server.ts`];
      expect(route, article.path).toBeDefined();
      expect(route).not.toHaveProperty("prerender");
    }
  });
});
