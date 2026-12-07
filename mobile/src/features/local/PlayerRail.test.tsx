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

function BlockedMatch({ computer }: { computer: boolean }) {
  const { position, play, restart } = useMatch(blockedPlayerFixture);
  return (
    <MatchBoard
      position={position}
      onAction={play}
      onNewGame={restart}
      computerLevel={computer ? "fudud" : undefined}
    />
  );
}

test.each([
  [1, 1],
  [1.5, undefined],
] as const)(
  "at 402 pt and font scale %s the AI opponent rail uses the appropriate line limit",
  async (fontScale, lines) => {
    const window = {
      ...Dimensions.get("window"),
      width: 402,
      height: 874,
      fontScale,
    };
    const dimensions = jest.spyOn(Dimensions, "get").mockReturnValue(window);
    try {
      const screen = await render(<BlockedMatch computer />);
      const title = screen.getByText(
        `${messages.so.onlineGame.opponentLabel} · ${messages.so.aiLevels.fudud}`,
      );
      expect(title.props.numberOfLines).toBe(lines);
      if (lines === 1) expect(title.props.ellipsizeMode).toBe("middle");
      expect(title.props.allowFontScaling).not.toBe(false);
      expect(
        screen.getByText(messages.so.onlineGame.youLabel).props.numberOfLines,
      ).toBeUndefined();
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
        <BlockedMatch computer={mode === "AI"} />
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
