# Articles — how Shaxda writes and publishes them

Started 2026-12-06. This is the pipeline for every article on shaxda.app:
who writes it, who checks it, how it reaches the site, and how it gets
indexed. The strategy behind it is in [`discovery-plan.md`](discovery-plan.md)
(Phase 1 item 4 and Phase 2).

## Who does what

| Role            | Who                                                               | Job                                                                                   |
| --------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Editor          | Claude                                                            | Picks the articles, writes the briefs, runs the writers, fact-checks, wires the pages |
| Writer          | Astra (`gpt-6.2-astra`) and Sol (`gpt-6.2-sol`) via the Codex CLI | Draft one article each, in parallel, into their own files                             |
| Somali reviewer | Founder                                                           | Reads every Somali text and approves every page before it goes live                   |
| Publisher       | Founder                                                           | Runs the deploy and asks Google and Bing to index the new pages                       |

The writers never touch the same file, never commit, and never edit code.
Claude commits a draft only after checking it.

## Which languages

- **Somali:** any topic. Somali is the site's language.
- **English:** only the pages decision D1 allows: one Shax guide, one FAQ and
  the press kit. Any other English article needs the founder's approval
  first.

## Wave 1 (now)

| Article    | Somali page | English page       | Writer | Drafts                                   |
| ---------- | ----------- | ------------------ | ------ | ---------------------------------------- |
| Shax guide | `/shax`     | `/shax-board-game` | Astra  | `content/shax-guide.so.md`, `.en.md`     |
| FAQ        | `/suaalo`   | `/faq`             | Sol    | `content/faq.so.md`, `content/faq.en.md` |

Sol also writes the AI prompt panel (W8): `ai-prompt-panel.csv` and
`ai-prompt-panel.md`. It isn't published. Run it once **before** wave 1 goes
live, so there is a baseline to compare against.

The URLs are permanent once published. Each Somali page links to its English
pair and the other way round.

## Wave 2 (after wave 1 is live): Somali articles

Candidates, one page each, for the founder to choose from. Each must add
something `/learn` doesn't already say:

- Talooyin: how to plan your placement and avoid giving away a jare.
- Taariikhda shaxda: the history, from the sources only.
- Sida carruurta shaxda loo baro: teaching Shax to children.
- Habeen shax: how to run a Shax night at a mosque, school or community
  centre.
- Shaxda iyo ciyaaraha la midka ah: Shax and the Morris family, in Somali.

## Draft format

Every draft is one Markdown file:
`docs/growth/content/<slug>.<lang>.md`. It opens with this front matter:

```yaml
---
slug: shax-guide
lang: en # so or en
path: /shax-board-game # the live URL
pair: /shax # the same article in the other language
title: "Shax: the Somali board game — rules and where to play" # max 60 characters
description: "…" # max 155 characters
updated: 2026-12-06
status: draft # draft, checked, approved, live
---
```

The body uses only this Markdown, so the page can be built without a new
dependency:

- one `#` heading, then `##` sections written as questions, with `###` only
  where needed;
- paragraphs, `-` lists and `1.` lists;
- `**bold**` and `[links](https://…)`;
- citations as `[1]`, `[2]`, pointing to a numbered **Sources** list at the
  end.

No tables, images or HTML, except the review marker. Every Somali file starts
its body with `<!-- Q4 native review: pending -->`; the founder changes it to
`done`.

## The steps

1. **Brief.** Claude writes one brief per writer: the article, its files, its
   sources, and the ground rules from
   [`codex-writing-brief.md`](codex-writing-brief.md).
2. **Draft.** Astra and Sol write in parallel. Each brief names files that
   don't overlap.
3. **Check (Claude).** For each draft:
   - every rule matches `docs/shaxda_game.md` exactly;
   - every history claim has a source that says it, and every link opens;
   - every feature is true on shaxda.app today, or is labelled "coming with
     the app";
   - no player numbers, and no "first", "only" or "official";
   - the title is 60 characters or fewer, the description 155 or fewer;
   - the guide and the FAQ agree with each other.

   Then Claude fixes what's wrong and commits it as `status: checked`.

4. **Approve (founder).** Read the Somali, fix any wording, flip the marker
   to `done`, and say "approved".
5. **Wire (Claude or Codex).** Turn the approved drafts into pages:
   - the content goes into `packages/i18n` like `/learn`;
   - each page is prerendered, with its own `<html lang>`, `hreflang` links
     to its pair, a visible "Last updated" date and an `Article` or
     `FAQPage` JSON-LD block;
   - the paths go into `sitemapPaths` in `web/src/lib/site/crawl.ts`;
   - `/learn` and the home page link to the new pages.
6. **Release.** Production runs the V1.1 release line, not `main`. Claude
   cherry-picks the article commits onto `release/sitemap` in
   `/Users/mac/Developer/shaxda-sitemap-release`, and the founder deploys:

   ```bash
   cd /Users/mac/Developer/shaxda-sitemap-release/web && pnpm run deploy
   ```

7. **Index (founder).**
   - Google Search Console → URL inspection → paste each new URL → **Request
     indexing**.
   - Bing Webmaster Tools → **URL submission** → paste the new URLs.
   - The sitemap updates by itself; there is nothing to resubmit.
8. **Refresh.** Once a month, update one page, change `updated:` and the
   visible date, and redeploy. Assistants prefer fresh pages.

## Running the writers (for Claude)

Each writer runs in the repo with write access and the web, so it can read
the sources:

```bash
codex exec -m gpt-6.2-astra -s workspace-write \
  -c sandbox_workspace_write.network_access=true -c web_search=live \
  -C /Users/mac/Developer/shaxda -o <reply file> - < <brief file>
```

Use `gpt-6.2-sol` for Sol. Run both in the background at the same time. Keep
the founder's name and personal email out of every brief; `hi@shaxda.app` is
the public contact and is fine. Treat what they write as drafts to check, not
as facts.
