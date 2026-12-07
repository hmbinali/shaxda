<!-- Q4 native review: done -->

# App Store listing draft

Use the fields below in **both English (U.S.), en-US, and English (U.K.), en-GB**. The wording works in both locales. The December 2026 discovery audit lists no Somali App Store localization. If App Store Connect adds Somali, submit a founder-reviewed Somali localization. Keep Somali as the game’s interface language. [Discovery audit](../discovery-plan.md) · [Apple listing localizations](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations/)

Select Games, with Board as the primary subcategory and Strategy as the secondary. Use the base fields while the [store claim checks](launch-checklist.md#store-claim-checks) are open.

## Fields for en-US and en-GB

### Name

```text
Shaxda: Somali Shax
```

### Subtitle

```text
Strategy board game for two
```

### Keywords

Use this field while offline play awaits verification.

```text
ciyaar,soomaalida,jare,irmaan,shah,lines,pattern,traditional,stones,jar,loox,somalia,tactics,dhaqan
```

After the offline gate passes on both builds, use the reviewed field.

```text
ciyaar,soomaalida,jare,irmaan,shah,lines,offline,traditional,stones,jar,loox,somalia,tactics,dhaqan
```

After the guest-invite gate passes, replace `tactics` with `online` in whichever field applies (98/100).

### Promotional text

```text
Who can make the first jare? Look for three of your stones in a straight line on the board.
```

### Description

```text
Play Shax face to face on one phone. Each player has twelve stones, and the menus and instructions are in Somali.

Place your stones on the corners and crossings of three connected squares. A jare is three of your stones on a connected straight line. Make the first jare during placement and you get to remove first and move first. Once the board fills, each player removes one opposing stone.

Slide to an adjacent empty point. Form a fresh jare and you can take a stone. Can you set up an irmaan, a jare you can open and rebuild because your opponent cannot block it?

• The Somali rules guide is live on the web at shaxda.app/learn.
• At app launch, take turns on the same phone. There are no ads or in-app purchases.
```

Append the [approved Somali block](#approved-somali-block) after the English description with one blank line.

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

### Console fields

| App Store Connect field | Value for 1.0            |
| ----------------------- | ------------------------ |
| Privacy Policy URL      | https://shaxda.app/legal |
| Support URL             | https://shaxda.app/      |
| What’s New              |                          |

Leave What’s New empty for version 1.0 in both locales.

## Character counts for each locale

Counts include spaces, punctuation and paragraph breaks. Exclude Markdown fences and the trailing newline.

| Field                                   | Characters | Limit |
| --------------------------------------- | ---------: | ----: |
| Name                                    |         19 |    30 |
| Subtitle                                |         27 |    30 |
| Keywords · base or offline verified     |         99 |   100 |
| Keywords · with verified online swap    |         98 |   100 |
| Promotional text                        |         91 |   170 |
| Description · English                   |        720 |  4000 |
| Description · English + approved Somali |        940 |  4000 |
| What’s New                              |          0 |     — |

With one blank line per addition, the verified offline sentence adds 62 characters in English and 79 more in Somali. The verified guest-invite sentence adds 64.

## Search terms

| Keyword     | Why it belongs                                            |
| ----------- | --------------------------------------------------------- |
| ciyaar      | Somali for play.                                          |
| soomaalida  | Matches the Somali phrase for games of the Somali people. |
| jare        | Names the three-stone line.                               |
| irmaan      | Names the line a player can reopen and rebuild.           |
| shah        | An alternate spelling of Shax.                            |
| lines       | Players form lines of three stones to make a jare.        |
| pattern     | Describes the lines players look for on the board.        |
| traditional | Describes the kind of game.                               |
| stones      | Names the pieces each player places.                      |
| jar         | An alternate spelling used for Shax.                      |
| loox        | Somali for board.                                         |
| somalia     | Matches searches for board games from Somalia.            |
| tactics     | Describes blocking and setting up a capture.              |
| dhaqan      | Somali for culture.                                       |
| offline     | Shared-phone play in airplane mode, after verification.   |
| online      | Guest invite play, after verification.                    |

For a later keyword test, replacing `somalia` with `soomaali` (the Somali spelling of “Somali”) uses 100/100 characters in the base or offline field and 99/100 with the verified `online` swap.

## Alternatives for later experiments

| Field    | Candidate                  | Characters | Limit |
| -------- | -------------------------- | ---------: | ----: |
| Name     | Shaxda: Play Somali Shax   |         24 |    30 |
| Name     | Shaxda: Shax for Two       |         20 |    30 |
| Subtitle | Twelve stones on each side |         26 |    30 |
| Subtitle | Local play on one phone    |         23 |    30 |

## Screenshots and preview

Capture the real Somali UI from the release iPhone build. Use frames 1–8 with founder-approved Somali sublines. Frame 3 shows the jare while guest invites await verification. Its optional lobby replacement uses guest fixtures with no identifying details.

| Frame and capture                               | English caption                      | Characters / 40 |
| ----------------------------------------------- | ------------------------------------ | --------------: |
| 1 · Ciyaar, local game entry                    | Play Shax, the Somali board game     |              32 |
| 2 · Pass the phone                              | Share a Somali Shaxda board          |              27 |
| 3 · Three connected stones                      | Spot a jare in Somali Shax           |              26 |
| 4 · Placement, block a line                     | Where would you put your next stone? |              36 |
| 5 · Opening removal                             | Choose which stone to remove         |              28 |
| 6 · Adjacent move                               | Leave yourself room to move          |              27 |
| 7 · Protected line                              | Can you spot the irmaan?             |              24 |
| 8 · Completed game                              | One more game together?              |              23 |
| 3 · Guest lobby, only after invite verification | Invite a friend to Shax in Somali    |              33 |

Record a 20-second portrait preview on the same build. Show the two sides of the board for 4 seconds. Spend 7 seconds sliding a stone to complete a jare, then 5 seconds choosing the capture. Hold the resulting position for 4 seconds. Keep the original wood sounds and time the captions to the taps. Verify captions with the sound muted.

## Approved Somali copy

The founder approved the description, offline sentence and screenshot sublines on 2026-12-07.

### Approved Somali block

```text
Af-Soomaali

Shaxda waxaad ku ciyaari kartaan laba qof oo hal moobil wada haysta. Midkiinba wuxuu leeyahay laba iyo toban dhagax. Fiiri halka uu qofka kale dhagaxa dhigayo.

Xeerarka shaxda ka akhriya shaxda.app/learn.
```

Append this sentence as a separate paragraph after the Somali block only when the offline check passes on both release builds.

```text
Markaad hal taleefan ku wada ciyaaraysaan, uma baahnidiin akoon ama internet.
```

### Approved screenshot sublines

Frame numbers match the English capture list. Use the two invite options only if the guest-invite gate passes and the lobby replaces the jare in frame 3.

| Frame                              | Somali subline                       | Characters / 40 |
| ---------------------------------- | ------------------------------------ | --------------: |
| 1                                  | Ciyaar shaxda Soomaaliyeed           |              26 |
| 2                                  | Hal moobil ku wada ciyaara           |              26 |
| 2 · alternative                    | Laba qof, hal moobil.                |              21 |
| 3                                  | Saddex dhagax ku samee jare          |              27 |
| 4                                  | Xaggee dhigaysaa dhagaxaaga?         |              28 |
| 5                                  | Dooro dhagaxa aad ka saarayso        |              29 |
| 6                                  | Meel aad u dhaqaaqdo bannee          |              27 |
| 7                                  | Ma aragtaa irmaanka?                 |              20 |
| 8                                  | Mar kale ma wada ciyaaraysaan?       |              30 |
| 3 · only after invite verification | Saaxiib shax ku casuum               |              22 |
| 3 · only after invite verification | Saaxiibkaa ku casuum ciyaar shax ah. |              36 |

## Founder handoff

Confirm the app record uses `app.shaxda.play`, collect its numeric Apple ID, enable Associated Domains for the App ID, and rebuild with its updated provisioning profile. Complete App Privacy, age rating and review access from the actual build. Verify the legal and support URLs when signed out. Check the captions and sublines against the approved copy in the physical iPhone captures, including the lobby capture if the cold-start invite passes. After both stores are live, check that the banner opens this listing in the intended storefront. [Founder’s store steps](../founder-steps.md)
