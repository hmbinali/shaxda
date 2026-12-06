# Codex brief — Shaxda discovery writing

> Paste everything below the line into a Codex session. Prepared 2026-12-06
> from `docs/growth/discovery-plan.md`. The founder approved decisions D1–D4
> in that plan on 2026-12-06. Nothing in this brief ships to the live site or
> the stores. The founder publishes.

---

## Your role

You write the words that help people and AI assistants find **Shaxda**
(shaxda.app), a free app for **Shax**, the traditional Somali board game. You
produce drafts in `docs/growth/`. The founder approves them and is also the
native Somali reviewer. Then developers wire them into the site and the
stores.

Before writing, read these:

1. `AGENTS.md`, completely.
2. `docs/growth/discovery-plan.md`, the strategy. Its sections 1, 4 and 5
   explain why each task exists.
3. `docs/shaxda_game.md`, the only source of truth for the rules.
4. `packages/i18n/src/` (look at `content/` and `index.ts`): the existing Somali
   wording, the `/learn` guide, and the terms already in use.
5. `docs/mobile/fable-5.2-mobile-prompt.md`: which features exist now and
   which are coming in the app.
6. `docs/design/rebrand/README.md`: the app's screens, tab names and Somali
   UI words (Ciyaar, Darajo, Adiga, Tartan, Saaxiibtinimo, Dhibco, Heerka).
   Screenshot captions and video scripts must use the same words.
7. `docs/growth/press-profile-sample.md` and `docs/growth/creators.md`: the
   founder's press profile and creators list, once filled in.

## Facts from the founder (2026-12-06)

- **Contact:** hi@shaxda.app, for press, support and the store pages.
- **Somali review:** the founder reviews every Somali text.
- **Player numbers:** none yet. The app is new. Never write a number.
- **Launch:** the apps target about 2026-12-08. Android may come later than
  iOS because of Google Play's closed-test rule. Write "coming soon" rather
  than a date unless the founder confirms one.
- **No ads and no paid promotion,** in the product and in outreach. Never
  offer a creator or outlet money.
- **Social handles** don't exist yet. Leave them out.

## Ground rules

- **Truth first.** Describe only features that exist, and label each one
  **live** or **at app launch**.
  - **Live on shaxda.app today:**
    - local pass-and-play on one device;
    - guest online games by invite link or room code;
    - Google accounts with a public username and avatar;
    - installable on phones as a web app (PWA); after the first visit,
      `/local` works offline;
    - Somali-only, free, no ads.
  - **Planned for the app:**
    - iOS and Android;
    - AI opponent;
    - interactive tutorial;
    - Apple sign-in;
    - match history, quick match, ratings and leaderboard;
    - levels (Heerka), points (Dhibco) and boards and stones earned by
      playing, never bought (`docs/specs/g1-progression.md`; only G1a,
      titles, Dhibco and levels, is activated so far).

  Never claim a player count, a ranking, "the first", "the only" or "the
  official" unless the founder supplies it.

- **History needs sources.** Every claim about Shax's origin, regional names,
  customs or age needs a citation from this list, or it gets marked
  `[SOURCE NEEDED]`:
  - Wikipedia "Shax (board game)" and its references:
    - Davies 1988, "An introduction to Shax":
      https://mogadishuimages.files.wordpress.com/2016/05/an-introduction-to-shax-a-somali-game2.pdf
    - Jama Musse Jama 2000, _Shax: the preferred game of our camel-herders_.
    - Marin 1931, "Somali Games": https://healthy.uwaterloo.ca/museum/Archives/Marin/mill.html
  - Ahmed Mohamed 1955, "'Shah': A Somali Game":
    https://arcadia.sba.uniroma3.it/handle/2307/5659
  - Ways To Play: https://games.porg.es/games/shax/

  Don't invent proverbs, dates, famous players or quotes.

- **Rules come only from `docs/shaxda_game.md`.** If another source differs,
  follow the repo and note the difference.
- **Keep the Somali terms:** `shax`, `shaxda`, `jare` and `irmaan`.
  - The English versions use them too, with a short gloss the first time.
  - The game's name in English is **Shax**. The product is **Shaxda**.
  - The standard positioning line is "Shaxda — Shax, the Somali board game".
  - "Shaxda" on its own also means "the chart/lineup" in Somali, so always put
    "Shax" near it.
- **Somali review.** Every Somali text starts with the marker
  `<!-- Q4 native review: pending -->`. Write natural, standard Somali. Don't
  translate word for word from English.
- **Voice.** Warm, proud, plain. Use short sentences and active verbs. No hype
  words ("revolutionary", "ultimate"). Write for grandparents and teenagers
  alike.
