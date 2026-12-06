import { globSync, readFileSync } from "node:fs";

const files = globSync(".svelte-kit/{output,cloudflare}/**/*.html");
if (!files.length) throw new Error("No built HTML files found");
for (const file of files) {
  if (readFileSync(file, "utf8").includes("%shaxda.lang%")) {
    throw new Error(`Unreplaced language placeholder in ${file}`);
  }
}

for (const file of globSync(".svelte-kit/output/prerendered/**/*.html")) {
  const html = readFileSync(file, "utf8");
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
  if (!/<title\b[^>]*>\s*[^\s<][^<]*<\/title>/i.test(head)) {
    throw new Error(`Missing title in ${file}`);
  }
  const hasDescription = (head.match(/<meta\b[^>]*>/gi) ?? []).some(
    (tag) =>
      /\sname\s*=\s*["']description["']/i.test(tag) &&
      /\scontent\s*=\s*(?:"\s*[^\s"]|'\s*[^\s'])/i.test(tag),
  );
  if (!hasDescription) {
    throw new Error(`Missing meta description in ${file}`);
  }
}
