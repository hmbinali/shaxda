import { describe, expect, it } from "vitest";
import { siteContent } from "../index";

describe("Somali progression copy", () => {
  const progression = siteContent.so.progression;

  it("provides every G1 §7 label and preserves the templates and weekly spelling", () => {
    const label = expect.stringMatching(/\S/);

    expect(progression).toMatchObject({
      tabs: { play: label, rank: label, me: label },
      title: { bilow: label, tartame: label, xeeldheere: label },
      points: { label, count: "{n} dhibco", ratedOnly: label },
      level: {
        label: "Heerka {n}",
        progress: "{n} / {m} dhibco",
        remaining: "{n} dhibco ayaa u dhiman",
        next: "Heerka {n}: {board} iyo {stones}",
      },
      board: {
        filter: { day: label, week: "Todobaad", month: label, all: label },
        heading: { day: label, week: label, month: label },
        yourPlace: label,
        allTimeRank: label,
        empty: label,
      },
      picker: {
        title: label,
        boards: label,
        stones: label,
        current: label,
        open: label,
        chosen: label,
        openCount: "{n} / 10 furan",
        offline: label,
        signIn: label,
      },
      share: { invite: label, win: label, player: label },
      result: { opponentLeft: "{name} waxaa u haray {n} dhagax" },
      menu: { title: label, sound: label, vibration: label },
    });
  });

  // The shared package tests BOARD_IDS and STONE_IDS against the same G1 §3.2 order.
  it("names all ten boards in level order", () => {
    expect(Object.entries(progression.boards)).toEqual([
      ["asal", "Asal"],
      ["alwaax", "Alwaax"],
      ["bacaad", "Bacaad"],
      ["sabuurad", "Sabuurad"],
      ["dheri", "Dheri"],
      ["dermo", "Dermo"],
      ["badweyn", "Badweyn"],
      ["marmar", "Marmar"],
      ["habeen", "Habeen"],
      ["dahab", "Dahab"],
    ]);
  });

  it("names all ten stone sets in level order", () => {
    expect(Object.entries(progression.stones)).toEqual([
      ["qori", "Qori"],
      ["quruurux", "Quruurux"],
      ["dhoobo", "Dhoobo"],
      ["aleel", "Aleel"],
      ["kuul", "Kuul"],
      ["foox", "Foox"],
      ["quraarad", "Quraarad"],
      ["luul", "Luul"],
      ["xiddig", "Xiddig"],
      ["dahab", "Dahab"],
    ]);
  });
});
