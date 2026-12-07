# Founder steps — discovery setup, step by step

Written 2026-12-06 for the founder. These are the steps only you can do,
because they need your accounts. Do them in this order. Dashboards change
their menus now and then. If a name below doesn't match, search the
dashboard for the bold words.

Contact email for every form: **hi@shaxda.app**.

**Checked on shaxda.app, 2026-12-07:**

- Step 1 is done. GPTBot, ClaudeBot, PerplexityBot, CCBot and Google-Extended
  all get 200, and `robots.txt` is clean.
- The sitemap is live, so the sitemap parts of steps 3 and 4 can be done now.
- Step 8 (invite-link previews) and step 9 (the guide and FAQ pages) aren't
  live yet.

---

## 0. Before the 2-day launch: what the stores allow

- **Apple App Store**
  - **Account:** you need an Apple Developer Program membership ($99 a year).
    An individual enrollment is usually approved within a day or two, and an
    organization needs a D-U-N-S number, which takes longer.
  - **Review:** App Review usually takes 1–2 days per build.
  - **Verdict:** an iOS launch in 2 days is possible only if your account
    already exists and the build is ready to upload today.
- **Google Play**
  - **Account:** a Play Console account costs $25 once.
  - **The blocker:** a **personal** account created after 13 November 2023
    can't publish to everyone until it has run a **closed test with at least
    12 testers who stay opted in for 14 days in a row**. Then you apply for
    production, which Google reviews (often within about a week).
    Organization accounts skip this rule.
    [Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)
  - **Verdict:** with a new personal account, the earliest public Android launch
    is about 3 weeks after the closed test starts.
  - **What to do:** start the closed test **today**. Your 12+ testers can be
    friends, family and community members with Android phones.
- **The website** stays the way to play everywhere until the apps are public.

Tell Claude which of these you already have: an Apple account, a Play account
(personal or organization), and when each was created.

---

## 1. Let AI crawlers in (Cloudflare, about 15 minutes)

Today Cloudflare blocks ChatGPT's, Claude's and Perplexity's crawlers from
shaxda.app.

1. Sign in at https://dash.cloudflare.com and open **shaxda.app**.
2. Go to **Security → Settings**. Filter by **Bot traffic**, and open **AI
   Crawler and Agent access policies** (older dashboards call it **Block AI
   bots**).
   - Set **Search**, **Agent** and **Training** all to **Allow**.
   - Turn off **Bot Preference Sync**, which may be called **Manage your
     robots.txt** or **Cloudflare managed robots.txt**. Then Cloudflare stops
     adding its block list to the top of our `robots.txt`.
3. Open **AI Crawl Control** in the left menu and go to the **Crawlers** list.
   - Set every crawler that says **Block** to **Allow**. These matter most:
     GPTBot, ClaudeBot, PerplexityBot, CCBot, Google-Extended,
     Applebot-Extended and Meta.
4. Go to **Security → WAF → Custom rules**. Delete any rule whose name
   mentions AI bots or crawlers.
5. Check that it worked. Wait 5 minutes, then run:

```bash
for b in GPTBot ClaudeBot PerplexityBot CCBot; do printf "%s " $b; curl -s -o /dev/null -w "%{http_code}\n" -A "Mozilla/5.0 (compatible; $b/1.0)" https://shaxda.app/learn; done
```

Each line should end in **200**, not 403. Also open
https://shaxda.app/robots.txt. It should be short again, with no "Cloudflare
Managed" block.

## 2. Turn on Crawler Hints (Cloudflare, 1 minute)

1. In the same Cloudflare site, go to **Caching → Configuration**.
2. Turn on **Crawler Hints**. Cloudflare will then ping Bing (IndexNow) when
   pages change.

## 3. Google Search Console (about 15 minutes)

1. Go to https://search.google.com/search-console and sign in with your
   Google account.
2. Click **Add property**, choose **Domain**, type `shaxda.app` and click
   **Continue**.
3. Google shows a **TXT record** (`google-site-verification=…`). Copy it.
4. In Cloudflare, go to **shaxda.app → DNS → Records → Add record**:
   - Type: **TXT**
   - Name: **@**
   - Content: paste the record
   - TTL: **Auto**
   - Click **Save**.
5. Back in Search Console, click **Verify**. If it fails, wait 10 minutes and
   try again.
