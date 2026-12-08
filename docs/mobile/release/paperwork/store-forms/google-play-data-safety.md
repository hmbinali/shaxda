# Google Play Console: Data safety

**Where:** Play Console → the app → **Policy and programs → App content → Data safety**.

**Derived from:** `../legal/data-collection-summary.md`, at commit `7cdd0b0`. These answers describe the **current build**. If the planned ad slots land, revisit them; see the README.

**Before you submit:**

1. Build the release AAB and open the merged manifest in Android Studio (APK Analyzer → `AndroidManifest.xml`).
2. Confirm there is no `com.google.android.gms.permission.AD_ID`.
3. Confirm `expo-dev-client` is not in the release build.

## Data collection and security

| Question                                                                                                                             | Answer                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Does your app collect or share any of the required user data types?                                                                  | **Yes**                                                                                                            |
| Is all of the user data collected by your app encrypted in transit?                                                                  | **Yes.** Every request uses HTTPS or WSS through Cloudflare.                                                       |
| Which of the following methods of account creation does your app support?                                                            | **OAuth**: Sign in with Google and Sign in with Apple. No username-and-password accounts.                          |
| Add a link that users can use to request that their account and data is deleted                                                      | `https://shaxda.app/legal#tirtirid`. See the warning in `play-declarations.md`: the web flow is Google-only today. |
| Do you provide a way for users to request that some or all of their data is deleted, without requiring them to delete their account? | **No.** Uninstalling removes on-device data, but there is no partial server-side deletion.                         |

## Data types

**Collected** means the data leaves the device. **Shared** means it goes to a third party that is not acting only as our service provider.

- Cloudflare hosting, D1 and Durable Objects are a service provider, so they are not sharing.
- Turnstile is the one grey area: Cloudflare also uses Turnstile signals to improve its own bot detection. The conservative answer below declares it as shared.

| Play category → type              | Collected | Shared                    | Ephemeral? | Required or optional | Purposes                                                      | What it is                                                                                                         |
| --------------------------------- | --------- | ------------------------- | ---------- | -------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Personal info → **Name**          | ✅        | ❌                        | No         | Optional             | App functionality, Account management                         | Public username and former usernames; guest display name in online rooms. Play defines Name to include nicknames.  |
| Personal info → **Email address** | ✅        | ❌                        | No         | Optional             | Account management                                            | Account email from Google or Apple; never shown and never mailed.                                                  |
| Personal info → **User IDs**      | ✅        | ❌                        | No         | Optional             | App functionality, Account management                         | Internal account id and the Google/Apple user id.                                                                  |
| Photos and videos → **Photos**    | ✅        | ❌                        | No         | Optional             | App functionality                                             | Link to the Google profile photo, kept only if chosen as the avatar. Conservative choice, matching the Apple form. |
| App activity → **Other actions**  | ✅        | ❌                        | No         | Optional             | App functionality                                             | Moves and results of online games; account-vs-account games are saved for history, replays and ratings.            |
| Device or other IDs               | ✅        | ✅ Cloudflare (Turnstile) | No         | Optional             | App functionality, Fraud prevention, security, and compliance | Random guest id; IP address and device signals for the Turnstile check and session security.                       |

**Why "Optional".** Local play, play against the computer and lessons work offline with no account and send nothing. Online play is the user's choice. Accounts are optional.

**Not collected:**

- Location: approximate or precise. The IP address is not used to work out location.
- Financial info, health, messages, photos taken by the user, audio, files, calendar, contacts.
- In-app search history, installed apps, web browsing.
- App info and performance: no crash logs or diagnostics are sent by the app.

## Notes

- **If you don't treat Turnstile as sharing**, untick Shared for Device or other IDs. The defensible reason is that Cloudflare is our processor for the check. The conservative answer is kept above because of Cloudflare's controller role for model improvement (`../legal/cloudflare-checks.md` §1).
- **Server logs.** Cloudflare Workers Logs keeps request metadata, including the IP and URL, for 7 days for operations. This is covered by "Device or other IDs" and "Fraud prevention, security, and compliance". No separate type is needed.
- **Public data.** Usernames, ratings and rated replays are public by design. Play's form does not ask about public display separately; the privacy policy must say so.
- **Families.** If the target audience ever includes children under 13, the Families policy applies and these answers need a second look. See `play-declarations.md`.
