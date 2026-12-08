import { act, fireEvent, render, within } from "@testing-library/react-native";
import { messages, siteContent } from "@shaxda/i18n";
import {
  applyAction,
  createInitialState,
  type PlayerId,
} from "@shaxda/game-engine";
import { learningFixtures, serverMessageSchema } from "@shaxda/shared";
import { Board, type BoardProps } from "@/board";
import { PlayerTurnRing } from "@/feel";
import { RoomSocket } from "@/net/roomSocket";
import { Room } from "./Room";
import { requestApi } from "@/net/web";

jest.mock("@/net/roomSocket");
jest.mock("@/net/web");
jest.mock("@/feel", () => {
  const feel = jest.requireActual("@/feel");
  return { ...feel, PlayerTurnRing: jest.fn(feel.PlayerTurnRing) };
});
jest.mock("@/board", () => ({
  ...jest.requireActual("@/board"),
  Board: jest.fn(() => null),
}));
const roomCode = "ABCDEFGH";
const copy = messages.so.onlineGame;
const rated = messages.so.ratedPlay;
const guestId = "device-guest";
const places = { type: "place", point: "O1", player: "B" } as const;
const initial = createInitialState("B");
const send = jest.fn(() => true);
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(requestApi).mockRejectedValue(new Error("unavailable"));
  jest.mocked(RoomSocket.prototype.send).mockImplementation(send);
});
function props(): BoardProps {
  return jest.mocked(Board).mock.calls.at(-1)![0];
}
async function setup(accounts: boolean, creator = false, seat: PlayerId = "B") {
  const view = await render(
    <Room
      invite={{
        guestId,
        roomCode,
        seat: accounts
          ? { kind: "account" }
          : { kind: "guest", displayName: "Marti" },
        creatorRequestedRated: creator,
      }}
      onLeave={jest.fn()}
    />,
  );
  const events = jest.mocked(RoomSocket).mock.calls[0][1];
  function frame(value: Record<string, unknown>) {
    events.message(serverMessageSchema.parse({ v: 1, roomCode, ...value }));
  }
  const players = accounts
    ? {
        A: {
          kind: "account",
          username: "ciyaar_a",
          avatar: {
            mode: "initial",
            initial: "C",
            color: "#6e4327",
            imageUrl: null,
          },
        },
        B: { kind: "account", username: "ciyaar_b" },
      }
    : { A: { displayName: "Marti A" }, B: { displayName: "Marti B" } };
  const status = {
    type: "matchStatus",
    connections: { A: true, B: true },
    claimReason: null,
    claimableBy: null,
    idleSlot: null,
    ratedRequest: accounts,
    rated: null,
    mode: "invite",
    consent: { A: null, B: null },
  };
  await act(() => {
    frame({ type: "joined", guestId, slot: seat });
    frame({ type: "presence", players, started: true });
    frame(status);
    frame({
      type: "rematchStatus",
      matchNumber: 1,
      votes: { A: null, B: null },
    });
    frame({ type: "state", state: initial });
    events.status("connected");
  });
  return { view, events, frame, status };
}

test.each([
  ["A", "B"],
  ["B", "A"],
] as const)(
  "seat %s sees the opponent above the board and its own rail and tray below",
  async (mine, opponent) => {
    const { view } = await setup(false, false, mine);
    const order = view.getAllByTestId(
      /^(rail-[AB]|capture-tray-[AB]|board-origin)$/,
      { includeHiddenElements: true },
    );
    expect(order.map((node) => node.props.testID)).toEqual([
      `rail-${opponent}`,
      `capture-tray-${opponent}`,
      "board-origin",
      `capture-tray-${mine}`,
      `rail-${mine}`,
    ]);
    const rail = (seat: PlayerId) => within(view.getByTestId(`rail-${seat}`));
    expect(rail(mine).getByText(copy.youLabel)).toBeVisible();
    expect(rail(mine).getByText(`Marti ${mine}`)).toBeVisible();
    expect(rail(opponent).getByText(copy.opponentLabel)).toBeVisible();
    expect(rail(opponent).getByText(`Marti ${opponent}`)).toBeVisible();
    expect(props().perspective).toBe(mine);
    async function layout(
      id: string,
      x: number,
      y: number,
      width: number,
      height: number,
    ) {
      const element = view.getByTestId(id, { includeHiddenElements: true });
      await fireEvent(element, "layout", {
        nativeEvent: { layout: { x, y, width, height } },
      });
    }
    await layout("board-origin", 0, 24, 300, 300);
    await layout(`capture-tray-${opponent}`, 100, 4, 100, 16);
    await layout(`capture-tray-${mine}`, 100, 328, 100, 16);
    expect(props().captureTrayCenters).toEqual({
      [opponent]: { x: 150, y: -12 },
      [mine]: { x: 150, y: 312 },
    });
  },
);

