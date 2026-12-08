# Release paperwork: Shaxda app (`app.shaxda.play`)

This folder holds the material for the store consoles, the legal reviewer and the Somali reviewer. Everything is derived from the code on `main` at commit `7cdd0b0` (2026-12-08). The Cloudflare facts were checked against live docs on the same date.

**These answers describe the current build, which has no ads.** Every store form now ends with an **"If ads ship"** section, written with Google AdMob as the working assumption. The legal pack has the matching outline (`legal/data-collection-summary.md` §11, `legal/legal-copy-gloss.md` main gap 9).

**The design will change before release**, so the Somali sheet's screen-specific copy may change too. The sheet says so at the top.

The founder decided on 2026-12-08 to add ad slots before release. When an ad SDK lands, apply the "If ads ship" sections and confirm every form marked ⚠ below:

- ads change the Apple privacy labels and tracking answers;
- they change Play's Ads, Advertising ID and Data safety answers;
- they change the age-rating "Advertising" answer;
- they may need App Tracking Transparency and a consent prompt;
- they change export compliance if the SDK brings its own crypto.

## Which file fills which field

| File                                                                                                                         | Console or reader                | Field                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`store-forms/apple-app-privacy.md`](store-forms/apple-app-privacy.md) ⚠                                                     | App Store Connect                | App Privacy: data types, linked, tracking, purposes; Privacy Policy URL                                                                             |
| [`store-forms/google-play-data-safety.md`](store-forms/google-play-data-safety.md) ⚠                                         | Play Console                     | App content → Data safety                                                                                                                           |
| [`store-forms/age-ratings.md`](store-forms/age-ratings.md) ⚠                                                                 | App Store Connect / Play Console | App Information → Age Rating; App content → Content rating (IARC)                                                                                   |
| [`store-forms/play-declarations.md`](store-forms/play-declarations.md) ⚠                                                     | Play Console                     | App content → Privacy policy, Ads, Advertising ID, App access, Target audience, News, Government, Financial, Health, Account deletion               |
| [`store-forms/export-compliance.md`](store-forms/export-compliance.md)                                                       | App Store Connect                | Export Compliance Information on each build; `ITSAppUsesNonExemptEncryption`                                                                        |
| [`store-forms/app-review-access.md`](store-forms/app-review-access.md)                                                       | App Store Connect / Play Console | App Review Information: Sign-in required, Notes; App content → App access                                                                           |
| [`legal/legal-copy-gloss.md`](legal/legal-copy-gloss.md)                                                                     | Legal reviewer                   | The `/legal` page (privacy policy and terms) in Somali with an English gloss and review notes                                                       |
| [`legal/cloudflare-checks.md`](legal/cloudflare-checks.md)                                                                   | Legal reviewer, founder          | The runbook §7 `/legal` blocker: Turnstile, Web Analytics, Workers Logs; with links and suggested wording                                           |
| [`legal/data-collection-summary.md`](legal/data-collection-summary.md)                                                       | Legal reviewer, form filler      | What the app and backend collect, why, and for how long, with file references                                                                       |
| [`somali-review/somali-ui-review.csv`](somali-review/somali-ui-review.csv)                                                   | Somali reviewer                  | All 1,274 Somali strings: 538 shown in the app, 736 web-only. Columns for verdict, suggestion and note                                              |
| [`somali-review/somali-ui-review.md`](somali-review/somali-ui-review.md)                                                     | Somali reviewer                  | The 538 app strings grouped by screen (16 groups), flagged New, Review or Code                                                                      |
| [`somali-review/name-filter-words.csv`](somali-review/name-filter-words.csv) and [`.md`](somali-review/name-filter-words.md) | Somali reviewer                  | New: the Somali words the name filter blocks (UGC safety), with columns for keep, drop or change and for missing words. Hand-written, not generated |
| [`listing-check.md`](listing-check.md)                                                                                       | Lead / founder                   | Mismatches between `docs/growth/store/*.md` and the build (suggested changes; `docs/growth/` not edited)                                            |

## Founder actions

Only the founder can do these:

