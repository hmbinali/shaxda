<!-- Q4 native review: pending -->
<!-- TODO(translation-review): All draft listing fields, alternatives, captions and Somali sublines below. These markers are editorial; omit them from store fields. -->

# Google Play listing draft

Use English (United States), en-US, for the default listing. The December 2026 discovery audit lists no Somali Play listing locale. The Somali section below belongs in the English listing. If Play Console adds Somali, use reviewed Somali as its own listing. [Discovery audit](../discovery-plan.md) · [Google Play listing languages](https://support.google.com/googleplay/android-developer/answer/9844778)

Set the app type to Game, price to free and category to Board. Select the Strategy tag if offered. The primary short description covers the local game. Use the invite variant only after an end-to-end guest game passes in the Android release build. Add AI to the listing only after testing it on that build.

### Title

```text
Shaxda: Somali Shax Board Game
```

### Short description

```text
Play Shax, the Somali strategy game, with a friend offline on one phone.
```

### Full description

```text
Shax is a Somali board game for two people. In Shaxda, the board fits in your hand. Sit across from each other and choose a side. You each have twelve stones and twenty-four places to put them. What looks like an empty corner now might be the point that saves your line later.

A round of Shax starts with placement. Take turns adding one stone. Line up three stones on a connected straight line to make a jare. The first player to do that earns the opening advantage. If neither player does, the second player gets it. When all the points are full, each player removes one opposing stone.

Now the two gaps matter. Slide along a line to a neighboring empty point. Completing a new line of three lets you take an opposing stone. Look for an irmaan, a line you can reopen and rebuild because your opponent cannot block it.

Live on the web: learn Shax at shaxda.app, start a local game or send a friend a room code. You can join an invitation as a guest. The guide is in Somali, like the board controls.

At app launch: play Shax on a shared Android phone, even offline. Take a turn and pass the phone. Play is free and the game has no ads.

Af-Soomaali

Shaxda qofka kula jooga ayaad hal taleefan kula ciyaari kartaa. Kala doorta dhagaxyada, dabadeed midba markiisa ha dhigo hal dhagax. Ka fikir meesha aad dhigato iyo barta aad qofka kale uga tagayso. Markii dhagaxyada oo dhan la dhigo oo midkiinba hal dhagax ka saaro kuwa kan kale, waxaa furmaya waddo aad ku dhaqaaqdo.

Haddii aad xeer ku kala shakidaan, hagaha ka fura shaxda.app. Halkaas hadda waxaad ka bilaabi kartaan ciyaar ama xiriiriye ayaad saaxiib meel kale jooga ugu diri kartaan. Abka marka la soo saaro, ciyaarta aad hal taleefan ku wada ciyaaraysaan khad uma baahna.
```

The Somali section is pending Q4 native review. Use `https://shaxda.app/legal` for privacy, `https://shaxda.app/` for support and `https://shaxda.app/legal#tirtirid` for public account-deletion instructions.

## Character counts

Counts include spaces, punctuation and paragraph breaks. Exclude Markdown fences and the trailing newline.

| Field             | Characters | Limit |
| ----------------- | ---------: | ----: |
| Title             |         30 |    30 |
| Short description |         72 |    80 |
| Full description  |       1734 |  4000 |
| Event title       |         24 |     — |
| Event copy        |        135 |     — |

## Search terms in the full description

Play indexes the listing text. Count whole words and phrases without regard to case.

| Term              | Uses | Reason                                                    |
| ----------------- | ---: | --------------------------------------------------------- |
| Shax              |    4 | Names the game people are looking for.                    |
| jare              |    1 | Names a tactic and explains it in context.                |
| Somali board game |    1 | Identifies the game for readers unfamiliar with its name. |

## Alternatives for later experiments

| Field                                         | Candidate                                                                   | Characters | Limit |
| --------------------------------------------- | --------------------------------------------------------------------------- | ---------: | ----: |
| Title                                         | Shaxda: Play Somali Shax                                                    |         24 |    30 |
| Title                                         | Shaxda: Shax for Two                                                        |         20 |    30 |
| Short description · local only                | Play Shax on one phone. Take turns and line up three stones to make a jare. |         75 |    80 |
| Short description · after invite verification | Play Shax, the Somali strategy game, with friends online or offline.        |         68 |    80 |

## Screenshots and preview

Capture the release Android build in Somali. Use these eight single-screen frames at phone size. Check type at Play thumbnail size. Captions and sublines each fit 40 characters.

| Capture from the release build | Caption                           | Characters | Somali subline                 | Characters |
| ------------------------------ | --------------------------------- | ---------: | ------------------------------ | ---------: |
| Ciyaar · local game entry      | Play Shax, the Somali board game  |         32 | Ciyaar shaxda Soomaaliyeed     |         26 |
| Game · pass the phone          | Share a Somali Shax board offline |         33 | Hal qalab ku wada ciyaara      |         25 |
| Lobby · share an invitation    | Invite a friend to Shax in Somali |         33 | Saaxiib shax ku casuun         |         22 |
| Game · three connected stones  | Make a jare with three stones     |         29 | Saddex dhagax ku samee jare    |         27 |
| Game · opening removal         | Choose which stone to remove      |         28 | Dooro dhagaxa aad ka saarayso  |         29 |
| Game · adjacent move           | Leave yourself room to move       |         27 | Meel aad u dhaqaaqdo bannee    |         27 |
| Game · protected line          | Can you spot the irmaan?          |         24 | Ma aragtaa irmaanka?           |         20 |
| Result · completed game        | One more game together?           |         23 | Mar kale ma wada ciyaaraysaan? |         30 |

Make a 1024 × 500 feature graphic from the board. Cut a 20-second preview using Android footage: 4 seconds to establish the board, 7 for the jare move, 5 for the capture, then a 4-second hold. Keep the wood placement and capture sounds from the game. Check that the same sequence is clear when muted.

## Ramadan promotional content draft

Use only for a confirmed Ramadan in-app activity with verified dates and destination.

### Event title

```text
Shax nights this Ramadan
```

### Event copy

```text
After iftar, set out twelve stones each and share a game of Shax. Invite someone who knows the game or teach a friend their first jare.
```

## Founder handoff

1. Confirm ownership of `app.shaxda.play`, enable Play App Signing and obtain the app-signing certificate’s SHA-256 from App integrity. Verify a Play-installed build opens a shared HTTPS link.
2. Complete the Data safety, content rating, app access, target audience and ads declarations for the release build. Open the public deletion instructions signed out, then follow the authenticated flow using a test account.
3. Check the personal account’s production-access requirements. If the closed-test rule applies, create a closed track, distribute its opt-in link and keep at least 12 testers opted in continuously for 14 days. Gather real play feedback, address defects and apply for production access in the Console.
4. On a low-end physical Android phone, complete a game offline and an invite game. Check download size, startup, crashes and freezes. Monitor Android vitals against the discovery plan’s crash and ANR thresholds of 1.09% and 0.47%. Keep the web rollout gated until both public listings, hardware checks and Somali review are confirmed. [Founder’s store steps](../founder-steps.md)
