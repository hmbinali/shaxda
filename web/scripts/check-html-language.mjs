import { globSync, readFileSync } from "node:fs";

const files = globSync(".svelte-kit/{output,cloudflare}/**/*.html");
if (!files.length) throw new Error("No built HTML files found");
for (const file of files) {
  if (readFileSync(file, "utf8").includes("%shaxda.lang%")) {
    throw new Error(`Unreplaced language placeholder in ${file}`);
  }
}
