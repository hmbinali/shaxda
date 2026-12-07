export type ArticleLanguage = "so" | "en";
export type ArticleLink = { kind: "link"; text: string; href: string };
export type InlinePart =
  | { kind: "text" | "bold"; text: string }
  | ArticleLink
  | { kind: "citation"; number: number };

type Heading = {
  kind: "heading";
  level: 1 | 2 | 3;
  id: string;
  parts: InlinePart[];
};

export type ArticleBlock =
  | Heading
  | { kind: "paragraph"; parts: InlinePart[] }
  | { kind: "list"; ordered: boolean; items: InlinePart[][] }
  | { kind: "sources"; id: string; label: string; items: ArticleLink[] }
  | { kind: "updated"; label: string; dateText: string };

type FrontMatter = {
  slug: string;
  lang: ArticleLanguage;
  path: `/${string}`;
  pair: `/${string}` | "";
  title: string;
  description: string;
  updated: string;
  status: string;
};

export type Article = FrontMatter & {
  heading: Heading;
  blocks: ArticleBlock[];
};

export function plainText(parts: InlinePart[]): string {
  return parts
    .map((p) => (p.kind === "citation" ? `[${p.number}]` : p.text))
    .join("");
}

function frontMatter(header: string): FrontMatter {
  const fields = new Map<string, string>();
  const keys = [
    "slug",
    "lang",
    "path",
    "pair",
    "title",
    "description",
    "updated",
    "status",
  ];
  for (const line of header.split("\n")) {
    const match = /^([a-z]+): +(.+?)\s*$/.exec(line);
    if (!match || !keys.includes(match[1]!) || fields.has(match[1]!)) {
      throw new Error(`Invalid or duplicate front matter field: ${line}`);
    }
    const [, key, raw] = match;
    let value = raw!;
    if (/^["']/.test(value)) {
      if (value.length < 2 || value.at(-1) !== value[0]) {
        throw new Error(`Unclosed quote in front matter: ${key}`);
      }
      value = value.slice(1, -1);
    } else if (/^[|>[{&*!]/.test(value)) {
      throw new Error(`Expected a scalar in front matter: ${key}`);
    }
    fields.set(key!, value);
  }
  function field(name: string, pattern?: RegExp, max?: number): string {
    const value = fields.get(name);
    if (!value?.trim()) throw new Error(`Missing front matter: ${name}`);
    if (pattern && !pattern.test(value))
      throw new Error(`Invalid ${name}: ${value}`);
    if (max && [...value].length > max)
      throw new Error(`${name} exceeds ${max} characters`);
    return value;
  }
  const lang = field("lang");
  if (lang !== "so" && lang !== "en")
    throw new Error(`Invalid language: ${lang}`);
  const updated = field("updated", /^\d{4}-\d{2}-\d{2}$/);
  const date = new Date(updated);
  if (
    !Number.isFinite(date.valueOf()) ||
    !date.toISOString().startsWith(updated)
  ) {
    throw new Error(`Invalid updated date: ${updated}`);
  }
  function pathField(name: "path" | "pair"): `/${string}` {
    return field(name, /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/) as `/${string}`;
  }
  return {
    slug: field("slug", /^[a-z0-9-]+$/),
    lang,
    path: pathField("path"),
    pair: fields.get("pair") === "" ? "" : pathField("pair"),
    title: field("title", undefined, 60),
    description: field("description", undefined, 155),
    updated,
    status: field("status"),
  };
}

// Fixed month names: the Workers runtime's ICU data has no Somali months, so
// Intl would format a different string there than in Node.
const MONTHS = {
  so: [
    "Jannaayo",
    "Febraayo",
    "Maarso",
    "Abriil",
    "Maayo",
    "Juun",
    "Luulyo",
    "Ogosto",
    "Sebteembar",
    "Oktoobar",
    "Noofeembar",
    "Diseembar",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
} as const;

function link(text: string, href: string): ArticleLink {
  // The FAQ drafts also link to the site's contact mailbox.
  const internal = /^\/(?!\/)[a-z0-9/-]*(?:#[\p{L}\p{N}-]+)?$/u.test(href);
  const external =
    /^https:\/\/[^/\\\s]/.test(href) &&
    !/[\\<>]/.test(href) &&
    URL.canParse(href);
  if (!internal && !external && href !== "mailto:hi@shaxda.app") {
    throw new Error(`Unsupported article link: ${href}`);
  }
  return { kind: "link", text, href };
}

function inline(line: string, citations: Set<number>): InlinePart[] {
  if (line.includes("![")) throw new Error("Unsupported Markdown image");
  const token =
    /\*\*([^*]+)\*\*|\[([^[\]]+)\]\(([^()\s]+(?:\([^()\s]*\)[^()\s]*)*)\)|\[([1-9]\d*)\]/g;
  const parts: InlinePart[] = [];
  function plain(text: string) {
    if (/[<>|`*[\]\\]|~~|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/u.test(text)) {
      throw new Error(`Unsupported inline Markdown near: ${text.slice(0, 60)}`);
    }
    return text;
  }
  let offset = 0;
  for (const match of line.matchAll(token)) {
    const before = line.slice(offset, match.index);
    if (before) parts.push({ kind: "text", text: plain(before) });
    const [, bold, label, href, citation] = match;
    if (bold) parts.push({ kind: "bold", text: plain(bold) });
    else if (label) parts.push(link(plain(label), href!));
    else {
      const number = Number(citation);
      citations.add(number);
      parts.push({ kind: "citation", number });
    }
    offset = match.index + match[0].length;
  }
  if (offset < line.length)
    parts.push({ kind: "text", text: plain(line.slice(offset)) });
  return parts;
}

const listItem = /^(-|\d+\.) +(.+)$/;
const headingLine = /^(#{1,3}) +(.+)$/;
const updatedLine = /^(Last updated:|La cusboonaysiiyay:) (.+)$/;

function parseBody(
  body: string,
  meta: FrontMatter,
): Pick<Article, "heading" | "blocks"> {
  const lines = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .trimEnd()
    .split("\n");
  const blocks: ArticleBlock[] = [];
  const ids = new Set<string>();
  const citations = new Set<number>();
  const sourceLabel = meta.lang === "so" ? "Tixraac" : "Sources";
  let sourceCount = 0;
  let hasDate = false;

  function headingId(text: string) {
    const stem = text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "");
    if (!stem) throw new Error(`Heading needs a readable id: ${text}`);
    let id = stem;
    for (let n = 2; ids.has(id) || /^source-\d+$/.test(id); n++)
      id = `${stem}-${n}`;
    ids.add(id);
    return id;
  }

  let i = 0;
  while (i < lines.length) {
    const line = lines[i++]!.trimEnd();
    if (!line) continue;
    const heading = headingLine.exec(line);
    if (heading) {
      const parts = inline(heading[2]!, citations);
      const label = plainText(parts);
      const id = headingId(label);
      if (heading[1] === "##" && heading[2] === sourceLabel) {
        const items: ArticleLink[] = [];
        for (const source of lines.slice(i)) {
          if (!source.trim()) continue;
          const item = listItem.exec(source);
          if (!item || item[1] !== `${items.length + 1}.`)
            throw new Error(
              "Sources must end the article with a numbered list of links",
            );
          const entry = inline(item[2]!.trimEnd(), citations);
          if (entry.length !== 1 || entry[0]?.kind !== "link")
            throw new Error(`Expected one source link: ${source}`);
          items.push(entry[0]);
        }
        if (!items.length) throw new Error("Sources list is empty");
        sourceCount = items.length;
        blocks.push({ kind: "sources", label, id, items });
        break;
      }
      const level = heading[1]!.length as Heading["level"];
      if (level === 1 && blocks.length)
        throw new Error("Expected only one leading # heading");
      blocks.push({ kind: "heading", level, parts, id });
      continue;
    }

    const date = updatedLine.exec(line);
    if (date) {
      const label =
        meta.lang === "en" ? "Last updated:" : "La cusboonaysiiyay:";
      const [year, monthNumber, day] = meta.updated.split("-");
      const month = MONTHS[meta.lang][Number(monthNumber) - 1];
      if (
        hasDate ||
        date[1] !== label ||
        date[2] !== `${Number(day)} ${month} ${year}`
      ) {
        throw new Error(
          `Updated line must match ${meta.lang} front matter date ${meta.updated}`,
        );
      }
      hasDate = true;
      blocks.push({ kind: "updated", label, dateText: date[2]! });
      continue;
    }

    const first = listItem.exec(line);
    if (first) {
      const ordered = first[1] !== "-";
      const items = [inline(first[2]!, citations)];
      while (i < lines.length) {
        const next = listItem.exec(lines[i]!);
        if (!next || (next[1] !== "-") !== ordered) break;
        items.push(inline(next[2]!.trimEnd(), citations));
        i++;
      }
      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    const paragraph = [line];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !headingLine.test(lines[i]!) &&
      !listItem.test(lines[i]!) &&
      !updatedLine.test(lines[i]!)
    ) {
      paragraph.push(lines[i++]!.trimEnd());
    }
    for (const row of paragraph) {
      if (/^(?:\s|#|>|\[[^\]]+\]:|\+ |\d+\) |(?:-\s*){3,}$|=+$)/.test(row))
        throw new Error(`Unsupported Markdown block: ${row}`);
    }
    blocks.push({
      kind: "paragraph",
      parts: inline(paragraph.join(" "), citations),
    });
  }

  const heading = blocks.shift();
  if (heading?.kind !== "heading" || heading.level !== 1)
    throw new Error("Article must start with a # heading");
  if (!hasDate) throw new Error("Missing updated line");
  for (const number of citations) {
    if (number > sourceCount)
      throw new Error(`Citation [${number}] has no source`);
  }
  return { heading, blocks };
}

export function parseArticle(markdown: string): Article {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(
    markdown.replace(/\r\n/g, "\n"),
  );
  if (!match) throw new Error("Missing or unclosed article front matter");
  const meta = frontMatter(match[1]!);
  return { ...meta, ...parseBody(match[2]!, meta) };
}
