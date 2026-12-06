import { describe, expect, it } from "vitest";
import {
  greedyBot,
  levelBot,
  lookAheadBot,
  playGame,
  playMatch,
  randomBot,
} from "./arena";

describe("playGame", () => {
  it("plays a full game to a result", () => {
    const result = playGame(
      { A: greedyBot, B: randomBot },
      { starting: "A", seed: 1 },
    );

    expect(result.endReason).not.toBeNull();
    // 24 placements and 2 initial removals come before any movement.
    expect(result.plies).toBeGreaterThan(26);
  });

  it("replays the same game for the same seed", () => {
    const bots = { A: greedyBot, B: randomBot };
    const options = { starting: "B", seed: 5, openingRandomPlies: 2 } as const;

    expect(playGame(bots, options)).toEqual(playGame(bots, options));
  });
});

describe("playMatch", () => {
  it("accounts for every game", () => {
    const result = playMatch(greedyBot, randomBot, { games: 8, seed: 2 });

    expect(result.wins + result.draws + result.losses).toBe(8);
    expect(result.score).toBe((result.wins + result.draws / 2) / 8);
    expect(result.averagePlies).toBeGreaterThan(26);
  });
});

// Strength gates from docs/specs/ai-opponent.md §6. The games are fully
// seeded, so these results only change when the AI changes.
describe("strength", { timeout: 60_000 }, () => {
  it("fudud beats random play", () => {
    const result = playMatch(levelBot("fudud"), randomBot, {
      games: 10,
      seed: 3,
      openingRandomPlies: 2,
    });

    expect(result.wins).toBeGreaterThanOrEqual(9);
  });

  it("fudud loses to a bot that looks two actions ahead", () => {
    const result = playMatch(levelBot("fudud"), lookAheadBot(2), {
      games: 10,
      seed: 4,
      openingRandomPlies: 2,
    });

    expect(result.losses).toBeGreaterThanOrEqual(6);
  });

  it("adag beats fudud even on a small budget", () => {
    const result = playMatch(levelBot("adag", 2_000), levelBot("fudud"), {
      games: 6,
      seed: 5,
      openingRandomPlies: 2,
    });

    expect(result.wins).toBeGreaterThanOrEqual(5);
  });
});
