import { act, fireEvent, render } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { messages, siteContent } from "@shaxda/i18n";
import { createInitialState, applyAction } from "@shaxda/game-engine";
import { responseFixtures } from "@shaxda/shared/api";
import { drawFixture, winFixture } from "@shaxda/shared";
import * as Sharing from "expo-sharing";
import { renderResultSharePng } from "@/features/share/ResultShareCard";
import { write } from "@/features/share/testing/shareFile";
import { requestApi } from "@/net/web";
import { emptyRoom, type RoomState } from "./roomState";
import { Result } from "./Result";

jest.mock("@/net/web");
jest.mock("@/features/collection/equippedSkin", () => ({
  useEquippedSkin: () => ({ board: "alwaax", stones: "luul" }),
}));
jest.mock("@/features/share/ResultShareCard", () => ({
  renderResultSharePng: jest.fn(),
}));
jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/share/testing/shareFile"),
);
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));
const roomCode = "ABCDEFGH",
  id = "ABCDEFGHJKLMNPQRST24";
function finished(): RoomState {
  const end = applyAction(createInitialState("A"), {
    type: "resign",
    player: "B",
  });
  if (!end.ok) throw new Error();
  return {
    ...emptyRoom,
    state: end.state,
    seat: "A",
    presence: {
      v: 1,
      type: "presence",
      roomCode,
      started: true,
      players: { A: { kind: "account" }, B: { kind: "account" } },
    },
    status: {
      v: 1,
      type: "matchStatus",
      roomCode,
      rated: true,
      ratedRequest: true,
      connections: { A: true, B: true },
      idleSlot: null,
      claimableBy: null,
      claimReason: null,
      save: { matchNumber: 1, status: "saved", matchId: id },
    },
    rematch: {
      v: 1,
      type: "rematchStatus",
      roomCode,
      matchNumber: 1,
      votes: { A: null, B: null },
    },
  };
}
const rated = messages.so.ratedPlay;
const viewMatch = messages.so.onlineGame.result.viewMatch;
const request = jest.mocked(requestApi);
beforeEach(() => {
  jest.clearAllMocks();
  request.mockReset();
});

test("a confirmed decision publishes server changes for both seats and confirmed owner progress", async () => {
  jest.useFakeTimers();
  try {
    request
      .mockResolvedValueOnce({
        status: "pending",
        reason: null,
        seats: null,
        updating: false,
        corrected: false,
      })
      .mockResolvedValueOnce(responseFixtures.matchRating)
      .mockResolvedValueOnce(responseFixtures.progress);
    const view = await render(<Result room={finished()} />);
    expect(view.getByText(rated.status.pending)).toBeTruthy();
    expect(request.mock.calls).toEqual([["matchRating", { params: { id } }]]);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    const points = siteContent.so.progression.points.count.replace(
      "{n}",
      String(responseFixtures.progress.dhibco),
    );
    expect(view.getByText(points)).toBeTruthy();
    expect(
      view.getByText(siteContent.so.rating.label + " 1530 → 1540"),
    ).toBeTruthy();
    expect(request).toHaveBeenLastCalledWith("progress");
  } finally {
    jest.useRealTimers();
  }
});
test.each([
  ["held", null, rated.status.held],
  ["skipped", "pairCap", rated.reason.pairCap],
  ["skipped", "invalidated", rated.reason.invalidated],
] as const)(
  "decision %s %s never reads points",
  async (status, reason, label) => {
    request.mockResolvedValueOnce(
      status === "held"
        ? {
            status,
            reason: null,
            corrected: false,
            updating: false,
            seats: null,
          }
        : {
            status,
            reason: reason!,
            corrected: false,
            updating: false,
            seats: null,
          },
    );
    const view = await render(<Result room={finished()} />);
    expect(view.getByText(label)).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(1);
  },
);

