import AsyncStorage from "@react-native-async-storage/async-storage";
import type { GameAction, GameState } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { a2ConformanceActionScripts } from "@shaxda/shared";
import { act, fireEvent, render } from "@testing-library/react-native";
import { AccessibilityInfo, Alert } from "react-native";
import { haptic, playSound } from "@/feel";
import LessonRoute from "../../../app/learn/[lesson]";
import LearnScreen from "../../../app/learn";
import TutorialOffer from "./TutorialOffer";
import { AUTO_MARKS } from "./FirstGame";
import { REPLY_DELAY_MS } from "./LessonBeat";
import { after } from "./lessonEngine";
import { positions } from "./positions";
import {
  completeLesson,
  completedLessons,
  loadFirstGame,
  saveFirstGame,
  shouldOfferTutorial,
} from "./progress";

const { beats, game, ui, index: indexCopy, offer } = learnOnboarding;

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
// The training partner is random by design. Tests script it: it plays the
// queued action, or else its last legal action (I8, I7, ... in placement).
const mockReplies: GameAction[] = [];
jest.mock("./sparring", () => ({
  scheduleSparringMove: (
    state: GameState,
    _seed: number,
    onMove: (action: GameAction) => void,
    delayMs: number,
  ) => {
    const { playableActions } = jest.requireActual("@shaxda/ai");
    const timer = setTimeout(
      () => onMove(mockReplies.shift() ?? playableActions(state).at(-1)),
      delayMs,
    );
    return () => clearTimeout(timer);
  },
}));

const speak = jest.fn();
const { cancel } = messages.so.localGame.tabletop;
/** Presses a button of the alert that was shown last. */
const answer = (label: string) =>
  act(async () => {
    const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2] ?? [];
    const button = buttons.find(({ text }) => text === label);
    if (!button) throw new Error(`the alert has no "${label}" button`);
    button.onPress?.();
  });
beforeAll(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(true);
  jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  AccessibilityInfo.announceForAccessibilityWithOptions = speak;
});
afterAll(() => jest.restoreAllMocks());
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockReplies.length = 0;
  mockLesson = "hage";
});
afterEach(() => jest.useRealTimers());

type Screen = Awaited<ReturnType<typeof render>>;

/**
 * Opens a lesson route and waits, on real timers, for the first line the
 * learner can act on: stored progress loads first, and a lesson that opens
 * with the opponent's move plays it. Fake timers start after that.
 */
async function open(lesson: string, firstLine: string) {
  mockLesson = lesson;
  const screen = await render(<LessonRoute />);
  expect(
    await screen.findByText(firstLine, {}, { timeout: 10_000 }),
  ).toBeVisible();
  jest.useFakeTimers();
  return screen;
}
const tap = (screen: Screen, ...points: string[]) =>
  points.reduce(
    (done, point) =>
      done.then(() =>
        fireEvent.press(screen.getByTestId(`board-point-${point}`)),
      ),
    Promise.resolve(),
  );
/** Lets the opponent's pause run out. */
const reply = () =>
  act(async () => {
    jest.advanceTimersByTime(REPLY_DELAY_MS);
  });
const next = (screen: Screen) =>
  fireEvent.press(screen.getByTestId("lesson-next"));
const marks = (screen: Screen) =>
  screen
    .queryAllByTestId(/^spotlight-/, { includeHiddenElements: true })
    .map((ring) => ring.props.testID.slice("spotlight-".length));
const stoneA = "Dhagaxa ciyaaryahan A";
const stoneB = "Dhagaxa ciyaaryahan B";
const empty = "Bar bannaan";

