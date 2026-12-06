import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { messages } from "@shaxda/i18n";
import { JSDOM } from "jsdom";

const pages = resolve(
  import.meta.dirname,
  "..",
  process.env.SHAXDA_KIT_OUT_DIR ?? ".svelte-kit",
  "output/prerendered/pages",
);

for (const [route, copy] of [
  ["local", messages.so.localGame],
  ["online", messages.so.onlineGame],
]) {
  test(`/${route} has a Somali share preview before JavaScript runs`, async () => {
    const html = await readFile(resolve(pages, `${route}.html`), "utf8");
    const { document } = new JSDOM(html).window;
    const title = `${copy.title} | Shaxda`;
    assert.equal(document.documentElement.lang, "so");
    assert.equal(document.title, title);
    const canonical = new URL(
      document.head.querySelector('link[rel="canonical"]').href,
    );
    assert.match(canonical.protocol, /^https?:$/);
    assert.equal(canonical.href, `${canonical.origin}/${route}`);
    const image = `${canonical.origin}/og-image.png`;
    for (const [selector, expected] of [
      ['meta[name="description"]', copy.description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', copy.description],
      ['meta[property="og:url"]', canonical.href],
      ['meta[property="og:image"]', image],
      ['meta[name="twitter:image"]', image],
    ]) {
      const tags = document.head.querySelectorAll(selector);
      assert.equal(tags.length, 1, selector);
      assert.equal(tags[0].content, expected, selector);
    }
    // The gameplay UI still mounts on the client.
    assert.equal(document.body.querySelector("main"), null);
    assert.ok(document.body.querySelector("script"));
  });
}