test("a prior match save cannot populate a rematch and friendly results stay private", async () => {
  const room = finished();
  room.rematch!.matchNumber++;
  const view = await render(<Result room={room} />);
  expect(view.getByText(rated.status.pending)).toBeTruthy();
  expect(view.queryByText(viewMatch)).toBeNull();
  await view.rerender(
    <Result room={{ ...room, status: { ...room.status!, rated: false } }} />,
  );
  expect(view.getByText(rated.friendlyPrivate)).toBeTruthy();
  expect(view.queryByText(viewMatch)).toBeNull();
  expect(request).not.toHaveBeenCalled();
});

test.each([true, false])(
  "a saved account game opens its own detail route (rated %s)",
  async (isRated) => {
    const room = finished();
    room.status!.rated = isRated;
    request
      .mockResolvedValueOnce(responseFixtures.matchRating)
      .mockResolvedValueOnce(responseFixtures.progress);
    const app = await renderRouter(
      {
        online: () => <Result room={room} />,
        "match/[id]/index": () => null,
      },
      { initialUrl: "/online" },
    );
    await fireEvent.press(app.getByRole("link", { name: viewMatch }));
    expect(app.getPathname()).toBe("/match/" + id);
  },
  60_000,
);

test.each(["pending", "stalled"] as const)(
  "a %s save does not link to detail",
  async (status) => {
    const room = finished();
    room.status!.save = { matchNumber: 1, status };
    const view = await render(<Result room={room} />);
    expect(view.queryByText(viewMatch)).toBeNull();
  },
);

const shareName = siteContent.so.pages.match.share.action;

test.each([
  ["win", "A", winFixture, null, false],
  ["win", "A", winFixture, "loox_1", true],
  ["draw", "B", drawFixture, null, false],
  ["draw", "B", drawFixture, "loox_2", false],
  ["loss", "B", winFixture, null, null],
  ["loss", "B", winFixture, "loox_2", true],
] as const)(
  "shares a %s from seat %s with only the sharer's identity",
  async (outcome, seat, state, username, rated) => {
    const room = finished();
    room.state = state;
    room.seat = seat;
    room.status = { ...room.status!, rated, save: undefined };
    const players = room.presence!.players;
    players[seat] = username
      ? { kind: "account", username }
      : { kind: "guest", displayName: "Marti" };
    players[seat === "A" ? "B" : "A"] = {
      kind: "account",
      username: "loox_kale",
      displayName: "Kale",
      avatar: {
        mode: "initial",
        initial: "K",
        color: "#123456",
        imageUrl: null,
      },
    };
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    jest.mocked(renderResultSharePng).mockResolvedValue("cmVzdWx0");
    const view = await render(<Result room={room} />);
    await fireEvent.press(view.getByRole("button", { name: shareName }));
    expect(renderResultSharePng).toHaveBeenLastCalledWith({
      state,
      seat,
      outcome,
      username,
      equipped: { board: "alwaax", stones: "luul" },
      rated,
    });
    expect(write).toHaveBeenLastCalledWith("cmVzdWx0", { encoding: "base64" });
    expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
  },
);

test("a render failure leaves the result and share action available for retry", async () => {
  const room = finished();
  room.status = null;
  const view = await render(
    <Result room={{ ...room, state: createInitialState("A") }} />,
  );
  expect(view.queryByRole("button", { name: shareName })).toBeNull();
  await view.rerender(<Result room={room} />);
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  jest
    .mocked(renderResultSharePng)
    .mockRejectedValueOnce(new Error("render"))
    .mockResolvedValue("cmVzdWx0");
  const button = view.getByRole("button", { name: shareName });
  await fireEvent.press(button);
  expect(view.getByRole("alert")).toHaveTextContent(
    siteContent.so.progression.share.failed,
  );
  expect(
    view.getByText(siteContent.so.pages.match.playerResult.win),
  ).toBeVisible();
  expect(write).not.toHaveBeenCalled();
  expect(Sharing.shareAsync).not.toHaveBeenCalled();
  await fireEvent.press(button);
  expect(view.queryByRole("alert")).toBeNull();
  expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
});
