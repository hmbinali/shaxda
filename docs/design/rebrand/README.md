# Shaxda rebrand design (Alwaax)

The founder's design canvas, "Shaxda Rebrand", imported on 2026-12-06 from
https://claude.ai/artifact/ENnDD3nXrUr2qHyxYSRKb9 (version
`1796572296-fb23`). **The canvas is the visual source of truth**; open it to
see the screens. The files in `source/` are the canvas's own `.dc.html`
artboards and `canvas.json`, copied byte for byte so designers and agents can
read exact colours, sizes, SVG paths and copy. They need the canvas runtime
(`support.js`) to render, so they will not open as normal web pages.
Prettier ignores `source/` to keep the copies identical to the canvas.

If the canvas changes, re-import it rather than editing `source/` by hand.

## Brand: "A · Alwaax" (wood)

- **Logo:** the corner-mark lockup "Shaxda" with the line _Ciyaar dhaqameed
  Soomaali ah_. It has a reversed version and a one-colour version, at 112, 56,
  32 and 20 px (`Logo-A2`, marked "chosen").
- **App icon:** a small master for 20–32 px, with two rails and fatter stones
  (`Kit-A`).
- **Pieces:** Maple (light) and Ebony (dark). The states are Selected, Jare,
  Legal and Capture (`Kit-A`).

### Palette

| Token    | Hex       | Use                         |
| -------- | --------- | --------------------------- |
| Walnut   | `#3B2418` | primary dark, text on paper |
| Board    | `#55331F` | board surface               |
| Maple    | `#EBD3A8` | light wood, light pieces    |
| Honey    | `#E9B866` | highlight, accents          |
| Clay     | `#B5482E` | warm accent, alerts         |
| Paper    | `#FBF8F2` | page background             |
| Selected | `#2491F2` | selected piece or point     |
| Legal    | `#0B9A6B` | legal targets               |

The artboards also use `#F6F1E7` and `#F8F1E8` (cream grounds) and `#332016`
(the current theme colour).

### Type

**Young Serif** for display and headings, and **Instrument Sans** (400–700)
for UI and body text, both from Google Fonts. The type sample line is _Saddex
dhagax, hal jare._

## App screens (page "App designs", phone size 390 × 844)

| Artboard       | Screen                                                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `SignIn`       | **Gal**: "Ku gal Google", "Ku gal Apple", "Marti ahaan" (guest)                                                                          |
| `Play`         | **Ciyaar** tab (home): quick match _Tartan_, play a friend, play on this device, the computer (_Fudud ama Adag_), learn, level progress  |
| `Searching`    | Quick match: searching ("Kulanka degdegga ah had iyo jeer waa Tartan")                                                                   |
| `Lobby`        | Friend room: room code, copy and send, _Saaxiibtinimo_ (friendly) or _Tartan_ (ranked)                                                   |
| `Game`         | Game: an avatar ring shows the turn, with captured counts (_Qabtay_)                                                                     |
| `Game-Menu`    | In-game menu: sound (_Cod_), vibration (_Gariir_), rules, resign (_Is dhiib_)                                                            |
| `Game-Wait`    | Opponent lost connection                                                                                                                 |
| `Result`       | Result: the final board, the _Darajo_ (rating) change and _Dhibco_ (points), progress to the next _Heerka_ (level), rematch, share, home |
| `Ranking`      | **Darajo** tab: day, week, month and all time (_Maanta, Todobaad, Bil, Guud_)                                                            |
| `Me`           | **Adiga** tab: name, level, rating, rank, points, the board and stone set in use, my games (wins, losses, draws)                         |
| `Collection`   | Boards and stones: ten levels, with locked and unlocked sets                                                                             |
| `Share-Me`     | Profile share image, 1080 × 1350 ("Ila ciyaar", `shaxda.app/u/<name>`)                                                                   |
| `Share-Result` | Result share image, 1080 × 1350                                                                                                          |
| `Link-Me`      | Link preview, 1200 × 630 (the Open Graph image for profile links)                                                                        |
| `Board-Ideas`  | Ten boards, one per level: Asal, Alwaax, Bacaad, Sabuurad, Dheri, Dermo, Badweyn, Marmar, Habeen, Dahab                                  |
| `Stone-Ideas`  | Ten stone sets, one per level: Qori, Quruurux, Dhoobo, Aleel, Kuul, Foox, Quraarad, Luul, Xiddig, Dahab                                  |

The tabs are **Ciyaar** (play), **Darajo** (ranking) and **Adiga** (you).

## Scope note

The design shows levels (_Heerka_ 1–10), points (_Dhibco_) and boards and
stones that players earn. On 2026-12-06 the founder put these in scope for the
app: earned by playing, never bought, light theme only. The spec is
`docs/specs/g1-progression.md`, frozen on 2026-12-06. Only milestone G1a
(titles, Dhibco and levels) is activated; G1b–G1d (boards and stones, period
boards, share images) are not yet. Build each from that spec once its
milestone is activated, not from the artboards alone. Heerka 1 is the
_Asal_ board (the board on the web today), and _Alwaax_ is Heerka 2.

## Where discovery uses this design

From `docs/growth/discovery-plan.md`:

- **Store screenshots:** captioned frames of `Play`, `Game` (a jare moment),
  `Lobby`, `Result`, `Ranking`, `Me` and `Collection`, with captions from
  Codex task W1. Use only screens that exist in the shipped build.
- **Open Graph and WhatsApp previews:** `Link-Me` sets the 1200 × 630 layout.
  The site's `og-image.png` and invite previews should follow it.
- **Social share images:** `Share-Me` and `Share-Result` (1080 × 1350).
- **Landing page, press kit and YouTube thumbnails:** the logo lockup, the
  palette and the two typefaces above.
