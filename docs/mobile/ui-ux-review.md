# Shaxda mobile app: UI and UX review

Reviewed on 2026-12-08 on one iPhone 17 simulator (iOS 26.5), using the dev
client and the code on `main` at `48a2c32`. This is a report only. Nothing in
the app was changed.

The app's rules, board and tutorial are in good shape. The biggest problems
are around the game, not in it: the game screens do not fit on one screen, a
finished game has no real ending, and Home sends a new guest to a card that
only tells them to sign in. Fixing those three would change how the app feels
more than any visual work.

## How to read this

- **Group A** is work that does not depend on the visual redesign: flow,
  wording, feedback, accessibility and bugs. It is ranked, most important
  first. Each finding has an ID, so you can answer with a list such as
  "do A1, A2, A5".
- **Group B** is input for the visual redesign. It is not work to do now.
- **Effort** is S (under a day), M (a few days) or L (a week or more).
- **Seen** means I saw it on the simulator. **Code** means it comes from
  reading the source and still needs a check on a device.
- Somali text is quoted exactly as the app shows it. Every wording suggestion
  is marked **(native review)**, because I am not a native reviewer.
- The grey gear button at the top right of every screenshot is the Expo
  dev-tools button. It is not part of the app.

## What I covered

| Area                                                                                  | How                                                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| First launch, Home, returning Home                                                    | As a guest, on a fresh install                                     |
| Tutorial (all seven steps and the first game)                                         | Played through, with taps and drags                                |
| Local two-player game                                                                 | Played to a resignation                                            |
| Computer, "fudud" and "adag"                                                          | Opening moves against each                                         |
| Online lobby and a room                                                               | App against a browser opponent, on the local game Worker           |
| Report and block                                                                      | As a guest and as a signed-in player                               |
| Sign-in, register, Adiga, account, delete page, profile, history, Darajo, quick match | With the project's local test account (the Maestro fixture server) |
| Settings, sound, haptics                                                              | Toggles on screen, behaviour from code                             |
| Accessibility                                                                         | Large text on the simulator, the rest from code                    |

What I could not check is listed at the end.

## What already works well

Keep these through the redesign.

- The tutorial teaches by doing. Red nudges such as "Dhig barta dhalaalaysa si
  uusan jare u samayn." arrive at the right moment, and the hint ring works.
- A jare reads at once: a gold line across the three stones, then red rings on
  the stones you may take
  ([screenshot](ui-ux-review/03-lesson-remove-rings.jpg)).
- Tap-then-tap and drag both move a stone, and neither felt laggy.
- The local game turns the far player's rail upside down, so two people can
  sit across one phone.
- The block confirmation says exactly what will happen
  ([screenshot](ui-ux-review/21-block-confirm.jpg)).
- "Loox iyo dhagax" is the best-looking screen in the app
  ([screenshot](ui-ux-review/33-collection.jpg)).
- Moves, jare, captures and turn changes are announced to VoiceOver, and every
  animation in the app respects Reduce Motion (code).

## Group A: fixes that do not depend on the redesign

| ID  | Finding                                                                | Effort |
| --- | ---------------------------------------------------------------------- | ------ |
| A1  | Game screens do not fit on one screen, and they scroll                 | M      |
| A2  | A finished game has no result and no visible rematch                   | M      |
| A3  | Home's biggest card is a dead end for a guest                          | S      |
| A4  | Leaving a game is silent, and games are lost or come back stale        | M      |
| A5  | No mark on the opponent's last move, and no thinking state             | S      |
| A6  | Large text breaks the game screen                                      | M      |
| A7  | Online lobby: misplaced error, wrong title, join before create         | S      |
| A8  | Waiting room does not lead with "share"                                | S      |
| A9  | Report can end in nothing sent, and block gives no confirmation        | M      |
| A10 | Account pages show raw data and give delete the same weight as confirm | S      |
| A11 | One thing has several names                                            | S      |
| A12 | Computer level picker is two bare words                                | S      |
| A13 | Sign-in and register screens                                           | S      |
| A14 | Darajo, profile and history explain instead of inviting                | M      |
| A15 | Adiga tab is one flat list                                             | S      |
| A16 | Locked boards and stones do not respond                                | S      |
| A17 | Tutorial rough edges                                                   | S      |
| A18 | Board rings are faint on the default board                             | S      |
| A19 | Smaller items                                                          | S      |