6. Once the sitemap ships (website fix, Phase 1): go to **Sitemaps**, enter
   `sitemap.xml` and click **Submit**.
7. Go to **URL inspection**, paste `https://shaxda.app/`, then click **Request
   indexing**. Do the same for `https://shaxda.app/learn`.
8. Later, check **Performance → Generative AI** to see how often Google's AI
   answers show Shaxda.

## 4. Bing Webmaster Tools (about 5 minutes; this covers ChatGPT and Copilot)

1. Go to https://www.bing.com/webmasters and sign in. A Google or Microsoft
   account both work.
2. Choose **Import from Google Search Console**, allow access, and select
   `shaxda.app`. That verifies the site without another DNS record.
3. Once the sitemap ships: go to **Sitemaps → Submit sitemap** and enter
   `https://shaxda.app/sitemap.xml`.
4. Go to **URL Submission**, and submit `https://shaxda.app/` and
   `https://shaxda.app/learn`.
5. Open **AI Performance** in the left menu. It shows when Copilot and other
   AI answers cite Shaxda. Check it monthly.

## 5. Apple: create the app and reserve the name (about 30 minutes)

Do this once your Apple Developer membership is active.

1. **Register the bundle ID.** Go to https://developer.apple.com/account →
   **Certificates, IDs & Profiles → Identifiers → +**, choose **App IDs → App**.
   - Description: `Shaxda`
   - Bundle ID (Explicit): the same ID the app uses, for example
     `app.shaxda`. Ask the app session which ID it set, because it can't be
     changed later.
   - Capabilities: tick **Sign in with Apple** and **Associated Domains**.
2. **Create the app record.** Go to https://appstoreconnect.apple.com → **Apps
   → + → New App**.
   - Platforms: iOS
   - Name: **Shaxda: Somali Shax**. This reserves the name.
   - Primary language: **English (U.S.)**. Somali isn't offered.
   - Bundle ID: the one from step 1
   - SKU: `shaxda-ios`
   - User access: Full Access
3. **Fill in App Information.**
   - Category: **Games**, with subcategories **Board** and **Strategy**.
   - Content rights: you own them.
   - Age rating: answer the questionnaire. Shaxda has no violence, no
     gambling and no chat, so expect 4+.
4. **Add an English (U.K.) localization** (App Information → Localizations
   → English (U.K.)). It is used in the UK, Kenya, the Nordics, the UAE and
   Türkiye. Codex writes its text (task W1).
5. **Fill in the App Store product page** (from W1): subtitle, keywords,
   description, screenshots and support URL.
   - Privacy policy URL: `https://shaxda.app/legal`
   - Support URL: `https://shaxda.app`
   - Contact email: hi@shaxda.app
6. **Fill in App Privacy** (nutrition labels). Declare what sign-in collects
   (name or ID from Google and Apple, a username) and say it isn't used for
   tracking. The app session can draft the answers.
7. **After launch, nominate the app for featuring.** In App Store Connect,
   open the app and go to **Featuring → Nominations → +**. Use the heritage
   story, and nominate a later update or a Ramadan event, because a
   nomination works best 3 or more weeks ahead.

## 6. Google Play: create the app and start the closed test today (about 45 minutes)

1. **Create the developer account** at https://play.google.com/console/signup.
   - Choose **Personal** or **Organization**. An organization needs a D-U-N-S
     number, but it skips the 12-tester rule.
   - Pay the $25.
   - Verify your identity with an ID.
   - Verify a real Android phone with the **Play Console** app.
2. **Create the app:** go to **Home → Create app**.
   - App name: **Shaxda: Somali Shax Board Game**
   - Default language: **English (United States)**
   - App or game: **Game**
   - Free or paid: **Free**
   - Accept the declarations.
3. **Fill in App content** (**Policy and programs → App content**):
   - Privacy policy: `https://shaxda.app/legal`
   - Ads: **No**
   - App access: explain that sign-in is optional, and that guests can play
     local games.
   - Content rating questionnaire: Board game, no violence and no gambling.
   - Target audience: 13+ is simplest. If you want children under 13, the
     Families policy applies; ask Claude first.
   - Data safety: the app session drafts it.
   - **Data deletion:** Google requires a web link where users can ask to
     delete their account. Use the account-deletion page on shaxda.app. It
     must stay live after the apps launch.
