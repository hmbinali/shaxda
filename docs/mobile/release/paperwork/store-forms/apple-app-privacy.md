# App Store Connect: App Privacy

**Where:** App Store Connect → the app → **App Privacy** (Trust & Safety). Also fill the **Privacy Policy URL** field there.

**Derived from:** `../legal/data-collection-summary.md`, at commit `7cdd0b0`. These answers describe the **current build**.

**Before you publish these answers:**

1. Re-check them if the planned ad slots land; see the README. Ads change almost every answer below, and they add App Tracking Transparency if the ad SDK tracks.
2. Archive the release build in Xcode and run **Generate Privacy Report** (Organizer → the archive → right-click). The Google Sign-In SDK and the Expo modules ship their own privacy manifests. The report shows the data types they declare, and they must be covered by the answers here.

## Privacy Policy URL

`https://shaxda.app/legal`

The page currently describes the website, not the app. The legal pack lists what must change before submission (`../legal/legal-copy-gloss.md`, "The main gap").

## Data collection

**Do you or your third-party partners collect data from this app?** **Yes.**

Apple counts data as "collected" when it leaves the device and is kept longer than needed to serve the request in real time.

### Data types to select

| Apple category → type                                                                                         | Select | What it is in Shaxda                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contact Info → **Email Address**                                                                              | ✅     | Account email from Google or Apple. It may be an Apple private-relay address.                                                                                 |
| Contact Info → Name                                                                                           | ❌     | Google's name is replaced at once with a placeholder; iOS Apple sign-in doesn't ask for it. The username is a screen name: see User ID.                       |
| User Content → **Photos or Videos**                                                                           | ✅     | Link to the Google profile photo, stored only if the player picks it as the avatar. This is the conservative choice; "Other User Content" is also defensible. |
| User Content → **Gameplay Content**                                                                           | ✅     | Moves and results of account-vs-account games: history, replays, ratings. Guest display names in rooms.                                                       |
| User Content → Other User Content                                                                             | ❌     | Nothing else. The username is covered by User ID.                                                                                                             |
| Identifiers → **User ID**                                                                                     | ✅     | Account id, public username and former usernames, Google/Apple user id, guest display name.                                                                   |
| Identifiers → **Device ID**                                                                                   | ✅     | Random guest id kept on the device; reconnects a room seat. Not the advertising identifier.                                                                   |
| Usage Data → Product Interaction                                                                              | ❌     | The app sends no analytics. The website's activity heartbeat is web-only.                                                                                     |
| Usage Data → Advertising Data                                                                                 | ❌     | No ads in this build.                                                                                                                                         |
| Diagnostics → Crash Data / Performance Data / Other                                                           | ❌     | No crash reporter or diagnostics SDK. Server request logs: see the note below.                                                                                |
| **Other Data Types → Other Data**                                                                             | ✅     | IP address and browser or device signals that Cloudflare Turnstile collects when a room is created.                                                           |
| Location, Health, Financial, Contacts, Browsing/Search History, Purchases, Sensitive Info, Surroundings, Body | ❌     | None. The IP address is not used to work out location.                                                                                                        |

### Answers for each selected type

For every type, Apple asks the same three questions. Under **Purposes**, choose **App Functionality** only. Do not tick Analytics, Product Personalization, Developer's Advertising or Marketing, Third-Party Advertising, or Other Purposes. Apple's definition of App Functionality includes authentication, fraud prevention and security.

| Type             | Linked to the user's identity?                                                                                                                                                      | Used for tracking? |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Email Address    | **Yes**                                                                                                                                                                             | **No**             |
| Photos or Videos | **Yes**                                                                                                                                                                             | **No**             |
| Gameplay Content | **Yes.** Account games are saved under the account; rated games are public.                                                                                                         | **No**             |
| User ID          | **Yes**                                                                                                                                                                             | **No**             |
| Device ID        | **Yes.** In a room it sits next to the account seat for up to an hour, and the conservative answer is Yes.                                                                          | **No**             |
| Other Data       | **No.** Cloudflare receives it for the bot check; we don't keep it with the account. Session rows also store the IP and user agent, but that is not this declaration. See the note. | **No**             |

## Tracking

**Do you or your third-party partners use data for tracking?** **No.**

- There is no advertising SDK, no data broker, and no IDFA.
- The app does not show the App Tracking Transparency prompt.
- Nothing is linked with other companies' data for ads.

## Notes for whoever submits