- **No keyword stuffing.** Each keyword appears where a person would naturally
  say it. Never use another app's name.
- **Character limits are hard.** Count them with a script, not by eye, and
  print a table of counts with each store draft.
- **Formatting.** Prettier formats the Markdown in this repo; run
  `pnpm exec prettier --write docs/growth` before committing.
- **Commits.** Work on local `main`, with one commit per task:
  `docs(growth): draft store listings`, and so on. Don't push.
- **Scope.** Write only under `docs/growth/`. Don't edit app, web, worker or
  i18n code; wiring the copy in is a separate task.

## Tasks, in this order

### W8 — AI prompt panel (do this first, so the founder can record a baseline)

`docs/growth/ai-prompt-panel.csv` plus a short `docs/growth/ai-prompt-panel.md`
with instructions.

- **25 prompts:** 15 in English, 10 in Somali. Mix these kinds:
  - "where can I play Shax online";
  - "best app to play the Somali board game Shax";
  - "how do you play shax";
  - "what is jare in shax";
  - "Somali traditional games for kids";
  - "games like Nine Men's Morris";
  - "shaxda app";
  - the Somali equivalents, written naturally.
- **CSV columns:** `date, assistant, mode (search on/off), prompt_id, run (1-3),
shaxda_mentioned (y/n), shaxda_url_cited (y/n), position, competitors_named,
cited_urls, notes`.
- **The instructions say:**
  - assistants: ChatGPT, Claude, Gemini, Perplexity, Copilot;
  - a fresh chat with memory off for every run;
  - 3 runs per prompt;
  - once a month;
  - also run once with web search off.

### W3 — The canonical Shax guide (Somali and English)

`docs/growth/content/shax-guide.so.md` and
`docs/growth/content/shax-guide.en.md`.

The English page is the one assistants should cite for English questions.

**Structure for both:**

- A 40–60 word answer-first summary. It defines Shax, says who plays it, and
  says where to play it (shaxda.app).
- **Names:** Shax, Shaxda, and the other names given in the cited sources.
- **The board and pieces:** 24 points on 3 connected squares; 12 pieces each.
- **The phases:** placement, the opening removal, movement.
- **Glossary:** jare, irmaan, repeated jare, blocked player, win and draw.
- **Shax and the Morris family:** how it differs from Nine Men's Morris.
- **History and culture,** with sources.
- **How to play on Shaxda:** web now, apps at launch.
- **"Last updated" date.**
- **A sources list.**

**Length:** 900–1,400 words in each language.

Use clear H2 questions as section headings ("What is jare in Shax?"), because
assistants lift answers from pages built like that. Include one or two
concrete facts per section; the GEO research found that facts with sources
raise citation rates.

### W4 — FAQ (Somali and English)

`docs/growth/content/faq.so.md` and `docs/growth/content/faq.en.md`.

- **20 Q&As** that match the W8 prompts and the questions real players ask:
  - Is it free?
  - Does it work offline?
  - How do I invite a friend?
  - Do I need an account?
  - Is there an AI? (Label the answer by date: "at app launch".)
  - Which phones does it work on?
  - What is irmaan?
  - and others like these.
- **Answers:** 30–80 words each, with the answer in the first sentence.

### W2 — Landing and home page copy

`docs/growth/content/landing.md`, covering two states.

**(a) Now, the web game:**

- A Somali home page `<title>` of at most 60 characters, and a meta description
  of at most 155.
- A hero: eyebrow, H1, and body text.
- 200–400 words explaining Shax.
- The call-to-action labels.
- The `/local` and `/online` titles and descriptions. Those pages currently
  ship none.
- The English versions (D1).

**(b) At app launch, the landing page:**

- the same structure, plus the store-badge section;
- the "play in your browser" section, for `/learn` and `/local` (D2);
- the smart-banner text;
- copy for an invite link opened on a device without the app.

**Write the Open Graph and WhatsApp preview title and description** for the
home page, invite links and profile links. Those previews are how invites
spread.

### W1 — Store listings

`docs/growth/store/app-store.md` and `docs/growth/store/google-play.md`.

**App Store, en-US and en-GB.** Both are needed: en-GB is the locale indexed in
the UK, Kenya, the Nordics, the UAE and Türkiye.

- **Name, 30 characters or fewer.** Start from "Shaxda: Somali Shax".
- **Subtitle, 30 or fewer.** Start from "Strategy board game for two".
- **Keyword field, 100 or fewer:** comma-separated, no spaces, no words already
  in the name or subtitle, no plurals of those words. Start from:
  `jare,jar,shah,soomaali,ciyaar,morris,mills,multiplayer,online,offline,classic,family,heritage,ai`