### A1. Game screens do not fit on one screen, and they scroll

- **Screens:** "Ciyaar gudaha", "Ka ciyaar kombiyuutarka", "Ciyaar khadka".
- **What is wrong (seen):** In the local and computer games there is a blank
  band about 130 points tall under the header. It pushes the lower rail and
  "Faahfaahinta ciyaarta" to the bottom edge. When that opens, "Ciyaar cusub"
  and "Is dhiib" sit half off the screen, behind the home indicator
  ([screenshot](ui-ux-review/06-local-controls-cut-off.jpg),
  [screenshot](ui-ux-review/09-ai-game-layout.jpg)). The whole page scrolls,
  and the opponent's name slides under the header
  ([screenshot](ui-ux-review/10-ai-screen-scrolls.jpg)). Online is worse. A
  card with "Xiriirka · Wuu xiran yahay" and a full-width "Ciyaaryahankan"
  button comes before the board, so the board, your own rail and "Is dhiib"
  never fit together
  ([screenshot](ui-ux-review/15-online-game-top.jpg),
  [screenshot](ui-ux-review/16-online-game-scrolled.jpg)). A swipe that
  starts near the board scrolls the page.
- **Why it matters:** The board is the product. A page that moves while you
  drag stones feels like a web page, and the controls a player needs are
  hidden below the fold with nothing to say they are there.
- **Cause (code):** `MatchBoard.tsx` centres its content inside a
  `ScrollView` (`flexGrow: 1, justifyContent: "center"`), while iOS already
  insets the header, so the block lands low. `Room.tsx` puts the whole room
  in one `ScrollView`. Neither applies the bottom safe-area inset on iOS.
- **Suggested change:** Give all three games one fixed layout that does not
  scroll: a compact rail, the board sized to the space left, a compact rail,
  and one row of controls above the home indicator. Move the room code,
  connection status and report into a menu button in the header.
- **Effort:** M.

### A2. A finished game has no result and no visible rematch

- **Screens:** end of a local, computer, online and tutorial game.
- **What is wrong (seen):** A local game ends with small grey text:
  "Guuleystay", "Ciyaartu way dhammaatay" and "Ciyaaryahan ayaa is dhiibay."
  The only way to play again, "Ciyaar cusub", is off the screen
  ([screenshot](ui-ux-review/07-local-game-over.jpg)). Online, a card with
  "Khasaaray" and "La wadaag ciyaarta" is added at the top of the page, while
  "Dib u ciyaar" is below the board
  ([screenshot](ui-ux-review/18-online-result.jpg)). Winning the last lesson
  is one line of text, "Waad guuleysatay! Kan kale wuxuu ka haray wax ka yar
  3 dhagax. Sidaas ayaa ciyaarta lagu badiyaa."
  ([screenshot](ui-ux-review/04-lesson-win.jpg)).
- **What is wrong (code):** The loser hears the win sound and feels the win
  haptic, because `useBoardFeedback.ts` plays "win" whenever there is a
  winner. A `loss` haptic exists and is never used.
- **Why it matters:** The end of a game is the moment a player decides to
  play again or close the app. Right now it is the quietest moment in it.
- **Suggested change:** One result sheet over the board for every mode: who
  won and how, a primary "Ciyaar cusub" or "Dib u ciyaar", and a way home.
  Play a different sound for a loss.
- **Effort:** M.

### A3. Home's biggest card is a dead end for a guest

- **Screen:** "Ciyaar" (Home).
- **What is wrong (seen):** The large dark card says "Tartan" and "Kulan
  degdeg ah", with no line saying what it is
  ([screenshot](ui-ux-review/01-home-first-launch.jpg)). A guest who taps it
  gets one sentence, "Kulan degdeg ah wuxuu u baahan yahay akoon
  dhammaystiran.", and a "Gal koontada" button
  ([screenshot](ui-ux-review/11-quickmatch-guest-gate.jpg)). After the
  tutorial offer is gone, Home is that card and four rows, with the lower
  half empty ([screenshot](ui-ux-review/02-home-returning.jpg)). A signed-in
  player sees the same Home, with no name, level or game to continue.
