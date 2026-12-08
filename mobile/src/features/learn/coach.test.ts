import { applyAction, legalActions, type GameState } from "@shaxda/game-engine";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { blockedPlayerFixture, initialRemovalFixture } from "@shaxda/shared";
import {
  blockingMoves,
  blockingPlacements,
  coachTip,
  eventLine,
  hintAction,
  jareChances,
  opponentThreatens,
} from "./coach";
import { after, sameAction } from "./lessonEngine";
import { movementPosition, positions } from "./positions";
import { QUIET_SHARE, quietAction } from "./sparring";

const copy = learnOnboarding.game;
const flip = (state: GameState): GameState => ({
  ...state,
  currentPlayer: state.currentPlayer === "A" ? "B" : "A",
});

/** The same stones with the owners exchanged; the player to move stays. */
const swapSeats = (state: GameState): GameState => ({
  ...state,
  board: Object.fromEntries(
    Object.entries(state.board).map(([point, owner]) => [
      point,
      owner === null ? null : owner === "A" ? "B" : "A",
    ]),
  ) as GameState["board"],
});

test("an empty board asks for a placement", () => {
  expect(coachTip(positions.empty)).toEqual({
    kind: "place",
    text: copy.place,
    actions: [],
  });
});

test("two in a line is a jare chance, and the tip marks the placement", () => {
  const tip = coachTip(positions.twoInLine);
  expect(tip.kind).toBe("jareChance");
  expect(tip.actions).toEqual([{ type: "place", player: "A", point: "O3" }]);
  expect(jareChances(positions.twoInLine)).toEqual(tip.actions);
});

test("the opponent's two in a line is a threat, and the tip marks the block", () => {
  // Seat A plays elsewhere twice while seat B lines up M5 and M6.
  let state = positions.empty;
  for (const point of ["O1", "M6", "I3", "M5"] as const)
    state = after(state, { type: "place", player: state.currentPlayer, point });
  expect(opponentThreatens(state)).toBe(true);
  expect(blockingPlacements(state)).toEqual([
    { type: "place", player: "A", point: "M7" },
  ]);
  expect(coachTip(state)).toEqual({
    kind: "threat",
    text: copy.threat,
    actions: [{ type: "place", player: "A", point: "M7" }],
  });
});

test("once first advantage is decided, placement jares are no longer pushed", () => {
  const state = after(positions.twoInLine, {
    type: "place",
    player: "A",
    point: "O3",
  });
  expect(state.firstAdvantage).toBe("A");
  const next = after(state, { type: "place", player: "B", point: "M5" });
  expect(coachTip(next).kind).toBe("place");
});

test("the phase decides the line when the learner must remove or capture", () => {
  // The shared fixture gives seat B first advantage, so seat A removes second.
  const waiting = coachTip(initialRemovalFixture);
  expect(waiting.kind).toBe("waiting");
  const removed = after(initialRemovalFixture, {
    type: "removeInitial",
    player: "B",
    point: "O1",
  });
  expect(coachTip(removed)).toMatchObject({
    kind: "remove",
    text: copy.remove,
  });
  const capture = after(positions.oneMoveFromJare, {
    type: "move",
    player: "A",
    from: "O4",
    to: "O3",
  });
  expect(coachTip(capture)).toMatchObject({
    kind: "capture",
    text: copy.capture,
  });
});

test("movement tips: a jare chance, a standing jare, a plain move", () => {
  expect(coachTip(positions.oneMoveFromJare)).toMatchObject({
    kind: "jareChance",
    actions: [{ type: "move", player: "A", from: "O4", to: "O3" }],
  });
  expect(coachTip(positions.standingJare).kind).toBe("openClose");
  expect(coachTip(positions.openBoard).kind).toBe("move");
});

test("a movement threat the learner cannot stop is not announced", () => {
  // Seat B is one move from closing the top side, and no seat A stone is near.
  const mirrored = swapSeats(positions.oneMoveFromJare);
  expect(opponentThreatens(mirrored)).toBe(true);
  expect(blockingMoves(mirrored)).toEqual([]);
  expect(coachTip(mirrored)).toEqual({
    kind: "move",
    text: copy.move,
    actions: [],
  });
});

