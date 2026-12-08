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
