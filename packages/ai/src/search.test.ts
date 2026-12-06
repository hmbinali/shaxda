import { describe, expect, it } from "vitest";
import {
  applyAction,
  createInitialState,
  legalActions,
} from "@shaxda/game-engine";
import { createRng } from "./rng";
import {
  WIN_SCORE,
  findBestAction,
  playableActions,
  scoreActions,
} from "./search";
import { apply, movementState } from "./test-support";

const LIMITS = { maxDepth: 6, maxNodes: 50_000 };

describe("findBestAction", () => {
  it("takes a jare that is available now", () => {
    // O4 → O3 completes O1-O2-O3.
    const state = movementState(
      { A: ["O1", "O2", "O4", "M3"], B: ["I4", "I6", "I8", "M5", "M8"] },
      "A",
    );

    const { action } = findBestAction(state, LIMITS, createRng(1));

    expect(action).toEqual({ type: "move", player: "A", from: "O4", to: "O3" });
  });

  it("blocks the opponent's jare", () => {
    // B threatens I6 → M6 to complete M5-M6-M7. Only O6 → M6 stops it.
    const state = movementState(
      { A: ["O6", "O1", "O3", "I1"], B: ["M5", "M7", "I6"] },
      "A",
    );

    const { action } = findBestAction(state, LIMITS, createRng(1));

    expect(action).toEqual({ type: "move", player: "A", from: "O6", to: "M6" });
  });

  it("finishes the game when a jare leaves the opponent below three", () => {
    let state = movementState(
      { A: ["O1", "O2", "O4", "M3"], B: ["I4", "I6", "I8"] },
      "A",
    );

    const move = findBestAction(state, LIMITS, createRng(1));
    expect(move.action).toEqual({
      type: "move",
      player: "A",
      from: "O4",
      to: "O3",
    });
    expect(move.score).toBeGreaterThan(WIN_SCORE - 100);

    state = apply(state, move.action);
    expect(state.phase).toBe("capture");

    state = apply(state, findBestAction(state, LIMITS, createRng(1)).action);
    expect(state.phase).toBe("gameOver");
    expect(state.winner).toBe("A");
  });

  it("captures a piece that removes the opponent's jare threat", () => {
    // After A's jare, B still threatens I6 → M6 (M5-M6-M7).
    const beforeJare = movementState(
      { A: ["O1", "O2", "O4", "I1"], B: ["M5", "M7", "I6", "I3", "O7"] },
      "A",
    );
    const state = apply(beforeJare, {
      type: "move",
      player: "A",
      from: "O4",
      to: "O3",
    });
    expect(state.phase).toBe("capture");

    const { action } = findBestAction(state, LIMITS, createRng(1));

    expect(action.type).toBe("capture");
    expect(["M5", "M7", "I6"]).toContain(
      action.type === "capture" ? action.point : null,
    );
  });

  it("makes room when the opponent is blocked", () => {
    // B is to move but every B piece is boxed in, so A must make space
    // without forming a jare (docs/shaxda_game.md §18).
    const state = movementState(
      { A: ["I8", "M2", "I4", "O5", "O6"], B: ["I1", "I2", "I3"] },
      "B",
    );

    const { action } = findBestAction(state, LIMITS, createRng(1));

    expect(action.player).toBe("A");
    expect(action.type).toBe("move");
    expect(legalActions(state)).toContainEqual(action);
    expect(applyAction(state, action).ok).toBe(true);
  });

  it("plays a forced move without searching", () => {
    // A's only legal move is I3 → I4.
    const state = movementState(
      { A: ["I1", "I2", "I3"], B: ["I8", "M2", "O5", "O6"] },
      "A",
    );

    const outcome = findBestAction(state, LIMITS, createRng(1));

    expect(outcome.action).toEqual({
      type: "move",
      player: "A",
      from: "I3",
      to: "I4",
    });
    expect(outcome.nodes).toBe(0);
  });

  it("stays inside the node budget and still answers", () => {
    const state = createInitialState("A");

    const outcome = findBestAction(
      state,
      { maxDepth: 64, maxNodes: 500 },
      createRng(3),
    );

    expect(outcome.nodes).toBeLessThanOrEqual(500);
    expect(applyAction(state, outcome.action).ok).toBe(true);
  });

  it("looks deeper with a larger budget", () => {
    const state = createInitialState("A");

    const small = findBestAction(
      state,
      { maxDepth: 64, maxNodes: 500 },
      createRng(3),
    );
    const large = findBestAction(
      state,
      { maxDepth: 64, maxNodes: 20_000 },
      createRng(3),
    );

    expect(large.depth).toBeGreaterThan(small.depth);
  });

  it("stops when the host says time is up", () => {
    const state = createInitialState("A");

    const outcome = findBestAction(
      state,
      { maxDepth: 64, maxNodes: 1_000_000, timeUp: () => true },
      createRng(3),
    );

    expect(outcome.nodes).toBeLessThan(2_000);
    expect(applyAction(state, outcome.action).ok).toBe(true);
  });

  it("gives the same answer for the same seed", () => {
    const state = createInitialState("B");
    const limits = { maxDepth: 4, maxNodes: 5_000 };

    const first = findBestAction(state, limits, createRng(42));
    const second = findBestAction(state, limits, createRng(42));

    expect(second).toEqual(first);
  });

  it("refuses a finished game", () => {
    const finished = apply(createInitialState("A"), {
      type: "resign",
      player: "A",
    });

    expect(() => findBestAction(finished, LIMITS, createRng(1))).toThrow(
      /game is over/,
    );
  });
});

describe("playableActions", () => {
  it("never offers resignation", () => {
    const state = createInitialState("A");

    expect(playableActions(state)).toHaveLength(24);
    expect(
      playableActions(state).some((action) => action.type === "resign"),
    ).toBe(false);
  });
});

describe("scoreActions", () => {
  it("scores every playable action and ranks the jare first", () => {
    const state = movementState(
      { A: ["O1", "O2", "O4", "M3"], B: ["I4", "I6", "I8", "M5", "M8"] },
      "A",
    );

    const scored = scoreActions(state, 1);
    const best = scored.reduce((top, entry) =>
      entry.score > top.score ? entry : top,
    );

    expect(scored).toHaveLength(playableActions(state).length);
    expect(best.action).toEqual({
      type: "move",
      player: "A",
      from: "O4",
      to: "O3",
    });
  });
});
