import { act, renderHook } from "@testing-library/react-native";
import { usePanGesture } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import type { PointId } from "@shaxda/game-engine";
import { useBoardRenderProbe } from "./devBoardProbe";
import { useMeasuredPan } from "./devDragProbe";

jest.mock("react-native-gesture-handler", () => ({ usePanGesture: jest.fn() }));

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.useRealTimers();
});

test("first render includes waiting for a positive board size and reports once per mount", async () => {
  const log = jest.spyOn(console, "info").mockImplementation(() => {});
  let now = 10;
  jest.spyOn(performance, "now").mockImplementation(() => now);
  const board = await renderHook((size: number) => useBoardRenderProbe(size), {
    initialProps: 0,
  });
  expect(log).not.toHaveBeenCalled();
  now = 42;
  await board.rerender(320);
  await board.rerender(640);
  expect(log.mock.calls).toEqual([["[feel] board firstRenderMs=32.0"]]);
});

test("the UI frame loop reports full gaps, isolated drags and cancellation, with no idle frames", async () => {
  const log = jest.spyOn(console, "info").mockImplementation(() => {});
  let now = 0;
  jest.spyOn(performance, "now").mockImplementation(() => now);
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((fn) => {
    frames.set(++next, fn);
    return next;
  });
  jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((id) => {
    if (id != null) frames.delete(id);
  });
  const board = await renderHook(() => {
    const source = useSharedValue<PointId | null>(null);
    useMeasuredPan(
      {
        onActivate: () => source.set("O1"),
        onDeactivate: () => source.set(null),
      },
      source,
    );
  });
  const pan = jest.mocked(usePanGesture).mock.lastCall![0]!;
  type Start = Parameters<NonNullable<typeof pan.onActivate>>[0];
  type End = Parameters<NonNullable<typeof pan.onDeactivate>>[0];
  function frame(ms: number) {
    now = ms;
    const [id, fn] = Array.from(frames)[0];
    frames.delete(id);
    fn(ms);
  }
  expect(frames.size).toBe(0);
  await act(async () => {
    pan.onActivate!({} as Start);
    frame(4);
    frame(4 + 1000 / 60);
    frame(54);
    now = 55;
    pan.onDeactivate!({ canceled: false } as End);
  });
  expect(frames.size).toBe(0);
  expect(log.mock.calls[0]).toEqual([
    "[feel] drag end=release durationMs=55.0 frames=3 meanIntervalMs=25.0 maxGapMs=33.3 maxGapAtMs=54 dropped60=1 dropped120=4",
  ]);
  now = 70;
  pan.onActivate!({} as Start);
  now = 123;
  pan.onDeactivate!({ canceled: true } as End);
  expect(log.mock.calls[1]).toEqual([
    "[feel] drag end=cancel durationMs=53.0 frames=0 meanIntervalMs=na maxGapMs=53.0 maxGapAtMs=53 dropped60=2 dropped120=5",
  ]);
  expect(frames.size).toBe(0);
  pan.onActivate!({} as Start);
  await board.unmount();
  frame(128);
  expect(log).toHaveBeenCalledTimes(3);
  expect(log.mock.lastCall![0]).toContain("end=cancel");
  expect(frames.size).toBe(0);
});
