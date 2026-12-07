# Store listing review — 2026-12-07

A review of lane L8's drafts, `docs/growth/store/app-store.md` and
`docs/growth/store/google-play.md` (in L8's worktree, not yet on `main`).
Astra wrote it against the current Apple and Google rules. Claude checked
every quote against the drafts and recounted the lengths. The drafts belong to
L8, so these are requests to the integrator, not edits.

Both names stay: “Shaxda: Somali Shax” (19/30) and “Shaxda: Somali Shax Board
Game” (30/30). Every field fits its limit.

## Fix before submission

1. **Apple placeholders.** The description ends with “Privacy:
   [PRIVACY_URL]” and “Support: [SUPPORT_URL]”. Placeholder text is an App
   Review rejection (guideline 2.1). Drop both lines from the description and
   put `https://shaxda.app/legal` and `https://shaxda.app/` in the console's
   Privacy Policy URL and Support URL fields. Check that both open signed out
   and that the support page shows hi@shaxda.app.
   [Guidelines](https://developer.apple.com/app-store/review/guidelines/#app-completeness)
2. **Apple What's New.** Leave it empty for 1.0; Apple shows it only for later
   versions.
   [Version fields](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
3. **Feature claims.** Hold every invite claim until two devices finish a guest
   invite game on the release builds, including a cold-start link and a
   reconnect: Apple's “invite a friend by room code. Guests can play for free.”,
   Play's “send a friend a room code…”, the `online` keyword and the invite
   screenshot (use the jare screenshot in that slot until then). Say “Two
   people can play offline on one phone without signing in” only after a
   signed-out game in airplane mode passes on each build. Add lessons, the
   computer opponent and accounts only after their own release checks.
4. **Play's Ramadan event.** “Shax nights this Ramadan” describes ordinary
   play. Play's promotional content needs a specific in-app event with dates.
   Leave it out at launch.
   [Promotional content](https://support.google.com/googleplay/android-developer/answer/12929944?hl=en)

## Better ranking and first lines

5. **Apple keyword field** (100 characters, no word already in the name or
   subtitle):

   ```text
   ciyaar,soomaalida,jare,irmaan,morris,mill,offline,traditional,stones,jar,loox,somalia,tactics,dhaqan
   ```

   It drops `shah`, `soomaali`, `multiplayer`, `classic`, `family` and
   `heritage` from the current field. Founder's call: `shah` is how some
   people spell Shax by sound, and `soomaali` is the plain form. Either can
   replace `somalia` (7 characters) or `tactics`.
   Keep `offline` only once the offline check in point 3 passes.

6. **Play short description** (70/80), once the offline check in point 3
   passes:

   ```text
   Shax is a Somali board game for two. Share one phone and play offline.
   ```

7. **First lines.**
   - Apple's description opens with “…to the table wherever you sit.” Start
     with “Play Shax face to face on one phone. Each player has twelve stones,
     and the menus and instructions are in Somali.”
   - Apple's promotional text, “the Somali game of three in a row”, can make
     a jare sound like the win. Use “Who can make the first jare? Look for
     three of your stones in a straight line on the board.”
   - Play's “twenty-four places to put them” reads as 24 points each. Open
     with “Shaxda puts a traditional Somali board game on one phone. You each
     have twelve stones and share a board with 24 points. The menus and
     instructions are in Somali.”
   - Play's “earns the opening advantage”: say “The first player to make a
     jare during placement gets to remove first and move first.”
   - Add one sentence for Morris searches: “Shax shares its three-square
     board with Nine Men's Morris, another traditional mill game.”
   - “Play is free and the game has no ads.” → “There are no ads or in-app
     purchases.”

## Somali wording (for the Q4 review)

8. Opening, both stores: “Shaxdu waxay ka mid tahay ciyaaraha Soomaalida ee
   soo jireenka ah. Hal taleefan ayaa idinku filan ciyaar shax ah.” It carries
   the phrase _ciyaaraha Soomaalida_.
9. Replace “Marka abka la soo saaro…” (Apple) and “Abka marka la soo saaro…”
   (Play) with “Markaad hal taleefan ku wada ciyaaraysaan, uma baahnidiin
   akoon ama internet.”
10. “Haddii aad xeer ku kala shakidaan, hagaha ka fura shaxda.app.” → “Xeerarka
    shaxda ka akhriya shaxda.app/learn.”
11. Captions: “Saaxiib shax ku casuun” → “Saaxiibkaa ku casuum ciyaar shax ah.”
    and “Hal qalab ku wada ciyaara” → the app's own “Laba qof, hal qalab.”

## Why these terms

The [proxy run of the AI prompt panel](ai-panel-proxy-2026-12-07.md) answered
“which app” with two other Shax apps, both in the stores today. Shaxda's
listing has to match the same searches: Shax, Somali board game, offline, two
players, and the Somali _ciyaar shax_ and _ciyaaraha Soomaalida_.
