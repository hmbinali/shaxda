# Google Play Console: App content declarations

**Where:** Play Console → the app → **Policy and programs → App content**. Each heading below is one card on that page. Data safety and content rating have their own files: `google-play-data-safety.md` and `age-ratings.md`.

**Derived from:** the build at commit `7cdd0b0`.

## Privacy policy

`https://shaxda.app/legal`

It must describe the **app** before release; see `../legal/legal-copy-gloss.md`.

## Ads

**Does your app contain ads?** **No.**

- `mobile/package.json` has no ad SDK.
- No screen shows third-party ads or house ads for other apps.

If the planned ad slots land before release, this becomes **Yes**, and Data safety, the Apple privacy answers and the age rating must all be redone.

## Advertising ID

**Does your app use an advertising ID?** **No.**

- No code reads the advertising id.
- **Verify before release:** open the release AAB's merged manifest and confirm that `com.google.android.gms.permission.AD_ID` is absent. Play services libraries pulled in by Google Sign-In can merge it.
- If it is present, add it to `android.blockedPermissions` in `mobile/app.config.ts`.

## App access

**All or some functionality is restricted:** choose **"All or some functionality in my app is restricted"**.

Paste the instructions from `app-review-access.md`. The Play section there is the same text as Apple's, with Android specifics.

## Target audience and content

| Question                    | Recommended answer                                |
| --------------------------- | ------------------------------------------------- |
| Target age groups           | **13–15, 16–17, 18 and over**                     |
| Appeal to children          | Answer honestly from the final store listing.     |
| Store presence for children | Not in Teacher Approved or Designed for Families. |

**Why 13+:**

- Accounts expose a public username, profile, ratings and replays.
- Players meet strangers in quick match.
- Choosing any under-13 group brings the Families policy. That means only Families-certified SDKs, and stricter rules for Google Sign-In and public profiles, which the current build does not meet.

**Who decides.** The founder decides, and `/legal` §`carruurta` must state the same position. Today it sets no minimum age.

**Appeal to children.** The game is a traditional board game with plain visuals. The listing drafts are aimed at all ages and families. The website also has a parent-directed article on teaching children Shaxda (`/shaxda-carruurta`).

If Play judges that the listing appeals to children, it will ask for more. Keep listing art and copy from targeting young children.

## News apps

**Is your app a news app?** **No.**

## COVID-19 contact tracing and status apps

**No.**

## Data safety

See `google-play-data-safety.md`.

## Government apps

**No.**

## Financial features

**My app doesn't provide any financial features.**

## Health

**My app does not have any health features.**

## Account deletion

Play requires two things for apps that let users create accounts:

- an in-app path to delete the account;
- a web link that works without the app.

| Field                                       | Answer                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In-app deletion                             | **Yes.** Adiga tab → _Akoonkaaga_ (Your account) → _Tirtir akoonkayga_ (Delete my account) → sign in again with Google or Apple if asked → type your username → tick the confirmation → _Codso tirtiridda_ (Request deletion). The account is deleted after a 7-day grace period. |
| Delete account URL                          | `https://shaxda.app/legal#tirtirid`                                                                                                                                                                                                                                               |
| What is deleted and kept (for the URL page) | **Deleted:** email, Google or Apple link, sessions, avatar, board and stone choices; the username is released after 30 days. **Kept:** saved matches, rating events and audit records, under an internal id, with the name shown as "Deleted member".                             |

**Blocker: the web URL does not work for Apple accounts.**

- The page's button leads to `/account/delete`, which signs in with **Google only**. An account created with Sign in with Apple cannot follow the web steps.
- Before release, either add Apple sign-in to the web deletion flow, or add an email route to the `#tirtirid` block ("write to hi@shaxda.app from your account email").
- Play's policy accepts a request form or email, provided the page explains it.

**Also missing from the `#tirtirid` block:**

- what is deleted (it lists only what is kept);
- the app name;
- the in-app path.

See the outro of `../legal/legal-copy-gloss.md`.

## Other Play items

