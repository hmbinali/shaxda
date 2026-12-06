import {
  responseFixtures as f,
  friendlyMatchFixture as friendly,
} from "@shaxda/shared/api";
import {
  createRecordsClient,
  liveRecordsTransport,
  type RecordRequest,
  history,
  matchDetail,
  matchRating,
  profile,
  leaderboard,
  standing,
  active,
} from "./client";
import { fixtureTransport } from "./fixtures";
import { liveFixtureClient } from "./testing/fixtureFetch";

const owner = liveFixtureClient();
const guest = liveFixtureClient(fixtureTransport("signedOut"));
test("history filters, unfiltered summary and opaque continuation", async () => {
  const first = await owner(history);
  expect(first.rows[0].id).toBe(f.matchDetail.match.id);
  const older = await owner(history, {
    query: { filter: "all", cursor: first.nextCursor },
  });
  expect(older).toMatchObject({
    rows: [{ id: friendly.match.id, rated: false }],
    nextCursor: null,
    summary: null,
  });
  for (const filter of ["wins", "losses", "draws", "rated", "friendly"]) {
    const result = await owner(history, { query: { filter } });
    expect(result.filter).toBe(filter);
    expect(result.summary).toEqual(first.summary);
    expect(result.rows).toHaveLength(
      ["draws", "losses"].includes(filter) ? 0 : 1,
    );
  }
  await expect(guest(history)).rejects.toMatchObject({ code: "signed-out" });
  expect(
    (await liveFixtureClient(fixtureTransport("unrelated"))(history)).summary
      ?.games,
  ).toBe(0);
});
test("even the rating subread applies friendly access before returning any data", async () => {
  for (const descriptor of [matchDetail, matchRating] as const) {
    for (const viewer of ["signedOut", "unrelated", "opponent"] as const) {
      await expect(
        liveFixtureClient(fixtureTransport(viewer))(
          descriptor as RecordRequest["endpoint"],
          { params: { id: friendly.match.id } },
        ),
      ).rejects.toMatchObject({ code: "match-not-found" });
    }
    await expect(
      owner(descriptor as RecordRequest["endpoint"], {
        params: { id: friendly.match.id },
      }),
    ).resolves.toBeDefined();
  }
  const rated = await guest(matchDetail, {
    params: { id: f.matchDetail.match.id },
  });
  expect(rated.viewerSeat).toBeNull();
  expect(
    (await owner(matchDetail, { params: { id: friendly.match.id } })).players.B
      .participant,
  ).toEqual({ kind: "neutral" });
});
test("both leaderboard pages, standing and profile use the frozen readers", async () => {
  const first = await guest(leaderboard);
  const second = await guest(leaderboard, {
    query: { cursor: first.nextCursor },
  });
  expect(second.rows[0].rank).toBe(2);
  expect(await guest(standing)).toMatchObject({ status: "signedOut" });
  expect(await owner(standing)).toMatchObject({
    standing: { below: [{ rank: 2 }] },
  });
  expect((await guest(active)).rows).toHaveLength(2);
  const params = { username: f.profile.profile.username };
  expect(await owner(profile, { params })).toMatchObject({
    isOwner: true,
    headToHead: null,
  });
  expect(await guest(profile, { params })).toMatchObject({
    isOwner: false,
    headToHead: null,
  });
  const other = liveFixtureClient(fixtureTransport("opponent"));
  expect(await other(profile, { params, query: { days: 90 } })).toMatchObject({
    headToHead: { lastMeeting: { result: "loss" } },
    ratingHistory: { days: 90 },
  });
});
test("live requests validate inputs, strip additive fields, and localize only recognized errors", async () => {
  const fetchWeb = jest.fn().mockResolvedValue({
    status: 200,
    json: async () => ({
      ...f.history,
      extra: 1,
      rows: f.history.rows.map((row) => ({ ...row, extra: 1 })),
    }),
  });
  const read = createRecordsClient(liveRecordsTransport(fetchWeb));
  await expect(
    read(history, { query: { userId: "invalid" } }),
  ).rejects.toThrow();
  expect(fetchWeb).not.toHaveBeenCalled();
  const page = await read(history, {
    query: { filter: "wins", cursor: f.history.nextCursor },
  });
  const url = new URL(fetchWeb.mock.calls[0][0], "https://local.test");
  expect(url.pathname).toBe("/api/v1/history");
  expect(url.searchParams.get("cursor")).toBe(f.history.nextCursor);
  expect(page).not.toHaveProperty("extra");
  expect(page.rows[0]).not.toHaveProperty("extra");
  fetchWeb.mockResolvedValue({
    status: 200,
    json: async () => ({ ...f.history, rows: [{}] }),
  });
  await expect(read(history)).rejects.toThrow();
  fetchWeb.mockResolvedValue({
    status: 503,
    json: async () => ({
      error: { code: "future-error", message: "diagnostic" },
    }),
  });
  await expect(read(history)).rejects.toMatchObject({
    code: "service-unavailable",
  });
});

test("only an invalid ready replay is isolated; a private match with no viewer is rejected", async () => {
  const invalidReplay = { ...f.matchDetail.replay, rulesV: 2 };
  const params = { id: f.matchDetail.match.id };
  const readBody = (body: unknown) =>
    liveFixtureClient(async () => ({ status: 200, body }))(matchDetail, {
      params,
    });
  expect(
    await readBody({ ...f.matchDetail, replay: invalidReplay }),
  ).toMatchObject({
    match: { id: params.id },
    replay: { kind: "unavailable" },
  });
  await expect(
    readBody({ ...friendly, viewerSeat: null, replay: invalidReplay }),
  ).rejects.toThrow();
  await expect(
    readBody({ ...f.matchDetail, replay: { kind: "future" } }),
  ).rejects.toThrow();
});
