import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { beforeAll, expect, it, vi } from "vitest";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { parseStoredReplay } from "@shaxda/shared";
import { summarizeReplay } from "@shaxda/game-engine";
import { deriveMatchStats, serializeMatchStats } from "@shaxda/shared/stats";
import { saveMatch } from "@shaxda/db/match";
import { createOutboxEntry } from "./match-outbox";

vi.mock("@shaxda/shared/stats", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@shaxda/shared/stats")>();
  return { ...actual, deriveMatchStats: vi.fn(actual.deriveMatchStats) };
});
const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
beforeAll(() => applyD1Migrations(DB, TEST_MIGRATIONS));
it.each([false, true])(
  "saves and retries the frozen stats payload, including a failed derivation (%s)",
  async (fail) => {
    const p = sampleMatchPayloads.M3;
    const replay = parseStoredReplay(p.replay);
    const summary = summarizeReplay(replay);
    if (!summary.ok || !summary.state.endReason) throw Error("Invalid fixture");
    const expected = deriveMatchStats({
      replayV: 1,
      startingSeat: replay.s,
      actions: summary.actions,
    });
    if (!expected.ok) throw Error(expected.code);
    if (fail)
      vi.mocked(deriveMatchStats).mockImplementationOnce(() => {
        throw Error("fixture");
      });
    const entry = await createOutboxEntry(
      { ...replay, matchNumber: fail ? 2 : 1 },
      { ...summary.state, endReason: summary.state.endReason },
      { ...p, userIds: { A: p.players[0].userId, B: p.players[1].userId } },
    );
    expect(entry.status).toBe("pending");
    expect(await saveMatch(DB, entry.payload, entry.payloadHash)).toMatchObject(
      { status: "saved", existed: false },
    );
    expect(await saveMatch(DB, entry.payload, entry.payloadHash)).toMatchObject(
      { status: "saved", existed: true },
    );
    expect(
      await DB.prepare(
        "SELECT stats_status,stats_v,stats_json FROM match WHERE id=?",
      )
        .bind(entry.payload.id)
        .first(),
    ).toEqual({
      stats_status: fail ? "error" : "ok",
      stats_v: 1,
      stats_json: fail ? null : serializeMatchStats(expected.stats),
    });
  },
);