test("a new player goes from the first placement to the first game", async () => {
  const screen = await open("hage", beats.dhig.first);
  expect(screen.getByLabelText("Tallaabo 1 ee 7")).toBeVisible();
  expect(screen.queryByTestId("lesson-next")).toBeNull();
  // The very first step rings only the four corners, not all 24 points,
  // and says the line without reading out names: any point will do.
  expect(marks(screen)).toEqual(["O1", "O3", "O5", "O7"]);
  expect(speak).toHaveBeenLastCalledWith(beats.dhig.first, { queue: true });
  // Nothing came before the first lesson, so its board is not "new".
  expect(screen.queryByTestId("coach-remark")).toBeNull();

  // Dhig: any empty point is accepted, ringed or not, and the opponent
  // answers.
  await tap(screen, "I4");
  expect(screen.getByLabelText(`I4, ${stoneA}`)).toBeVisible();
  expect(screen.getByText(ui.waiting)).toBeVisible();
  expect(screen.getByTestId("board-point-O1")).toBeDisabled();
  await reply();
  expect(screen.getByLabelText(`M6, ${stoneB}`)).toBeVisible();
  expect(screen.getByText(beats.dhig.second)).toBeVisible();
  expect(marks(screen)).toEqual([]);
  // A point that is taken is against the rules: the board shakes and the
  // coach gives the game's own reason.
  await tap(screen, "M6");
  expect(screen.getByText(messages.so.localGame.invalid.illegalPoint));
  expect(haptic).toHaveBeenLastCalledWith("invalid");
  await tap(screen, "O1");
  await reply();
  expect(screen.getByText(beats.dhig.done)).toBeVisible();
  expect(screen.getByTestId("board-point-O2")).toBeDisabled();
  expect(await completedLessons()).toEqual(new Set(["dhig"]));
  await next(screen);

  // Jare: the target is marked, named aloud, and the only point accepted.
  expect(screen.getByText(beats.jare.complete)).toBeVisible();
  expect(screen.getByLabelText("Tallaabo 2 ee 7")).toBeVisible();
  expect(marks(screen)).toEqual(["O3"]);
  // The stones are not where the last lesson left them. The coach says so
  // beside the title, and aloud before the instruction.
  expect(screen.getByTestId("coach-remark")).toHaveTextContent(ui.newPosition);
  expect(speak).toHaveBeenLastCalledWith(
    `${ui.newPosition} ${beats.jare.complete} Barta la calaamadeeyay: O3.`,
    { queue: true },
  );
  jest.mocked(haptic).mockClear();
  await tap(screen, "I8");
  expect(screen.getByLabelText(`I8, ${empty}`)).toBeVisible();
  expect(screen.getByText(beats.jare.completeNudge)).toBeVisible();
  // A miss leaves the board as it was, so the remark stays.
  expect(screen.getByTestId("coach-remark")).toBeVisible();
  // The tap was legal under the rules, so the board does not shake.
  expect(haptic).toHaveBeenCalledWith("select");
  expect(haptic).not.toHaveBeenCalledWith("invalid");
  expect(speak).toHaveBeenLastCalledWith(
    `${beats.jare.completeNudge} Barta la calaamadeeyay: O3.`,
    { queue: true },
  );
  await tap(screen, "O3");
  expect(screen.queryByText(beats.jare.completeNudge)).toBeNull();
  // The remark goes with the first move.
  expect(screen.queryByTestId("coach-remark")).toBeNull();
  expect(playSound).toHaveBeenCalledWith("jare");
  await reply();
  expect(screen.getByLabelText(`M5, ${stoneB}`)).toBeVisible();
  expect(screen.getByText(beats.jare.block)).toBeVisible();
  expect(marks(screen)).toEqual(["M7"]);
  await tap(screen, "M7");
  expect(screen.getByText(beats.jare.done)).toBeVisible();
  expect(marks(screen)).toEqual([]);
  await next(screen);

  // Looxa buuxa: the last placements, then one removal each.
  expect(screen.getByText(beats.buuxa.last)).toBeVisible();
  expect(marks(screen).sort()).toEqual(["I3", "O7"]);
  await tap(screen, "O7");
  await reply();
  expect(screen.getByLabelText(`I3, ${stoneB}`)).toBeVisible();
  expect(screen.getByText(beats.buuxa.remove)).toBeVisible();
  await tap(screen, "M6");
  expect(screen.getByLabelText(`M6, ${empty}`)).toBeVisible();
  await reply();
  expect(screen.getByLabelText(`O2, ${empty}`)).toBeVisible();
  expect(screen.getByText(beats.buuxa.done)).toBeVisible();
  await next(screen);

  // Dhaqaaq: the marked stone, then any of the points it can reach. The
  // last lesson ended with eleven stones each and this one opens with
  // three, so the coach says the board is a new one.
  expect(screen.getByText(beats.dhaqaaq.first)).toBeVisible();
  expect(screen.getByTestId("coach-remark")).toHaveTextContent(ui.newPosition);
  expect(marks(screen)).toEqual(["M6"]);
  await tap(screen, "O7");
  expect(screen.getByText(beats.dhaqaaq.firstNudge)).toBeVisible();
  await tap(screen, "M6");
  expect(marks(screen).sort()).toEqual(["I6", "M5", "M7", "O6"]);
  // Choosing a stone has not changed the board yet.
  expect(screen.getByTestId("coach-remark")).toBeVisible();
  await tap(screen, "M5");
  expect(screen.queryByTestId("coach-remark")).toBeNull();
  await reply();
  expect(screen.getByLabelText(`O4, ${stoneB}`)).toBeVisible();
  expect(screen.getByText(beats.dhaqaaq.second)).toBeVisible();
  expect(marks(screen)).toEqual([]);
  // A jump is against the rules.
  await tap(screen, "O7", "O5");
  expect(screen.getByText(messages.so.localGame.invalid.illegalMove));
  await tap(screen, "O8");
  expect(screen.getByLabelText(`O8, ${stoneA}`)).toBeVisible();
  expect(screen.getByText(beats.dhaqaaq.done)).toBeVisible();
  await next(screen);

  // Qabasho: the learner looks for the jare; a miss reveals the mark.
  expect(screen.getByText(beats.qabasho.find)).toBeVisible();
  expect(marks(screen)).toEqual([]);
  await tap(screen, "M7");
  expect(screen.getByText(beats.qabasho.findNudge)).toBeVisible();
  expect(marks(screen)).toEqual(["O4"]);
  await tap(screen, "O4", "O3");
  expect(screen.getByText(beats.qabasho.capture)).toBeVisible();
  await tap(screen, "I3");
  expect(screen.getByLabelText(`I3, ${empty}`)).toBeVisible();
  expect(screen.getByText(beats.qabasho.done)).toBeVisible();
  await next(screen);

  // Fur oo xir: open, wait, close, capture, win.
  expect(screen.getByText(beats.guul.open)).toBeVisible();
  await tap(screen, "O2", "M2");
  await reply();
  expect(screen.getByText(beats.guul.close)).toBeVisible();
  expect(marks(screen)).toEqual(["M2"]);
  await tap(screen, "M2", "O2");
  expect(screen.getByText(beats.guul.capture)).toBeVisible();
  await tap(screen, "O6");
  expect(screen.getByText(beats.guul.done)).toBeVisible();
  expect(playSound).toHaveBeenCalledWith("win");
  await next(screen);

  // The first game opens on an empty board with the coach and the hint.
  expect(await screen.findByText(game.place)).toBeVisible();
  expect(screen.getByLabelText("Tallaabo 7 ee 7")).toBeVisible();
  expect(screen.getByText(beats.ciyaar.title)).toBeVisible();
  expect(screen.getByText(ui.trainer)).toBeVisible();
  expect(screen.getByTestId("lesson-hint")).toBeEnabled();
  // An empty board under "your first game" needs no remark.
  expect(screen.queryByTestId("coach-remark")).toBeNull();
  expect(await completedLessons()).toEqual(
    new Set(["dhig", "jare", "buuxa", "dhaqaaq", "qabasho", "guul"]),
  );
  // The offer stays until the first game is finished.
  expect(await shouldOfferTutorial()).toBe(true);
}, 60_000);