4. **Start the closed test:** go to **Test and release → Testing → Closed
   testing → Create track**.
   - Testers: add an **email list** of at least 12 Gmail addresses (aim for 15
     to 20, in case some drop out).
   - Upload the Android build (`.aab`) that the app session makes with EAS,
     then click **Review release → Start rollout**.
   - Send the **opt-in link** to every tester. Each one must tap **Become a
     tester**, install the app from Play and keep it installed. Ask them to
     open it every few days.
   - The messages to send are ready in `docs/growth/launch-messages.md`: the
     ask for Gmail addresses, the opt-in steps, and reminders for day 7 and
     day 13.
5. **After 14 days:** go to **Dashboard → Apply for production** and answer
   the questions about your testing.
6. **Fill in the store listing** (**Grow users → Store presence → Main store
   listing**): the short and full description from W1, the icon, the feature
   graphic (1024 × 500) and screenshots.

## 7. Record the AI baseline (about 1 hour, once Codex finishes task W8)

1. Open `docs/growth/ai-prompt-panel.csv` and its instructions.
2. Ask each prompt in ChatGPT, Claude, Gemini, Perplexity and Copilot, each in
   a fresh chat with memory off.
3. Record whether Shaxda appears.
4. Repeat once a month. This is how you'll know the plan is working.

A proxy run through one model is in
[`ai-panel-proxy-2026-12-07.md`](ai-panel-proxy-2026-12-07.md): Shaxda was
in none of the eight answers. It doesn't replace this step. That run also
left two private pages in your ChatGPT account ("Shaxda" and "Shaxda
Offline Game"); delete them there.

## 8. Ship invite-link previews first (10 minutes, no review needed)

Today `https://shaxda.app/online` and `/local` serve no title, description
or preview image, so an invite pasted into WhatsApp shows a bare link. The
branch `release/game-head` fixes that on top of the sitemap release, using
Somali text that is already live. It also adds site JSON-LD to the home
page. Tell Claude to fast-forward `release/sitemap` to it, then deploy as
in step 9.3 below. Then paste an invite link into WhatsApp to see the
preview.

## 9. Publish the guide and FAQ pages (about 1 hour of review, then 10 minutes)

The four wave 1 pages (`/shax`, `/shax-board-game`, `/suaalo`, `/faq`) are
built and committed on the branch `release/articles`. They are not live
yet.

1. Read the drafts and the questions in
   `docs/growth/content/README.md` ("What to look at"). Fix the Somali or
   tell Claude your fixes, and say "approved".
2. Claude copies the approved text into `release/articles` and runs the
   checks again.
3. Claude merges the approved pages into `release/sitemap` when you say so.
   Then deploy from the release worktree you already use:
   `cd /Users/mac/Developer/shaxda-sitemap-release/web && pnpm run deploy`.
4. In Search Console (**URL inspection → Request indexing**) and Bing
   (**URL Submission**), submit the four new addresses.

The five wave 2 Somali articles follow the same path, one or two at a time.
They are built on the branch `release/articles-wave2`, and any one can be held
back. Wave 3 is built on the same branch and joins the same review: the Somali
glossary (`erayada-shaxda.so.md`) and the board how-to
(`sida-loo-sameeyo-looxa-shaxda.so.md`), which links to the glossary and goes
live with it or after it.

## 10. Wikidata and Wikipedia (15 minutes, then an hour or two of your own writing)

Follow `docs/growth/wikidata.md`. It lists the exact aliases, the Somali
description and the statements to add to Shax (Q166165), each with its
source. Don't add Shaxda's own link to Wikidata or Wikipedia.

Then read `docs/growth/wikipedia.md`. It lists what the English and Somali
Wikipedia articles on Shax are missing, each with its source and page.
Wikipedia doesn't accept AI-written text, so the sheet holds no article
text: read the sources and write your own words. Say on your user page and
on the article's talk page that you make a Shax app, and propose changes on
the talk page first.

## 11. Outreach (ongoing)

`docs/growth/outreach-targets.md` lists list articles, Somali media,
community events and calendar dates, each with where to write. The drafts
to send are in `docs/growth/outreach.md`. Fill their placeholders first.
For each store release and launch day, the WhatsApp and social messages are
in `docs/growth/launch-messages.md`.

## Later (not needed now)

- Social handles (`shaxda` on YouTube, TikTok and Instagram): when you're
  ready to post videos.
- A YouTube channel: when the first how-to video (W6) is recorded.
