import AsyncStorage from "@react-native-async-storage/async-storage";
import { applyAction, legalActions, type GameState } from "@shaxda/game-engine";
import { learnContentSo, messages, siteContent } from "@shaxda/i18n";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { haptic, playSound } from "@/feel";
import LessonRoute from "../../../app/learn/[lesson]";
import LearnScreen from "../../../app/learn";
import TutorialOffer from "./TutorialOffer";
import { lessons } from "./lessons";
import { completedLessons, shouldOfferTutorial } from "./progress";

let mockLesson: string | string[] = "hage";
const mockRouter = { push: jest.fn(), replace: jest.fn() };
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (callback: () => void | (() => void)) =>
    jest.requireActual("react").useEffect(callback, [callback]),
  useLocalSearchParams: () => ({ lesson: mockLesson }),
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual("react-native");
    return <Text>{href}</Text>;
  },
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/feel", () => ({
  ...jest.requireActual("@/feel"),
  haptic: jest.fn(),
  playSound: jest.fn(),
}));
beforeAll(() => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(true);
  jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
});
afterAll(() => jest.restoreAllMocks());
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockLesson = "hage";
});

test.each(lessons)(
  "the entire $id lesson is playable through the engine",
  (lesson) => {
    let state: GameState = lesson.initial;
    for (const action of lesson.actions) {
      expect(legalActions(state)).toContainEqual(action);
      const result = applyAction(state, action);
      if (!result.ok) throw new Error(result.error);
      state = result.state;
    }
  },
);

test("off-script placements reveal the reserved hint and announce each retry", async () => {
  const screen = await render(<LessonRoute />);
  const hint = "Dib u tijaabi. Dhagax dhig (O1).";
  expect(screen.queryByText(hint)).toBeNull();
  const reservedHint = screen.getByText(hint, { includeHiddenElements: true });
  expect(reservedHint).toHaveStyle({ opacity: 0 });
  expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
  for (let attempt = 1; attempt <= 2; attempt++) {
    await fireEvent.press(screen.getByTestId("board-point-I4"));
    expect(screen.getByLabelText("I4, Bar bannaan")).toBeVisible();
    expect(screen.getByText(/Ciyaaryahan A · Dhagax dhig · O1/)).toBeVisible();
    expect(screen.getByText(hint)).toBeVisible();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenNthCalledWith(
      attempt,
      hint,
    );
    expect(haptic).toHaveBeenNthCalledWith(attempt, "invalid");
    expect(playSound).toHaveBeenNthCalledWith(attempt, "invalid");
  }
  await fireEvent.press(screen.getByTestId("board-point-O1"));
  expect(screen.queryByText(hint)).toBeNull();
  expect(
    screen.getByText("Dib u tijaabi. Dhagax dhig (O2).", {
      includeHiddenElements: true,
    }),
  ).toHaveStyle({ opacity: 0 });
  expect(screen.getByLabelText("O1, Dhagaxa ciyaaryahan A")).toBeVisible();
  expect(screen.getByText(/Ciyaaryahan B · Dhagax dhig · O2/)).toBeVisible();
  expect(jest.mocked(playSound).mock.calls).toEqual([
    ["invalid"],
    ["invalid"],
    ["place"],
  ]);
}, 15_000);

test("a legal off-script destination leaves the selected stone ready for its scripted move", async () => {
  mockLesson = "dhaqdhaqaaqa";
  const movement = lessons.find((lesson) => lesson.id === "dhaqdhaqaaqa")!;
  expect(legalActions(movement.initial)).toContainEqual({
    type: "move",
    player: "A",
    from: "O1",
    to: "O8",
  });
  const screen = await render(<LessonRoute />);
  await fireEvent.press(screen.getByTestId("board-point-O1"));
  await fireEvent.press(screen.getByTestId("board-point-O8"));
  const hint = "Dib u tijaabi. Dhagax dhaqaaji (O1 → O2).";
  expect(screen.getByText(hint)).toBeVisible();
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith(
    hint,
  );
  expect(
    screen.getByRole("button", {
      name: "O1, Dhagaxa ciyaaryahan A",
      selected: true,
    }),
  ).toBeVisible();
  expect(screen.getByLabelText("O8, Bar bannaan")).toBeVisible();
  expect(await completedLessons()).toEqual(new Set());
  await fireEvent.press(screen.getByTestId("board-point-O2"));
  expect(screen.queryByText(hint)).toBeNull();
  expect(screen.getByLabelText("O2, Dhagaxa ciyaaryahan A")).toBeVisible();
  expect(screen.getByText(siteContent.so.adminStats.completed)).toBeVisible();
});