- **Session rows.** Each signed-in session stores the IP address and user agent with the token, for security, for the session's life. Apple has no "IP address" type. The data isn't used for location, analytics or tracking. The usual reading is that this is covered by App Functionality and needs no separate type. If the reviewer prefers, add it under **Other Data**, set to **Linked**.
- **Server request logs.** Cloudflare Workers Logs keeps each request for 7 days, for operations. These are not diagnostics the app sends, and they are commonly not declared. If you want to be maximally conservative, add **Diagnostics → Other Diagnostic Data**, set to App Functionality, Not linked, Not tracking.
- **Guests.** A player who never signs in still sends the guest id, a display name in online rooms, and Turnstile signals. A player who only plays offline sends nothing.
- **Optional disclosure.** Apple's exemption for rarely collected, optional data does not fit here: online play and accounts are core features. Declare everything above.

## If ads ship (working assumption: Google AdMob)

> ⚠ **Not for the current build.** The founder decided on 2026-12-08 to add ad slots, but neither the network nor the placement is chosen. This section assumes **Google AdMob via the Google Mobile Ads SDK** (`react-native-google-mobile-ads`). Redo it for any other network, and re-check it on every SDK upgrade. Facts are from Google's and Apple's pages, read on 2026-12-08; see the sources.

### Data types to add

Google's iOS disclosure page lists these for the Mobile Ads SDK (13.12.0):

| Apple category → type                              | Purpose to add                                        | Linked? | Tracking?                             |
| -------------------------------------------------- | ----------------------------------------------------- | ------- | ------------------------------------- |
| Identifiers → **Device ID** (IDFA)                 | **Third-Party Advertising**, Analytics                | No¹     | **Yes**, if ATT is shown and allowed² |
| Usage Data → **Advertising Data**                  | Third-Party Advertising, Analytics                    | No¹     | Yes²                                  |
| Usage Data → **Product Interaction**               | Third-Party Advertising, Analytics                    | No¹     | Yes²                                  |
| Location → **Coarse Location** (from IP)           | Third-Party Advertising, Analytics                    | No¹     | Yes²                                  |
| Diagnostics → **Crash Data**, **Performance Data** | Third-Party Advertising, Analytics, App Functionality | No¹     | No                                    |

The existing Device ID row (the guest id) stays as it is; add the new purposes to the same type.

1. **Linked.** Google's page does not say whether the data is linked. Shaxda does not pass its account id to the ad SDK, so "Not linked" is defensible on Shaxda's side. Google can still combine the data with its own. Review this with the final integration.
2. **Tracking.** Google's page does not answer this either. Apple defines tracking as linking your app's data with other companies' data for targeted ads or ad measurement. Personalised AdMob ads meet that definition. Answer **Yes** if the app requests ATT and serves personalised ads. Only if the app never requests ATT and serves only non-personalised ads can **No** be argued; get that reading confirmed.

Before you answer, check the SDK's bundled `PrivacyInfo.xcprivacy` and the Xcode privacy report, including any `NSPrivacyTrackingDomains`.

### App Tracking Transparency

- **Needed for personalised ads using the IDFA.** Without permission the IDFA is all zeros. Google treats ATT as optional: ads still serve, without the IDFA.
- **If used:** add `NSUserTrackingUsageDescription`. The text must be in Somali and reviewed. Show the prompt after the consent message: UMP can show the ATT alert itself.
- **Rules:** do not gate features on the ATT answer, and do not reward users for allowing it (guideline 5.1.2(i)).
- **SKAdNetwork:** add `SKAdNetworkItems` to `Info.plist`: Google's `cstr6suwn9.skadnetwork` plus the buyer ids Google lists.

### Other Apple requirements that come with ads

- **Guideline 2.5.18:**
  - ads go in the main app only;
  - they must suit the age rating;
  - users must be able to see the information used to target an ad without leaving the app;
  - no targeting on sensitive data;
  - interstitials need a visible close button;
  - **users must be able to report inappropriate or age-inappropriate ads.** That reporting path needs design and engineering work.
- **Guideline 3.2.2:** the app must not be designed mainly to show ads.
- **Privacy policy:** it must name the ad partner. See `../legal/legal-copy-gloss.md`, main gap 9.

**Sources:**

- [Google Mobile Ads SDK: iOS data disclosure](https://developers.google.com/admob/ios/privacy/data-disclosure)
- [AdMob iOS privacy strategies](https://developers.google.com/admob/ios/privacy/strategies)
- [AdMob iOS IDFA](https://developers.google.com/admob/ios/privacy/idfa)
- [Apple: User privacy and data use](https://developer.apple.com/app-store/user-privacy-and-data-use/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