test("placement counters and turn rings change only when the room acknowledges a placement", async () => {
  const { view, frame } = await setup(false);
  const local = messages.so.localGame;
  function checkRingState(state: BoardProps["state"]) {
    const calls = jest.mocked(PlayerTurnRing).mock.calls;
    for (const player of ["A", "B"] as const) {
      expect(
        calls.filter(([props]) => props.player === player).at(-1)?.[0].state,
      ).toEqual(state);
    }
  }
  function checkPlacement(seat: PlayerId, onBoard: number) {
    const rail = within(view.getByTestId(`rail-${seat}`));
    expect(
      rail.getByText(`${local.inHandLabel} ${12 - onBoard}`),
    ).toBeVisible();
    expect(rail.getByText(`${local.onBoardLabel} ${onBoard}`)).toBeVisible();
    expect(rail.getByText(`${local.capturedLabel} 0`)).toBeVisible();
  }
  await act(() => props().onPointPress!("O1"));
  checkPlacement("B", 0);
  checkRingState(initial);
  const next = applyAction(initial, places);
  if (!next.ok) throw new Error(next.error);
  await act(() => frame({ type: "state", state: next.state }));
  checkPlacement("B", 1);
  checkPlacement("A", 0);
  checkRingState(next.state);
});

test("an accepted movement-phase capture credits the captor and adds the removed stone to its owner's tray", async () => {
  const { view, frame } = await setup(true);
  const state = learningFixtures.repeatedJareFormed;
  const action = { type: "capture", player: "A", point: "M1" } as const;
  const next = applyAction(state, action);
  if (!next.ok) throw new Error(next.error);
  const local = messages.so.localGame;
  const tray = () =>
    view.getByTestId("capture-tray-B", { includeHiddenElements: true });
  await act(() => frame({ type: "state", state }));
  const before = tray().children.length;
  await act(() => frame({ type: "state", state: next.state }));
  expect(props()).toMatchObject({
    state: { phase: "movement" },
    lastAction: { action },
  });
  expect(tray().children).toHaveLength(before + 1);
  expect(within(view.getByTestId("rail-A")).getByText("C")).toBeVisible();
  for (const seat of ["A", "B"] as const) {
    const rail = within(view.getByTestId(`rail-${seat}`));
    expect(rail.getByText(`ciyaar_${seat.toLowerCase()}`)).toBeVisible();
    expect(rail.queryByText(new RegExp(local.inHandLabel))).toBeNull();
    expect(
      rail.getByText(`${local.onBoardLabel} ${seat === "A" ? 5 : 4}`),
    ).toBeVisible();
    expect(
      rail.getByText(`${local.capturedLabel} ${seat === "A" ? 1 : 0}`),
    ).toBeVisible();
  }
});

