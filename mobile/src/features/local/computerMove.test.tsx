import AsyncStorage from "@react-native-async-storage/async-storage";
import { AI_LEVELS } from "@shaxda/ai";
import { createInitialState, legalActions } from "@shaxda/game-engine";
import { blockedPlayerFixture } from "@shaxda/shared";
import { act, fireEvent, render, within } from "@testing-library/react-native";
import AiScreen from "../../../app/local/ai";
import { messages } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
import { minReplyMs, scheduleComputerMove } from "./computerMove";
import { loadComputerGame, saveComputerGame } from "./savedGame";

jest.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void | (() => void)) =>
    jest.requireActual("react").useEffect(callback, [callback]),
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
// The computer game is saved after every move; each test starts without one.
beforeEach(async () => {
  await AsyncStorage.clear();
});

test.each(AI_LEVELS)(
  "%s replies on device and the human cannot tap during the reply",
  async (level) => {
    const screen = await render(<AiScreen />);
    await fireEvent.press(await screen.findByTestId("ai-level-" + level));
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByTestId("board-point-O1"));
      expect(screen.getByTestId("board-point-O2")).toBeDisabled();
      const computer = within(screen.getByTestId("rail-B"));
      expect(computer.getByText(appGame.computer.thinking)).toBeVisible();
      await act(async () => {
        jest.runAllTimers();
      });
      expect(computer.queryByText(appGame.computer.thinking)).toBeNull();
      expect(screen.getByTestId("board-point-O2")).toBeEnabled();
      expect(
        within(screen.getByTestId("rail-B")).getByText(/Gacanta 11/),
      ).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  },
);

test("scheduled searches release input between slices, cancel, and act for a blocked opponent", async () => {
  jest.useFakeTimers();
  try {
    const onMove = jest.fn();
    const cancel = scheduleComputerMove(
      createInitialState("B"),
      "adag",
      3,
      onMove,
    );
    jest.runOnlyPendingTimers();
    expect(onMove).not.toHaveBeenCalled();
    cancel();
    jest.runAllTimers();
    expect(onMove).not.toHaveBeenCalled();
    scheduleComputerMove(blockedPlayerFixture, "fudud", 2, onMove);
    await act(async () => {
      jest.runAllTimers();
    });
    const reply = onMove.mock.calls[0][0];
    expect(reply.player).toBe("A");
    expect(legalActions(blockedPlayerFixture)).toContainEqual(reply);
  } finally {
    jest.useRealTimers();
  }
});

test("a quick search still waits a moment before the computer's stone lands", async () => {
  jest.useFakeTimers();
  try {
    const onMove = jest.fn();
    scheduleComputerMove(blockedPlayerFixture, "fudud", 2, onMove);
    await act(async () => {
      jest.advanceTimersByTime(minReplyMs - 1);
    });
    expect(onMove).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(onMove).toHaveBeenCalledTimes(1);

    // Leaving the screen during the pause cancels the move.
    const cancel = scheduleComputerMove(
      blockedPlayerFixture,
      "fudud",
      2,
      onMove,
    );
    await act(async () => {
      jest.advanceTimersByTime(minReplyMs - 1);
    });
    cancel();
    jest.runAllTimers();
    expect(onMove).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});

test("a game against the computer survives leaving the screen, and a finished one is not restored", async () => {
  const first = await render(<AiScreen />);
  await fireEvent.press(await first.findByTestId("ai-level-adag"));
  jest.useFakeTimers();
  try {
    await fireEvent.press(first.getByTestId("board-point-O1"));
    await act(async () => {
      jest.runAllTimers();
    });
  } finally {
    jest.useRealTimers();
  }
  const saved = await loadComputerGame();
  expect(saved?.level).toBe("adag");
  expect(saved?.state?.board.O1).toBe("A");
  await first.unmount();

  // Coming back opens the same game, with no level to pick.
  const back = await render(<AiScreen />);
  const computer = within(await back.findByTestId("rail-B"));
  expect(computer.getByText(appGame.computer.levels.adag.name)).toBeVisible();
  expect(back.getByTestId("board-point-O1")).toHaveProp(
    "accessibilityLabel",
    expect.stringContaining(messages.so.boardGallery.playerPiece.A),
  );
  expect(back.queryByTestId("ai-level-adag")).toBeNull();
  await back.unmount();

  // Between games only the level is remembered.
  await saveComputerGame({ level: "adag", state: null });
  const fresh = await render(<AiScreen />);
  expect(await fresh.findByTestId("ai-level-fudud")).toBeVisible();
  expect(fresh.queryByTestId("rail-B")).toBeNull();
});

test("a broken saved computer game is dropped", async () => {
  await AsyncStorage.setItem("shaxda:ai-game:v1", '{"level":"hard"}');
  expect(await loadComputerGame()).toBeNull();
  expect(await AsyncStorage.getItem("shaxda:ai-game:v1")).toBeNull();
});