- **Why it matters:** The first thing a new player is drawn to does not work
  for them, and it does not say why until after the tap.
- **Suggested change:** For a guest, make the main card the next thing they
  can do: the lesson until it is done, then a game against the computer. Keep
  quick match as a row that says it needs an account. For a signed-in player,
  keep the quick-match card and add one line of explanation.
- **Effort:** S.

### A4. Leaving a game is silent, and games are lost or come back stale

- **Screens:** all three games, and Home.
- **What is wrong (seen):** The back button leaves a computer game in the
  middle with no question, and the game is gone. Opening "Ciyaar qalabkan"
  later showed the game I had already finished, still on "Guuleystay", in
  place of a new one. Home never shows that a game can be continued.
- **What is wrong (code):** The local game is saved after every move and
  restored, finished games included. The computer game is not saved at all.
  Online, back closes the connection without a question, and "Ka bax qolka"
  leaves at once.
- **Why it matters:** One slip of the thumb loses a game against the
  computer, and a player who comes back for a new local game finds an old
  finished one.
- **Suggested change:** Ask before leaving an unfinished computer or online
  game. Save the computer game the same way as the local one. Show "continue
  your game" on Home when a saved game is unfinished, and start a new one
  when the saved game is over.
- **Effort:** M.

### A5. No mark on the opponent's last move, and no thinking state

- **Screens:** computer and online games.
- **What is wrong (seen):** After the opponent plays, nothing marks the stone
  that was placed or moved. "fudud" answers at once. "adag" takes about a
  second, and the only sign is the rail text "Wareegga ciyaaryahanka kale".
- **What is wrong (code):** `Board.tsx` draws the last-move ring only in
  replays or when Reduce Motion is on. A placed stone has no flight
  animation, so an opponent's placement is easy to miss.
- **Why it matters:** A beginner has to find the change on a board of 24
  points every turn. An instant reply also makes the computer feel like a
  machine, not an opponent.
- **Suggested change:** Always ring the last move. Give the computer a short
  minimum delay of about half a second, and pulse its rail while it thinks.
- **Effort:** S.

### A6. Large text breaks the game screen

- **Screens:** the games and the account page, at large iOS text sizes.
- **What is wrong (seen):** With the iOS text size at "accessibility large",
  the rails take over the game screen. "Ciyaaryahan B" breaks in the middle
  of the word, and the lower rail is pushed off the screen
  ([screenshot](ui-ux-review/34-large-text-local-game.jpg)). On the account
  page the avatar letter overflows its circle
  ([screenshot](ui-ux-review/35-large-text-account.jpg)). Home did not adopt
  the new size until I moved to another screen.
- **What is wrong (code):** No text in the app sets a maximum scale.
- **Why it matters:** Many older players use large text, and they are a
  natural audience for a traditional game.
- **Suggested change:** Cap the scale on display type and on the rails at
  about 1.3, let body text scale freely, and test at the largest sizes.
- **Effort:** M.

### A7. Online lobby: misplaced error, wrong title, join before create

- **Screen:** "Ciyaar khadka" lobby.
- **What is wrong (seen):** The error "Fadlan geli magaca martida." appears
  at the bottom of the page, far from the name field, and it stays after you
  type a name ([screenshot](ui-ux-review/12-online-lobby-error.jpg)). The
  card opens with the legal line "Markaad sii wadato, waxaad oggolaatay
  shuruudaha". Joining by code sits above "Samee qol", although Home sold
  this screen as "Samee qol, dir xiriiriyaha". A signed-in player still sees
  the title "Ciyaar marti ah", next to "Waxaad u ciyaaraysaa loox_7"
  ([screenshot](ui-ux-review/13-online-lobby-signed-in.jpg)). The fields
  have no focus state, and the cursor is system blue.
- **What is wrong (code):** There is no keyboard avoidance and no return-key
  handling on any text field in the app.
