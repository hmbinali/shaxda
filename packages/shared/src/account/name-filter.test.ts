import { describe, expect, it } from "vitest";
import { isNameAllowed, suggestUsernames } from "./index";

describe("isNameAllowed", () => {
  it.each([
    "maxamed",
    "cabdi_99",
    "Xaliimo",
    "Faadumo Cali",
    "hodan",
    "ayaan_2026",
    "jare_master",
    "irmaan",
    "cabdi_shaxda", // fans may use the game's name
    "shax_ciyaaryahan",
    "doqon", // mild banter stays allowed
    "nacas",
    // Innocent words that contain a blocked term
    "scunthorpe",
    "therapist",
    "classic",
    "cocktail",
    "assassin",
    "dickens",
    "nazir",
    "siilaanyo",
    "badminton",
    "yamashita",
    "as",
    "gus",
    "Ali 🙂",
    "علي",
  ])("allows %s", (name) => {
    expect(isNameAllowed(name)).toBe(true);
  });

  it.each([
    // English profanity, in the spellings people use to slip past a list
    "fuck",
    "FUCK",
    "f.u.c.k",
    "f_u_c_k",
    "fuuuuck",
    "fuuck",
    "fúck",
    "ｆｕｃｋ",
    "phat_fuck99",
    "bigcunt",
    "sh1t",
    "a55",
    "ass_hat",
    "assss",
    "s3x",
    "рorn", // Cyrillic р
    "ѕlut", // Cyrillic ѕ
    // Slurs
    "n1gg3r",
    "f4ggot",
    "faggggot",
    "retard_7",
    // Somali
    "wasmo",
    "W4SMO",
    "wasmooyin",
    "qaxbad_1",
    "siil",
    "siil_ka",
    "dhillo",
    "khaniis",
    "xaar",
    // Impersonation
    "admin_ali",
    "shaxda_support",
    "maamulka",
    "officialali",
  ])("blocks %s", (name) => {
    expect(isNameAllowed(name)).toBe(false);
  });
});

describe("suggestUsernames with the name filter", () => {
  it("falls back to `player` when the email local part is blocked", () => {
    const names = suggestUsernames("wasmo.lover@example.com", 3, () => 0.5);
    expect(names).toHaveLength(3);
    for (const name of names) {
      expect(name.startsWith("player")).toBe(true);
      expect(isNameAllowed(name)).toBe(true);
    }
  });
});