1. **Create the App Review demo account(s).** These are dedicated Google accounts with 2-Step Verification off, each signed in once with a username chosen. Enter them only in the consoles. Steps: `store-forms/app-review-access.md`. No agent created them.
2. **Cloudflare dashboard checks** (`legal/cloudflare-checks.md`, checklist at the end):
   - Turnstile pre-clearance setting;
   - whether Web Analytics is on for `shaxda.app`;
   - one Workers Logs entry from each Worker.
3. **Decide the age position:** 13+ is proposed. Use it in Play's target audience, in `/legal` §`carruurta`, and in the age-rating answers.
4. **Decide how to handle user-generated content.** The minimum is a report contact and a display-name filter; the proper fix is in-app report and block. See `store-forms/age-ratings.md`.
5. **Have a lawyer review the `/legal` copy.** It covers the website, not the app, and names no governing law (`legal/legal-copy-gloss.md`).
6. **Send `somali-review/` to a fluent Somali reviewer**, and route their corrections back through the integrator.
7. **Generate the Xcode privacy report** from the release archive, and **inspect the release AAB's merged manifest** for `AD_ID`.

## Engineering blockers found (for the lead)

| #   | Blocker                                                                                                                                                                                                                                                                                                                   | Where it is written up                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | No in-app link to the privacy policy or terms (Apple 5.1.1(i)).                                                                                                                                                                                                                                                           | `listing-check.md` B2                                     |
| 2   | Web account deletion (`/account/delete`) is Google-only, so Apple accounts can't use Play's deletion URL.                                                                                                                                                                                                                 | `store-forms/play-declarations.md`, `listing-check.md` B3 |
| 3   | `/legal` describes the website only: Apple sign-in, app storage, quick match, collection and public statistics are missing.                                                                                                                                                                                               | `legal/legal-copy-gloss.md`                               |
| 4   | The Support URL page shows no contact.                                                                                                                                                                                                                                                                                    | `listing-check.md` B4                                     |
| 5   | `ios.config.usesNonExemptEncryption: false` is missing from `mobile/app.config.ts`.                                                                                                                                                                                                                                       | `store-forms/export-compliance.md`                        |
| 6   | No report or block for usernames and display names (guideline 1.2 risk).                                                                                                                                                                                                                                                  | `store-forms/age-ratings.md`                              |
| 7   | Listing copy covers local play only; the build ships far more.                                                                                                                                                                                                                                                            | `listing-check.md` B5                                     |
| 8   | Smaller items:<br>- no purge of expired `session` and `verification` rows;<br>- no re-deletion step after a D1 Time Travel restore;<br>- lazy pruning of IP timestamps in the room coordinator;<br>- no `eas.json`, so dev-client exclusion from release builds is unconfirmed;<br>- possible `AD_ID` from Play services. | `legal/data-collection-summary.md` §10                    |

## Regenerating the generated files

The Somali sheets and the legal gloss are generated. Rerun them after the i18n or legal copy changes, then run Prettier, because the commit hook reformats Markdown. From the repository root:

```bash
P=docs/mobile/release/paperwork
GIT_SHA=$(git rev-parse --short HEAD)
export GIT_SHA
node_modules/.bin/tsx $P/somali-review/tools/export-strings.ts "$PWD" /tmp/shaxda-strings.json
node $P/somali-review/tools/build-sheets.mjs /tmp/shaxda-strings.json $P/somali-review
node_modules/.bin/tsx $P/legal/tools/legal-md.ts "$PWD" $P/legal/legal-copy-gloss.md
npx prettier --write "$P/**/*.md"
```

- **`export-strings.ts`** reads every leaf of `packages/i18n` and finds which ones `mobile/` uses. It follows import aliases, destructuring and re-exports. It also extracts Somali literals from the mobile sources.
- **`build-sheets.mjs`** assigns screens, applies the literal allowlist, and writes the CSV (UTF-8 with BOM, CRLF, for Excel and Sheets) and the Markdown.
  - **New** means the app shows the string and the website does not use it. **Review** means a `TODO(translation-review)` marker in the code.
  - Reviewer columns in an already-filled CSV are **not** merged. Copy the reviewer's verdicts across by `id` before regenerating, or regenerate only before the review starts.
- **`legal-md.ts`** fails if a Somali paragraph has no English gloss in `gloss.mjs`, or if a gloss is unused. When the legal copy changes, update `gloss.mjs` and `legal-notes.mjs` by hand.
