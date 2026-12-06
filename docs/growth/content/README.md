# Article drafts — review sheet

Wave 1 of the [article pipeline](../articles.md). Astra wrote the guide and
Sol wrote the FAQ; Claude checked every rule against `docs/shaxda_game.md`,
every history claim against the source scans, and every feature against the
live site.

| Draft                                | Page               | Language | Status                       |
| ------------------------------------ | ------------------ | -------- | ---------------------------- |
| [shax-guide.en.md](shax-guide.en.md) | `/shax-board-game` | English  | checked, needs your approval |
| [shax-guide.so.md](shax-guide.so.md) | `/shax`            | Somali   | checked, needs Q4 review     |
| [faq.en.md](faq.en.md)               | `/faq`             | English  | checked, needs your approval |
| [faq.so.md](faq.so.md)               | `/suaalo`          | Somali   | checked, needs Q4 review     |

## What to look at

**Somali wording** (the writers and Claude weren't sure):

1. Guide: _jid i sii aan jar ahayn_. Davies (1988) spells the blocked
   player's call _jid i sii aan jar aheyn_.
2. Guide: _daboolada dhalooyinka_ for "bottle tops" (Claude changed it from
   _furarka dhalooyinka_, which may read as "bottle openers").
3. Guide: _qofkii aan dhigista bilaabin_ for "the player who did not place
   first" (Claude's wording).
4. Guide: _jar … micnihiisu yahay gooy_ for "jar means cut".
5. Guide and FAQ: _miiska darajada_ for "leaderboard". The app design calls
   the tab _Darajo_.
6. FAQ: _ciyaar jare lagu sameeyo_ for "mill game".
7. FAQ, Nine Men's Morris answer: _Boodid ma jirto_. _Boodid_ is
   "jumping"; the point is that a piece can't "fly" to any empty point.
8. Is the Somali natural throughout? Rewrite anything that sounds
   translated.

**Decisions:**

- The four page addresses above. They are permanent once published.
- The English guide and FAQ are the two English pages decision D1 allows.

**Two places where Shaxda's rules differ from the old sources.** Both pages
say so openly:

- Traditional accounts let a freeing move that makes a jare stand without a
  capture. On Shaxda, if every freeing move would make a jare, the game is a
  draw.
- Marin (1931) says whoever drew the board placed first. On Shaxda the
  players agree who starts.

When you're happy, change `<!-- Q4 native review: pending -->` to `done` in
each Somali file (or tell Claude your fixes) and say "approved". Then the
pages get built.
