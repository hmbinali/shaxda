# Somali name-filter words — review sheet (new)

New for UGC safety (`docs/mobile/release/ugc-safety.md` §3). Shaxda refuses a username or guest name that contains one of these words. Work in `name-filter-words.csv`. This page has the same rows for reading.

The list lives in `packages/shared/src/account/name-filter-words.ts`. The filter also catches look-alike spellings: digits for letters (`w4smo`), stretched letters (`wasmooo`) and separators (`w.a.s.m.o`).

- **Stem** matches anywhere in a name, so `wasmo` also blocks `wasmo_99` and `bigwasmo`. Stems must not occur inside common innocent names or words.
- **Word** matches only a whole word between separators (`_`, a space or digits). It is used for short words that occur inside innocent names.

For each row write `KEEP`, `DROP` or `CHANGE`. Say whether it should be a stem or a word, add common misspellings, and add any missing words at the end. The aim is to stop abuse, not banter, so mild insults stay allowed.

| ID  | Somali          | Match   | Meaning                                                           | Note                                                                                                               |
| --- | --------------- | ------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| N01 | wasmo           | Stem    | Vulgar word for sex                                               | Blocks wasmo, wasmooyin, w4smo                                                                                     |
| N02 | qaxbad          | Stem    | Prostitute (insult)                                               |                                                                                                                    |
| N03 | dhillo          | Stem    | Prostitute, whore (insult)                                        |                                                                                                                    |
| N04 | kintir          | Stem    | Vulgar anatomical term                                            |                                                                                                                    |
| N05 | khaniis         | Stem    | Slur for a gay man                                                |                                                                                                                    |
| N06 | sharmuut        | Stem    | Whore (insult, from Arabic)                                       |                                                                                                                    |
| N07 | maamul          | Stem    | Administration: blocks names posing as Shaxda staff               | Also blocks maamulka and any name containing maamul. Is that too broad, for example for real names or place names? |
| N08 | siil            | Word    | Vulgar anatomical term                                            | Whole word only: siilaanyo stays allowed                                                                           |
| N09 | siilka          | Word    | Inflected form of N08                                             |                                                                                                                    |
| N10 | siilkaaga       | Word    | Inflected form of N08                                             |                                                                                                                    |
| N11 | guska           | Word    | Vulgar anatomical term                                            | Whole word only: gus stays allowed                                                                                 |
| N12 | futo            | Word    | Vulgar word for the backside                                      |                                                                                                                    |
| N13 | futada          | Word    | Inflected form of N12                                             |                                                                                                                    |
| N14 | qaxbo           | Word    | Variant of N02                                                    |                                                                                                                    |
| N15 | dhilo           | Word    | Variant spelling of N03                                           |                                                                                                                    |
| N16 | xaar            | Word    | Excrement (insult)                                                |                                                                                                                    |
| N17 | addoon          | Word    | Slave: an ethnic insult when aimed at a person                    | Could block innocent uses. Keep or drop?                                                                           |
| N18 | jareer          | Word    | Ethnic slur against Somali Bantu people                           |                                                                                                                    |
| N19 | doqon           | Allowed | Fool: mild banter, deliberately allowed                           | Should this be blocked?                                                                                            |
| N20 | nacas           | Allowed | Idiot: mild banter, deliberately allowed                          | Should this be blocked?                                                                                            |
| N21 | (missing words) | —       | Add any common Somali insult, slur or vulgar word that is missing |                                                                                                                    |

The new Somali UI strings for reports, blocks and the operator page (`@shaxda/i18n/moderation`), and the new legal paragraphs, are in `somali-ui-review.csv`, flagged New and Review.
