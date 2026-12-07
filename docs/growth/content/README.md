# Article drafts — review sheet

Drafts from the [article pipeline](../articles.md). Astra and Sol wrote them.
Claude checked:

- every rule against `docs/shaxda_game.md`;
- every history claim against the source scans;
- every feature against the live site;
- every board position in the video scripts against the game engine.

| Draft                                                                      | Page                             | Language | Status                       |
| -------------------------------------------------------------------------- | -------------------------------- | -------- | ---------------------------- |
| [shax-guide.en.md](shax-guide.en.md)                                       | `/shax-board-game`               | English  | checked, needs your approval |
| [shax-guide.so.md](shax-guide.so.md)                                       | `/shax`                          | Somali   | approved                     |
| [faq.en.md](faq.en.md)                                                     | `/faq`                           | English  | checked, needs your approval |
| [faq.so.md](faq.so.md)                                                     | `/suaalo`                        | Somali   | approved                     |
| [taariikhda-shaxda.so.md](taariikhda-shaxda.so.md)                         | `/taariikhda-shaxda`             | Somali   | approved                     |
| [habeenka-shaxda.so.md](habeenka-shaxda.so.md)                             | `/habeenka-shaxda`               | Somali   | approved                     |
| [talooyin-shax.so.md](talooyin-shax.so.md)                                 | `/talooyin-shax`                 | Somali   | approved                     |
| [shaxda-carruurta.so.md](shaxda-carruurta.so.md)                           | `/shaxda-carruurta`              | Somali   | approved                     |
| [erayada-shaxda.so.md](erayada-shaxda.so.md)                               | `/erayada-shaxda`                | Somali   | approved                     |
| [sida-loo-sameeyo-looxa-shaxda.so.md](sida-loo-sameeyo-looxa-shaxda.so.md) | `/sida-loo-sameeyo-looxa-shaxda` | Somali   | approved                     |
| [press-kit.en.md](press-kit.en.md)                                         | `/press`                         | English  | checked, needs your details  |
| [press-kit.so.md](press-kit.so.md)                                         | `/saxaafad`                      | Somali   | approved                     |
| [video-scripts.md](video-scripts.md)                                       | not a page                       | both     | checked, for filming         |
| [app-launch-updates.md](app-launch-updates.md)                             | edits to the pages above         | both     | checked, apply at launch     |
| [../outreach.md](../outreach.md)                                           | not a page                       | both     | checked, for sending         |

Wave 1 is the guide and the FAQ. The four wave 2 Somali articles go live one
or two at a time after wave 1. Wave 3 is the Somali glossary
(`/erayada-shaxda`): one short answer per word, for people who ask "waa maxay
jare?". Its page is built on `release/articles-wave2`. Also in wave 3, the
board how-to (`/sida-loo-sameeyo-looxa-shaxda`) shows how to draw the board on
paper or in the sand. It links to the glossary, so it goes live with the
glossary or after it.

`app-launch-updates.md` holds the FAQ answers and exact line edits for when
the apps go live: one set for the first store launch, one for the launch
gate, when web online play moves to the app. Feature sentences are marked
`[IF … SHIPS]`; keep only those the released app has. The deletion answer
links to `/legal#tirtirid`, which lane L8 adds.

## What to look at

**Somali wording reviewed**

1. Guide: _jid i sii aan jar ahayn_. Davies (1988) spells the blocked
   player's call _jid i sii aan jar aheyn_.
2. Guide: _daboollada dhalooyinka_ for "bottle tops". Sol corrected the
   spelling from _daboolada_.
3. Guide: _qofkii aan dhigista bilaabin_ for "the player who did not place
   first" (Claude's wording).
4. Guide: _jar … micnihiisu yahay gooy_ for "jar means cut".
5. Guide and FAQ: _miiska darajada_ for "leaderboard". The app design calls
   the tab _Darajo_.
6. Points and levels come only from rated games, so the pages say
   _ciyaaraha Tartanka_, the site's word for rated play.
