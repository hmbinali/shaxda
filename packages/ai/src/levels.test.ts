import { describe, expect, it } from "vitest";
import { applyAction, createInitialState } from "@shaxda/game-engine";
import type { GameAction, Phase } from "@shaxda/game-engine";
import { AI_LEVELS, chooseAction } from "./levels";
import { createRng } from "./rng";
import { playableActions } from "./search";
import { apply, movementState } from "./test-support";

describe("chooseAction", () => {
  it(
    "returns a legal action at every level in every phase",
    {
      timeout: 60_000,
    },
    () => {
      const rng = createRng(11);
      const phases = new Set<Phase>();
      let checked = 0;

      for (let game = 0; game < 8; game += 1) {
        let state = createInitialState(game % 2 === 0 ? "A" : "B");
        let ply = 0;

        while (state.phase !== "gameOver") {
          const seed = game * 10_000 + ply;
          let easy: GameAction | null = null;

          // The short phases are always checked; the long ones are sampled.
          if (
            state.phase === "initialRemoval" ||
            state.phase === "capture" ||
            ply % 3 === game % 3
          ) {
            for (const level of AI_LEVELS) {
              const action = chooseAction(state, {
                level,
                seed,
                maxNodes: 300,
              });

              expect(action.type).not.toBe("resign");
              expect(applyAction(state, action).ok).toBe(true);
              if (level === "fudud") easy = action;
            }
            phases.add(state.phase);
            checked += 1;
          }

          // Advance with a mix of AI and random play to reach varied positions.
          const actions = playableActions(state);
          const random = actions[Math.floor(rng() * actions.length)];
          const action = easy !== null && rng() < 0.5 ? easy : random;
          if (action === undefined) break;
          state = apply(state, action);
          ply += 1;
        }
      }

      expect([...phases].sort()).toEqual([
        "capture",
        "initialRemoval",
        "movement",
        "placement",
      ]);
      expect(checked).toBeGreaterThan(150);
    },
  );

  it("gives the same action for the same seed", () => {
    const state = createInitialState("A");

    for (const level of AI_LEVELS) {
      const options = { level, seed: 99, maxNodes: 2_000 };

      expect(chooseAction(state, options)).toEqual(
        chooseAction(state, options),
      );
    }
  });

  it("varies its play across seeds", () => {
    const state = createInitialState("A");

    for (const level of AI_LEVELS) {
      const points = new Set<string>();

      for (let seed = 0; seed < 20; seed += 1) {
        const action = chooseAction(state, { level, seed, maxNodes: 500 });
        if (action.type === "place") points.add(action.point);
      }

      expect(points.size).toBeGreaterThan(1);
    }
  });

  it("moves for the other player when the player to move is blocked", () => {
    const state = movementState(
      { A: ["I8", "M2", "I4", "O5", "O6"], B: ["I1", "I2", "I3"] },
      "B",
    );

    for (const level of AI_LEVELS) {
      const action = chooseAction(state, { level, seed: 3, maxNodes: 2_000 });

      expect(action.player).toBe("A");
      expect(applyAction(state, action).ok).toBe(true);
    }
  });

  it("refuses a finished game", () => {
    const finished = apply(createInitialState("A"), {
      type: "resign",
      player: "A",
    });

    for (const level of AI_LEVELS) {
      expect(() => chooseAction(finished, { level, seed: 1 })).toThrow(
        /game is over/,
      );
    }
  });
});

describe("fudud", () => {
  // O4 → O3 completes O1-O2-O3.
  const jareOnOffer = movementState(
    { A: ["O1", "O2", "O4", "M3"], B: ["I4", "I6", "I8", "M5", "M8"] },
    "A",
  );
  // B threatens I6 → M6; only O6 → M6 blocks it.
  const threatened = movementState(
    { A: ["O6", "O1", "O3", "I1"], B: ["M5", "M7", "I6"] },
    "A",
  );

  function share(
    state: typeof jareOnOffer,
    wanted: { from: string; to: string },
  ): number {
    let hits = 0;

    for (let seed = 0; seed < 200; seed += 1) {
      const action = chooseAction(state, { level: "fudud", seed });
      if (
        action.type === "move" &&
        action.from === wanted.from &&
        action.to === wanted.to
      ) {
        hits += 1;
      }
    }

    return hits / 200;
  }

  it("almost always takes its own jare", () => {
    expect(share(jareOnOffer, { from: "O4", to: "O3" })).toBeGreaterThan(0.9);
  });

  it("misses the opponent's threat about half the time", () => {
    const blocked = share(threatened, { from: "O6", to: "M6" });

    expect(blocked).toBeGreaterThan(0.35);
    expect(blocked).toBeLessThan(0.8);
  });
});

describe("adag", () => {
  // A fixed node budget decides the answer, so the clock only limits how long
  // ten 5,000-node searches may take on a loaded machine.
  it("always blocks a jare threat it can stop", { timeout: 60_000 }, () => {
    const threatened = movementState(
      { A: ["O6", "O1", "O3", "I1"], B: ["M5", "M7", "I6"] },
      "A",
    );

    for (let seed = 0; seed < 10; seed += 1) {
      expect(
        chooseAction(threatened, { level: "adag", seed, maxNodes: 5_000 }),
      ).toEqual({ type: "move", player: "A", from: "O6", to: "M6" });
    }
  });

  it("answers within a time budget on a slow clock", () => {
    const state = createInitialState("A");
    let clock = 0;

    // Every look at the clock costs 10 ms, so a 5 ms budget is spent at once.
    const action = chooseAction(state, {
      level: "adag",
      seed: 1,
      timeBudgetMs: 5,
      now: () => (clock += 10),
    });

    expect(applyAction(state, action).ok).toBe(true);
    expect(clock).toBeLessThan(100);
  });
});
