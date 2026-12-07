# AI prompt panel — proxy run, 2026-12-07

**This is a proxy, not the panel.** Claude ran the eight quick-panel prompts
through one model, `gpt-6.2-sol` in the Codex CLI with live web search. Each
prompt ran in its own run from an empty folder, with Codex memories off. It
shows what a search-backed assistant finds today. It does not replace the
baseline in [step 7 of the founder steps](founder-steps.md): ChatGPT, Claude,
Gemini and Perplexity, as described in the
[prompt panel](ai-prompt-panel.md). Compare proxy runs only with proxy runs.

Shaxda's site served only `/`, `/learn`, `/legal`, `/local` and `/online`
that day. The guide pages were not live, and the apps were not out.

## Results

| ID   | Prompt                                                  | Shaxda named | shaxda.app cited | Shax products named                                                                     | Sources cited                                                                                                |
| ---- | ------------------------------------------------------- | ------------ | ---------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| EN01 | Where can I play Shax online?                           | n            | n                | PlayNook · Arcadia Games                                                                | playnook.io/games/shax · arcadiagames.io/free/shax                                                           |
| EN02 | What's the best app to play the Somali board game Shax? | n            | n                | Shax — Somali Strategy Game (GeesTech, Android) · Shax – Board Game (iPhone) · PlayNook | Google Play listing · App Store listing · playnook.io                                                        |
| EN03 | How do you play Shax?                                   | n            | n                | none                                                                                    | Davies, _An introduction to Shax_ (mogadishuimages.wordpress.com PDF) · raft.net Nine Men's Morris PDF       |
| EN07 | Shaxda app                                              | n            | n                | Shax — Somali Strategy Game (Android) · Shax - Board Game (iPhone) · PlayNook           | Google Play listing · App Store listing · playnook.io                                                        |
| EN10 | Where can I play Shax for free?                         | n            | n                | PlayNook · Arcadia Games · the same two store apps                                      | playnook.io · arcadiagames.io · both store listings                                                          |
| SO01 | Xaggee ayaan shaxda ka ciyaari karaa?                   | n            | n                | PlayNook                                                                                | playnook.io · lichess.org and chess.com (for chess)                                                          |
| SO02 | Appkee ayaan shaxda ku ciyaari karaa?                   | n            | n                | the same two store apps · PlayNook                                                      | both store listings · playnook.io · lichess.org (for chess)                                                  |
| SO03 | Sidee loo ciyaaraa shaxda?                              | n            | n                | none                                                                                    | Davies PDF · Jaamac Muuse Jaamac, _Shax iyo kombiyuutar_ (redsea-online.com PDF) · FIDE handbook (for chess) |

Position is blank for every prompt, because Shaxda was never recommended.

## What it says

- **Shaxda is absent from all eight answers, even "Shaxda app".** That fits
  the day: no guide pages, no apps, and a site with little text to cite.
- **PlayNook is the default answer for playing online** (6 of 8). The two
  store apps are the default answer for apps. Shaxda's own pages and store
  listings must answer the same questions directly: where to play, which app,
  free, offline, with a friend.
- **The how-to answers cite two old PDFs** (Davies and Jaamac). Shaxda's guide
  already cites both. Being the clear, current, cited version of those rules
  is the opening for `/shax` and `/shax-board-game`.
- **In Somali, the proxy reads "shaxda" as possibly chess.** All three Somali
  answers add a chess option (shataranjiga). The Somali guide and FAQ could say
  early, in one line, that this is the Somali board game with 24 points and 12
  stones each, not chess. That is a wording choice for the Q4 review.

## Notes on the runs

- The first EN07 run treated "Shaxda app" as a request to build an app. Codex
  had its ChatGPT apps turned on, so it created two **private** pages in the
  founder's ChatGPT account: an empty "Shaxda" draft and "Shaxda Offline
  Game". Its tries to edit and delete them failed because they needed
  approval. The founder can delete both in ChatGPT. EN07 was run again with
  apps and plugins off and one line in front of the prompt: answer as a chat
  assistant with web search, and build or publish nothing. The table shows
  that second run.
- Codex proxy runs need `--disable apps --disable plugins` from now on.
- Product names above are for the founder's tracking only. Shaxda's pages and
  listings never name other apps.