test("the guide resumes at the first lesson that is not done", async () => {
  await completeLesson("dhig", false);
  await completeLesson("jare", false);
  const screen = await open("hage", beats.buuxa.last);
  expect(screen.getByLabelText("Tallaabo 3 ee 7")).toBeVisible();
  // No board was on screen before this one, so it is not called new.
  expect(screen.queryByTestId("coach-remark")).toBeNull();
});

test("a finished guide replays from the first lesson", async () => {
  for (const id of ["dhig", "jare", "buuxa", "dhaqaaq", "qabasho", "guul"])
    await completeLesson(id, false);
  await completeLesson("ciyaar", true);
  await open("hage", beats.dhig.first);
});

test("skipping asks first, moves on without marking a lesson done, and skipping the game ends the offer", async () => {
  const screen = await open("hage", beats.dhig.first);
  const skip = () => fireEvent.press(screen.getByTestId("lesson-skip"));
  // The question names the step, and "Jooji" keeps the learner in it.
  await skip();
  expect(Alert.alert).toHaveBeenLastCalledWith(
    ui.skipStep.title,
    "Tallaabada “Dhig” lama dhammayn. Mar kale waad ku noqon kartaa.",
    expect.any(Array),
  );
  await answer(cancel);
  expect(screen.getByText(beats.dhig.first)).toBeVisible();
  await skip();
  await answer(ui.skip);
  for (const line of [
    beats.jare.complete,
    beats.buuxa.last,
    beats.dhaqaaq.first,
    beats.qabasho.find,
    beats.guul.open,
  ]) {
    expect(screen.getByText(line)).toBeVisible();
    // A skipped lesson also leaves its board behind.
    expect(screen.getByTestId("coach-remark")).toHaveTextContent(
      ui.newPosition,
    );
    await skip();
    // Nothing moves until the learner answers.
    expect(screen.getByText(line)).toBeVisible();
    await answer(ui.skip);
  }
  jest.useRealTimers();
  expect(await screen.findByText(game.place)).toBeVisible();
  expect(await completedLessons()).toEqual(new Set());
  expect(await shouldOfferTutorial()).toBe(true);

  // On the last step the guide closes, and the question says so.
  await skip();
  expect(Alert.alert).toHaveBeenLastCalledWith(
    ui.skipGame.title,
    ui.skipGame.body,
    expect.any(Array),
  );
  await answer(cancel);
  expect(mockRouter.replace).not.toHaveBeenCalled();
  expect(await shouldOfferTutorial()).toBe(true);
  await skip();
  await answer(ui.skip);
  expect(mockRouter.replace).toHaveBeenCalledWith("/learn");
  expect(await shouldOfferTutorial()).toBe(false);
  expect(await completedLessons()).toEqual(new Set());
});