test("a movement threat the learner can stop marks the blocking move", () => {
  // Seat B needs M2 for the spoke O2-M2-I2. Seat A can step in from M3.
  const state = movementPosition({
    O2: "B",
    I2: "B",
    M1: "B",
    O5: "B",
    I5: "B",
    M3: "A",
    O7: "A",
    M6: "A",
    I7: "A",
    O4: "A",
  });
  const block = { type: "move", player: "A", from: "M3", to: "M2" } as const;
  expect(opponentThreatens(state)).toBe(true);
  expect(blockingMoves(state)).toEqual([block]);
  expect(coachTip(state)).toEqual({
    kind: "threat",
    text: copy.threat,
    actions: [block],
  });
  // The hint button points at the same move as the coach.
  expect(hintAction(state)).toEqual(block);
});

test("a blocked opponent asks for space, and a blocked learner waits", () => {
  expect(coachTip(blockedPlayerFixture).kind).toBe("makeSpace");
  const learnerBlocked = flip(swapSeats(blockedPlayerFixture));
  expect(coachTip(learnerBlocked)).toMatchObject({
    kind: "blocked",
    text: copy.blocked,
  });
});

test("events name an opposing capture, a removal and the start of movement", () => {
  const removal = {
    type: "removeInitial",
    player: "B",
    point: "O1",
  } as const;
  const afterB = after(initialRemovalFixture, removal);
  expect(eventLine(initialRemovalFixture, removal, afterB)).toBe(
    copy.opponentRemoved,
  );
  const mine = { type: "removeInitial", player: "A", point: "O2" } as const;
  expect(eventLine(afterB, mine, after(afterB, mine))).toBe(
    copy.movementBegins,
  );
  const place = { type: "place", player: "A", point: "O1" } as const;
  expect(
    eventLine(positions.empty, place, after(positions.empty, place)),
  ).toBeNull();
});

test.each([
  ["placement", positions.empty],
  ["a jare chance", positions.oneMoveFromJare],
  ["a standing jare", positions.standingJare],
  ["a blocked opponent", blockedPlayerFixture],
])("the hint in %s is a legal action for the learner", (_name, state) => {
  const hint = hintAction(state);
  expect(hint).not.toBeNull();
  expect(hint!.player).toBe("A");
  expect(legalActions(state).some((action) => sameAction(action, hint!))).toBe(
    true,
  );
  expect(hintAction(state)).toEqual(hint);
});

test("the hint takes a jare when one is on offer and is silent off-turn", () => {
  expect(hintAction(positions.oneMoveFromJare)).toEqual({
    type: "move",
    player: "A",
    from: "O4",
    to: "O3",
  });
  expect(hintAction(flip(positions.empty))).toBeNull();
});

test("the training partner's quiet turns are legal and never complete a jare", () => {
  // Seat B is one move from a jare and level on stones.
  const state = flip(swapSeats(positions.oneMoveFromJare));
  expect(
    after(state, { type: "move", player: "B", from: "O4", to: "O3" }).phase,
  ).toBe("capture");
  for (let seed = 0; seed < 200; seed++) {
    const action = quietAction(state, seed);
    expect(action).not.toBeNull();
    expect(applyAction(state, action!).ok).toBe(true);
    expect(after(state, action!).phase).not.toBe("capture");
    expect(quietAction(state, seed)).toEqual(action);
  }
});

test("the training partner plays to win only while it is behind on stones", () => {
  const level = flip(positions.empty);
  // Seat B has three stones against five.
  const behind = flip(positions.standingJare);
  let serious = 0;
  for (let seed = 0; seed < 400; seed++) {
    expect(quietAction(level, seed)).not.toBeNull();
    if (quietAction(behind, seed) === null) serious++;
  }
  expect(serious / 400).toBeGreaterThan(1 - QUIET_SHARE - 0.1);
  expect(serious / 400).toBeLessThan(1 - QUIET_SHARE + 0.1);
});
