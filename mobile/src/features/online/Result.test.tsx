import { act, fireEvent, render } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { messages, siteContent } from "@shaxda/i18n";
import { createInitialState, applyAction } from "@shaxda/game-engine";
import { responseFixtures } from "@shaxda/shared/api";
import { requestApi } from "@/net/web";
import { emptyRoom, type RoomState } from "./roomState";
import { Result } from "./Result";

jest.mock("@/net/web");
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