test("a finished lesson is left without a question", async () => {
  const screen = await open("hage", beats.dhig.first);
  await tap(screen, "I4");
  await reply();
  await tap(screen, "O1");
  await reply();
  expect(screen.getByText(beats.dhig.done)).toBeVisible();
  await fireEvent.press(screen.getByTestId("lesson-skip"));
  expect(Alert.alert).not.toHaveBeenCalled();
  expect(screen.getByText(beats.jare.complete)).toBeVisible();
  jest.useRealTimers();
  expect(await completedLessons()).toEqual(new Set(["dhig"]));
});

test("the first game coaches a jare chance, answers a hint and is saved after every action", async () => {
  const screen = await open("ciyaar", game.place);
  // Without the guide there is no progress bar and nothing to skip.
  expect(screen.queryByTestId("lesson-skip")).toBeNull();
  expect(marks(screen)).toEqual([]);
  // The hint marks one empty point and never plays it.
  await fireEvent.press(screen.getByTestId("lesson-hint"));
  const [hinted, ...others] = marks(screen);
  expect(others).toEqual([]);
  expect(screen.getByLabelText(`${hinted}, ${empty}`)).toBeVisible();

  await tap(screen, "O1");
  expect(marks(screen)).toEqual([]);
  expect(screen.getByText(ui.waiting)).toBeVisible();
  expect(screen.getByTestId("lesson-hint")).toBeDisabled();
  await reply();
  expect(screen.getByLabelText(`I8, ${stoneB}`)).toBeVisible();
  // A tap the rules forbid shakes the board and gives the reason.
  await tap(screen, "I8");
  expect(screen.getByTestId("coach-nudge")).toHaveTextContent(
    messages.so.localGame.invalid.illegalPoint,
  );
  expect(haptic).toHaveBeenLastCalledWith("invalid");
  await tap(screen, "O2");
  await reply();
  // Two in a line: the coach says so and marks the point by itself.
  expect(screen.getByText(game.jareChance)).toBeVisible();
  expect(marks(screen)).toEqual(["O3"]);
  expect(speak).toHaveBeenLastCalledWith(
    `${game.jareChance} Barta la calaamadeeyay: O3.`,
    { queue: true },
  );
  jest.useRealTimers();
  expect((await loadFirstGame())?.board).toMatchObject({
    O1: "A",
    O2: "A",
    I8: "B",
    I7: "B",
  });

  // Leaving and coming back reopens the same position.
  await screen.unmount();
  const resumed = await open("ciyaar", game.jareChance);
  expect(resumed.getByLabelText(`O2, ${stoneA}`)).toBeVisible();
  await tap(resumed, "O3");
  await reply();
  expect(resumed.getByText(game.place)).toBeVisible();
});

