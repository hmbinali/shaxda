import {
  applyAction,
  createInitialState,
  POINT_IDS,
} from "@shaxda/game-engine";
import {
  gameFixtures,
  learningFixtures,
  learningActionScripts,
} from "@shaxda/shared";
import { messages } from "@shaxda/i18n";
import { boardA11y } from "@shaxda/i18n/board-a11y";
import { act, render, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo, Dimensions } from "react-native";
import { Board } from "./Board";
import type { BoardProps } from "./types";
import { useBoardFeedback } from "./useBoardFeedback";
import { useBoardSelection } from "./useBoardSelection";
import { announcement } from "./accessibility";

// The native accessibility tree belongs to the point controls. Skia drawing
// and the touch recognizer have their own integration suites.
jest.mock("@shopify/react-native-skia", () => ({
  ...jest.requireActual("./testing/skiaHosts").skiaHosts,
  Canvas: () => null,
}));
jest.mock("./BoardInput", () => ({ BoardInput: () => null }));

beforeEach(() => jest.clearAllMocks());

const gallery = messages.so.boardGallery;
const game = messages.so.localGame;
const base = { interactive: true, muted: true, selected: null, size: 300 };

test("all 24 points retain their names and expose the action available on focus", async () => {
  const board = await render(
    <Board {...base} state={createInitialState("A")} />,
  );
  const buttons = board.getAllByRole("button");
  expect(buttons.map(({ props }) => props.accessibilityLabel)).toEqual(
    POINT_IDS.map((id) => id + ", " + gallery.emptyPoint),
  );
  expect(
    buttons.every(
      ({ props }) =>
        props.accessibilityHint === game.tabletop.instructions.place,
    ),
  ).toBe(true);
  await board.rerender(
    <Board {...base} state={learningFixtures.legalMovement} selected="O1" />,
  );
  const hint = (id: string) =>
    board.getByTestId("board-point-" + id).props.accessibilityHint;
  expect(hint("O1")).toBe(game.tabletop.cancel);
  expect(hint("M5")).toBe(gallery.movablePiece);
  expect(hint("O2")).toContain(gallery.legalHint);
  expect(hint("O5")).toBe(game.invalid.illegalPoint);
  await board.rerender(<Board {...base} state={gameFixtures.capturePending} />);
  expect(hint("O5")).toContain(gallery.captureTarget);
  await board.rerender(<Board {...base} state={gameFixtures.initialRemoval} />);
  expect(hint("O1")).toContain(gallery.removalTarget);
  await board.rerender(
    <Board {...base} interactive={false} state={gameFixtures.initialRemoval} />,
  );
  expect(hint("O1")).toBeUndefined();
});

test("at accessibility text size, the board keeps all 24 point labels and touch targets on a compact layout", async () => {
  const compact = { ...Dimensions.get("window"), width: 320, fontScale: 3.2 };
  const dimensions = jest.spyOn(Dimensions, "get").mockReturnValue(compact);
  try {
    const board = await render(
      <Board {...base} size={240} state={createInitialState("A")} />,
    );
    const buttons = board.getAllByRole("button");
    expect(buttons).toHaveLength(POINT_IDS.length);
    for (const point of buttons) {
      expect(point.props.style.width).toBeGreaterThanOrEqual(44);
      expect(point.props.style.height).toBeGreaterThanOrEqual(44);
    }
  } finally {
    dimensions.mockRestore();
  }
});

