import {
  NAME_FILTER_ALLOWED,
  NAME_FILTER_STEMS,
  NAME_FILTER_TOKENS,
} from "./name-filter-words";

// Letters and symbols that are drawn like Latin letters. Digits are kept
// apart: `ali123` must read as the word `ali`, but `f4ck` as `fack`.
const LOOKALIKE_LETTERS: Readonly<Record<string, string>> = {
  "@": "a",
  $: "s",
  "!": "i",
  "|": "i",
  // Cyrillic
  а: "a",
  в: "b",
  е: "e",
  ё: "e",
  з: "z",
  і: "i",
  ї: "i",
  ј: "j",
  к: "k",
  м: "m",
  н: "h",
  о: "o",
  р: "p",
  с: "c",
  ѕ: "s",
  т: "t",
  у: "y",
  х: "x",
  ь: "b",
  // Greek
  α: "a",
  β: "b",
  ε: "e",
  η: "n",
  ι: "i",
  κ: "k",
  ν: "v",
  ο: "o",
  ρ: "p",
  τ: "t",
  υ: "u",
  χ: "x",
};

const LOOKALIKE_DIGITS: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
};

function mapChars(value: string, table: Readonly<Record<string, string>>) {
  let out = "";
  for (const char of value) out += table[char] ?? char;
  return out;
}

function hasDoubledLetter(word: string): boolean {
  return /(.)\1/.test(word);
}

// Spellings that stretch a word: `fuuuck`, `faggggot`, `fuuck`.
function stretchedForms(value: string): { all: string[]; single: string } {
  return {
    all: [
      value,
      value.replace(/(.)\1{2,}/g, "$1"),
      value.replace(/(.)\1{2,}/g, "$1$1"),
    ],
    // Every run collapsed to one letter. Compare it only against words that
    // have no doubled letter, so that `as` never reads as `ass`.
    single: value.replace(/(.)\1+/g, "$1"),
  };
}

const STEMS = NAME_FILTER_STEMS;
const SINGLE_STEMS = STEMS.filter((stem) => !hasDoubledLetter(stem));
const TOKENS = new Set(NAME_FILTER_TOKENS);
const SINGLE_TOKENS = new Set(
  NAME_FILTER_TOKENS.filter((token) => !hasDoubledLetter(token)),
);

function containsStem(joined: string): boolean {
  let haystack = joined;
  for (const allowed of NAME_FILTER_ALLOWED) {
    haystack = haystack.replaceAll(allowed, "_");
  }
  const { all, single } = stretchedForms(haystack);
  return (
    all.some((form) => STEMS.some((stem) => form.includes(stem))) ||
    SINGLE_STEMS.some((stem) => single.includes(stem))
  );
}

function containsToken(text: string): boolean {
  for (const word of text.split(/[^a-z]+/)) {
    if (word.length === 0) continue;
    const { all, single } = stretchedForms(word);
    if (all.some((form) => TOKENS.has(form)) || SINGLE_TOKENS.has(single)) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a chosen name (a username or a guest display name) passes the
 * offensive-name filter. Apply it where a name is chosen, never where an
 * existing name is looked up: see docs/mobile/release/ugc-safety.md §3.
 */
export function isNameAllowed(value: string): boolean {
  const base = mapChars(
    value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase(),
    LOOKALIKE_LETTERS,
  );
  const withDigits = mapChars(base, LOOKALIKE_DIGITS);
  const joined = withDigits.replace(/[^a-z]/g, "");

  return !(
    containsStem(joined) ||
    containsToken(base) ||
    containsToken(withDigits)
  );
}