test(`the coach marks a move by itself only ${AUTO_MARKS} times`, async () => {
  // Seat B opens the line again each turn, so the same jare chance returns.
  await saveFirstGame(positions.oneMoveFromJare);
  const screen = await open("ciyaar", game.jareChance);
  for (let shown = 1; shown <= AUTO_MARKS + 1; shown++) {
    expect(screen.getByText(game.jareChance)).toBeVisible();
    expect(marks(screen)).toEqual(shown <= AUTO_MARKS ? ["O4"] : []);
    if (shown > AUTO_MARKS) break;
    // Ignore the chance: shuffle M7 and let the opponent shuffle back.
    const [from, to] = shown % 2 ? ["M7", "M8"] : ["M8", "M7"];
    const [replyFrom, replyTo] = shown % 2 ? ["I7", "I8"] : ["I8", "I7"];
    mockReplies.push({
      type: "move",
      player: "B",
      from: replyFrom as "I7",
      to: replyTo as "I8",
    });
    await tap(screen, from!, to!);
    await reply();
  }
  // The hint still marks it when asked.
  await fireEvent.press(screen.getByTestId("lesson-hint"));
  expect(marks(screen)).toEqual(["O4"]);
});

test("winning the first game finishes the guide and offers a real game", async () => {
  let state = positions.standingJare;
  for (const action of [
    { type: "move", player: "A", from: "O2", to: "M2" },
    { type: "move", player: "B", from: "I7", to: "I8" },
    { type: "move", player: "A", from: "M2", to: "O2" },
  ] as const)
    state = after(state, action);
  await saveFirstGame(state);
  const screen = await open("ciyaar", game.capture);
  await tap(screen, "O6");
  expect(screen.getByText(game.won)).toBeVisible();
  expect(screen.queryByTestId("lesson-hint")).toBeNull();
  jest.useRealTimers();
  expect(await completedLessons()).toEqual(new Set(["ciyaar"]));
  expect(await shouldOfferTutorial()).toBe(false);
  expect(await loadFirstGame()).toBeNull();
  await fireEvent.press(screen.getByTestId("lesson-play-computer"));
  expect(mockRouter.replace).toHaveBeenCalledWith("/local/ai");
  await fireEvent.press(screen.getByTestId("lesson-more-rules"));
  expect(mockRouter.replace).toHaveBeenLastCalledWith("/learn");
});

