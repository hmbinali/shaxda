import {
  applyAction,
  createInitialState,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { learningActionScripts } from "@shaxda/shared";
import { classifyActionFeedback } from "./classifyActionFeedback";

function step(before: GameState, action: GameAction) {
  const result = applyAction(before, action);
  if (!result.ok) throw new Error(result.error);
  return {
    state: result.state,
    cues: classifyActionFeedback(before, action, result.state),
  };
}

test("the placement that earns first advantage adds the jare cue", () => {
  let state = createInitialState("A");
  for (const point of ["O1", "M1", "O2", "M2"] as const) {
    const placed = step(state, {
      type: "place",
      player: state.currentPlayer,
      point,
    });
    expect(placed.cues).toEqual(["place"]);
    state = placed.state;
  }
  const jare = step(state, { type: "place", player: "A", point: "O3" });
  expect(jare.state.phase).toBe("placement");
  expect(jare.cues).toEqual(["place", "jare"]);
  expect(
    step(jare.state, { type: "place", player: "B", point: "M3" }).cues,
  ).toEqual(["place"]);
});

test("a jare that is opened and reformed cues both scoring moves", () => {
  const script = learningActionScripts.repeatedJareIrmaan;
  let state = script.initialState;
  const cues = script.actions.map((action) => {
    const result = step(state, action);
    state = result.state;
    return result.cues;
  });
  expect(cues).toEqual([
    ["move", "jare"],
    ["capture"],
    ["move"],
    ["move"],
    ["move"],
    ["move", "jare"],
  ]);
});
