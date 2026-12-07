<!-- Q4 native review: pending -->
<!-- TODO(translation-review): All draft listing fields, alternatives, captions and Somali sublines below. These markers are editorial; omit them from store fields. -->

# Google Play listing draft

Use English (United States), en-US, for the default listing. The December 2026 discovery audit lists no Somali Play listing locale. The Somali section below belongs in the English listing. If Play Console adds Somali, use reviewed Somali as its own listing. [Discovery audit](../discovery-plan.md) · [Google Play listing languages](https://support.google.com/googleplay/android-developer/answer/9844778)

Set the app type to Game, price to free and category to Board. Select the Strategy tag if offered. Use the base fields while the [store claim checks](launch-checklist.md#store-claim-checks) are open.

### Title

```text
Shaxda: Somali Shax Board Game
```

### Short description

```text
Shax is a Somali board game for two. Share one phone and take turns.
```

After the offline gate passes on both builds, replace the short description with this version.

```text
Shax is a Somali board game for two. Share one phone and play offline.
```

### Full description

```text
Shaxda puts a traditional Somali board game on one phone. You each have twelve stones and share a board with 24 points. The menus and instructions are in Somali.

Shax shares its three-square board with Nine Men's Morris, another traditional mill game. A round of Shax starts with placement. Take turns adding one stone. Line up three of your stones on a connected straight line to make a jare. The first player to make a jare during placement gets to remove first and move first. If neither player makes one, the player who placed second removes first and moves first.

When all 24 points are full, each player removes one opposing stone. Now the two gaps matter. Slide along a line to the next empty point. Completing a new line of three lets you take an opposing stone. Look for an irmaan, a line you can reopen and rebuild because your opponent cannot block it.

The Somali guide to Shax is live on the web at shaxda.app/learn.

At app launch, play Shax on a shared Android phone. Take a turn and pass the phone. There are no ads or in-app purchases.
```

Append one founder-approved Af-Soomaali option from the review section below.

### Description additions after release checks

Each gate is independent. Add the corresponding sentence as a new paragraph before the Somali section only after the integrator records a pass on the candidate. [Claim checks](launch-checklist.md#store-claim-checks)

**Offline game**

```text
Two people can play offline on one phone without signing in.
```

**Guest invite game**

```text
Invite a friend by room code and play Shax together as guests.
```

Use `https://shaxda.app/legal` for privacy, `https://shaxda.app/` for support and `https://shaxda.app/legal#tirtirid` for public account-deletion instructions.

## Character counts

Counts include spaces, punctuation and paragraph breaks. Exclude Markdown fences and the trailing newline.

| Field                                   | Characters | Limit |
| --------------------------------------- | ---------: | ----: |
| Title                                   |         30 |    30 |
| Short description · base                |         68 |    80 |
| Short description · offline verified    |         70 |    80 |
| Description · English                   |       1054 |  4000 |
| Description · English + Somali option A |       1451 |  4000 |
| Description · English + Somali option B |       1363 |  4000 |

With one blank line per addition, the verified offline sentence adds 62 characters in English and 79 more if approved in Somali. The verified guest-invite sentence adds 64.

## Search terms in the full description

Play indexes the listing text. The counts include whole words and phrases in each draft, ignoring case. The optional verified guest-invite sentence adds one use of Shax.

| Term              | English base | With Somali A | With Somali B | Reason                                         |
| ----------------- | -----------: | ------------: | ------------: | ---------------------------------------------- |
| Shax              |            4 |             4 |             5 | Names the game.                                |
| jare              |            2 |             2 |             2 | Names the line that decides who removes first. |
| Somali board game |            1 |             1 |             1 | Identifies the game for new players.           |

## Alternatives for later experiments

| Field                                                    | Candidate                                                                   | Characters | Limit |
| -------------------------------------------------------- | --------------------------------------------------------------------------- | ---------: | ----: |
| Title                                                    | Shaxda: Play Somali Shax                                                    |         24 |    30 |
| Title                                                    | Shaxda: Shax for Two                                                        |         20 |    30 |
| Short description · local only                           | Play Shax on one phone. Take turns and line up three stones to make a jare. |         75 |    80 |
| Short description · both offline and invite gates passed | Play Shax, the Somali strategy game, with friends online or offline.        |         68 |    80 |

## Screenshots and preview

Capture the real Somali UI on the release Android build. Use frames 1–8 with founder-approved Somali sublines. Frame 3 shows the jare until the guest-invite gate passes. Check each caption at Play thumbnail size.

| Frame and capture                               | English caption                      | Characters / 40 |
| ----------------------------------------------- | ------------------------------------ | --------------: |
| 1 · Ciyaar, local game entry                    | Play Shax, the Somali board game     |              32 |
| 2 · Pass the phone                              | Share a Somali Shax board            |              25 |
| 3 · Three connected stones                      | Spot a jare in Somali Shax           |              26 |
| 4 · Placement, block a line                     | Where would you put your next stone? |              36 |
| 5 · Opening removal                             | Choose which stone to remove         |              28 |
| 6 · Adjacent move                               | Leave yourself room to move          |              27 |
| 7 · Protected line                              | Can you spot the irmaan?             |              24 |
| 8 · Completed game                              | One more game together?              |              23 |
| 3 · Guest lobby, only after invite verification | Invite a friend to Shax in Somali    |              33 |

Make a 1024 × 500 feature graphic from the board. Cut a 20-second preview using Android footage: 4 seconds to establish the board, 7 for the jare move, 5 for the capture, then a 4-second hold. Keep the wood placement and capture sounds from the game. Check that the same sequence is clear when muted.

## For the founder's Q4 Somali review

<!-- Q4 native review: pending -->
<!-- TODO(translation-review): The description options, offline sentence and screenshot sublines await the founder’s choice. -->

The founder can choose or edit either draft. Append the approved block after the English description with one blank line. Recount the assembled field after edits.

### Description option A

```text
Af-Soomaali

Shaxda qofka kula jooga ayaad hal taleefan kula ciyaari kartaa. Kala doorta dhagaxyada, dabadeed midba markiisa ha dhigo hal dhagax. Ka fikir meesha aad dhigato iyo barta aad qofka kale uga tagayso. Markii dhagaxyada oo dhan la dhigo oo midkiinba hal dhagax ka saaro kuwa kan kale, waxaa furmaya waddo aad ku dhaqaaqdo.

Haddii aad xeer ku kala shakidaan, hagaha ka fura shaxda.app.
```

### Description option B

```text
Af-Soomaali

Shaxdu waxay ka mid tahay ciyaaraha Soomaalida ee soo jireenka ah. Hal taleefan ayaa idinku filan ciyaar shax ah. Kala doorta dhagaxyada, dabadeed midba markiisa ha dhigo hal dhagax. Ka fikir meesha aad dhigato iyo barta aad qofka kale uga tagayso.

Xeerarka shaxda ka akhriya shaxda.app/learn.
```

Only after the offline check passes on both builds, the founder may also approve this Somali sentence. Append it as a separate paragraph.

```text
Markaad hal taleefan ku wada ciyaaraysaan, uma baahnidiin akoon ama internet.
```

### Screenshot subline options

Frame numbers match the English capture list. Use the two invite options only if the guest-invite gate passes and the lobby replaces the jare in frame 3.

| Frame                              | Somali option                        | Characters / 40 |
| ---------------------------------- | ------------------------------------ | --------------: |
| 1                                  | Ciyaar shaxda Soomaaliyeed           |              26 |
| 2                                  | Hal qalab ku wada ciyaara            |              25 |
| 2 · alternative                    | Laba qof, hal qalab.                 |              20 |
| 3                                  | Saddex dhagax ku samee jare          |              27 |
| 4                                  | Xaggee dhigaysaa dhagaxaaga?         |              28 |
| 5                                  | Dooro dhagaxa aad ka saarayso        |              29 |
| 6                                  | Meel aad u dhaqaaqdo bannee          |              27 |
| 7                                  | Ma aragtaa irmaanka?                 |              20 |
| 8                                  | Mar kale ma wada ciyaaraysaan?       |              30 |
| 3 · only after invite verification | Saaxiib shax ku casuun               |              22 |
| 3 · only after invite verification | Saaxiibkaa ku casuum ciyaar shax ah. |              36 |

## Founder handoff

1. Confirm ownership of `app.shaxda.play`, enable Play App Signing and obtain the app-signing certificate’s SHA-256 from App integrity. Verify a Play-installed build opens a shared HTTPS link.
2. Complete the Data safety, content rating, app access, target audience and ads declarations for the release build. Open the public deletion instructions signed out, then follow the authenticated flow using a test account.
3. Check the personal account’s production-access requirements. If the closed-test rule applies, create a closed track, distribute its opt-in link and keep at least 12 testers opted in continuously for 14 days. Gather real play feedback, address defects and apply for production access in the Console.
4. On a low-end physical Android phone, complete a game offline and an invite game. Check download size, startup, crashes and freezes. Monitor Android vitals against the discovery plan’s crash and ANR thresholds of 1.09% and 0.47%. Keep the web rollout gated until both public listings, hardware checks and Somali review are confirmed. [Founder’s store steps](../founder-steps.md)
