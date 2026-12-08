# Sign in with Apple on the website — founder steps

Status: built on 2026-12-08, tested locally with mocks only. Nothing here has
been tried against Apple yet.

## Why

Google Play's account-deletion URL is
`https://shaxda.app/login?returnTo=/account/delete`. Until now that page only
offered Google, so someone who made their account with Apple (on iPhone, or on
Android through the website) could not reach the deletion page from the web.

The website now offers **Ku sii wad Apple** next to Google on `/login`, and the
deletion page offers Apple for reauthentication when the account has an Apple
sign-in. Both use the existing Services ID `app.shaxda.play.signin` and the
existing `APPLE_CLIENT_SECRET`. The Apple button only appears when that secret
is set.

It is the same Better Auth Apple flow that Android already uses, with the same
callback: `https://shaxda.app/api/auth/callback/apple`. Apple sends the user
back to the same Shaxda account whichever client they signed in with, because
the Services ID is grouped under the App ID `app.shaxda.play`.

## Apple Developer console

### Production: nothing new

The Services ID set up in [`sign-in-setup.md`](../sign-in-setup.md) §3 already
has what the website needs. Check that it still shows:

1. **Certificates, Identifiers & Profiles → Identifiers**, filter by
   **Services IDs**, open `app.shaxda.play.signin`.
2. **Sign In with Apple** is ticked. Click **Configure** and check:
   - Primary App ID: `app.shaxda.play`.
   - Domains and subdomains: `shaxda.app`.
   - Return URLs: `https://shaxda.app/api/auth/callback/apple`.
3. If anything differs, fix it, then click **Done**, **Continue** and **Save**.

### Preview: optional

Only do this if you want to try web (or Android) Apple sign-in on preview
before production. In the same **Configure** dialog:

- Add the domain `shaxda-web-preview.shaxda.workers.dev`.
- Add the return URL
  `https://shaxda-web-preview.shaxda.workers.dev/api/auth/callback/apple`.

Click **Done**, **Continue**, **Save**. Preview also needs its own
`APPLE_CLIENT_SECRET` (runbook §4.3). You can remove these preview entries
after testing; production does not use them.

### Not needed

- No domain verification file. Apple no longer asks for one for Sign in with
  Apple.
- No email relay setup. Shaxda never emails users, so the private relay
  ("Sign in with Apple for Email Communication") can stay empty.
- `localhost` cannot be registered. Local work uses mocks.

## After deploying

On production, from a desktop browser that is signed out:

- [ ] `https://shaxda.app/login?returnTo=/account/delete` shows Google and
      Apple.
- [ ] Apple sign-in with an Apple ID that already has a Shaxda account (made
      on iPhone) lands on `/account/delete` for that same account.
- [ ] On `/account/delete`, a stale session offers **Mar kale Apple ku gal**,
      and after it the request form appears.
- [ ] The Apple line that says how to stop using Apple ID with Shaxda appears
      for that account and not for a Google-only account.

## Related

- Token revocation at deletion: [`apple-revocation.md`](apple-revocation.md)
  and [`auth-flow.md` §2.2–2.3](../auth-flow.md#22-apple-token-grant-ios).
- Secrets and renewal: [`mobile-release-runbook.md`](../../ops/mobile-release-runbook.md)
  §1.4, §4.3 and §7.1.
