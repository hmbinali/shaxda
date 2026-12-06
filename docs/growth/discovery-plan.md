# Shaxda discovery plan: AI assistants, search, App Store, Google Play

Status: **approved**, 2026-12-06. The founder approved decisions D1–D4
(section 4) and answered the questions in section 8 on 2026-12-06.

Companion files in this folder:

- [`founder-steps.md`](founder-steps.md): the account and dashboard steps only
  the founder can do, click by click.
- [`codex-writing-brief.md`](codex-writing-brief.md): the writing tasks W1–W8.
- [`press-profile-sample.md`](press-profile-sample.md): a sample founder
  profile for press, to fill in.
- [`creators.md`](creators.md): how creators help, and the list to fill in.
- [`../design/rebrand/README.md`](../design/rebrand/README.md): the app design
  that store screenshots and previews use.

Sources are in section 9.

This plan sits beside the mobile-app phase
(`docs/mobile/fable-5.2-mobile-prompt.md`). Lane L8 (release and landing) owns
the store metadata and the landing page, and it should take its discovery
requirements from section 5 of this plan.

---

## 1. The short version

1. **The category is suddenly contested, but nobody owns it yet.** In the
   last two months five other Shax products appeared:
   - **shax.so**: web, English and Somali, online play, 4 AI levels, 9 lessons.
     It is the strongest, and it shows up in almost every search for Shax.
   - **shax.app**: web, 4 languages, AI only.
   - **"Shax - Board Game"** on iOS (Olivra Labs, released 2026-11-06).
   - **"Shax — Somali Strategy Game"** on Android (GeesTech, 100+ installs).
   - **"SHAX – Somali Shax Board"** on Android (BitBirr).

   Every one of them has zero or almost zero ratings, and none is on both
   stores. Being first with a polished app on **both** stores, with the most
   reviews, is still open.

2. **Today Shaxda is invisible for English searches.** "shax game", "play
   shax online", "how to play shax" and "somali board game" do not show
   shaxda.app at all. It only appears for "shaxda" (about 4th on Bing) and
   "shaxda ciyaar" (2nd, after shax.so).
3. **AI assistants answer from two places:** a live web search, and what the
   model learned in training.
   - Live search: ChatGPT and Copilot use Bing plus OpenAI's own index, Claude
     uses Brave plus Anthropic's crawler, Gemini uses Google, and Perplexity
     uses its own index.
   - Shaxda today is **blocked from Perplexity's index**, **blocked from all AI
     training**, and **not in Brave at all**.
4. **"Shaxda" on its own is a weak search word.** It also means "the
   chart/lineup". Search results for it are full of football lineups, a song
   with 9.5M views, and a town in Sool. People search for **"Shax"**. So every
   title pairs the two: _Shaxda — Shax, the Somali board game_.
5. **Neither store supports Somali listings.** So store pages must be in
   English, with Somali words in them. AI answers also lean English:
   - Claude mostly cites English sources.
   - ChatGPT runs its searches in English about 43% of the time, even for
     prompts in other languages.

   A Somali-only public presence can't win these channels. See **D1**.

6. **Apple's App Store doesn't exist in Somalia, Djibouti or Ethiopia.** That
   splits the audience:
   - iOS reaches the diaspora and Kenya.
   - Android reaches the Horn of Africa.
   - For an iPhone owner in the Horn, the website is the only way to play.

   See **D2**.

7. **Other people writing about you moves AI answers; your own site mostly
   doesn't.**
   - 72–92% of AI citations are third-party pages.
   - Brand mentions correlate with AI visibility about three times more than
     backlinks do.
   - Structured data and `llms.txt` show no measurable effect.

   So most of this plan happens **off the site**: YouTube, Reddit and Somali
   Spot, BoardGameGeek, Somali media, and the people who study Shax.

---

## 2. How each channel decides

### AI assistants

An assistant mentions a product in one of two ways:

| Path             | How it works                                                         | Speed                                               | What Shaxda needs                                                                                                                             |
| ---------------- | -------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live search**  | The assistant searches the web, reads the top pages, and cites them. | Days to weeks after indexing                        | To be indexed in Bing, Google, Brave and Perplexity, and to be the best page for the question. Third-party pages that name Shaxda also count. |
| **Model memory** | The model learned "Shax → Shaxda" in training.                       | Months. It depends on each vendor's training cycle. | Training crawlers allowed in. Many independent pages, in English and Somali, that mention "Shaxda" next to "Shax" and "Somali board game".    |

