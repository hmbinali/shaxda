import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parseArticle } from "./parser";

const header = `---
slug: sample
lang: en
path: /sample
pair: /tusaale
title: "A short guide"
description: 'A description'
updated: 2026-12-06
status: checked
---
`;

const date = "Last updated: 6 December 2026";
const sample = (body: string) => header + "# Guide\n\n" + body + "\n\n" + date;

describe("article Markdown", () => {
  const directory = new URL(".", import.meta.url);
  for (const file of readdirSync(directory).filter((name) =>
    name.endsWith(".md"),
  )) {
    it(`parses ${file}`, () => {
      const article = parseArticle(
        readFileSync(new URL(file, directory), "utf8"),
      );
      expect(`${article.slug}.${article.lang}.md`).toBe(file);
    });
  }

  it("checks Somali dates without the runtime's locale data", () => {
    // The Workers runtime has no Somali month names and formats them in English.
    const english = Intl.DateTimeFormat;
    vi.stubGlobal(
      "Intl",
      Object.assign({}, Intl, {
        DateTimeFormat: (_: string, options?: Intl.DateTimeFormatOptions) =>
          new english("en", options),
      }),
    );
    try {
      const somali = header.replace("lang: en", "lang: so");
      expect(() =>
        parseArticle(
          somali + "# Hage\n\nQoraal.\n\nLa cusboonaysiiyay: 6 Diseembar 2026",
        ),
      ).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("accepts an explicitly empty translation path", () => {
    expect(parseArticle(sample("Text").replace("/tusaale", '""')).pair).toBe(
      "",
    );
  });

  it("preserves text and inline semantics across all supported blocks", () => {
    const article = parseArticle(
      sample(`<!-- review
pending -->
A **bold** [word](/learn#jare) [1].
Another<!-- hidden --> line.

## More!
### More?
- First
- Second
1. One
2. Two`) + "\n\n## Sources\n1. [Reference (1988)](https://example.org/a_(b))",
    );
    expect(article).toMatchObject({
      lang: "en",
      title: "A short guide",
      description: "A description",
      heading: {
        kind: "heading",
        level: 1,
        id: "guide",
        parts: [{ kind: "text", text: "Guide" }],
      },
    });
    expect(article.blocks).toEqual([
      {
        kind: "paragraph",
        parts: [
          { kind: "text", text: "A " },
          { kind: "bold", text: "bold" },
          { kind: "text", text: " " },
          { kind: "link", text: "word", href: "/learn#jare" },
          { kind: "text", text: " " },
          { kind: "citation", number: 1 },
          { kind: "text", text: ". Another line." },
        ],
      },
      {
        kind: "heading",
        level: 2,
        id: "more",
        parts: [{ kind: "text", text: "More!" }],
      },
      {
        kind: "heading",
        level: 3,
        id: "more-2",
        parts: [{ kind: "text", text: "More?" }],
      },
      {
        kind: "list",
        ordered: false,
        items: ["First", "Second"].map((text) => [{ kind: "text", text }]),
      },
      {
        kind: "list",
        ordered: true,
        items: ["One", "Two"].map((text) => [{ kind: "text", text }]),
      },
      { kind: "updated", label: "Last updated:", dateText: "6 December 2026" },
      {
        kind: "sources",
        id: "sources",
        label: "Sources",
        items: [
          {
            kind: "link",
            text: "Reference (1988)",
            href: "https://example.org/a_(b)",
          },
        ],
      },
    ]);
  });

  it.each([
    ["table", "| A | B |"],
    ["image", "![alt](https://example.org/i)"],
    ["raw HTML", "<em>raw</em>"],
    ["HTML in bold", "**<br>**"],
    ["HTML in a link", "[<em>](https://example.org)"],
    ["unclosed comment", "<!-- hidden"],
    ["unclosed link", "[learn]("],
    ["unclosed bold", "**hello"],
    ["emphasis", "*italics*"],
    ["code", "`code`"],
    ["strikethrough", "~~gone~~"],
    ["code block", "    example"],
    ["blockquote", "> quote"],
    ["horizontal rule", "---"],
    ["setext heading", "Heading\n===="],
    ["unsupported heading", "#### Four"],
    ["second title", "# Again"],
    ["nested list", "- one\n  - two"],
  ])("rejects %s", (_name, body) => {
    expect(() => parseArticle(sample(body))).toThrow(/Markdown|markup|heading/);
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,hi",
    "//example.org",
    "/\\example.org",
    "http://example.org",
    "relative",
    "mailto:other@example.org",
  ])("rejects link destination %s", (href) => {
    expect(() => parseArticle(sample(`[text](${href})`))).toThrow(/link/);
  });

  it.each([
    [sample("Text").slice(4), /front matter/],
    [
      sample("Text").replace("slug: sample\n", ""),
      /Missing front matter: slug/,
    ],
    [
      sample("Text").replace("slug: sample", "slug: sample\nslug: second"),
      /duplicate/,
    ],
    [sample("Text").replace("lang: en", "lang: fr"), /language/],
    [
      sample("Text").replace("pair: /tusaale\n", ""),
      /Missing front matter: pair/,
    ],
    [sample("Text").replace("/tusaale", "tusaale"), /Invalid pair/],
    [sample("Text").replace("/sample", '""'), /Missing front matter: path/],
    [
      sample("Text").replace("A short guide", "x".repeat(61)),
      /title exceeds 60/,
    ],
    [
      sample("Text").replace("A description", "x".repeat(156)),
      /description exceeds 155/,
    ],
    [sample("Text").replace("2026-12-06", "2026-02-30"), /Invalid updated/],
    [sample("Text").replace("6 December", "5 December"), /must match/],
    [sample("Text").replace(date, ""), /Missing updated/],
    [sample("Text").replace("# Guide", "Text"), /# heading/],
    [
      sample("See [2]") + "\n## Sources\n1. [Only](/)",
      /Citation \[2\] has no source/,
    ],
    [sample("x") + "\n## Sources\n1. No link", /source link/],
    [sample("x") + "\n## Sources\n2. [Wrong](/)", /numbered list/],
    [sample("x") + "\n## Sources", /empty/],
    [sample("x") + "\n## Sources\n1. [Only](/)\n\nAfter", /must end/],
  ] as const)("reports invalid article input %#", (source, message) => {
    expect(() => parseArticle(source)).toThrow(message);
  });
});
