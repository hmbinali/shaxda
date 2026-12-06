import { describe, expect, it } from "vitest";
import { createInitialState } from "@shaxda/game-engine";
import type { GameState } from "@shaxda/game-engine";
import { evaluate, features } from "./evaluate";
import { createRng } from "./rng";
import { playableActions } from "./search";
import { apply, movementState } from "./test-support";

/** Positions from random play, covering every phase. */
function samplePositions(seed: number, games: number): GameState[] {
  const rng = createRng(seed);
  const positions: GameState[] = [];

  for (let game = 0; game < games; game += 1) {
    let state = createInitialState(game % 2 === 0 ? "A" : "B");

    while (state.phase !== "gameOver") {
      positions.push(state);
      const actions = playableActions(state);
      const action = actions[Math.floor(rng() * actions.length)];
      if (action === undefined) break;
      state = apply(state, action);
    }
  }

  return positions;
}

describe("features", () => {
  it("counts pieces and free neighbouring points", () => {
    const state = movementState({ A: ["O1", "M2"], B: ["O2"] }, "A");

    // O1 can reach O8; M2 can reach M1, M3, and I2. O2 blocks the rest.
    expect(features(state.board, "A")).toMatchObject({
      pieces: 2,
      mobility: 4,
    });
  });

  it("tells a closable pair from a quiet one", () => {
    // O1-O2 with O3 empty; O4 can step into O3.
    const closable = movementState({ A: ["O1", "O2", "O4"], B: [] }, "A");
    // Same pair, but no own piece next to O3.
    const quiet = movementState({ A: ["O1", "O2", "O5"], B: [] }, "A");

    expect(features(closable.board, "A")).toMatchObject({
      pairs: 1,
      closablePairs: 1,
    });
    expect(features(quiet.board, "A")).toMatchObject({
      pairs: 1,
      closablePairs: 0,
    });
  });

  it("does not count a pair the opponent already blocks", () => {
    const state = movementState({ A: ["O1", "O2"], B: ["O3"] }, "A");

    expect(features(state.board, "A").pairs).toBe(0);
  });

  it("sees a jare the opponent cannot stop from re-forming", () => {
    // O3 can step to O4 and back; no B piece is next to O3.
    const state = movementState(
      { A: ["O1", "O2", "O3"], B: ["O8", "M2"] },
      "A",
    );

    expect(features(state.board, "A")).toMatchObject({
      protectedJare: 1,
      openableJare: 0,
    });
  });

  it("sees a jare whose reopening the opponent can block", () => {
    // Only M2 can step out (to O2), and B on I2 can then take M2.
    const state = movementState(
      { A: ["M1", "M2", "M3"], B: ["M8", "M4", "I2"] },
      "A",
    );

    expect(features(state.board, "A")).toMatchObject({
      protectedJare: 0,
      openableJare: 1,
    });
  });

  it("ignores a jare that cannot open at all", () => {
    const state = movementState(
      { A: ["O1", "O2", "O3"], B: ["O8", "M2", "O4"] },
      "A",
    );

    expect(features(state.board, "A")).toMatchObject({
      protectedJare: 0,
      openableJare: 0,
    });
  });
});

describe("evaluate", () => {
  it("scores one player as the exact opposite of the other", () => {
    for (const state of samplePositions(5, 6)) {
      expect(evaluate(state, "A") + evaluate(state, "B")).toBe(0);
    }
  });

  it("is level on the empty board", () => {
    expect(evaluate(createInitialState("A"), "A")).toBe(0);
  });

  it("prefers having more pieces", () => {
    const ahead = movementState(
      { A: ["O1", "O3", "O5", "O7"], B: ["I1", "I3", "I5"] },
      "A",
    );

    expect(evaluate(ahead, "A")).toBeGreaterThan(0);
    expect(evaluate(ahead, "B")).toBeLessThan(0);
  });

  it("values a protected jare above an ordinary one", () => {
    const guarded = movementState(
      { A: ["O1", "O2", "O3"], B: ["I1", "I3", "I5"] },
      "A",
    );
    const blockable = movementState(
      { A: ["M1", "M2", "M3"], B: ["M8", "M4", "I2"] },
      "A",
    );

    expect(features(guarded.board, "A").protectedJare).toBe(1);
    expect(features(blockable.board, "A").openableJare).toBe(1);
    expect(evaluate(guarded, "A")).toBeGreaterThan(evaluate(blockable, "A"));
  });
});
