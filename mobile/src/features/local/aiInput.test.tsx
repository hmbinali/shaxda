import AsyncStorage from "@react-native-async-storage/async-storage";
import { AI_LEVELS } from "@shaxda/ai";
import { messages } from "@shaxda/i18n";
import { act, fireEvent, render } from "@testing-library/react-native";
import AiScreen from "../../../app/local/ai";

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
  "%s opens the menu between search slices",
  async (level) => {
    const screen = await render(<AiScreen />);
    await fireEvent.press(await screen.findByTestId("ai-level-" + level));
    // Seed 1 makes fudud search two plies, long enough to cross a slice.
    jest.spyOn(Math, "random").mockReturnValue(1 / 2 ** 32);
    const log = jest.spyOn(console, "info").mockImplementation(() => {});
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByTestId("board-point-O1"));
      await act(async () => {
        jest.advanceTimersByTime(0);
      });
      const point = () => screen.getByTestId("board-point-O2");
      expect(point()).toBeDisabled();

      const copy = messages.so.localGame;
      const releasedAt = performance.now();
      await fireEvent.press(screen.getByText(copy.tabletop.details), {
        nativeEvent: { timestamp: releasedAt },
      });
      expect(screen.getByText(copy.controls.newGame)).toBeVisible();
      expect(point()).toBeDisabled();

      // RN delivers layout after opening the menu. Advance one more slice
      // before delivery to include the delay in the same move's sample.
      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      await fireEvent(screen.getByTestId("match-menu"), "layout");
      const elapsed = performance.now() - releasedAt;
      expect(log).not.toHaveBeenCalled();
      // The input was serviced. Let adag reach its wall cap on the next
      // slice instead of searching its entire 20,000-position trial budget.
      if (level === "adag") {
        const now = performance.now.bind(performance);
        jest.spyOn(performance, "now").mockImplementation(() => now() + 750);
      }
      await act(async () => {
        jest.runAllTimers();
      });
      expect(point()).toBeEnabled();
      expect(screen.getByText(copy.controls.newGame)).toBeVisible();
      expect(log).toHaveBeenCalledTimes(1);
      const [prefix, line] = log.mock.calls[0];
      expect(prefix).toBe("[ai]");
      const record = JSON.parse(line);
      expect(record).toMatchObject({
        event: "move",
        level,
        phase: "placement",
        menuResponseMs: elapsed,
      });
      expect(record.positions).toBeGreaterThan(128);
      expect(record.wallMs).toBeGreaterThanOrEqual(elapsed);
    } finally {
      jest.restoreAllMocks();
      jest.useRealTimers();
    }
  },
);