- **Why it matters:** This is the screen two friends meet on. The main path,
  create and share, should be the first and easiest thing.
- **Suggested change:** Put "Samee qol" first and "join with a code" second.
  Show the error under the field and clear it on typing. Move the legal line
  to the bottom. Use a title that fits both guests and accounts.
- **Effort:** S.

### A8. Waiting room does not lead with "share"

- **Screen:** the room before the second player arrives.
- **What is wrong (seen):** The room reads like a data sheet: "Koodhka
  qolka", two small chips "Koobi garee" and "Ila ciyaar", then "Xiriirka ·
  Wuu xiran yahay", "Adiga", "Ka soo horjeeda / Weli lama gelin", "Sug
  ciyaaryahanka kale." and a bare "Saaxiibtinimo"
  ([screenshot](ui-ux-review/14-online-waiting-room.jpg)). After copying,
  "Waa la koobiyeeyay" shifts the layout.
- **Why it matters:** The only useful action here is to send the invite.
  It is the smallest thing on the screen.
- **Suggested change:** One large primary button to share the link, the code
  as a second option, a waiting indicator, and the connection line only when
  something is wrong.
- **Effort:** S.

### A9. Report can end in nothing sent, and block gives no confirmation

- **Screen:** the "Ciyaaryahankan" menu in an online game.
- **What is wrong (seen):** As a guest, I chose "Ka warbixi" and a reason,
  and got an alert, "Warbixinta waxaa lagu diraa iimayl: hi@shaxda.app",
  with a system "OK" button
  ([screenshot](ui-ux-review/20-report-email-fallback.jpg)). Nothing was
  sent, and the address cannot be copied. This happened with a working local
  API as well. The menu is titled "Ciyaaryahankan" and never names the
  player ([screenshot](ui-ux-review/19-report-menu.jpg)). After "Xannib"
  the app drops to the lobby with no message.
- **What is wrong (code):** A guest's report always becomes an email draft.
  The alert appears when the phone cannot open one, as on a simulator or a
  phone with no mail app set up. A block leaves the room at once, in the
  middle of a game too, without a resignation. A block on a guest lasts only
  for the session. There is no list of blocked players; unblocking is
  possible only from that player's profile.
- **Why it matters:** App review checks that report and block work. A report
  that depends on the phone's mail setup can be lost without the player
  knowing.
- **Suggested change:** Send guest reports through the API too. Until then,
  offer "copy the address" in the alert. Confirm a block with a short
  message, and add a blocked-players list under Adiga. Name the player in
  the menu, and open the menu from the opponent's rail.
- **Effort:** M with the server change, S for the interface parts.

### A10. Account pages show raw data and give delete the same weight as confirm

- **Screens:** "Dooro magac" (register), "Akoonkaaga", "Tirtir akoonka".
- **What is wrong (seen):** Dates are printed as raw timestamps: "Ku biiray
  · 2026-12-08 11:29:11.456 UTC" and "Beddelka magaca wuxuu furmayaa ·
  2027-01-07 11:29:43.189 UTC"
  ([screenshot](ui-ux-review/27-account-settings.jpg)). On the register
  screen "Xaqiiji akoonka", "Tirtir akoonkayga" and "Ka bax akoonka" are
  three identical outline buttons in a row
  ([screenshot](ui-ux-review/24-register-actions.jpg)). "Ka bax akoonka"
  signs out at once. The delete page is seven paragraphs, and its consent
  control, "Waan fahmay in tirtiriddu noqonayso kama dambays 7 maalmood
  kadib.", is drawn as a button, not a checkbox
  ([screenshot](ui-ux-review/28-delete-account.jpg)). The account page uses
  a different header from every other pushed screen: a white bar labelled
  "Adiga" in place of the round back button.
- **Why it matters:** A new account holder is one mis-tap from the delete
  flow on the screen where they confirm their name.