test("losing the first game still finishes the guide and offers another try", async () => {
  // The seats of the win lesson exchanged: seat B closes its jare and
  // captures the learner's third stone.
  const start: GameState = {
    ...positions.standingJare,
    currentPlayer: "B",
    board: Object.fromEntries(
      Object.entries(positions.standingJare.board).map(([point, owner]) => [
        point,
        owner === null ? null : owner === "A" ? "B" : "A",
      ]),
    ) as GameState["board"],
  };
  await saveFirstGame(start);
  mockReplies.push(
    { type: "move", player: "B", from: "O2", to: "M2" },
    { type: "move", player: "B", from: "M2", to: "O2" },
    { type: "capture", player: "B", point: "O6" },
  );
  // The opponent opens its jare. No learner stone can reach O2, so the coach
  // does not warn about a jare the learner cannot stop.
  const screen = await open("ciyaar", game.move);
  expect(screen.getByLabelText(`M2, ${stoneB}`)).toBeVisible();
  await tap(screen, "I7", "I8");
  await reply();
  await reply();
  expect(screen.getByText(game.lost)).toBeVisible();
  jest.useRealTimers();
  expect(await shouldOfferTutorial()).toBe(false);
  await fireEvent.press(screen.getByTestId("lesson-again"));
  expect(screen.getByText(game.place)).toBeVisible();
  expect(screen.getByLabelText(`O1, ${empty}`)).toBeVisible();
  await fireEvent.press(screen.getByTestId("lesson-hint"));
  expect(marks(screen)).toHaveLength(1);
});

test("a draw in the first game gives the reason and offers another try", async () => {
  // The opponent is left without a move, and the only move that would make
  // space completes a jare, so the engine ends the game as a draw.
  const script = a2ConformanceActionScripts.find(
    ({ name }) => name === "forced-jare-space-making",
  )!;
  await saveFirstGame(script.initialState);
  mockLesson = "ciyaar";
  const screen = await render(<LessonRoute />);
  await screen.findByTestId("lesson-hint");
  await tap(screen, "M2", "O2");
  expect(screen.getByTestId("coach-line")).toHaveTextContent(
    `${game.draw} ${messages.so.localGame.result.reasons.forcedJareSpaceMaking}`,
  );
  expect(screen.getByTestId("lesson-again")).toBeVisible();
  expect(screen.getByTestId("lesson-finish")).toBeVisible();
});

test("irmaan: the open jare closes whatever the opponent does, and the line is named", async () => {
  const screen = await open("irmaan", beats.irmaan.close);
  expect(screen.getByLabelText(`I7, ${stoneB}`)).toBeVisible();
  // A lesson opened from the list follows no other board.
  expect(screen.queryByTestId("coach-remark")).toBeNull();
  expect(screen.queryAllByLabelText(/, Irmaan$/)).toHaveLength(0);
  expect(marks(screen)).toEqual(["M2"]);
  await tap(screen, "M2", "O2");
  expect(
    screen.queryAllByLabelText(/, Irmaan$/).map((point) => point.props.testID),
  ).toEqual(["board-point-O1", "board-point-O2", "board-point-O3"]);
  expect(screen.getByText(beats.irmaan.capture)).toBeVisible();
  await tap(screen, "M5");
  expect(screen.getByText(beats.irmaan.done)).toBeVisible();
  jest.useRealTimers();
  // One lesson by itself never finishes the guide.
  expect(await completedLessons()).toEqual(new Set(["irmaan"]));
  expect(await shouldOfferTutorial()).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: ui.finish }));
  expect(mockRouter.replace).toHaveBeenCalledWith("/learn");
});

