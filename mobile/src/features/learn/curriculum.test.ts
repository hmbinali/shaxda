import {
  POINT_IDS,
  legalActions,
  type GameState,
  type PlayerId,
} from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";
import { coreBeats, extraBeats, guideIds } from "./curriculum";
import {
  acceptedActions,
  after,
  interpretTap,
  markedPoints,
  opponentReply,
  ringedPoints,
  sameAction,
  type Beat,
} from "./lessonEngine";
import { positions } from "./positions";

const beats: readonly Beat[] = [...coreBeats, ...extraBeats];
const beat = (id: string) => beats.find((item) => item.id === id)!;
const stones = (state: GameState, player: PlayerId) =>
  POINT_IDS.filter((point) => state.board[point] === player).length;

/** Every position a beat can end in, over every choice the learner may make. */
function endings(lesson: Beat): GameState[] {
  const ends: GameState[] = [];
  function walk(state: GameState, index: number) {
    const step = lesson.steps[index];
    if (!step) {
      ends.push(state);
      return;
    }
    if (step.kind === "reply") {
      walk(after(state, opponentReply(step, state)), index + 1);
      return;
    }
    const legal = legalActions(state);
    const accepted = acceptedActions(step, state);
    expect(accepted.length).toBeGreaterThan(0);
    for (const action of accepted) {
      expect(legal.some((item) => sameAction(item, action))).toBe(true);
      expect(action.player).toBe("A");
    }
    if (step.mark !== "never") {
      expect(markedPoints(accepted, null).length).toBeGreaterThan(0);
      // A step never asks for a tap with nothing ringed.
      expect(ringedPoints(step, accepted, null).length).toBeGreaterThan(0);
    }
    for (const action of accepted) walk(after(state, action), index + 1);
  }
  walk(lesson.initial, 0);
  return ends;
}

test("the guided run teaches the ideas in the order a game meets them", () => {
  expect(guideIds).toEqual([
    "dhig",
    "jare",
    "buuxa",
    "dhaqaaq",
    "qabasho",
    "guul",
    "ciyaar",
  ]);
  expect(extraBeats.map(({ id }) => id)).toEqual(["irmaan", "xannibaad"]);
});

test.each(Object.entries(positions))(
  "the %s position is a valid game state",
  (_name, state) => {
    expect(gameStateSchema.parse(state)).toEqual(state);
  },
);

test.each(beats)(
  "$id: every choice is legal and every path reaches the end",
  (lesson) => {
    const ends = endings(lesson);
    expect(ends.length).toBeGreaterThan(0);
    for (const end of ends) {
      // A beat never stops in the middle of a capture.
      expect(end.phase).not.toBe("capture");
      if (lesson.id !== "guul") expect(end.phase).not.toBe("gameOver");
    }
  },
);

test("dhig accepts any empty point and answers each placement", () => {
  const [first] = beat("dhig").steps;
  if (first?.kind !== "do") throw new Error("expected a do step");
  const accepted = acceptedActions(first, positions.empty);
  expect(accepted).toHaveLength(24);
  // Only the corners of the outer square are ringed, and each is accepted.
  expect(markedPoints(accepted, null)).toHaveLength(24);
  expect(ringedPoints(first, accepted, null)).toEqual(["O1", "O3", "O5", "O7"]);
  // A suggested point that is taken is no longer ringed.
  const taken = after(
    after(positions.empty, { type: "place", player: "A", point: "I1" }),
    { type: "place", player: "B", point: "O3" },
  );
  expect(ringedPoints(first, acceptedActions(first, taken), null)).toEqual([
    "O1",
    "O5",
    "O7",
  ]);
  for (const end of endings(beat("dhig"))) {
    expect(stones(end, "A")).toBe(2);
    expect(stones(end, "B")).toBe(2);
    expect(end.phase).toBe("placement");
  }
});

test("jare completes the top side, then blocks the opponent's line", () => {
  const [end] = endings(beat("jare"));
  expect(endings(beat("jare"))).toHaveLength(1);
  expect(end?.firstAdvantage).toBe("A");
  expect(["O1", "O2", "O3", "M7"].map((p) => end?.board[p as "O1"])).toEqual([
    "A",
    "A",
    "A",
    "A",
  ]);
  expect([end?.board.M5, end?.board.M6]).toEqual(["B", "B"]);
});