test("a disabled live seat hears opponent actions, an annotated jare and a resync once", async () => {
  const say = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const script = learningActionScripts.repeatedJareIrmaan;
    const initial: BoardProps = {
      ...base,
      interactive: false,
      state: script.initialState,
      onPointPress: jest.fn(),
    };
    const hook = await renderHook(
      (props: BoardProps) => useBoardFeedback(props),
      { initialProps: initial },
    );
    const moved: BoardProps = {
      ...initial,
      state: learningFixtures.repeatedJareFormed,
      jareContext: "repeatedJare",
      lastAction: { action: script.actions[0], nonce: 1, formedJare: true },
    };
    await hook.rerender(moved);
    await hook.rerender({ ...moved });
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0][0]).toContain(gallery.fixtureLabels.repeatedJare);
    expect(say.mock.calls[0][0]).toContain(
      game.announce.turnPrefix + ": " + game.playerNames.A,
    );
    const synced = { ...initial, state: createInitialState("B") };
    await hook.rerender(synced);
    await hook.rerender({
      ...synced,
      state: { ...synced.state, board: { ...synced.state.board } },
    });
    expect(say).toHaveBeenCalledTimes(2);
    expect(say.mock.calls[1][0]).toContain(game.announce.stateSynced);
  } finally {
    say.mockRestore();
  }
});

test("the blocked turn describes space-making and names the acting opponent", () => {
  const summary = announcement(gameFixtures.blockedPlayer, null, undefined);
  expect(summary).toContain(game.announce.spaceMaking);
  expect(summary).toContain(
    game.announce.turnPrefix + ": " + game.playerNames.A,
  );
});

test("a chosen stone names the points it may move to, and cancelling is spoken", async () => {
  const say = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const state = learningFixtures.legalMovement;
    const initial: BoardProps = { ...base, state };
    const hook = await renderHook(
      (props: BoardProps) => useBoardFeedback(props),
      { initialProps: initial },
    );
    expect(say).not.toHaveBeenCalled();
    await hook.rerender({ ...initial, selected: "O1" });
    expect(say).toHaveBeenLastCalledWith(
      `O1, ${gallery.selectedPoint}. ${boardA11y.legalTargets}: O2, O8.`,
    );
    await hook.rerender({ ...initial, selected: null });
    expect(say).toHaveBeenLastCalledWith(boardA11y.selectionCleared);
    // A screen that rejects a tap speaks for itself, so the nonce stays quiet.
    await hook.rerender({ ...initial, selected: null, invalidNonce: 1 });
    expect(say).toHaveBeenCalledTimes(2);

    // Applying the move clears the choice with the new position; only the
    // action itself is announced.
    await hook.rerender({ ...initial, selected: "O1", invalidNonce: 1 });
    say.mockClear();
    const moved = applyAction(state, {
      type: "move",
      player: "A",
      from: "O1",
      to: "O2",
    });
    if (!moved.ok) throw new Error(String(moved.error));
    await hook.rerender({
      ...initial,
      invalidNonce: 1,
      state: moved.state,
      lastAction: {
        action: { type: "move", player: "A", from: "O1", to: "O2" },
        formedJare: false,
        nonce: 1,
      },
    });
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0][0]).toContain(game.announce.moved);
  } finally {
    say.mockRestore();
  }
});

test("an illegal tap through the selection hook names the rejection once", async () => {
  const say = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const onAction = jest.fn();
    const hook = await renderHook(() =>
      useBoardSelection(learningFixtures.legalMovement, { onAction }),
    );
    // Nothing is chosen, so an empty point is not a legal start.
    await act(() => hook.result.current.onPointPress("O2"));
    expect(say).toHaveBeenCalledTimes(1);
    expect(say).toHaveBeenLastCalledWith(game.invalid.selectMovablePiece);
    expect(hook.result.current.invalidNonce).toBe(1);
    expect(onAction).not.toHaveBeenCalled();
  } finally {
    say.mockRestore();
  }
});

test("a seat without input stays quiet about selection and illegal taps", async () => {
  const say = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const initial: BoardProps = {
      ...base,
      interactive: false,
      state: learningFixtures.legalMovement,
    };
    const hook = await renderHook(
      (props: BoardProps) => useBoardFeedback(props),
      { initialProps: initial },
    );
    await hook.rerender({ ...initial, selected: "O1", invalidNonce: 1 });
    expect(say).not.toHaveBeenCalled();
  } finally {
    say.mockRestore();
  }
});