test("xannibaad: the learner makes space and the blocked opponent moves on", async () => {
  const screen = await open("xannibaad", beats.xannibaad.makeSpace);
  for (const player of ["A", "B"])
    expect(
      screen.getByTestId(`capture-tray-${player}`, {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
  await tap(screen, "O2", "O3");
  await reply();
  expect(screen.getByLabelText(`O2, ${stoneB}`)).toBeVisible();
  expect(screen.getByText(beats.xannibaad.done)).toBeVisible();
});

test.each([["unknown"], [["jare"]], [""], ["constructor"]])(
  "an invalid lesson opens not-found",
  async (input) => {
    mockLesson = input;
    const screen = await render(<LessonRoute />);
    expect(screen.getByText("/+not-found")).toBeVisible();
  },
);

test("the first-launch offer starts, becomes 'continue', and can be dismissed for good", async () => {
  const fresh = await render(<TutorialOffer />);
  await fireEvent.press(
    await fresh.findByRole("button", { name: offer.start }),
  );
  expect(mockRouter.push).toHaveBeenCalledWith("/learn/hage");
  // Starting is not dismissing: the card is still offered next time.
  expect(await shouldOfferTutorial()).toBe(true);
  await fresh.unmount();

  await completeLesson("dhig", false);
  const started = await render(<TutorialOffer />);
  expect(
    await started.findByRole("button", { name: offer.resume }),
  ).toBeVisible();
  await fireEvent.press(started.getByRole("button", { name: offer.skip }));
  expect(started.queryByTestId("tutorial-offer")).toBeNull();
  expect(await shouldOfferTutorial()).toBe(false);
  await started.unmount();

  const dismissed = await render(<TutorialOffer />);
  await act(async () => {});
  expect(dismissed.queryByTestId("tutorial-offer")).toBeNull();
});

test("a saved first game alone makes the offer a 'continue'", async () => {
  await saveFirstGame(positions.twoInLine);
  const screen = await render(<TutorialOffer />);
  expect(
    await screen.findByRole("button", { name: offer.resume }),
  ).toBeVisible();
});

test("the lesson list shows progress, the rare rules, and opens each lesson", async () => {
  const fresh = await render(<LearnScreen />);
  expect(
    await fresh.findByRole("button", { name: indexCopy.start }),
  ).toBeVisible();
  expect(fresh.getByRole("button", { name: "1. Dhig" })).toBeVisible();
  expect(
    fresh.getByRole("button", { name: "7. Ciyaartaada koowaad" }),
  ).toBeVisible();
  expect(fresh.getByText(indexCopy.moreHeading)).toBeVisible();
  expect(fresh.getByText(indexCopy.drawBody)).toBeVisible();
  // Every row shows that it opens a page; none is finished yet.
  expect(fresh.getAllByTestId(/^lesson-\w+-chevron$/)).toHaveLength(9);
  expect(fresh.queryAllByTestId(/^lesson-\w+-done$/)).toEqual([]);
  await fireEvent.press(fresh.getByRole("button", { name: "Irmaan" }));
  expect(mockRouter.push).toHaveBeenCalledWith({
    pathname: "/learn/[lesson]",
    params: { lesson: "irmaan" },
  });
  await fireEvent.press(fresh.getByTestId("learn-start"));
  expect(mockRouter.push).toHaveBeenLastCalledWith("/learn/hage");
  await fresh.unmount();

  await completeLesson("dhig", false);
  const started = await render(<LearnScreen />);
  expect(
    await started.findByRole("button", { name: indexCopy.resume }),
  ).toBeVisible();
  // A finished lesson gets a check mark. The words stay for a screen reader
  // only, so the name is no longer followed by "· La dhammeeyey" on screen.
  expect(
    started.getByRole("button", { name: "1. Dhig · La dhammeeyey" }),
  ).toBeVisible();
  expect(started.getByText("1. Dhig")).toBeVisible();
  expect(started.queryByText(/La dhammeeyey/)).toBeNull();
  expect(
    started
      .getAllByTestId(/^lesson-\w+-done$/)
      .map((mark) => mark.props.testID),
  ).toEqual(["lesson-dhig-done"]);
  expect(started.getAllByTestId(/^lesson-\w+-chevron$/)).toHaveLength(9);
  await started.unmount();

  for (const id of ["jare", "buuxa", "dhaqaaq", "qabasho", "guul"])
    await completeLesson(id, false);
  await completeLesson("ciyaar", true);
  const complete = await render(<LearnScreen />);
  expect(
    await complete.findByRole("button", { name: indexCopy.restart }),
  ).toBeVisible();
});