test("render the server starter, ignore a tap until acknowledged, restore a fresh board on rematch", async () => {
  const { view, frame, status } = await setup(false);
  expect(props()).toMatchObject({
    perspective: "B",
    interactive: true,
    state: initial,
    lastAction: null,
  });
  await act(() => props().onPointPress!("O1"));
  expect(send).toHaveBeenCalledWith({ type: "gameAction", action: places }, 1);
  expect(props().state.board.O1).toBeNull();
  await act(() => frame({ ...status, idleSlot: "B" }));
  expect(view.getByText(copy.notices.idleNudge)).toBeTruthy();
  const next = applyAction(initial, places);
  if (!next.ok) throw new Error();
  await act(() => {
    frame({ type: "state", state: next.state });
    frame({ ...status, rated: false });
  });
  expect(props()).toMatchObject({
    interactive: false,
    lastAction: { action: places },
    state: next.state,
  });
  await act(() =>
    frame({ ...status, rated: false, connections: { A: false, B: true } }),
  );
  expect(view.getByText(copy.notices.opponentDisconnected)).toBeTruthy();
  expect(view.queryByText(copy.claimWin)).toBeNull();
  await act(() =>
    frame({
      ...status,
      rated: false,
      claimableBy: "B",
      claimReason: "opponentAbandoned",
    }),
  );
  await fireEvent.press(view.getByText(copy.claimWin));
  expect(send).toHaveBeenLastCalledWith({ type: "claimWin" }, 1);
  const end = applyAction(next.state, { type: "resign", player: "A" });
  if (!end.ok) throw new Error();
  await act(() => {
    frame({ type: "state", state: end.state });
    frame({ type: "matchEnded", winner: "B", reason: "opponentAbandoned" });
  });
  expect(
    view.getByText(copy.result.reasons.opponentAbandoned.winner),
  ).toBeTruthy();
  await fireEvent.press(view.getByText(copy.rematch.request));
  expect(send).toHaveBeenLastCalledWith({ type: "rematch", vote: "accept" }, 1);
  await act(() => {
    frame({
      type: "rematchStatus",
      matchNumber: 2,
      votes: { A: null, B: null },
    });
    frame({ type: "state", state: createInitialState("A") });
  });
  expect(props()).toMatchObject({
    interactive: false,
    lastAction: null,
    state: { startingPlayer: "A" },
  });
});

test("creator consents once to the displayed version, warns before the first move and honors the server decision", async () => {
  const { view, frame, status } = await setup(true, true);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith(
    { type: "rateConsent", disclosureV: 1, accept: true },
    1,
  );
  await act(() => frame({ ...status, consent: { A: null, B: true } }));
  await act(() => props().onPointPress!("O1"));
  expect(view.getByText(rated.firstMove.body)).toBeTruthy();
  await fireEvent.press(view.getByText(rated.firstMove.wait));
  expect(send).toHaveBeenCalledTimes(1);
  await act(() => props().onPointPress!("O1"));
  await fireEvent.press(view.getAllByText(rated.consent.decline).at(-1)!);
  expect(send.mock.calls.slice(-2)).toEqual([
    [{ type: "rateConsent", disclosureV: 1, accept: false }, 1],
    [{ type: "gameAction", action: places }, 1],
  ]);
  await act(() =>
    frame({ ...status, rated: false, consent: { A: null, B: false } }),
  );
  expect(view.getByText(rated.lobby.declined)).toBeTruthy();
  expect(view.queryByText(rated.consent.accept)).toBeNull();
});

test.each(["ratedPlayDisabled", "disclosureOutdated"] as const)(
  "refused disclosure %s keeps the server notice and suppresses rated votes",
  async (code) => {
    const { view, frame, status } = await setup(true);
    await act(() => frame({ type: "error", code, message: "refused" }));
    expect(view.getAllByText(copy.errors[code]).length).toBeGreaterThan(0);
    expect(view.queryByText(rated.consent.accept)).toBeNull();
    const end = applyAction(initial, { type: "resign", player: "B" });
    if (!end.ok) throw new Error();
    await act(() => {
      frame({ type: "state", state: end.state });
      frame(status);
    });
    expect(view.getByText(rated.result.notSaved)).toBeTruthy();
    expect(view.queryByText(rated.rematch.rated)).toBeNull();
    expect(view.getByText(rated.rematch.friendly)).toBeTruthy();
  },
);

