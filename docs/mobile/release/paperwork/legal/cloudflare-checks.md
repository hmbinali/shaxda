# /legal blocker: Cloudflare checks

This file covers the two open Cloudflare items in the `/legal` blocker in [`docs/ops/launch-runbook.md` §7](../../../../ops/launch-runbook.md#7-production-smoke-test):

- the Turnstile pre-clearance and cookie wording;
- the Web Analytics and Workers Logs retention figures.

Each was checked against live Cloudflare documentation on **2026-12-08**. Three related facts the copy depends on are also included: D1 restore points, where data is processed, and Turnstile in the app's WebView.

For each item you get the claim the copy makes now, what Cloudflare documents, a verdict, and suggested English wording for the legal reviewer. The Somali is rewritten afterwards.

| #   | Claim in `/legal`                                                          | Verdict                                                                              |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Turnstile sends IP and browser/device signals; "may set a security cookie" | Accurate, but incomplete. Check the dashboard setting.                               |
| 2   | Web Analytics: no cookies; listed dimensions; "kept at most six months"    | Cookieless claim is accurate. Six months is a viewing window, not a deletion period. |
| 3   | Workers Logs "kept at most one week"                                       | Accurate                                                                             |
| 4   | "Restoring a backup does not bring back a deleted account"                 | Operating promise. Add the 30-day restore-point fact.                                |
| 5   | Providers "may process data in different countries"                        | Supported                                                                            |

## 1. Turnstile (`ilaalinta`, paragraph 2)

**Current gloss:** "When a room is created, the page runs a security check that tells a person from an automated tool. The check sends the IP address and browser and device signals to the security provider, and may set a security cookie in your browser."

**What Cloudflare documents**

- **Data collected.** The Turnstile Privacy Addendum lists signals "such as" the client IP address, TLS fingerprint, User-Agent header, and the sitekey and its origin. Cloudflare says the purpose is not to identify, profile or target individuals.
- **Cloudflare's role.** Cloudflare is the site operator's processor for bot detection. It is also an independent controller when it uses the signals to improve its bot detection.
- **Advertising.** Neither the addendum nor the docs say the data is never used for advertising. Do not claim that on Cloudflare's behalf.
- **Cookies by default.** None. Turnstile returns a single-use token, and Cloudflare's 2022 launch post says Turnstile does not use cookies to store information.
- **`cf_clearance` (pre-clearance).** This cookie is set only if pre-clearance is turned on in the widget settings. It is off by default (`no_clearance`). The levels are `interactive`, `managed` and `jschallenge`. When set, the cookie is strictly necessary and lasts for the zone's Challenge Passage setting.
- **Mobile apps.** Cloudflare's supported mobile path is a WebView, which needs JavaScript, DOM storage and access to `challenges.cloudflare.com`. Cloudflare says Turnstile relies on cookies and local storage there to keep state.
  - Our app loads the widget in a `react-native-webview` with `incognito` on, shared cookies off, and navigation limited to `shaxda.app` and `challenges.cloudflare.com` (`mobile/src/features/online/Turnstile.tsx`).
- **Our server's call.** The Worker sends the token and the client IP to Cloudflare siteverify (`worker/src/turnstile.ts`).

**Verdict.** Accurate, but incomplete. "May set a security cookie" holds only if pre-clearance is on, and the copy does not mention the app.

**Founder check.** In the Cloudflare dashboard, open Turnstile, select the production widget, and look at its settings.

- If pre-clearance is **off**, which is the default, use the wording below and add the last sentence.
- If it is **on**, note the level and keep "or a security cookie".

**Suggested English.** "When a room is created, the website or app runs Cloudflare Turnstile, a security check that tells a person from an automated tool. The check sends your IP address and technical browser or device signals, such as the browser's user agent, to Cloudflare. It may keep a small amount of data in the browser or in the app's check window, such as local storage or a security cookie, only to run the check. Cloudflare says it uses this data to detect bots and to improve its bot detection, and not to identify, profile or target individuals. _[If pre-clearance is off:]_ We do not turn on Cloudflare's clearance cookie."

**Sources**

- [Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/)
- [Cloudflare Turnstile docs](https://developers.cloudflare.com/turnstile/)
- [Clearance (pre-clearance)](https://developers.cloudflare.com/cloudflare-challenges/concepts/clearance/) (redirected from [Turnstile pre-clearance support](https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support/))
- [Turnstile mobile implementation](https://developers.cloudflare.com/turnstile/get-started/mobile-implementation/)
- [Cloudflare Cookies](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/)
- [Announcing Turnstile (2022)](https://blog.cloudflare.com/turnstile-private-captcha-alternative/)

## 2. Web Analytics (`cabbiraadda`, paragraphs 6–7; `xogta`, bullet 6)

**Current gloss:** a visit-measurement service "that uses no cookies or device storage", receiving page path, referrer, country, browser, operating system and device type; "This data is kept for at most six months."

**What Cloudflare documents**

- **No client-side state.** Web Analytics uses no cookies or localStorage, and does not fingerprint visitors by IP address.
- **Personal data.** Cloudflare says it does not collect or use visitors' personal data.
- **Query strings.** These are not logged.
- **Dimensions.** Country, host, path, referrer, device type, browser, operating system, site and navigation type, and a bot filter.
- **Performance data.** The beacon also sends page-load timings and Core Web Vitals.
- **Retention.** The FAQ says data for the previous six months can be accessed. Full-detail beacon data is kept 7 days, then sampled down to about 10% for long-term reports. Cloudflare publishes no deletion date.

**Verdict.** The cookieless and no-fingerprinting claims are accurate. The dimension list is accurate but leaves out host, performance timings and navigation type. "Kept at most six months" goes beyond the docs: six months is the reporting window.

**Founder check.** Is Web Analytics turned on for `shaxda.app`? Look at Analytics & Logs → Web Analytics, including automatic setup on the zone.

- If it is **off**, remove both paragraphs and bullet 6.
- Either way, the app sends nothing to Web Analytics.

**Suggested English.** "The website uses Cloudflare Web Analytics, which uses no cookies or device storage. It receives the page address (without query strings), the referring site, country, browser, operating system, device type and page-load performance, and shows them only in aggregate reports. Cloudflare keeps full-detail data for 7 days and then a sample. Reports cover at most the last six months. The app does not use it."

**Sources**

- [Cloudflare Web Analytics product page](https://www.cloudflare.com/web-analytics/)
- [About Web Analytics](https://developers.cloudflare.com/web-analytics/about/)
- [Web Analytics FAQs](https://developers.cloudflare.com/web-analytics/faq/)
- [Dimensions](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/)
- [Data and metrics](https://developers.cloudflare.com/web-analytics/data-metrics/)

## 3. Workers Logs (`adeegyada`, paragraph 2)

**Current gloss:** operational logs "kept for at most one week."

**What Cloudflare documents**

- **Retention.** The Workers Logs limit is 7 days. From 1 December 2026, the shared Observability pricing gives seven days' retention on both Free and Paid. Longer options (30, 90 and 365 days) are described as planned.
- **What turns logging on.** Both Workers set `observability.enabled = true` (`web/wrangler.jsonc`, `worker/wrangler.production.toml`). With no `head_sampling_rate` set, every invocation is logged with request, response and related metadata.
- **Traces.** These are **not** turned on by `observability.enabled`. They would need `observability.traces.enabled`, and would also be kept 7 days.
- **Other log stores.**
  - Real-time logs (`wrangler tail`) store nothing.
  - Workers Trace Events Logpush is not configured.
  - Log Explorer, with 30-day retention, is not turned on.
- **Our own logging.** Code logs room codes, match ids, pair ids and error class names. No `console.*` call logs IPs, emails, user ids or display names (`data-collection-summary.md` §6).

**Verdict.** Accurate.

**Keep accurate.** Revisit this sentence if longer retention, Logpush or Log Explorer is ever turned on.

**Founder check.** Open one production Workers Logs entry and note which request fields are stored. The URL, `cf-connecting-ip` and headers are the likely ones. If the reviewer wants specifics, the copy can name them. Request URLs can include usernames (`/api/v1/players/<username>`) and room codes.

**Sources**

- [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
- [Observability pricing](https://developers.cloudflare.com/observability/pricing/)
- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Traces](https://developers.cloudflare.com/workers/observability/traces/)
- [Real-time logs](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

## 4. Restore points (`akoonka`, note 2)

**Current gloss:** "Restoring a database backup does not bring back a deleted account."

**What Cloudflare documents**

- **D1.** Time Travel is always on and cannot be turned off. Any minute in the last **30 days** on Workers Paid (7 days on Free) can be restored, overwriting the database in place.
- **Durable Objects.** SQLite-backed Durable Objects, used for rooms, the room coordinator and the quick-match queue, also have 30-day point-in-time recovery.

**Verdict.** The sentence is an operating promise, not a Cloudflare fact. Deleted rows remain recoverable in restore points for up to 30 days. If a restore is ever run, the runbook must re-apply finished deletions. A note for the integrator follows.

**Suggested English.** "Our database provider keeps automatic restore points for 30 days, so deleted data can remain in them for up to 30 days before it is gone for good. If we ever restore a backup, we delete again any accounts that had already been deleted."

**Engineering note.** No runbook step re-runs the deletion scrub after a Time Travel restore. `docs/ops/` should say how before this promise is published.

**Sources**

- [D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [SQLite-backed Durable Object storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

## 5. Where data is processed (`adeegyada`, bullet 1)

**Current gloss:** "These providers may process data in different countries under their agreements and the applicable laws."

**What Cloudflare documents**

- **Privacy Policy (effective 4 November 2025).** Data is primarily stored in the United States and the EEA, and may be accessed from around the world. For customer content, Cloudflare is a processor.
- **Data Processing Addendum (v6.4).** Processing may happen outside the EEA, Switzerland and the UK. The safeguards are the EU Standard Contractual Clauses, the UK Addendum, the Data Privacy Framework and Global CBPR.

**Verdict.** Supported.

**Suggested English, if the reviewer wants it firmer.** "Our providers, including Cloudflare, may process data in countries other than yours, including the United States, under safeguards such as the EU Standard Contractual Clauses and the EU–US Data Privacy Framework."

**Sources**

- [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/)
- [Cloudflare Data Processing Addendum](https://www.cloudflare.com/cloudflare-customer-dpa/)

## Founder dashboard checklist

- [ ] Turnstile → production widget → pre-clearance: off or on (note the level).
- [ ] Web Analytics on `shaxda.app`: on or off.
- [ ] One Workers Logs entry from each Worker: which request fields are stored.
- [ ] Observability retention is still 7 days, with no Logpush job and no Log Explorer.