7. Tips: _gacan sarreyso_ ("when you're ahead") and _jidkaas kama furi karo
   safkiisa_ (Sol's least certain phrases). Astra suggests _gacanta sare
   leedahay_ and _dhagaxiisa uma soo rari karo bartaas si uu safkiisa u
   furo_.
8. Children: Marin wrote the children's game as _dʒara-badàχ_.
9. Outreach: _Salaan bahda …_ for student groups and community centres.

The founder approved the Somali wording on 2026-12-07.

- Describe Shax on its own. Remove the comparisons from both FAQs and guides and drop the comparison article. Shax has no flying rule.
- Use _habeenka shaxda_ for the article and _Habeenkii Shaxda_ for the outreach event.
- Use _app_ and _appka_ for the mobile app, with the ending the sentence requires.
- Keep the other Somali wording, including the guide, tips, children’s article and history cross-review items.

Still open:

- Ahmed Mohamed (1955, p. 111) says each point is called a _hog_ ("hole").
  Do players still use that word? If so, the glossary can add it next to
  _bar_.
- Chess. In a proxy test, an AI model read Somali questions about _shaxda_
  as possibly about chess (_shataranjiga_). Should `/shax` and `/suaalo` say
  early, in one line, that this is the Somali board game with 24 points and
  12 stones each?

**Cross-review.** Sol reviewed the Somali guide and Astra the Somali FAQ.
Claude applied their fixes that make a rule clearer. In the
guide's last section, Sol suggested _magacaaga dadweynaha iyo sawirka
boggaaga_ for the public name and avatar.

The wave 2 articles had the same cross-review: Sol read history and the Shax
night, Astra read tips and children. Claude applied every fix to a rule,
a board instruction or a removal (_ka saar_, never _saar_ alone, which can
mean "put on"). Site-specific rules now open with _Marka lagu ciyaarayo
shaxda.app_. The founder retained the article wording on the following items.

- Tips: _hormaro_ in the description and the placement heading. Astra
  suggests _jare samee ka hor qofka kale_.
- Children: _cod dheer ku sheeg_ (Astra: _ilmaha u sharax_), and the phone
  sentences (Astra: _shaxda taleefan ku tijaabisaan_, _Hal taleefan ayaad ku
  wada ciyaari kartaan, midkiinba markiisa_).
- History: the teaser _Maxay … ugu yeedhi jireen_ (Sol: _Ciyaartee ayay_),
  _magacyo u lahaayeen_, _kula talin jireen … halka_, _la midab ah_,
  _ugu da'da weyn_ and _Magacu xataa qoraalka_.
- Shax night: the one-player-per-group sentence and the free-prize sentence.

Sol reviewed the glossary. Claude applied all 17 fixes, each checked against
the rules and the site's own words. The answers now stand alone when quoted:
a capture needs a newly completed jare, freeing a blocked player gives them a
legal move, and both draw counts say whose turn counts. The board how-to's
geometry and its two sources (Davies p. 2, Ahmed Mohamed pp. 110–111) were
checked against the scans. Sol then reviewed the how-to. Claude applied all 13
fixes: the drawing steps now name each midpoint line and where it stops, and
the check counts both cross-square links of a middle-square midpoint.

**Decisions:**

- The page addresses above. They are permanent once published.
- The English guide, FAQ and press kit are pages decision D1 allows.
- The press kit needs your name, city, job and the story of how you learned
  Shax. Its files (logo, icon, screenshots, board photo, your photo) are
  marked `[FILE NEEDED]`.
- Outreach: fill the placeholders before sending. Two drafts carry "I used
  AI to draft this" because BoardGameGeek asks for that label. Keep it, or
  rewrite those posts in your own words and drop it. r/boardgames removes
  AI-written posts, so only talking points are given there.

**Where Shaxda's rules differ from the old sources.** The pages say so
openly:

- Traditional accounts let a freeing move that makes a jare stand without a
  capture. On Shaxda, if every freeing move would make a jare, the game is a
  draw.
- Marin (1931) says whoever drew the board placed first, and Jama (2000) says
  the younger player who prepared the board did. On one device the players agree
  who starts. Online rooms pick the first player at random, and rematches
  alternate.
- Ways To Play leaves out the second opening removal. On Shaxda both players
  remove one piece.
- Ahmed Mohamed (1955) says the winner still has more than three pieces. On
  Shaxda you win when the other player has fewer than three, whatever you
  have left.