Where live answers come from:

| Assistant                     | Index                                                  | Crawler that must be allowed                                                |
| ----------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------- |
| ChatGPT                       | OpenAI's own index plus Bing (exact mix not published) | `OAI-SearchBot`, `ChatGPT-User`                                             |
| Microsoft Copilot             | Bing                                                   | `bingbot`                                                                   |
| Claude                        | Brave Search plus Anthropic's crawler                  | `Claude-SearchBot`, `Claude-User`                                           |
| Gemini, AI Overviews, AI Mode | Google                                                 | `Googlebot`. Gemini **app** grounding also needs `Google-Extended` allowed. |
| Perplexity                    | Its own index                                          | `PerplexityBot` (**blocked today**)                                         |
| Meta AI                       | Google, Bing, and Meta's own indexer                   | `Meta-WebIndexer`                                                           |

Training crawlers: `GPTBot` (OpenAI), `ClaudeBot` (Anthropic), `CCBot`
(Common Crawl, which most LLMs train on), `Google-Extended`, and
`Applebot-Extended`. **All of them are blocked today** (section 3).

### App Store (Apple)

- **Ranking uses** the name (30 characters), the subtitle (30), the hidden
  keyword field (100), the category, downloads, and ratings and reviews.
- **Promotional text doesn't count.**
- **Tags:** Apple generates them from the en-US metadata.
- **Custom product pages** can now rank for keywords you assign.
- **In-App Events** show up in search results.
- **Screenshot captions** are probably indexed (reported since June 2025, never
  confirmed by Apple).
- **Somali isn't a listing language.** The storefronts that matter index these
  locales:
  - US: en-US.
  - UK, Kenya, Sweden, Norway, Finland, Denmark, the UAE and Türkiye:
    **en-GB**.
  - Canada: en-CA.

  So fill in **both en-US and en-GB**.

### Google Play

- **Ranking uses** the title (30), the short description (80), and the full
  description (4,000). All three are indexed. There is no keyword field, and
  keyword stuffing is banned.
- **Ratings, downloads and engagement** count too.
- **Android vitals** count: above a 1.09% crash rate or a 0.47% ANR rate, Play
  shows the app less often.
- **Custom store listings** can target a country or a search keyword.
- **Somali isn't a listing language here either.**
- **Play reaches Somalia, Djibouti and Kenya**, so it is the main channel for
  the Horn.

---

## 3. Where Shaxda stands today (audit, 2026-12-06)

| Item                                          | Status                                                                                                                                                                                                  | Fix                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Live `robots.txt`                             | Cloudflare's managed block sits in front of the repo's file. It sends `ai-train=no` and disallows GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended, Meta and others.                        | Cloudflare dashboard (D3)                         |
| Bot blocking                                  | **403 Forbidden** to GPTBot, ClaudeBot, **PerplexityBot**, CCBot, Amazonbot and Bytespider. These get 200: OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, Googlebot, bingbot and Applebot. | Cloudflare dashboard (D3)                         |
| `/sitemap.xml`                                | 404, and robots.txt has no `Sitemap:` line                                                                                                                                                              | Phase 1                                           |
| `/local`, `/online`                           | Sent with **no `<title>` or description**, because `ssr = false` keeps the head out of the prerendered HTML. Bing lists them as just "shaxda.app".                                                      | Phase 1                                           |
| Home page                                     | Title is just "Shaxda". About 50 words of text. Says nothing about what Shax is.                                                                                                                        | Phase 1 and W2                                    |
| `/learn`                                      | Strong Somali content with a proper title. This is the best asset on the site.                                                                                                                          | Keep it forever, and add a visible "updated" date |
| English                                       | None anywhere                                                                                                                                                                                           | D1                                                |
| Structured data (JSON-LD)                     | None                                                                                                                                                                                                    | Phase 1 (cheap, small effect)                     |
| Index coverage                                | Bing has 3 URLs. **Brave: not indexed.** Google: unverified.                                                                                                                                            | Phase 0 and Phase 3                               |
| YouTube, TikTok, BoardGameGeek, Reddit, press | No Shaxda presence                                                                                                                                                                                      | Phase 3                                           |
| Wikipedia                                     | "Shax (board game)" is short and tagged for cleanup. On 2026-11-20 someone added shax.so as "the best online implementation", and it was reverted the next day.                                         | Don't add your own link (Phase 3)                 |
| Wikidata Q166165 (the game)                   | No aliases (Jar, Shah, Shaxda), no Somali description, no country of origin                                                                                                                             | Phase 3                                           |
| Stores                                        | No listing yet. "shaxda" returns **zero results** in both stores; "shax" returns weak competitors.                                                                                                      | Phase 4                                           |

