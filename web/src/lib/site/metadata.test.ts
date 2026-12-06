import { messages, siteContent } from "@shaxda/i18n";
import { afterEach, describe, expect, it, vi } from "vitest";
import { init } from "../../hooks.client";
import { renderGameHead } from "./metadata";

const origin = "https://shaxda.app";

afterEach(() => vi.unstubAllEnvs());

describe("prerendered gameplay metadata", () => {
  it.each([
    ["/local", messages.so.localGame],
    ["/online", messages.so.onlineGame],
  ] as const)("renders a complete head for %s", (path, copy) => {
    vi.stubEnv("PUBLIC_SITE_ORIGIN", `${origin}/`);
    const { head } = new DOMParser().parseFromString(
      `<head>${renderGameHead(path)}</head>`,
      "text/html",
    );
    const title = `${copy.title} | Shaxda`;
    const canonical = `${origin}${path}`;
    const image = `${origin}/og-image.png`;
    const imageAlt = siteContent.so.metadata.ogImageAlt;

    expect(head.querySelector("title")?.textContent).toBe(title);
    expect(
      head.querySelector("link[rel=canonical]")?.getAttribute("href"),
    ).toBe(canonical);
    for (const [selector, content] of Object.entries({
      'meta[name="description"]': copy.description,
      'meta[property="og:title"]': title,
      'meta[property="og:description"]': copy.description,
      'meta[property="og:url"]': canonical,
      'meta[property="og:image"]': image,
      'meta[property="og:image:width"]': "1200",
      'meta[property="og:image:height"]': "630",
      'meta[property="og:image:type"]': "image/png",
      'meta[property="og:image:alt"]': imageAlt,
      'meta[property="og:type"]': "website",
      'meta[property="og:locale"]': "so_SO",
      'meta[property="og:site_name"]': "Shaxda",
      'meta[name="twitter:card"]': "summary_large_image",
      'meta[name="twitter:title"]': title,
      'meta[name="twitter:description"]': copy.description,
      'meta[name="twitter:image"]': image,
      'meta[name="twitter:image:alt"]': imageAlt,
    })) {
      const tags = head.querySelectorAll(selector);
      expect(tags).toHaveLength(1);
      expect(tags[0]?.getAttribute("content")).toBe(content);
    }
  });

  it.each(["/", "/learn", "/faq", "/local/extra", "/online-room"])(
    "leaves %s alone",
    (path) => expect(renderGameHead(path)).toBe(""),
  );

  it("hands the head to PageMeta at client startup", async () => {
    const originalHead = document.head.innerHTML;
    document.head.innerHTML = `<meta charset="utf-8">${renderGameHead("/local")}`;
    try {
      await init();
      expect(document.head.children).toHaveLength(1);
      expect(document.head.firstElementChild?.getAttribute("charset")).toBe(
        "utf-8",
      );
    } finally {
      document.head.innerHTML = originalHead;
    }
  });
});