test("old clients leave consent pending; rated rematches send a fresh version and the worker sets the resulting mode", async () => {
  const { view, frame, status } = await setup(true);
  await act(() =>
    frame({ ...status, rated: false, consent: { A: null, B: true } }),
  );
  expect(view.getByText(rated.lobby.startedUnagreed)).toBeTruthy();
  const end = applyAction(initial, { type: "resign", player: "B" });
  if (!end.ok) throw new Error();
  await act(() => frame({ type: "state", state: end.state }));
  await fireEvent.press(view.getByText(rated.rematch.rated));
  expect(send).toHaveBeenLastCalledWith(
    { type: "rematch", vote: "accept", rated: true, disclosureV: 1 },
    1,
  );
  await act(() => {
    frame({
      type: "rematchStatus",
      matchNumber: 2,
      votes: { A: null, B: null },
      ratedVotes: { A: null, B: null },
    });
    frame({ type: "state", state: createInitialState("A") });
    frame({ ...status, consent: { A: false, B: true } });
  });
  expect(view.getByText(rated.rematch.startedFriendly)).toBeTruthy();
});

test("a started game stays on one page: the room details open in a menu, and resigning asks in a sheet", async () => {
  const { view } = await setup(false);
  const local = messages.so.localGame;
  expect(JSON.stringify(view.toJSON())).not.toContain("ScrollView");
  expect(view.queryByText(local.controls.leaveRoom)).toBeNull();
  expect(view.queryByText(new RegExp(roomCode))).toBeNull();
  await fireEvent.press(view.getByText(local.tabletop.details));
  const menu = within(view.getByTestId("room-menu"));
  expect(menu.getByText(new RegExp(roomCode))).toBeVisible();
  expect(menu.getByText(local.controls.leaveRoom)).toBeVisible();
  // A short menu: no line for a working connection, and the code's two
  // buttons and the leave button share one row.
  expect(menu.queryByText(new RegExp(copy.connectionLabel))).toBeNull();
  const buttons = menu.getAllByRole("button");
  expect(buttons).toHaveLength(3);
  expect(new Set(buttons.map((button) => button.parent)).size).toBe(1);
  await fireEvent.press(view.getByTestId("game-menu-backdrop"));
  expect(view.queryByTestId("room-menu")).toBeNull();

  await fireEvent.press(view.getByText(local.controls.resign));
  expect(view.getByText(local.prompts.resign)).toBeVisible();
  await fireEvent.press(view.getByText(local.tabletop.confirm));
  expect(send).toHaveBeenLastCalledWith(
    { type: "gameAction", action: { type: "resign", player: "B" } },
    1,
  );
});

test("the waiting room leads with the invite and stays quiet about a working connection", async () => {
  const view = await render(
    <Room
      invite={{
        guestId,
        roomCode,
        seat: { kind: "guest", displayName: "Marti" },
      }}
      onLeave={jest.fn()}
    />,
  );
  const events = jest.mocked(RoomSocket).mock.calls[0][1];
  await act(() => {
    events.message(
      serverMessageSchema.parse({
        v: 1,
        roomCode,
        type: "joined",
        guestId,
        slot: "A",
      }),
    );
    events.message(
      serverMessageSchema.parse({
        v: 1,
        roomCode,
        type: "presence",
        players: { A: { displayName: "Marti" }, B: null },
        started: false,
      }),
    );
    events.status("connected");
  });
  const share = siteContent.so.progression.share.invite;
  expect(
    within(view.getByTestId("room-waiting")).getByText(copy.waiting),
  ).toBeVisible();
  // Sharing is the primary button, and it comes before copying the code.
  const text = JSON.stringify(view.toJSON());
  expect(text.indexOf(share)).toBeGreaterThan(-1);
  expect(text.indexOf(share)).toBeLessThan(text.indexOf(copy.copyLink));
  expect(view.queryByText(new RegExp(copy.connectionLabel))).toBeNull();
  expect(view.queryByText(copy.opponentLabel)).toBeNull();

  await act(() => events.status("reconnecting"));
  expect(view.getByText(new RegExp(copy.connectionLabel))).toBeVisible();
});
