import type { AiLevel } from "@shaxda/ai";
import type { GameState, PlayerId } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { blockedPlayerFixture } from "@shaxda/shared";
import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import LessonScreen from "../learn/LessonScreen";
import { lessons } from "../learn/lessons";
import MatchBoard from "./MatchBoard";
import { useMatch } from "./useMatch";

jest.mock("expo-router", () => ({ useRouter: () => ({}) }));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/feel", () => ({
  ...jest.requireActual("@/feel"),
  PlayerTurnRing: ({
    state,
    player,
  }: {
    state: GameState;
    player: PlayerId;
  }) => {
    const { View } = jest.requireActual("react-native");
    const { getActingPlayer } = jest.requireActual("@shaxda/game-engine");
    return (
      <View
        testID={`ring-${player}-${getActingPlayer(state) === player ? "on" : "off"}`}
      />
    );
  },
}));

function BlockedMatch({ level }: { level?: AiLevel }) {
  const { position, play, restart } = useMatch(blockedPlayerFixture);
  return (
    <MatchBoard
      position={position}
      onAction={play}
      onNewGame={restart}
      computerLevel={level}
    />
  );
}

test.each([
  [360, 1, "adag"],
  [402, 1, "fudud"],
  [360, 1.5, "adag"],
] as const)(
  "at width %i and font scale %s the opponent name and %s level have their own lines",
  async (width, fontScale, level) => {
    const window = {
      ...Dimensions.get("window"),
      width,
      height: 874,
      fontScale,
    };
    const dimensions = jest.spyOn(Dimensions, "get").mockReturnValue(window);
    try {
      const screen = await render(<BlockedMatch level={level} />);
      const opponent = within(screen.getByTestId("rail-B"));
      for (const label of [
        messages.so.onlineGame.opponentLabel,
        messages.so.aiLevels[level],
      ]) {
        const line = opponent.getByText(label);
        expect(line).toBeVisible();
        expect(line.props.numberOfLines).toBeUndefined();
        expect(line.props.allowFontScaling).not.toBe(false);
      }
      const human = within(screen.getByTestId("rail-A"));
      expect(human.getByText(messages.so.onlineGame.youLabel)).toBeVisible();
      expect(human.queryByText(messages.so.aiLevels[level])).toBeNull();
    } finally {
      dimensions.mockRestore();
    }
  },
);

test.each(["local", "AI", "tutorial"])(
  "%s supplies both avatar rings with the acting seat's latest position",
  async (mode) => {
    const screen = await render(
      mode === "tutorial" ? (
        <LessonScreen
          guided={false}
          initialIndex={lessons.findIndex(({ id }) => id === "xannibaad")}
        />
      ) : (
        <BlockedMatch level={mode === "AI" ? "fudud" : undefined} />
      ),
    );
    for (const player of ["A", "B"] as const) {
      expect(
        screen.getByTestId(`capture-tray-${player}`, {
          includeHiddenElements: true,
        }),
      ).toBeOnTheScreen();
    }
    function expectActing(seat: PlayerId) {
      for (const player of ["A", "B"] as const) {
        const avatar = screen.getByTestId(`avatar-${player}`, {
          includeHiddenElements: true,
        });
        expect(
          within(avatar).getByTestId(
            `ring-${player}-${seat === player ? "on" : "off"}`,
            { includeHiddenElements: true },
          ),
        ).toBeOnTheScreen();
      }
    }
    expectActing("A");
    await fireEvent.press(screen.getByTestId("board-point-O2"));
    await fireEvent.press(screen.getByTestId("board-point-O3"));
    expectActing("B");
  },
);
