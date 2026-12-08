import { createInitialState } from "@shaxda/game-engine";
import { AiMoveTiming } from "./aiTiming";
import { scheduleComputerMove } from "./computerMove";

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test.each([0, 1])(
  "search yields to a timer when the clock costs %i ms per read",
  (tick) => {
    let clock = 0;
    jest.spyOn(performance, "now").mockImplementation(() => (clock += tick));
    const timing = new AiMoveTiming("adag", "placement");
    const slice = jest.spyOn(timing, "slice");
    const reply = jest.fn();
    const cancel = scheduleComputerMove(
      createInitialState("B"),
      "adag",
      1,
      reply,
      timing,
    );
    jest.advanceTimersByTime(0);
    expect(reply).not.toHaveBeenCalled();
    expect(slice).toHaveBeenCalledTimes(1);
    const [positions, elapsed] = slice.mock.calls[0];
    if (tick === 0) {
      expect(positions).toBe(128);
    } else {
      expect(positions).toBeGreaterThan(0);
      expect(positions).toBeLessThan(128);
      expect(elapsed).toBeGreaterThanOrEqual(5);
      expect(elapsed).toBeLessThanOrEqual(8);
    }
    cancel();
  },
);

test("the move summary includes the longest slice and a late menu layout keeps its move number", () => {
  const log = jest.spyOn(console, "info").mockImplementation(() => {});
  const timing = new AiMoveTiming("adag", "movement");
  jest.advanceTimersByTime(4);
  timing.slice(9, 3);
  timing.slice(7, 5);
  timing.slice(2, 1);
  jest.advanceTimersByTime(16);
  timing.finish(performance.now());
  const [prefix, line] = log.mock.calls[0];
  expect(prefix).toBe("[ai]");
  const move = JSON.parse(line);
  expect(move).toMatchObject({
    level: "adag",
    positions: 18,
    wallMs: 20,
    queuedMs: 1,
    longestSliceMs: 5,
    busyMs: 9,
    slices: 3,
    menuResponseMs: null,
  });
  jest.advanceTimersByTime(5);
  timing.menuOpened(15);
  expect(JSON.parse(log.mock.calls[1][1])).toEqual({
    event: "menu",
    move: move.move,
    menuResponseMs: 10,
  });
  timing.menuOpened(22);
  timing.menuOpened(-1);
  expect(log).toHaveBeenCalledTimes(2);
});

test("release builds emit no move or menu timing", () => {
  jest.replaceProperty(
    globalThis as typeof globalThis & { __DEV__: boolean },
    "__DEV__",
    false,
  );
  const log = jest.spyOn(console, "info").mockImplementation(() => {});
  const timing = new AiMoveTiming("fudud", "placement");
  timing.finish(performance.now());
  timing.menuOpened(performance.now());
  expect(log).not.toHaveBeenCalled();
});