- **Families policy:** not applicable at a 13+ target.
- **Photo and video permissions, all-files access, exact alarms, foreground services, location, SMS or call log:** none requested.
  - Libraries merge `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` only up to SDK 32. Play raises no declaration for these.
  - If you want them gone, add them to `blockedPermissions`. Sharing uses the cache directory and needs neither.
- **Export compliance:** Play has no export form; see `export-compliance.md`.

## If ads ship (working assumption: Google AdMob)

> ⚠ **Not for the current build.** This section assumes **Google AdMob via the Google Mobile Ads SDK**. The network and placement are not decided.

| Declaration                        | Change                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ads: "Contains ads"**            | **Yes.** This covers SDK, banner, interstitial, native and house ads. Play then shows a "Contains ads" label on the listing, and may add the label itself if it finds ads that were not declared.                                                                                                                            |
| **Advertising ID**                 | **Yes**, used for Advertising or marketing and Analytics. From SDK 20.4.0 the Mobile Ads SDK merges `com.google.android.gms.permission.AD_ID` into the manifest. Apps targeting Android 13+ need it to read the ID. Do **not** add AD_ID to `blockedPermissions` (`../legal/data-collection-summary.md` §10 item 2 changes). |
| **Data safety**                    | See the "If ads ship" section in `google-play-data-safety.md`.                                                                                                                                                                                                                                                               |
| **Target audience**                | Keep **13+**. Adding any under-13 group brings the Families policy: only Families self-certified ad SDKs (AdMob `play-services-ads` 19.0.0+ is certified), a neutral age screen for mixed audiences, and for children or users of unknown age, child-appropriate ads with no interest-based ads, no remarketing and no AAID. |
| **Ad content**                     | Ads must suit the app's content rating. Set AdMob's maximum ad content rating to **G** or **PG** to match an Everyone / PEGI 3 game (`maxAdContentRating`).                                                                                                                                                                  |
| **Consent (EEA, UK, Switzerland)** | Personalised ads need a Google-certified CMP using IAB TCF: from 16 January 2024 in the EEA and UK, and from 31 July 2024 in Switzerland. Google's UMP qualifies (`AdsConsent` in react-native-google-mobile-ads). Without one, only non-personalised or limited ads serve. Gather consent before calling `initialize()`.    |
| **US state privacy**               | AdMob offers a "US state regulations" message through IAB GPP. Confirm the current state list on Google's page.                                                                                                                                                                                                              |
| **Age-restricted users**           | AdMob's child-directed (TFCD) and under-age-of-consent (TFUA) tags are deprecated in favour of `setAgeRestrictedTreatment()`. At a 13+ audience this is needed only if an age signal is ever collected.                                                                                                                      |
| **Ads policy**                     | No interstitial before the splash screen or at the start of a level. Every interstitial must be closable within 15 seconds. Ads must not interfere with play.                                                                                                                                                                |
| **app-ads.txt**                    | Publish `https://shaxda.app/app-ads.txt` with the AdMob publisher line. Set `https://shaxda.app` as the developer website on both stores (Play: contact website; Apple: Marketing URL). Verification takes up to 24 hours.                                                                                                   |

**Sources:**

- [Play: Ads declaration](https://support.google.com/googleplay/android-developer/answer/9859455)
- [Play: Advertising ID](https://support.google.com/googleplay/android-developer/answer/6048248)
- [Play: Families policy](https://support.google.com/googleplay/android-developer/answer/9893335) and [Families self-certified ads SDKs](https://support.google.com/googleplay/android-developer/answer/9859768)
- [Play: Ads policy](https://support.google.com/googleplay/android-developer/answer/9857753)
- [AdMob Android quick start](https://developers.google.com/admob/android/quick-start)
- [AdMob targeting (age and content rating)](https://developers.google.com/admob/android/targeting)
- [AdMob: certified CMP requirement](https://support.google.com/admob/answer/13554116), [EU consent messages](https://support.google.com/admob/answer/10860309) and [US state messages](https://support.google.com/admob/answer/10862202)
- [AdMob: app-ads.txt](https://support.google.com/admob/answer/9363762)
- [react-native-google-mobile-ads: European user consent](https://docs.page/invertase/react-native-google-mobile-ads/european-user-consent)