test("the guided game completes every lesson and survives relaunch", async () => {
  // Pin the curriculum independently of the same data that drives the screen.
  expect(lessons.map(({ id }) => id)).toEqual([
    "dhigis",
    "ka-saaris",
    "dhaqdhaqaaqa",
    "jare",
    "qabasho",
    "jare-soo-noqda",
    "irmaan",
    "xannibaad",
  ]);
  const screen = await render(<LessonRoute />);
  for (const [index, lesson] of lessons.entries()) {
    for (const action of lesson.actions) {
      const points =
        action.type === "move" ? [action.from, action.to] : [action.point];
      for (const point of points)
        await fireEvent.press(screen.getByTestId("board-point-" + point));
    }
    expect(screen.getByText(siteContent.so.adminStats.completed)).toBeVisible();
    await fireEvent.press(
      screen.getByRole("button", {
        name: lessons[index + 1]?.title ?? learnContentSo.navigationLabel,
      }),
    );
  }
  expect(mockRouter.replace).toHaveBeenCalledWith("/learn");
  await screen.unmount();
  expect(await completedLessons()).toEqual(
    new Set(lessons.map((lesson) => lesson.id)),
  );
  expect(await shouldOfferTutorial()).toBe(false);
  const index = await render(<LearnScreen />);
  const done = await index.findByRole("button", {
    name: lessons[0].title + " · " + siteContent.so.adminStats.completed,
  });
  await fireEvent.press(done);
  expect(mockRouter.push).toHaveBeenCalledWith({
    pathname: "/learn/[lesson]",
    params: { lesson: lessons[0].id },
  });
}, 30_000);

test("the irmaan cannot be blocked and the space-making lesson frees the blocked player", () => {
  const irmaan = lessons.find((lesson) => lesson.id === "irmaan")!;
  const closure = irmaan.actions[1];
  // Try every legal defence in the open position, including a defence the
  // guided script did not choose. The protected jare can always close again.
  const replies = legalActions(irmaan.initial).filter(
    (action) => action.type !== "resign",
  );
  expect(replies.length).toBeGreaterThan(0);
  for (const reply of replies) {
    const after = applyAction(irmaan.initial, reply);
    if (!after.ok) throw new Error(after.error);
    const closed = applyAction(after.state, closure);
    if (!closed.ok) throw new Error(closed.error);
    expect(closed.state.phase).toBe("capture");
  }

  const blocked = lessons.find((lesson) => lesson.id === "xannibaad")!;
  const [makeSpace, escape] = blocked.actions;
  expect(blocked.initial.currentPlayer).toBe(escape.player);
  expect(legalActions(blocked.initial)).not.toContainEqual(escape);
  const freed = applyAction(blocked.initial, makeSpace);
  if (!freed.ok) throw new Error(freed.error);
  expect(freed.state.phase).toBe("movement");
  expect(legalActions(freed.state)).toContainEqual(escape);
});

test("one individual lesson never marks the guided run complete", async () => {
  mockLesson = "jare";
  const screen = await render(<LessonRoute />);
  await fireEvent.press(screen.getByTestId("board-point-O4"));
  await fireEvent.press(screen.getByTestId("board-point-O3"));
  expect(
    screen.queryAllByLabelText(/, (Jare soo noqnoqda|Irmaan)$/),
  ).toHaveLength(0);
  expect(await completedLessons()).toEqual(new Set(["jare"]));
  expect(await shouldOfferTutorial()).toBe(true);
});

test.each([
  ["jare-soo-noqda", /, Jare soo noqnoqda$/, 6],
  ["irmaan", /, Irmaan$/, 2],
] as const)(
  "%s marks just the three reformed points while the capture is pending",
  async (id, label, closesAt) => {
    mockLesson = id;
    const lesson = lessons.find((item) => item.id === id)!;
    const screen = await render(<LessonRoute />);
    expect(screen.queryAllByLabelText(label)).toHaveLength(0);
    for (const [index, action] of lesson.actions.entries()) {
      const points =
        action.type === "move" ? [action.from, action.to] : [action.point];
      for (const point of points)
        await fireEvent.press(screen.getByTestId(`board-point-${point}`));
      const marked = screen
        .queryAllByLabelText(label)
        .map((point) => point.props.testID);
      expect(marked).toEqual(
        index + 1 === closesAt
          ? ["board-point-O1", "board-point-O2", "board-point-O3"]
          : [],
      );
    }
  },
);

test.each([["unknown"], [["jare"]], [""]])(
  "an invalid lesson opens not-found",
  async (input) => {
    mockLesson = input;
    const screen = await render(<LessonRoute />);
    expect(screen.getByText("/+not-found")).toBeVisible();
  },
);

test.each([true, false])(
  "the first-launch offer is remembered after accepting or dismissing (%s)",
  async (accept) => {
    const offer = await render(<TutorialOffer />);
    await fireEvent.press(
      await offer.findByRole("button", {
        name: accept
          ? siteContent.so.nav.learn
          : messages.so.pwa.install.dismiss,
      }),
    );
    if (accept) expect(mockRouter.push).toHaveBeenCalledWith("/learn/hage");
    else expect(mockRouter.push).not.toHaveBeenCalled();
    await waitFor(async () => expect(await shouldOfferTutorial()).toBe(false));
  },
);
