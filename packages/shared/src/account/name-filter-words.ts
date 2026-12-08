// Word lists for `isNameAllowed`. See docs/mobile/release/ugc-safety.md §3.
//
// STEMS match anywhere in a name, after separators are removed, so they must
// be long and unambiguous. TOKENS match only a whole word between separators
// (`_`, digits, spaces, punctuation), for short or ambiguous terms. ALLOWED
// lists innocent words that contain a stem; they are cut out before stems are
// searched.
//
// The aim is abuse, not banter: mild insults stay allowed.
// TODO(translation-review): the Somali entries are in the Somali review pack
// (docs/mobile/release/paperwork/), marked "new".

export const NAME_FILTER_STEMS: readonly string[] = [
  // English: profanity and sexual terms
  "fuck",
  "shit",
  "cunt",
  "bitch",
  "whore",
  "slut",
  "pussy",
  "penis",
  "vagina",
  "dildo",
  "porn",
  "jizz",
  "wank",
  "twat",
  "asshole",
  "bastard",
  "rapist",
  "killyourself",
  // English: slurs
  "nigger",
  "nigga",
  "faggot",
  "tranny",
  "retard",
  "wetback",
  "hitler",
  // Somali: vulgar and sexual terms, slurs
  "wasmo",
  "qaxbad",
  "dhillo",
  "kintir",
  "khaniis",
  "sharmuut",
  // Impersonation
  "maamul",
  "official",
];

export const NAME_FILTER_TOKENS: readonly string[] = [
  // English
  "ass",
  "cock",
  "dick",
  "cum",
  "sex",
  "sexy",
  "anal",
  "anus",
  "rape",
  "tits",
  "fag",
  "fags",
  "kys",
  "nazi",
  "kike",
  "spic",
  "chink",
  "paki",
  "dyke",
  // Somali
  "siil",
  "siilka",
  "siilkaaga",
  "guska",
  "futo",
  "futada",
  "qaxbo",
  "dhilo",
  "xaar",
  "addoon",
  "jareer",
  // Impersonation
  "admin",
  "administrator",
  "moderator",
  "mod",
  "staff",
  "support",
  "system",
  "shaxda",
];

export const NAME_FILTER_ALLOWED: readonly string[] = [
  "scunthorpe",
  "therapist",
  "swank",
  "shiitake",
  "shitake",
  "yamashita",
  "kinoshita",
];