---

## 4. Decisions (all four approved by the founder, 2026-12-06)

**D1 — English on discovery surfaces. Approved.** Keep the game and app UI
Somali-only. Allow English in these places:

- store listings (forced anyway);
- one English guide page ("Shax: the Somali board game — rules and where to
  play");
- an English FAQ;
- a press kit;
- English YouTube video titles.

Why: the stores force English, Claude and ChatGPT lean on English sources, and
shax.so is already bilingual.

This amends the "Somali-only" rule in `AGENTS.md` (UI / Content), PRD §14, and
the "English remains out" line in the mobile prompt. The amendment is its own
docs commit.

**D2 — Keep web play after the apps launch. Approved: keep `/learn` and
`/local` permanently.** The mobile plan retired web gameplay. Three reasons to
keep these two pages:

- An AI chat answer is a **link**. "play shax online" is a query shax.so wins
  because a click starts a game.
- iPhone owners in Somalia, Djibouti and Ethiopia **can't get the iOS app** from
  their local store.
- `/local` is prerendered and runs fully in the browser, so it costs nothing on
  the Workers.

Online rooms and account pages can still retire as planned. The kept pages show
store badges and an Apple smart app banner.

**D3 — Let AI crawlers in. Approved: allow all of them, training
included.** Shaxda is a free game, not paywalled journalism. You _want_ every
model to learn that Shaxda is the place to play Shax. Allowing training is how
that knowledge gets into the next model versions.

**D4 — Store names. Approved:**

- **App Store:** name "Shaxda: Somali Shax" (19 characters).
- **Google Play:** title "Shaxda: Somali Shax Board Game" (30 characters).

Both put the brand and the searched word "Shax" together. Reserve the App Store
name now: names are first come, first served, and "Shaxda" is free today.

---

## 5. The plan

Owner key: **F** = founder (needs your accounts or your face), **C** = Codex
(writing; see the brief), **Dev** = Claude, Fable or Codex coding.

### Phase 0 — This week, about 3 hours of your time (F)

[`founder-steps.md`](founder-steps.md) walks through each step click by click.

1. **Cloudflare (D3):** go to Dashboard → shaxda.app → Security → Settings →
   "Bot traffic" → **AI Crawler and Agent access policies**.
   - Set Search, Agent and Training to **Allow**.
   - Turn off **Bot Preference Sync** (the managed robots.txt).
   - In **AI Crawl Control → Crawlers**, set each blocked crawler to Allow.
   - Check Security → WAF for leftover block rules.
   - Then tell Claude, and it will re-test all the crawlers with curl.
2. **Google Search Console** and **Bing Webmaster Tools**: verify shaxda.app
   with a DNS TXT record in Cloudflare. Bing can import from Search Console.
   - Turn on Bing's **AI Performance** report: it shows Copilot citations.
   - Search Console has a **Generative AI** report for AI Overviews and AI
     Mode.
3. **Cloudflare Crawler Hints** (Caching → Configuration): turn it on, so
   IndexNow pings Bing whenever pages change.
4. **Social handles: deferred** (founder, 2026-12-06). Claim `shaxda` on
   YouTube, TikTok and Instagram when the first video is ready, with the same
   logo everywhere and a bio that links to shaxda.app.
5. **Reserve the store names (D4)** once the developer accounts exist:
   - App Store Connect: create the app record.
   - Play Console: create the app with the final package id, and start the
     closed test the same day (see Phase 4).
6. **Take a baseline:** run the prompt panel (W8) once, before anything
   changes.

### Phase 1 — Website fixes, next 2 weeks, before the apps (Dev)

These help now, and they carry over into the landing page.

1. **`/sitemap.xml`:** a prerendered route listing `/`, `/learn`, `/legal` and
   the new guide pages. Add a `Sitemap:` line to `web/static/robots.txt`.
2. **Real `<title>` and meta description in the prerendered HTML of `/local`
   and `/online`.** Keep `ssr = false` as `AGENTS.md` requires. One way is a
   `transformPageChunk` hook in `hooks.server.ts`, or a static head per route.
3. **Home page:**
   - Title "Shaxda — Ciyaarta Shaxda Soomaaliyeed" (wording from W2).
   - 200–400 words on what Shax is, with a link to `/learn`, a board image and
     screenshots.
4. **English guide page, FAQ and press kit** (D1), from W3–W5:
   - `<html lang>` set per page;
   - `hreflang` links between the Somali and English versions;
   - the English pages linked from the Somali ones.
5. **JSON-LD:**
   - `WebSite` plus `Organization` (name Shaxda, `alternateName` Shax, `sameAs`
     the social and store URLs);
   - `VideoGame` (genre board game, free offer, `inLanguage` so);
   - `MobileApplication` once the apps are live.

   It's cheap and gives Google better rich results. Don't expect it to bring
   AI citations.

6. **A visible "Last updated" date** on `/learn` and the guides. Assistants
   prefer fresh pages, so update the date when you revise a page.
7. **Make invite-link previews great.** The Open Graph title, description and
   image are what WhatsApp shows, and WhatsApp is the main way invites spread.
8. **`llms.txt`:** optional, 10 minutes, no proven value. Do it last or skip it.

### Phase 2 — Content: Codex writes, you approve and do the Somali review (C)

These are tasks W1–W8 in [`codex-writing-brief.md`](codex-writing-brief.md):

- store listings;
- landing copy;
- the canonical Shax guide (Somali and English, with sources);
- the FAQ;
- the press kit;
- video scripts;
- outreach drafts;
- the AI prompt panel.

Every Somali text goes to the Q4 native review. Every historical claim needs a
source.

### Phase 3 — Off-site presence: you, starting now, ongoing (F)

This is the biggest lever for AI answers. Ranked by expected impact:

1. **YouTube. This is the biggest open gap.** The best existing Shax video has
   about 3,000 views.
   - Publish "How to play Shax — the Somali board game" in English and "Sida
     loo ciyaaro Shaxda" in Somali, each 5–7 minutes, from W6 scripts.
   - Then 10–20 Shorts or TikToks: one rule each (jare, irmaan, repeated jare),
     "find the jare" puzzles, and elders vs. youngsters (with consent).
   - Every title contains **"Shax"**, and every description links shaxda.app.
   - YouTube is about 19% of the sources Google AI Overviews cite.
2. **BoardGameGeek, Shax entry 63875.** Submit a web link to shaxda.app and
   post in the entry's forum. Assistants and listicle writers read BGG.
3. **The Shax scholars.**
   - **Jama Musse Jama** (Redsea Cultural Foundation, Hargeisa) wrote the 2000
     book on Shax and the 1997 Pisa Shax program that Wikipedia links. Ask him
     to review your rules and, if he likes it, for a quote.
   - **George Pollard's** "Ways To Play" (games.porg.es/games/shax) is a
     well-sourced page that assistants cite. Ask whether he lists places to
     play.
4. **Somali Spot and Reddit, posting as yourself and saying you built it.**
   - Answer the 2023 Somali Spot thread asking for a good resource to learn
     Shax.
   - Post in r/Somalia and r/SomaliGames.
   - Post in r/abstractgames and r/boardgames, following their self-promotion
     rules.
   - Post in r/iosgaming and r/AndroidGaming at launch.
5. **Somali media.**
   - Outlets: BBC Somali, VOA Somali (its _Dhaqanka iyo Hiddaha_ culture
     programme), SBS Somali, Sahan Journal (Minnesota) and Hiiraan Online.
   - Events: Kayd's Somali Week Festival (London, October) and the Somali
     Museum of Minnesota.
   - The angle: your grandparents' game, rebuilt by a Somali developer, free,
     no ads.
   - The timing hooks:
     - **Ramadan 2027 (starts around 8 February)**, when families gather in the
       evenings;
     - 26 June and 1 July, the independence days.
6. **Community.**
   - Somali student associations (UK, US, Canada, the Nordics), dugsi schools
     and community centres can host "Shax nights".
   - Each online game's invite link is a share. Make sure sharing to WhatsApp is
     one tap.
7. **Lists.** Find the "traditional African board games", "games like Nine
   Men's Morris" and "Somali culture apps" articles, and send each author a
   short note. List pages are about 44% of what ChatGPT cites for "best X"
   prompts.
8. **Wikipedia and Wikidata, carefully.**
   - **Never add your own link to Wikipedia.** shax.so's link was removed
     within a day, and Wikipedia's conflict-of-interest rules forbid it.
   - On Wikidata Q166165, factual edits are fine: aliases (Jar, Shah, Shaxda), a
     Somali label and description, and country of origin. Do not set an
     "official website": the game has none.
   - Once independent press about Shaxda exists, editors may cite it.
9. **Product Hunt and AlternativeTo:** list the app at launch.

### Phase 4 — App store launch, with lane L8 (Dev and F)

1. **Timing.** The founder's target is to launch about 2026-12-08, two days
   after this plan.
   - **iOS** can make that date only if the Apple Developer account is
     already active, because App Review takes about 1–2 days per build.
   - **Android:** a **personal** Play account created after 13 November 2023
     must first run a **closed test with at least 12 testers opted in for 14
     days in a row**, then apply for production access (Google reviews it,
     often within about a week). Organization accounts skip this. With a new
     personal account, public Android launch is about 3 weeks after the
     closed test starts, so start the test on day one.
   - Treat the first public week as a **soft launch**: friends, family and
     community. Save the launch burst (item 4) for when both stores are live.
   - **Pre-registration and pre-orders** don't fit a two-day runway. Skip them
     for this launch.
   - The **App Store featuring nomination** works best 3 or more weeks ahead,
     so nominate after launch, for a later update or a Ramadan "Shax nights"
     event, with the heritage angle.
2. **Metadata from W1:**
   - Fill in en-US **and** en-GB on Apple.
   - Pick the categories: Games → Board (primary) and Strategy (secondary).
   - Write the description in two languages: English first, then a Somali
     section.
   - Claims must match what has shipped. "vs AI" goes in only once the AI
     opponent is in the build.
3. **Screenshots and preview video:**
   - The first three screenshots carry the message, and their captions contain
     "Shax" and "Somali".
   - Show the real Somali UI, captured from the shipped build. The rebrand
     design (`docs/design/rebrand/README.md`) sets the frames, colours and
     type.
   - Add a 15–30 second preview video with the wood sounds.
4. **A launch burst.** Downloads in the first 72 hours drive ranking. Put every
   announcement on the same day for both stores: WhatsApp groups, socials, the
   media pieces you lined up and the community partners.
5. **Ratings:**
   - Ask through the native in-app review prompt (`SKStoreReviewController` on
     iOS, the Play In-App Review API on Android) after a **win** or after
     finishing the tutorial, never after a loss. Apple allows 3 prompts a year.
   - Reply to every review for the first months.
   - Never pay for or swap reviews.
6. **Android quality is ranking.** Stay under a 1.09% crash rate and a 0.47%
   ANR rate. Keep the download small, because mobile data is expensive in the
   Horn.
7. **Custom product pages:**
   - One page for Nine Men's Morris and Mills players ("Like Nine Men's Morris?
     Meet Shax"), assigned those keywords. The top Morris app has 5M+ installs,
     and Shax is its Somali cousin.
   - One page per campaign (TikTok, each media piece).
8. **In-App Events (iOS) and Promotional content (Play)** for real in-app
   moments: "Shax nights" in Ramadan, a new AI level, the tutorial.
9. **Links into the app:**
   - Universal links and app links, so shaxda.app links open the app.
   - The `apple-itunes-app` smart banner and the Play badge on the landing
     page.
10. **No paid ads.** The founder's budget covers building and running Shaxda
    only, so there is no Apple Ads or other paid promotion. Every lever in
    this plan is free.

### Phase 5 — After launch, every month (F, with Claude or Codex)

- Run the prompt panel (W8) and log the results.
- Read Bing AI Performance, the Search Console Generative AI report, and
  Cloudflare AI Crawl Control (are the bots visiting now?).
- Check the store consoles: impressions, conversion and search terms.
- Refresh one guide or FAQ page and bump its date.
- Publish 2–4 Shorts.
- Run one store-listing experiment at a time (Play allows 2 variants).
- Send 2 outreach notes.

### Optional bet — play Shaxda inside ChatGPT and Claude (Dev, after launch)

- **ChatGPT** accepts third-party apps built with the Apps SDK. A chess game is
  already listed.
- **Claude's directory** accepts MCP connectors, and the MCP Apps extension
  shows an interactive board in the chat.
- **One MCP App could serve both**, built on the pure `game-engine`. Cloudflare
  even has a tutorial for a multiplayer chess app inside ChatGPT on Workers and
  Durable Objects.
- **The catch:** the directories rank by usage, so a listing alone won't bring
  players. Its value is as a press hook ("play Shax inside ChatGPT") and as
  something people try in their first chat about Shax.
- **Requirements:** a privacy policy, no ads, suitable for ages 13+, and
  screenshots.

---

## 6. Measurement and targets

**Prompt panel (W8).** Run 25 fixed prompts in English and Somali on ChatGPT,
Claude, Gemini, Perplexity and Copilot:

- each one 3 times, in a fresh session with memory off;
- also once with web search off, to see what the model "knows".

Log four things: whether Shaxda is mentioned, whether its URL is cited, its
position, and which competitors appear.

**Free dashboards:**

- Bing Webmaster AI Performance;
- the Search Console Generative AI report;
- Cloudflare AI Crawl Control;
- referrals from chatgpt.com, perplexity.ai, claude.ai and gemini.google.com
  (X1a analytics);
- App Store Connect sources and the Play Console search-term report;
- Appfigures' free tier for keyword ranks.

**Targets for 90 days after the apps launch:**

| Metric                                            | Target                                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| "shaxda" in both stores                           | #1 (the query is empty today)                                                                       |
| "shax", "somali shax", "shax game" in both stores | top 3                                                                                               |
| Indexed in Google, Bing and Brave                 | home, `/learn`, the English guide                                                                   |
| Prompt panel, live search on                      | Shaxda named in ≥50% of answers to "where can I play Shax / best Shax app" in at least 3 assistants |
| Prompt panel, search off                          | Not expected yet: model memory takes months                                                         |
| Ratings                                           | The most ratings of any Shax app on each store, at ≥4.5★                                            |

---

## 7. What not to do

- **No fake, paid, swapped or incentivized reviews.** Both stores remove apps
  for it.
- **No review gating**: don't ask only the players who seem happy.
- **No anonymous or sock-puppet posts** on Reddit, Somali Spot or Wikipedia.
  Post as yourself and say you built it.
- **No own link on Wikipedia.**
- **No keyword stuffing.** Play bans it, and the GEO study found it _lowers_
  visibility on Perplexity.
- **No other apps' names in your keywords.**
- **No AI-written history without sources.** Every claim about Shax's origin,
  names or customs needs a citation and a native reviewer, because wrong
  heritage claims damage trust fast.
- **Don't pay "GEO/AI SEO" agencies.** Everything in this plan is free or
  nearly free.
- **Don't break old URLs** when the web becomes a landing page. Redirect them
  with a 301 status code to the closest page; never let them return 404.

---

## 8. The founder's answers (2026-12-06) and what is still open

**Decisions:** D1–D4 approved (section 4).

**Answers:**

| Question                      | Answer                                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Public contact email          | **hi@shaxda.app**, for press, support and the stores (it also answers the BRD's Q5)                            |
| Somali native review (Q4)     | **The founder**                                                                                                |
| Creators                      | The founder knows a few. They go in [`creators.md`](creators.md); Codex W7 drafts a personal note to each      |
| Player numbers                | **None yet**, because the app is new. Quote no numbers until X1 shows real ones                                |
| Budget                        | Whatever building and running need: Apple's $99 a year and Google's one-time $25. **No ads or paid promotion** |
| Target app launch             | **About 2026-12-08**. See Phase 4, item 1, for what each store allows                                          |
| Press profile                 | A sample to fill in: [`press-profile-sample.md`](press-profile-sample.md)                                      |
| Social handles                | **Deferred**                                                                                                   |
| Steps only the founder can do | [`founder-steps.md`](founder-steps.md)                                                                         |

**Still open:**

1. Does an Apple Developer account exist? Does a Play Console account exist?
   Is the Play account **personal or organization**, and when was it
   created? This decides the Android date.
2. Fill in the press profile: name, photo and your story.
3. Fill in the creators list.
4. Who reviews the English copy, if anyone besides the founder.

**Actions only the founder can do** (all in `founder-steps.md`):

- Cloudflare settings;
- Search Console and Bing verification;
- the developer accounts, reserving the names and the Play closed test;
- the YouTube channel and recording videos (your voice, hands or face);
- sending outreach from hi@shaxda.app or your own email.

---

## 9. Sources (researched 2026-12-06)

**Competitors and web presence:**

- shax.so
- shax.app
- [Olivra Labs iOS app](https://apps.apple.com/us/app/shax-board-game/id6829652837)
- [GeesTech Android app](https://play.google.com/store/apps/details?id=com.geestech.shax)
- [BitBirr Android app](https://play.google.com/store/apps/details?id=net.bitbirr.shax)
- [Wikipedia: Shax (board game)](<https://en.wikipedia.org/wiki/Shax_(board_game)>) and its history
- [Wikidata Q166165](https://www.wikidata.org/wiki/Q166165)
- [BoardGameGeek 63875](https://boardgamegeek.com/boardgame/63875/shax)
- [Ways To Play](https://games.porg.es/games/shax/)
- [Somali Spot learning thread](https://www.somalispot.com/threads/anybody-have-a-good-resource-on-learning-shax-jaare.143676/)

**Store rules:**

- [App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations/)
- [Play translation languages](https://support.google.com/googleplay/android-developer/answer/9844778)
- [Apple storefronts](https://support.apple.com/en-us/118205)
- [App Store search](https://developer.apple.com/app-store/search/)
- [App tags](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-tags)
- [Custom product pages](https://developer.apple.com/app-store/custom-product-pages/)
- [In-App Events](https://developer.apple.com/app-store/in-app-events/)
- [Play metadata policy](https://support.google.com/googleplay/android-developer/answer/13393723)
- [Android vitals](https://developer.android.com/topic/performance/vitals)
- [Custom store listings](https://support.google.com/googleplay/android-developer/answer/9867158)
- [Cross-localization](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store)

**AI search:**

- [OpenAI crawlers](https://developers.openai.com/api/docs/bots)
- [Anthropic crawlers](https://support.claude.com/en/articles/8896518)
- [Perplexity crawlers](https://docs.perplexity.ai/guides/bots)
- [Google-Extended](https://developers.google.com/crawling/docs/google-extended)
- [Google AI features](https://developers.google.com/search/docs/appearance/ai-features)
- [Copilot web access](https://learn.microsoft.com/en-us/copilot/plan/manage-public-web-access)
- [Cloudflare AI bot settings](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/)
- [Cloudflare AI Crawl Control](https://developers.cloudflare.com/ai-crawl-control/features/manage-ai-crawlers/)
- [GEO paper](https://arxiv.org/abs/2311.09735)
- [Earned-media bias](https://arxiv.org/html/2509.08919v1)
- [Ahrefs brand mentions](https://ahrefs.com/blog/ai-overview-brand-correlation/)
- [Ahrefs "best X" lists](https://ahrefs.com/blog/best-lists-research/)
- [Ahrefs schema study](https://ahrefs.com/blog/schema-ai-citations/)
- [Ahrefs llms.txt study](https://www.ahrefs.com/blog/llmstxt-study/)
- [ChatGPT searches in English](https://peec.ai/blog/chatgpt-searches-in-english-even-when-you-don-t)
- [Bing AI Performance](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview)
- [Search Console generative AI report](https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports)
- [ChatGPT app submission](https://developers.openai.com/apps-sdk/app-submission-guidelines)
- [MCP Apps](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)
- [Claude directory submission](https://claude.com/docs/connectors/building/submission)
- [Cloudflare ChatGPT app guide](https://developers.cloudflare.com/agents/guides/chatgpt-app)

Facts marked as reported by third parties (for example, screenshot-caption
indexing, or ChatGPT's index mix) are industry findings, not vendor
statements. Re-check them before relying on them.