- **Promotional text, 170 or fewer.**
- **Description, up to 4,000 characters.**
  - English first.
  - Then a Somali section headed "Af-Soomaali", marked for Q4 review.
  - Feature bullets labelled live or at app launch.
  - End with the privacy and support links as placeholders.
- **8 screenshot captions,** each 40 characters or fewer.
  - The first three carry the message.
  - Each of the first three contains "Shax" or "Somali".
  - Give a Somali subline for each.
- **A "What's New" template** for version 1.0.
- **A custom product page** for Nine Men's Morris and Mills players: a headline
  plus 3 captions ("Like Nine Men's Morris? Meet Shax").

**Google Play, English listing:**

- **Title, 30 or fewer.** Start from "Shaxda: Somali Shax Board Game".
- **Short description, 80 or fewer.** Start from "Play Shax, the Somali
  strategy game, with friends online, vs AI or offline." Drop "vs AI" until
  the AI ships.
- **Full description, up to 4,000.**
  - English, then a Somali section.
  - Use "Shax" naturally 4–6 times, and "jare" and "Somali board game" 1–2
    times each.
  - Repeat nothing.
- **Promotional-content copy** for a Ramadan "Shax nights" event.

**For both stores,** include a table of character counts and a one-line reason
for each keyword choice. Offer 2 alternatives for the name, subtitle and title,
for A/B testing later.

### W5 — Press kit and fact sheet

`docs/growth/content/press-kit.md`, in English and Somali:

- a one-line description;
- 50-word and 150-word descriptions;
- facts: free, no ads, platforms, launch dates, languages;
- the founder bio from `docs/growth/press-profile-sample.md`; keep
  `[FOUNDER: …]` placeholders for anything the founder hasn't filled in;
- 3 suggested story angles;
- the list of images to include (logo, screenshots, board photo);
- contact: hi@shaxda.app;
- the boilerplate paragraph.

### W7 — Outreach drafts

`docs/growth/outreach.md`. Write every draft in the founder's voice, first
person, transparent ("I built Shaxda"), with `[PLACEHOLDERS]` for personal
details.

1. **A media pitch** in English and Somali, under 150 words, for BBC Somali,
   VOA Somali, SBS Somali, Sahan Journal and Hiiraan. Include one subject line
   for each outlet.
2. **A respectful letter to Jama Musse Jama** (Redsea Cultural Foundation),
   asking him to review the rules and, if he wishes, give feedback or a quote.
3. **The BoardGameGeek** web-link submission text and a forum post for the Shax
   entry (63875).
4. **A reply to the Somali Spot thread** asking for Shax learning resources.
   Make it helpful first, with the link second.
5. **Reddit posts** for r/Somalia, r/SomaliGames and r/abstractgames ("I made
   a free app for Shax…"), each following the subreddit's self-promotion
   norms. Add a launch post for r/iosgaming and r/AndroidGaming.
6. **A 3-sentence email** to authors of "traditional African board games" or
   "games like Nine Men's Morris" lists.
7. **A Product Hunt** tagline (60 characters or fewer), a description, and the
   maker's first comment.
8. **An invitation** to Somali student associations and community centres to
   host a "Shax night".
9. **A personal note to each creator** in `docs/growth/creators.md`, under 120
   words, in the language of their channel. Use the row's "Why they fit" so
   each note is specific. The ask: play one game on video and say where it is
   free. The offer: early access and a game with the founder. No payment, ever.
   If the list is still empty, write one template with `[CREATOR]` and
   `[WHY THEY FIT]` placeholders.

### W6 — Video scripts

`docs/growth/content/video-scripts.md`.

**Two long videos, 5–7 minutes each:**

- English: "How to play Shax — the Somali board game".
- Somali: "Sida loo ciyaaro Shaxda".

For each: a hook in the first 10 seconds, the rules in board-demo beats, one
example jare and one irmaan, and "play free at shaxda.app". Write a YouTube
title (60 characters or fewer, containing "Shax"), a description (first two
lines are the summary and the link), chapters, and tags.

**12 Shorts or TikTok scripts,** 20–45 seconds each, in Somali or English: one
rule each, "find the jare" puzzles, and myths vs. rules. Each one names
on-screen text and a caption with "Shax".

## When you finish

Write `docs/growth/README.md` with three things:

- a table of every draft (its path, its language, whether it's waiting on the
  founder's Q4 review);
- every `[SOURCE NEEDED]` and `[PLACEHOLDER]` that is left;
- the questions the founder must answer.

Report to the founder in under 15 lines.
