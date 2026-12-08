import type { AiLevel } from "@shaxda/ai";
import { messages, siteContent } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
import { capturePendingFixture } from "@shaxda/shared";
import { fireEvent, render, within } from "@testing-library/react-native";
import MatchBoard from "./MatchBoard";
import { useMatch } from "./useMatch";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);

const copy = messages.so.localGame;
const exit = jest.fn();

function Match({ level }: { level?: AiLevel }) {
  const { position, play, restart } = useMatch(capturePendingFixture);
  return (
    <MatchBoard
      position={position}
      onAction={play}
      onNewGame={restart}
      onExit={exit}
      computerLevel={level}
    />
  );
}

test("a finished shared game names the winner, can be closed to see the board, and starts a new game", async () => {
  const screen = await render(<Match />);
  expect(screen.queryByTestId("game-result")).toBeNull();
  await fireEvent.press(screen.getByTestId("board-point-O5"));
  const sheet = within(screen.getByTestId("game-result"));
  expect(sheet.getByText(copy.result.winnerLabel)).toBeVisible();
  expect(sheet.getByRole("header")).toHaveTextContent(copy.playerNames.A);
  expect(sheet.getByText(copy.result.reasons.opponentBelowThree)).toBeVisible();

  await fireEvent.press(sheet.getByLabelText(appGame.result.hide));
  expect(screen.queryByTestId("game-result")).toBeNull();
  await fireEvent.press(screen.getByText(appGame.result.show));
  await fireEvent.press(
    within(screen.getByTestId("game-result")).getByText(copy.controls.exit),
  );
  expect(exit).toHaveBeenCalledTimes(1);

  await fireEvent.press(
    within(screen.getByTestId("game-result")).getByText(copy.controls.newGame),
  );
  expect(screen.queryByTestId("game-result")).toBeNull();
  expect(screen.queryByText(appGame.result.show)).toBeNull();
  expect(screen.getByTestId("board-point-O5")).toBeEnabled();
});

test("against the computer the sheet speaks to the one player", async () => {
  const screen = await render(<Match level="fudud" />);
  await fireEvent.press(screen.getByTestId("board-point-O5"));
  const sheet = within(screen.getByTestId("game-result"));
  expect(sheet.getByRole("header")).toHaveTextContent(
    siteContent.so.pages.match.playerResult.win,
  );
  expect(sheet.queryByText(copy.playerNames.A)).toBeNull();
});

test("resigning and a new game ask in a sheet on the page, not in a system alert", async () => {
  const onNewGame = jest.fn();
  const onAction = jest.fn();
  const screen = await render(
    <MatchBoard
      position={{ state: capturePendingFixture, lastAction: null }}
      onAction={onAction}
      onNewGame={onNewGame}
    />,
  );
  await fireEvent.press(screen.getByText(copy.tabletop.details));
  await fireEvent.press(screen.getByText(copy.controls.resign));
  expect(screen.queryByTestId("match-menu")).toBeNull();
  const question = within(screen.getByTestId("game-question"));
  expect(question.getByText(copy.prompts.resign)).toBeVisible();
  await fireEvent.press(question.getByText(copy.tabletop.cancel));
  expect(screen.queryByTestId("game-question")).toBeNull();
  expect(onAction).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText(copy.tabletop.details));
  await fireEvent.press(screen.getByText(copy.controls.resign));
  await fireEvent.press(screen.getByText(copy.tabletop.confirm));
  expect(onAction).toHaveBeenCalledWith({ type: "resign", player: "A" });

  await fireEvent.press(screen.getByText(copy.tabletop.details));
  await fireEvent.press(screen.getByText(copy.controls.newGame));
  expect(screen.getByText(copy.prompts.newGame)).toBeVisible();
  expect(onNewGame).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(copy.tabletop.confirm));
  expect(onNewGame).toHaveBeenCalledTimes(1);
});