test("buuxa fills the board, removes one stone each and reaches movement", () => {
  const ends = endings(beat("buuxa"));
  // Two last points, then any of the twelve opposing stones.
  expect(ends).toHaveLength(24);
  for (const end of ends) {
    expect(end.phase).toBe("movement");
    expect(end.currentPlayer).toBe("A");
    expect(stones(end, "A")).toBe(11);
    expect(stones(end, "B")).toBe(11);
    // The learner can always make the first move.
    expect(
      legalActions(end).some(
        (action) => action.type === "move" && action.player === "A",
      ),
    ).toBe(true);
  }
});

test("dhaqaaq never ends in a capture, whatever the learner moves", () => {
  const ends = endings(beat("dhaqaaq"));
  expect(ends.length).toBeGreaterThan(4);
  for (const end of ends) expect(end.phase).toBe("movement");
});

test("qabasho has exactly one jare move, then any capture", () => {
  const lesson = beat("qabasho");
  const [find] = lesson.steps;
  if (find?.kind !== "do") throw new Error("expected a do step");
  expect(acceptedActions(find, lesson.initial)).toEqual([
    { type: "move", player: "A", from: "O4", to: "O3" },
  ]);
  const ends = endings(lesson);
  expect(ends).toHaveLength(5);
  for (const end of ends) expect(stones(end, "B")).toBe(4);
});

test("guul opens, closes and wins by leaving the opponent two stones", () => {
  const ends = endings(beat("guul"));
  expect(ends).toHaveLength(3);
  for (const end of ends) {
    expect(end.phase).toBe("gameOver");
    expect(end.winner).toBe("A");
    expect(end.endReason).toBe("opponentBelowThree");
  }
});

test("irmaan closes however the opponent answers, and xannibaad frees the opponent", () => {
  const irmaan = beat("irmaan");
  const close = irmaan.steps[1];
  if (close?.kind !== "do") throw new Error("expected a do step");
  // Try every defence, not only the scripted one.
  const defences = legalActions(irmaan.initial).filter(
    (action) => action.type === "move",
  );
  expect(defences.length).toBeGreaterThan(1);
  for (const defence of defences) {
    const state = after(irmaan.initial, defence);
    expect(acceptedActions(close, state)).toEqual([
      { type: "move", player: "A", from: "M2", to: "O2" },
    ]);
  }

  const blocked = beat("xannibaad");
  expect(blocked.initial.currentPlayer).toBe("B");
  expect(
    legalActions(blocked.initial).every(
      (action) => action.type === "resign" || action.player === "A",
    ),
  ).toBe(true);
  for (const end of endings(blocked)) expect(end.phase).toBe("movement");
});

test("a tap is applied, kept as a selection, or sent back with a reason", () => {
  const lesson = beat("guul");
  const [open] = lesson.steps;
  if (open?.kind !== "do") throw new Error("expected a do step");
  const state = lesson.initial;
  const accepted = acceptedActions(open, state);
  expect(markedPoints(accepted, null)).toEqual(["O2"]);
  expect(markedPoints(accepted, "O2")).toEqual(["M2"]);
  expect(interpretTap(state, accepted, null, "O2")).toEqual({
    type: "select",
    point: "O2",
  });
  expect(interpretTap(state, accepted, "O2", "M2")).toEqual({
    type: "apply",
    action: { type: "move", player: "A", from: "O2", to: "M2" },
  });
  expect(interpretTap(state, accepted, "O2", "O2")).toEqual({
    type: "deselect",
  });
  // M7 may move under the rules, but this step is about the jare.
  expect(interpretTap(state, accepted, null, "M7")).toEqual({
    type: "offScript",
  });
  // An opposing stone can never be chosen.
  expect(interpretTap(state, accepted, null, "O6")).toEqual({
    type: "invalid",
    reason: "selectMovablePiece",
  });
});
