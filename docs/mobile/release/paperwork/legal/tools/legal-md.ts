// Builds legal-copy-gloss.md from legal.so.ts, gloss.mjs and legal-notes.mjs.
// Usage: see ../../README.md (Regenerating).
import fs from "node:fs";
import path from "node:path";
import { gloss } from "./gloss.mjs";
import { notes } from "./legal-notes.mjs";

type Detail = { term: string; detail: string };
type Section = {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets: readonly string[];
  details: readonly Detail[];
  notes: readonly string[];
};

const root = process.argv[2];
const { legalContentSo: c } = await import(
  path.join(root, "packages/i18n/src/content/legal.so.ts")
);
const used = new Set<string>();
const g = (k: string) => {
  used.add(k);
  if (!(k in gloss)) throw new Error("missing gloss " + k);
  return (gloss as Record<string, string>)[k];
};
const out: string[] = [];
const q = (s: string) => "> " + s.replace(/\n/g, " ");
out.push(...notes.intro);
out.push("");
out.push(`## Page header`);
out.push("");
for (const k of [
  "title",
  "description",
  "hero.eyebrow",
  "hero.heading",
  "hero.intro",
]) {
  const v = k
    .split(".")
    .reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], c) as string;
  out.push(`**${k}**`, "", q(v), "", g(k), "");
}
out.push(
  `**${c.lastUpdatedLabel}:** ${c.lastUpdated} — *${g("lastUpdatedLabel")}: ${g("lastUpdated")}*`,
  "",
);
(c.sections as readonly Section[]).forEach((s, i) => {
  out.push(`## ${i + 1}. ${g(s.id + ".heading")} (\`#${s.id}\`)`, "");
  out.push(`Somali heading: *${s.heading}*`, "");
  const block = (label: string, arr: readonly string[], key: string) =>
    arr.forEach((v, j) => {
      out.push(
        `**${label} ${j + 1}** (\`${s.id}.${key}[${j}]\`)`,
        "",
        q(v),
        "",
        g(`${s.id}.${key}.${j}`),
        "",
      );
    });
  block("Paragraph", s.paragraphs, "paragraphs");
  block("Bullet", s.bullets, "bullets");
  s.details.forEach((d, j) => {
    out.push(
      `**Detail ${j + 1}: ${g(`${s.id}.details.${j}.term`)}** (\`${s.id}.details[${j}]\`, *${d.term}*)`,
      "",
      q(d.detail),
      "",
      g(`${s.id}.details.${j}.detail`),
      "",
    );
  });
  block("Note", s.notes, "notes");
  const n = (notes.sections as Record<string, string[]>)[s.id];
  if (n?.length) {
    out.push("**Reviewer notes**", "");
    for (const x of n) out.push(`- ${x}`);
    out.push("");
  }
});
out.push(...notes.outro);
const missing = Object.keys(gloss).filter((k) => !used.has(k));
if (missing.length) throw new Error("unused gloss " + missing.join(","));
fs.writeFileSync(process.argv[3], out.join("\n") + "\n");
console.log("ok", out.length);
