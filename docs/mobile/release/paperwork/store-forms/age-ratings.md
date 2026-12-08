# Age ratings: Apple questionnaire and IARC (Google Play)

**Where:**

- **Apple:** App Store Connect → the app → **App Information → Age Rating → Edit**.
- **Google:** Play Console → **Policy and programs → App content → Content rating**. This is the IARC questionnaire, which also issues the PEGI, ESRB, USK, ClassInd and ACB ratings.

**Derived from:** the build at commit `7cdd0b0`.

**What the build is.** An abstract, traditional Somali board game. Players place and move stones on a drawn board, and "jare" captures remove an opponent's stone.

**What it does not have:**

- no characters, blood, weapons or combat;
- no gambling or chance;
- no purchases or ads;
- no chat or messaging.

**What players can see of each other:**

- the opponent's **username** (accounts) or **display name** of up to 40 characters (guests);
- avatars: an initial letter or the player's Google photo;
- public profiles, leaderboards and rated replays.

## Apple age-rating questionnaire

Apple's questionnaire was revised in 2025, adding the 13+, 16+ and 18+ tiers and the capability questions. Labels in the console may be worded slightly differently from the list below; the meaning is the same.

| Section                 | Question                                                                        | Answer                                                                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In-app controls         | Parental controls                                                               | **No**                                                                                                                                                                          |
|                         | Age assurance                                                                   | **No**                                                                                                                                                                          |
| Capabilities            | Unrestricted web access                                                         | **No.** The only web view is the Turnstile check, limited to `shaxda.app` and `challenges.cloudflare.com`. Android Apple sign-in opens the system browser on Apple's page only. |
|                         | User-generated content                                                          | **Yes.** Usernames and guest display names are typed by players and shown to other players, including strangers in quick match. See the risk below.                             |
|                         | Messaging and chat                                                              | **No**                                                                                                                                                                          |
|                         | Advertising                                                                     | **No** in this build. Change it if ads land.                                                                                                                                    |
| Mature themes           | Profanity or crude humour                                                       | **None**                                                                                                                                                                        |
|                         | Horror or fear themes                                                           | **None**                                                                                                                                                                        |
|                         | Alcohol, tobacco or drug use or references                                      | **None**                                                                                                                                                                        |
| Medical or wellness     | Medical or treatment information                                                | **None**                                                                                                                                                                        |
|                         | Health or wellness topics                                                       | **None**                                                                                                                                                                        |
| Sexuality or nudity     | Mature or suggestive themes / sexual content or nudity / graphic sexual content | **None**                                                                                                                                                                        |
| Violence                | Cartoon or fantasy violence                                                     | **None.** Capturing a stone in an abstract board game is not violence.                                                                                                          |
|                         | Realistic violence / prolonged graphic or sadistic violence                     | **None**                                                                                                                                                                        |
|                         | Guns or other weapons                                                           | **None**                                                                                                                                                                        |
| Chance-based activities | Simulated gambling                                                              | **None**                                                                                                                                                                        |
|                         | Gambling (real money)                                                           | **No**                                                                                                                                                                          |
|                         | Contests                                                                        | **No.** Ratings and leaderboards carry no prizes.                                                                                                                               |
|                         | Loot boxes                                                                      | **No.** Boards and stones are unlocked by rated play and points, never by chance or payment.                                                                                    |
| Kids                    | Made for Kids (Kids category)                                                   | **No**                                                                                                                                                                          |

**Expected result.** Apple computes the rating. Every content answer is None, so the only answer that can raise it is the user-generated-content capability. Check the rating Apple shows before saving.

**Risk: user-generated content without moderation tools.** App Review guideline 1.2 expects apps with user-generated content to offer:

- a way to filter objectionable content;
- a way to report offensive content;
- a way to block abusive users;
- published contact information.

Today the app has none of the first three in the app. Usernames are limited to `a–z 0–9 _`, 3–20 characters, with a reserved-names list. Guest display names allow any text up to 40 characters and are seen only by the opponent in that room.

The founder must choose before submission:

- **(a) Minimum:** add a "report a username" contact (hi@shaxda.app) on profiles and in `/legal`, and filter display names against a profanity list.
- **(b) Proper:** add report and block in the app.

Answering "No" to user-generated content would be inaccurate.

## IARC questionnaire (Google Play)

| Question                                                                            | Answer                                                                                                    |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Category                                                                            | **Game**. Not a casino, social, communication or reference app.                                           |
| Violence: any depiction of violence, including cartoon or fantasy?                  | **No**                                                                                                    |
| Fear or horror elements?                                                            | **No**                                                                                                    |
| Sexuality, nudity or suggestive content?                                            | **No**                                                                                                    |
| Gambling: real or simulated, or rewards from chance?                                | **No**                                                                                                    |
| Language: profanity or crude humour in the app's own content?                       | **No**                                                                                                    |
| Controlled substances: drugs, alcohol or tobacco?                                   | **No**                                                                                                    |
| Crude humour?                                                                       | **No**                                                                                                    |
| Does the app natively let users interact or exchange content (text, voice, images)? | **Yes.** Players see each other's usernames and display names and play together online. There is no chat. |
| Does the app share the user's current physical location with other users?           | **No**                                                                                                    |
| Does the app allow purchase of digital goods?                                       | **No**                                                                                                    |
| Does the app contain an unrestricted internet browser or search?                    | **No**                                                                                                    |
| Is the app primarily a news or educational product?                                 | **No.** It is a game. The lessons teach its rules.                                                        |

**Expected result:**

- PEGI 3, ESRB Everyone, USK 0, ClassInd L, ACB G or local equivalents;
- the interactive element **"Users Interact"**.

If any answer above changes, IARC re-issues the ratings.

## If ads ship (working assumption: Google AdMob)

> ⚠ **Not for the current build.**

- **Apple:**
  - Answer **Advertising → Yes** ("Paid promotion of products or services within the app"). Apple's age-rating definitions list it under 4+, so by itself it should not raise the rating.
  - Guideline 2.5.18 still requires ads that suit the rating, and **a way for users to report inappropriate or age-inappropriate ads**.
- **Google (IARC):**
  - IARC rates only the app's own content, so the questionnaire answers above do not change.
  - Play's Ads policy requires that ads "must be appropriate for your app's content rating". Set AdMob's maximum ad content rating to **G** (or at most **PG**) to match PEGI 3 / ESRB Everyone.
- **Audience:** keep the 13+ target. If ads show to anyone under 13, the Families rules in `play-declarations.md` apply.
- **Kids category (Apple):** the app is not in it. Kids-category apps may not carry third-party ads, except limited contextual ads from providers that publish kids practices (guidelines 1.3 and 5.1.4).

**Sources:**

- [Apple: Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions)
- [Apple: Updated age ratings requirement](https://developer.apple.com/support/upcoming-requirements/requirement-20260131a)
- [Play: Content ratings](https://support.google.com/googleplay/android-developer/answer/188189)
- [Play: Ads policy](https://support.google.com/googleplay/android-developer/answer/9857753)