- **Suggested change:** Format dates the way Darajo already does ("8
  Diseembar 2026"). Make the confirm button filled, and move delete to a
  quiet red link at the bottom. Ask before signing out. Use a real checkbox
  and the standard header.
- **Effort:** S.

### A11. One thing has several names

- **Screens:** Home, headers and screen titles.
- **What is wrong (seen):**

  | Home row            | Header                       | Title on the screen |
  | ------------------- | ---------------------------- | ------------------- |
  | "La ciyaar saaxiib" | "Ciyaar khadka"              | "Ciyaar marti ah"   |
  | "Ciyaar qalabkan"   | "Ciyaar gudaha"              | none                |
  | "Kombiyuutarka"     | "Ka ciyaar kombiyuutarka"    | none                |
  | "Baro xeerarka"     | "Baro Shaxda", then "Cashar" | none                |

  The account is "akoon" in "Akoonkaaga" and "Tirtir akoonka", and
  "koontada" in "Gal koontada". The opponent is "Kan kale" in the lessons,
  "Ka soo horjeeda" in games, and "Ciyaaryahanka kale" in status lines.

- **Why it matters:** A player who taps "La ciyaar saaxiib" and lands on
  "Ciyaar marti ah" has to wonder if they are in the right place.
- **Suggested change:** Agree one word list and use the Home name as the
  header **(native review)**.
- **Effort:** S.

### A12. Computer level picker is two bare words

- **Screen:** "Ka ciyaar kombiyuutarka".
- **What is wrong (seen):** The picker is two cards, "fudud" and "adag", in
  lower case, floating in the middle of an empty screen, with no heading or
  description ([screenshot](ui-ux-review/08-ai-level-picker.jpg)). In the
  game the computer is called "Ka soo horjeeda", with "adag" under it.
- **Why it matters:** This is where most first real games will start. It
  looks unfinished.
- **Suggested change:** Capitalise the levels, add one line to each, remember
  the last choice, and name the opponent as the computer and its level
  **(native review)**.
- **Effort:** S.

### A13. Sign-in and register screens

- **Screens:** "Gal", "Dooro magac".
- **What is wrong (seen):** Sign-in is three outline buttons of equal
  weight. "Ku sii wad Google" has no Google mark. Apple's button is in
  English, "Continue with Apple", in larger type. Nothing says what an
  account gives you ([screenshot](ui-ux-review/22-login.jpg)). While
  signing in, the buttons only dim. On register, the heading "Dhammee
  isdiiwaangelinta" wraps, the field accepts capital letters although the
  rule says "a–z", nothing checks the name as you type, and the avatar sits
  above its own label "Sawirka bogga"
  ([screenshot](ui-ux-review/23-register.jpg)).
- **Why it matters:** Rated play, Darajo and the boards all sit behind this
  screen, and it gives no reason to continue.
- **Suggested change:** Add one line on what an account unlocks
  **(native review)**. Add the Google mark and a spinner. Make guest play a
  text link. Check Apple's button guidelines before changing its wording.
  Lower-case the name as it is typed and show the rule check live.
- **Effort:** S.

### A14. Darajo, profile and history explain instead of inviting

- **Screens:** "Darajo", "Astaanta ciyaartoyga", "Taariikhda ciyaaraha".
- **What is wrong (seen):** Darajo opens with a policy paragraph. It shows
  "La cusboonaysiiyay 8 Diseembar 2026, 11:30 (UTC)" twice, in UTC. The
  card for a new player reads "Waxaad u baahan tahay 10 ciyaarood oo tartan
  ah oo kale; 10 ayaa loo baahan yahay."
  ([screenshot](ui-ux-review/31-leaderboard-empty.jpg)). When loading
  fails, each section shows its own error card and its own "Dib u tijaabi"
  ([screenshot](ui-ux-review/32-leaderboard-error.jpg)). The empty profile
  is three sentences of explanation
  ([screenshot](ui-ux-review/29-profile-empty.jpg)). The empty history
  shows six filter chips above nothing
  ([screenshot](ui-ux-review/30-history-empty.jpg)). None of these screens
  has a button that starts a rated game.
- **Why it matters:** These screens are the reason to sign in. For a new
  account they are all text and no next step.
- **Suggested change:** Show progress as "0 / 10" with a bar and a button to
  find a game. Use one retry for the page. Show local time. Hide the filters
  while the list is empty. Reword the "10 … 10" sentence
  **(native review)**.
- **Effort:** M.

### A15. Adiga tab is one flat list

- **Screen:** "Adiga".
- **What is wrong (seen):** A signed-in player's identity is one small grey
  line, "loox_7", with no avatar or level. Below it are eleven rows of
  equal weight, and only one has a chevron
  ([screenshot](ui-ux-review/26-adiga-signed-in.jpg),
  [screenshot](ui-ux-review/25-adiga-guest.jpg)). "Fur bogga dadweynaha"
  and "Ciyaarahayga" appear here and again inside "Akoonkaaga". There is no
  app version.
- **What is wrong (code):** Turning "Cod" or "Gariir" on gives no sample
  sound or tick. Neither can be reached from inside a game.
- **Suggested change:** A profile card at the top, then grouped sections for
  the player's games, settings and help. Play a sample when a toggle goes
  on, and add a sound toggle to the game menu.
- **Effort:** S.

### A16. Locked boards and stones do not respond

- **Screen:** "Loox iyo dhagax".
- **What is wrong (seen):** Tapping a locked board does nothing. For a guest,
  "Gal koontada si aad u furto." is plain blue text, not a button
  ([screenshot](ui-ux-review/33-collection.jpg)).
- **What is wrong (code):** Locked items are disabled, so no message can
  appear. A guest who taps an unlocked item fails silently too.
- **Suggested change:** On a tap, say which level unlocks the item. Make the
  sign-in line a button.
- **Effort:** S.

### A17. Tutorial rough edges

- **Screens:** "Cashar", "Baro Shaxda".
- **What is wrong (seen):**
  - "Ka bood" skips the current lesson without asking. On the last step it
    closes the guide, and the offer card on Home is gone for good.
  - The position changes between lessons with no bridge. Lesson 3 ends with
    eleven stones each, and lesson 4 opens with three each.
  - Captured stones appear as tiny dots in a thin pill with no label.
  - The lesson list marks finished lessons with text, "2. Jare · La
    dhammeeyey", and has no check marks or chevrons
    ([screenshot](ui-ux-review/05-learn-index.jpg)).
  - On the first step, all 24 empty points are ringed at once
    ([screenshot](ui-ux-review/37-lesson-first-step.jpg)).
- **Suggested change:** Say what "Ka bood" skips, or ask once. Add one line
  when the position changes **(native review)**. Use check marks in the
  list. Ring fewer points on the first step.
- **Effort:** S.

### A18. Board rings are faint on the default board

- **Screen:** every board.
- **What is wrong (code, computed):** On the "Asal" wood, the green ring for
  a legal point and the blue ring for the selected stone have a contrast of
  1.6 to 2.9 to 1. The gold jare ring is 1.2 to 1.5 to 1. The usual minimum
  for a graphic is 3 to 1. Text contrast passes everywhere.
- **Why it matters:** The rings are how the board talks to the player. They
  need to hold up in sunlight and for players with weaker sight.
- **Suggested change:** Draw each ring with a dark outline under the colour.
- **Effort:** S.

### A19. Smaller items

- **Quick match (seen):** While searching, the cancel action "Jooji
  raadinta" is the dark primary button, and there is no elapsed time
  ([screenshot](ui-ux-review/36-quickmatch-searching.jpg)).
- **Online resign (seen):** "Ma hubtaa inaad is dhiibayso?" appears as a
  card below the board, with "Jooji" and "Xaqiiji" looking the same
  ([screenshot](ui-ux-review/17-online-resign-inline.jpg)). The local game
  uses a system alert for the same question.
- **Missing pages (code):** A player or match that does not exist shows
  "Waa la dhisayaa.", with no way forward.
- **Offline (code):** The app never detects or says that it is offline.
- **VoiceOver (code):** Point labels start with the raw point name, such as
  "O1". The online rail does not announce status changes. The captured-stone
  trays are hidden from VoiceOver.
- **Dropped taps (seen, cause unknown):** In the local game, every second
  quick tap about a second apart was ignored. This may be a dev-build
  effect. Check it on a release build.
- **First tap ignored (seen once):** "Samee qol" needed a second tap while
  the name field had focus.
- **Guest name (seen):** The lobby did not remember the guest name after a
  sign-out.

## Group B: input for the visual redesign

These are observations, not work to do now.

- **B1. Home has no identity.** The title is the word "Ciyaar". There is no
  logo, no board and no stone on the first screen of a board game.
- **B2. Three player rails.** The lessons, the local game and the online
  game each draw the rail differently. The lesson's compact rail is the
  best. Player names in 28-point display type compete with the board.
- **B3. Ring colours.** The board uses blue for selection, green for legal
  points, red for captures and gold for jare. Blue and green are outside the
  brown and gold palette. Consider one accent for "you can act here", red
  for captures and gold for jare.
- **B4. Stones and trays.** Stones are small against the board, and the
  trays are thin pills. Captured stones deserve a real tray. The wooden
  board is the strongest asset; let it fill the width.
- **B5. Display type everywhere.** The serif is used for screen titles,
  player names and long headings alike, so headings such as "Ugu firfircoon
  7-dii maalmood ee la soo dhaafay" run to three lines. Keep it for a few
  moments and set a heading scale.
- **B6. No button system.** Primary actions are dark and filled in the
  lobby, cream pills in the room, and outlines on the account pages.
  Destructive actions look like any other. Define primary, secondary, quiet
  and destructive once.
- **B7. System alerts.** Report, block and new game use iOS alerts in the
  system font. Online resign uses an inline card. One branded sheet would
  replace all of them.
- **B8. Header.** A floating back circle and a centred title sit over
  content that scrolls underneath and blurs. Over the board the title turns
  white. Game screens want a minimal header.
- **B9. Tab bar.** Three tabs with generic icons. Learning is a row on
  Home, not a tab.
- **B10. Motion and sound.** The jare line and the capture are good. A
  placed stone, a turn change, a win and the start of a game have no motion
  of their own.
- **B11. The collection is hidden.** Boards and stones are the reward for
  playing, and they sit under Adiga. A shelf on Home and an unlock moment
  after a game would use them.
- **B12. Empty states are text only.** A small board motif would help.
- **B13. Light only.** The app has no dark mode. Decide this in the
  redesign.
- **B14. Ad slots.** If ad slots are coming, decide where they go before
  the game layout in A1 is rebuilt, so that a banner never sits beside the
  game controls.

## Top 5 for a new player

1. **A1.** Make the game fit on one screen and stop it scrolling.
2. **A2.** Give every game a real ending, with a rematch button and the
   right sound for a loss.
3. **A3.** Make Home lead a guest to something that works: the lesson, then
   the computer.
4. **A5.** Mark the opponent's last move, and let the computer take a moment
   to think.
5. **A4.** Stop losing games: ask before leaving, and offer to continue from
   Home.

## What I could not check

- **VoiceOver and Reduce Motion in use.** Both were reviewed in code only.
- **Sound and haptics by ear and hand.** The simulator has no haptics. The
  events are listed from code.
- **The software keyboard.** A hardware keyboard was attached, so I could
  not see whether fields are covered.
- **A finished rated game.** I did not see the rating consent step, match
  detail, replay, share image or a filled leaderboard.
- **Real Google and Apple sign-in.** I used the local test account.
- **Small phones, Android and a release build.**
- **The first leaderboard error.** It came from my local backend having no
  secrets. It is not a product bug, but the error design in A14 still
  applies.

## Wording for a native reviewer

These strings read oddly to me, or mix terms. Please have a native speaker
decide.

- "akoon" and "koontada" for the same thing (A11).
- "Kan kale", "Ka soo horjeeda" and "Ciyaaryahanka kale" for the opponent
  (A11).
- "Waxaad u baahan tahay 10 ciyaarood oo tartan ah oo kale; 10 ayaa loo
  baahan yahay." (A14).
- "fudud" and "adag" in lower case as level names (A12).
- "Ciyaaryahankan" as a button label and menu title (A9).
- "Waa la dhisayaa." on a page that was not found (A19).
- Every string in `packages/i18n/src/learn-onboarding.ts` is already marked
  for review.
