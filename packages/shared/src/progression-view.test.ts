import { describe, expect, it } from "vitest";
import { playerRatingReadSchema, playerRatingViewSchema } from "@shaxda/shared";
import { ownerProgressFixtures } from "@shaxda/shared/progression-fixtures";
import {
  BOARD_IDS,
  STONE_IDS,
  ownerProgressSchema,
  playerProgressViewSchema,
  playerRatingWithProgressSchema,
} from "@shaxda/shared/progression-view";

describe("equipment ids", () => {
  it("lists the ten boards and stones in Heerka order", () => {
    expect(BOARD_IDS).toEqual([
      "asal",
      "alwaax",
      "bacaad",
      "sabuurad",
      "dheri",
      "dermo",
      "badweyn",
      "marmar",
      "habeen",
      "dahab",
    ]);
    expect(STONE_IDS).toEqual([
      "qori",
      "quruurux",
      "dhoobo",
      "aleel",
      "kuul",
      "foox",
      "quraarad",
      "luul",
      "xiddig",
      "dahab",
    ]);
  });
});

describe("owner progress", () => {
  const { provisional, expert } = ownerProgressFixtures;

  it.each(["newcomer", "provisional", "designSample", "expert"] as const)(
    "parses the %s fixture",
    (name) => {
      const fixture = ownerProgressFixtures[name];
      expect(ownerProgressSchema.parse(fixture)).toEqual(fixture);
    },
  );

  it.each([
    ["a mismatched level", { level: 3 }],
    ["a wrong next threshold", { nextAt: 45 }],
    ["a locked board", { equipped: { board: "sabuurad", stones: "qori" } }],
    ["a locked stone", { equipped: { board: "alwaax", stones: "dhoobo" } }],
    ["an unknown board", { equipped: { board: "qori", stones: "qori" } }],
    ["an unknown stone", { equipped: { board: "asal", stones: "asal" } }],
    ["an extra key", { rating: 1500 }],
    [
      "an extra equipped key",
      { equipped: { ...provisional.equipped, other: true } },
    ],
    ["a blank first name", { firstName: "   " }],
    ["a first name over 64 characters", { firstName: "a".repeat(65) }],
    ["a wrong version", { progressionV: 2 }],
    ["a negative timestamp", { asOf: -1 }],
  ] as const)("rejects %s", (_, overrides) => {
    expect(
      ownerProgressSchema.safeParse({ ...provisional, ...overrides }).success,
    ).toBe(false);
  });

  it("requires a null next threshold at Heerka 10", () => {
    expect(
      ownerProgressSchema.safeParse({ ...expert, nextAt: 400 }).success,
    ).toBe(false);
  });

  it("trims the owner's first name", () => {
    expect(
      ownerProgressSchema.parse({ ...provisional, firstName: " Cali " })
        .firstName,
    ).toBe("Cali");
  });
});

describe("public progress", () => {
  const progress = { title: "tartame", dhibco: 52, level: 4 };

  it("accepts the public fields at the derived level", () => {
    expect(playerProgressViewSchema.parse(progress)).toEqual(progress);
  });

  it.each([
    ["a mismatched level", { level: 5 }],
    ["negative dhibco", { dhibco: -1 }],
    ["fractional dhibco", { dhibco: 52.5 }],
    ["an owner-only field", { firstName: "Cali" }],
  ] as const)("rejects %s", (_, overrides) => {
    expect(
      playerProgressViewSchema.safeParse({ ...progress, ...overrides }).success,
    ).toBe(false);
  });
});

describe.each([
  [
    { rated: true, rating: 1500, provisional: false },
    ownerProgressFixtures.designSample,
  ],
  [{ rated: false }, ownerProgressFixtures.newcomer],
] as const)("rating response for %o", (rating, { title, dhibco, level }) => {
  const response = { ...rating, title, dhibco, level };

  it("accepts the original and extended public records", () => {
    expect(playerRatingWithProgressSchema.parse(rating)).toEqual(rating);
    expect(playerRatingWithProgressSchema.parse(response)).toEqual(response);
  });

  it("keeps the extended response readable by existing clients", () => {
    expect(playerRatingReadSchema.parse(response)).toEqual(rating);
    expect(playerRatingViewSchema.safeParse(response).success).toBe(false);
  });

  it.each([
    { title, dhibco },
    { title, level },
    { dhibco, level },
    { title, dhibco, level: level + 1 },
    { title, dhibco, level, firstName: "Cali" },
  ])("rejects invalid public progression fields %o", (fields) => {
    expect(
      playerRatingWithProgressSchema.safeParse({ ...rating, ...fields })
        .success,
    ).toBe(false);
  });
});
