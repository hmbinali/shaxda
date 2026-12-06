# Article drafts — review sheet

Drafts from the [article pipeline](../articles.md). Astra and Sol wrote them.
Claude checked:

- every rule against `docs/shaxda_game.md`;
- every history claim against the source scans;
- every feature against the live site;
- every board position in the video scripts against the game engine.

| Draft                                              | Page                 | Language | Status                       |
| -------------------------------------------------- | -------------------- | -------- | ---------------------------- |
| [shax-guide.en.md](shax-guide.en.md)               | `/shax-board-game`   | English  | checked, needs your approval |
| [shax-guide.so.md](shax-guide.so.md)               | `/shax`              | Somali   | checked, needs Q4 review     |
| [faq.en.md](faq.en.md)                             | `/faq`               | English  | checked, needs your approval |
| [faq.so.md](faq.so.md)                             | `/suaalo`            | Somali   | checked, needs Q4 review     |
| [taariikhda-shaxda.so.md](taariikhda-shaxda.so.md) | `/taariikhda-shaxda` | Somali   | checked, needs Q4 review     |
| [habeen-shax.so.md](habeen-shax.so.md)             | `/habeen-shax`       | Somali   | checked, needs Q4 review     |
| [talooyin-shax.so.md](talooyin-shax.so.md)         | `/talooyin-shax`     | Somali   | checked, needs Q4 review     |
| [shaxda-carruurta.so.md](shaxda-carruurta.so.md)   | `/shaxda-carruurta`  | Somali   | checked, needs Q4 review     |
| [press-kit.en.md](press-kit.en.md)                 | `/press`             | English  | checked, needs your details  |
| [press-kit.so.md](press-kit.so.md)                 | `/saxaafad`          | Somali   | checked, needs Q4 review     |
| [video-scripts.md](video-scripts.md)               | not a page           | both     | checked, for filming         |
| [../outreach.md](../outreach.md)                   | not a page           | both     | checked, for sending         |

Wave 1 is the guide and the FAQ. Wave 2 is the four Somali articles; they go
live one or two at a time after wave 1.

## What to look at

**Somali wording** (the writers and Claude weren't sure):

1. Guide: _jid i sii aan jar ahayn_. Davies (1988) spells the blocked
   player's call _jid i sii aan jar aheyn_.
2. Guide: _daboollada dhalooyinka_ for "bottle tops". Sol corrected the
   spelling from _daboolada_.
3. Guide: _qofkii aan dhigista bilaabin_ for "the player who did not place
   first" (Claude's wording).
4. Guide: _jar … micnihiisu yahay gooy_ for "jar means cut".
5. Guide and FAQ: _miiska darajada_ for "leaderboard". The app design calls
   the tab _Darajo_.
6. FAQ: _ciyaar jare lagu sameeyo_ for "mill game".
7. Points and levels come only from rated games, so the pages say
   _ciyaaraha Tartanka_, the site's word for rated play.
8. Tips: _gacan sarreyso_ ("when you're ahead") and _jidkaas kama furi karo
   safkiisa_ (Sol's least certain phrases).
9. Children: Marin wrote the children's game as _dʒara-badàχ_. Is there a
   Somali spelling people would recognise?
10. Outreach: _habeen shax ah_ as an event name, and _Salaan bahda …_ for
    student groups and community centres.
11. Is the Somali natural throughout? Rewrite anything that sounds
    translated.

**Cross-review.** Sol reviewed the Somali guide and Astra the Somali FAQ.
Claude applied their fixes that make a rule clearer. One is left for you: in
the guide's last section, Sol suggests _magacaaga dadweynaha iyo sawirka
boggaaga_ for the public name and avatar.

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
  the younger player who prepared the board did. On Shaxda the players agree
  who starts.
- Ways To Play leaves out the second opening removal. On Shaxda both players
  remove one piece.
- Ahmed Mohamed (1955) says the winner still has more than three pieces. On
  Shaxda you win when the other player has fewer than three, whatever you
  have left.

When you're happy, change `<!-- Q4 native review: pending -->` to `done` in
each Somali file (or tell Claude your fixes) and say "approved". Then the
pages get built.
