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

## Wave 2: Somali articles

Drafting started 2026-12-06, so the drafts are ready to check once wave 1 is
live. They go live one or two at a time after wave 1, each after the
founder's review. Each must add something `/learn` doesn't already say.

| Article                     | Page                                | Writer | Draft                                            |
| --------------------------- | ----------------------------------- | ------ | ------------------------------------------------ |
| Taariikhda shaxda (history) | `/taariikhda-shaxda`                | Astra  | `content/taariikhda-shaxda.so.md`                |
| Habeen shax (a Shax night)  | `/habeen-shax`                      | Astra  | `content/habeen-shax.so.md`                      |
| Talooyin (strategy tips)    | `/talooyin-shax`                    | Sol    | `content/talooyin-shax.so.md`                    |
| Teaching Shax to children   | `/shaxda-carruurta`                 | Sol    | `content/shaxda-carruurta.so.md`                 |
| Shax and the Morris family  | `/shaxda-iyo-ciyaaraha-la-midka-ah` | Astra  | `content/shaxda-iyo-ciyaaraha-la-midka-ah.so.md` |

Sol reviewed Astra's two drafts and Astra reviewed Sol's. Claude applied the
fixes that make a rule clearer and left the wording choices to the founder.

The same night, Sol drafts the press kit (W5, `content/press-kit.en.md` for
`/press` and `content/press-kit.so.md` for `/saxaafad`) and the outreach
messages (W7, `outreach.md`), and Astra drafts the video scripts (W6,
`content/video-scripts.md`). The store listings (W1) and the landing copy
(W2) belong to mobile lane L8.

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
5. **Wire (Claude or Codex).** Pages are built on the release line, in the
   worktree `/Users/mac/Developer/shaxda-articles-release` (branch
   `release/articles`, cut from `release/sitemap`):
   - the drafts are copied unchanged into `packages/i18n/src/articles/`, and
     a small parser there turns them into typed blocks; it rejects anything
     outside the Markdown subset above;
   - each page is rendered per request (a prerendered page would bake in a
     guest menu for signed-in players), with its own `<html lang>`,
     `hreflang` links to its pair if it has one, a visible "Last updated"
     date and an `Article` or `FAQPage` JSON-LD block;
   - the drafts are registered in reading order in
     `packages/i18n/src/articles/drafts.ts`, and every registered article is
     listed in the sitemap and in the related links at the end of the
     others in its language;
   - the site menu links to the Somali guide and FAQ.

   A later fix to a draft is copied again, and the parser's tests run again.

   Branches on the release line (2026-12-07):

   | Branch                   | Worktree                  | Holds                                                          |
   | ------------------------ | ------------------------- | -------------------------------------------------------------- |
   | `release/game-head`      | `shaxda-game-head`        | sitemap release + game-page head tags + site JSON-LD           |
   | `release/articles`       | `shaxda-articles-release` | sitemap release + wave 1 pages                                 |
   | `release/head-tags`      | `shaxda-head-tags`        | `release/articles` + the same head tags and JSON-LD            |
   | `release/articles-wave2` | `shaxda-articles-wave2`   | `release/articles` + wave 2, the glossary and the board how-to |

   `release/game-head` needs no review and can ship first. After it ships,
   merge `release/head-tags` for wave 1; its versions of the shared files
   already contain both changes.

   `main` gets the same pages from `growth/articles-main` (worktree
   `shaxda-articles-main`), which the integrator merges, so production keeps
   them when it moves from the release line to `main`.

6. **Release.** Production runs the V1.1 release line, not `main`. In
   `/Users/mac/Developer/shaxda-sitemap-release`, Claude first fast-forwards
   `release/sitemap` to `release/game-head` when the founder says so. After
   the founder approves the wave 1 text, Claude merges `release/head-tags`,
   and later the wave 2 pages the founder approves. The founder deploys from
   there:

   ```bash
   cd /Users/mac/Developer/shaxda-sitemap-release/web && pnpm run deploy
   ```

   The same parser and pages reach `main` later, through the integrator.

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
