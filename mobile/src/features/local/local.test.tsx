import AsyncStorage from "@react-native-async-storage/async-storage";
import { getActingPlayer } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import {
  blockedPlayerFixture,
  capturePendingFixture,
  initialRemovalFixture,
  learningFixtures,
  midPlacementFixture,
  placementJareActions,
} from "@shaxda/shared";
import { fireEvent, render, within } from "@testing-library/react-native";
import LocalScreen from "../../../app/local";
import { advance } from "./position";
import { loadGame, saveGame } from "./savedGame";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
beforeEach(async () => {
  await AsyncStorage.clear();
});

test("only a newly earned placement jare gets the jare cue", () => {
  const game = { state: midPlacementFixture, lastAction: null };
  const placed = advance(game, placementJareActions[4]);
  expect(placed.lastAction).toMatchObject({ nonce: 1, formedJare: true });
  expect(placed.state.phase).toBe("placement");
  const quiet = advance(placed, { type: "place", point: "I1", player: "B" });
  expect(quiet.lastAction).toMatchObject({ nonce: 2, formedJare: false });
});

test.each([
  initialRemovalFixture,
  capturePendingFixture,
  learningFixtures.legalMovement,
  blockedPlayerFixture,
])(
  "restores the whole engine snapshot, even for a pending turn",
  async (state) => {
    void saveGame(midPlacementFixture);
    void saveGame(state);
    const saved = await loadGame();
    expect(saved).toEqual(state);
    expect(getActingPlayer(saved!)).toBe(getActingPlayer(state));
  },
);

test("a corrupt snapshot opens a fresh playable board and a tap survives remount", async () => {
  await AsyncStorage.setItem("shaxda:local-game:v1", "{");
  const screen = await render(<LocalScreen />);
  const point = await screen.findByTestId("board-point-O1");
  await fireEvent.press(point);
  const saved = await loadGame();
  expect(saved).toMatchObject({ board: { O1: "A" }, currentPlayer: "B" });
  await screen.unmount();
  const resumed = await render(<LocalScreen />);
  const far = await resumed.findByTestId("rail-B");
  expect(far).toHaveStyle({ transform: [{ rotate: "180deg" }] });
  expect(
    within(far).getByText(messages.so.localGame.tabletop.instructions.place),
  ).toBeVisible();
  expect(await loadGame()).toEqual(saved);
});

test("the opponent makes space, then the blocked seat acts", async () => {
  await saveGame(blockedPlayerFixture);
  const screen = await render(<LocalScreen />);
  expect(
    within(await screen.findByTestId("rail-A")).getByText(
      messages.so.localGame.tabletop.instructions.makeSpace,
    ),
  ).toBeVisible();
  await fireEvent.press(screen.getByTestId("board-point-O2"));
  await fireEvent.press(screen.getByTestId("board-point-O3"));
  const next = await loadGame();
  expect(next?.board.O3).toBe("A");
  expect(getActingPlayer(next!)).toBe("B");
});

test("a pending capture resumes for its owner and the winning capture disables the board", async () => {
  await saveGame(capturePendingFixture);
  const screen = await render(<LocalScreen />);
  const rail = await screen.findByTestId("rail-A");
  expect(
    within(rail).getByText(messages.so.localGame.tabletop.instructions.capture),
  ).toBeVisible();
  await fireEvent.press(screen.getByTestId("board-point-O5"));
  expect(screen.getByTestId("board-point-O5")).toBeDisabled();
  expect(await loadGame()).toMatchObject({ phase: "gameOver", winner: "A" });
});

test("storage failures leave the next local game writable", async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error("full"));
  await saveGame(midPlacementFixture);
  expect(await loadGame()).toBeNull();
  await saveGame(initialRemovalFixture);
  expect(await loadGame()).toEqual(initialRemovalFixture);
});

test("a finished or untouched saved game is not restored: the screen opens a fresh board", async () => {
  await saveGame(capturePendingFixture);
  const first = await render(<LocalScreen />);
  await fireEvent.press(await first.findByTestId("board-point-O5"));
  expect(await loadGame()).toMatchObject({ phase: "gameOver" });
  await first.unmount();
  const next = await render(<LocalScreen />);
  expect(await next.findByTestId("board-point-O5")).toBeEnabled();
  expect(next.queryByTestId("game-result")).toBeNull();
  expect(
    within(next.getByTestId("rail-A")).getByText(
      messages.so.localGame.tabletop.instructions.place,
    ),
  ).toBeVisible();
});
