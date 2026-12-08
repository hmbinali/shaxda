import { chooseAction, createRng, playableActions } from "@shaxda/ai";
import {
  createInitialState,
  getActingPlayer,
  legalActions,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { coachTip, eventLine, hintAction } from "./coach";
import { after, markedPoints, sameAction } from "./lessonEngine";
import { quietAction } from "./sparring";

/**
 * Plays whole first games without the screen: a learner who follows the
 * coach half of the time, against the training partner. The coach must have
 * a line and a legal hint for every position such a game can reach.
 */
function playFirstGame(seed: number) {
  const rng = createRng(seed);
  let state: GameState = createInitialState("A");
  let plies = 0;
  while (state.phase !== "gameOver") {
    if (++plies > 2_000) throw new Error("the game did not end");
    const legal = playableActions(state);
    let action: GameAction;
    if (getActingPlayer(state) === "A") {
      const tip = coachTip(state);
      expect(tip.text.length).toBeGreaterThan(0);
      for (const marked of tip.actions)
        expect(legal.some((item) => sameAction(item, marked))).toBe(true);
      const hint = hintAction(state);
      expect(hint).not.toBeNull();
      expect(legal.some((item) => sameAction(item, hint!))).toBe(true);
      expect(markedPoints([hint!], null).length).toBe(1);
      action = rng() < 0.5 ? hint! : legal[Math.floor(rng() * legal.length)]!;
    } else {
      expect(["waiting", "blocked"]).toContain(coachTip(state).kind);
      expect(hintAction(state)).toBeNull();
      const turnSeed = Math.floor(rng() * 2 ** 32);
      action =
        quietAction(state, turnSeed) ??
        chooseAction(state, { level: "fudud", seed: turnSeed });
    }
    expect(legalActions(state).some((item) => sameAction(item, action))).toBe(
      true,
    );
    const next = after(state, action);
    const event = eventLine(state, action, next);
    if (event !== null) expect(event.length).toBeGreaterThan(0);
    state = next;
  }
  return { winner: state.winner, plies };
}

test("the coach has a line and a legal hint in every position of 12 whole games", () => {
  const results = Array.from({ length: 12 }, (_, seed) =>
    playFirstGame(seed + 1),
  );
  // A learner who follows the coach half of the time does not lose.
  const losses = results.filter(({ winner }) => winner === "B").length;
  expect(losses).toBe(0);
  const wins = results.filter(({ winner }) => winner === "A").length;
  expect(wins).toBeGreaterThanOrEqual(10);
  for (const { plies } of results) expect(plies).toBeLessThan(400);
}, 120_000);
