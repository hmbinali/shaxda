# App Review access notes

**Where:**

- **Apple:** App Store Connect → the version → **App Review Information**: the **Sign-in required** box, **User name** and **Password**, and **Notes**.
- **Google:** Play Console → **App content → App access**: "All or some functionality is restricted", then add instructions.

**Derived from:** the build at commit `7cdd0b0`.

## Founder action: create the review account

Nobody has created a review account. This paperwork does not create one, and no agent should.

The founder must create the accounts and enter them in the consoles. Keep the credentials out of the repo.

1. **Make a new, dedicated Google account** for review, not a personal one, for example `shaxda.review@…`.
   - Turn **off** 2-Step Verification.
   - Add a recovery phone the founder controls, so Google's "verify it's you" challenge on a new device can be answered if a reviewer reports it.
   - Sign in to it once on a phone and once on a computer, so it is not brand new when the reviewer uses it.
2. **Sign in to the Shaxda app with it once** and choose a username such as `dibu_eegis` (_Dooro magac_ → _Xaqiiji akoonka_). The reviewer then lands on a complete account.
3. **Optional: a second review account** set up the same way. Rated play (_Tartan_) and quick match need two complete accounts at the same time. If a second one exists, put both in the notes.
4. **Never request deletion on these accounts.** The reviewer is told not to request deletion either; see the notes. A deleted demo account would break the next review.
5. **Before each submission, check that the accounts still sign in**, with no Google security hold.

Apple also accepts that reviewers use **Sign in with Apple** with their own Apple ID. The notes say so, in case the Google account is challenged.

## Paste into Apple "Notes" (and Play "App access" instructions)

> Shaxda is a free traditional Somali board game. The interface is in Somali only. A short map of the labels you will see:
>
> - **Ciyaar** = Play (first tab) · **Darajo** = Rankings (second tab) · **Adiga** = Me (third tab)
> - **La ciyaar saaxiib** = Play a friend online · **Ciyaar qalabkan** = Play on this device (two players) · **Kombiyuutarka** = Play the computer (Fudud = Easy, Adag = Hard) · **Baro xeerarka** = Learn the rules (lessons)
> - **Kulan degdeg ah** = Quick match (rated, needs an account) · **Samee qol** = Create room · **Koodhka qolka** = Room code · **Ku biir** = Join · **Magacaaga** = Your name
> - **Gal** = Sign in · **Ku sii wad Google / Apple** = Continue with Google / Apple · **Dooro magac** = Choose a username · **Akoonkaaga** = Your account · **Tirtir akoonkayga** = Delete my account
>
> **No sign-in is needed for most of the app.** From the Ciyaar tab, play on this device, play the computer, or open the lessons. All of these work offline.
>
> **Online play as a guest (needs a second device or simulator):** on device 1, tap _La ciyaar saaxiib_, type a name in _Magacaaga_, and tap _Samee qol_. A short Cloudflare security check runs, and the room code and link appear. On device 2, open the link, or tap _La ciyaar saaxiib_, enter the code in _Koodhka qolka_ and tap _Ku biir_. The game starts when both players are in.
>
> **Account features:** tap the Adiga tab, then _Gal_. Use _Ku sii wad Google_ with the demo account below, or _Ku sii wad Apple_ with your own Apple ID. If you use your own Apple ID, the app asks you to choose a username first (3–20 letters a–z, digits or _).
> Signed in, you can see:
>
> - your games: Adiga → _Ciyaarahayga_;
> - your public profile;
> - the boards-and-stones collection;
> - the Darajo leaderboards.
>
> Rated play (_Tartan_) and _Kulan degdeg ah_ (quick match) need two signed-in accounts playing at the same time.
> _[If a second demo account exists, add:]_ A second demo account is provided for this.
>
> **Account deletion** is at Adiga → _Akoonkaaga_ → _Tirtir akoonkayga_. Please don't send a deletion request for the demo account. If you do, it is deleted after 7 days, unless you sign in again before then to cancel.
>
> The app has no in-app purchases, no ads and no chat.

**User name / Password fields:** the founder fills these with the Google review account. Do not write them into this repo.

## Play-specific

- In **App access**, add one instruction set named "Account features". Paste the notes above and the demo credentials in Play's fields.
- Play's pre-launch report robots cannot sign in with Google. That is expected; the guest paths cover most screens.

## Not yet verified on a release build

- Whether the Turnstile check shows a visible challenge to reviewers in the US. It usually passes silently.
- Whether a new Google review account gets a verification challenge on an Apple review device. Ask the founder to sign in once on a clean simulator to see.

## If ads ship

- **Say where ads appear** in the Notes, for example "a banner on the result screen". Then the reviewer does not treat them as a bug.
- **Name the consent flow:** the EEA/UK consent message and, on iOS, the App Tracking Transparency prompt.
- **Explain how to report an ad** (guideline 2.5.18).
- Make sure no ad blocks the guest paths described above.
