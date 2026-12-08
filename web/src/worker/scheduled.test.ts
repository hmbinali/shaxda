import { beforeEach, describe, expect, it, vi } from "vitest";
import { scheduled } from "./scheduled";
import { sealAppleToken } from "../lib/server/auth/apple";

const { run, rate, deletion, stats, purge } = vi.hoisted(() => ({
  stats: vi.fn(),
  purge: vi.fn(),
  run: vi.fn(),
  rate: vi.fn(),
  deletion: vi.fn(),
}));
vi.mock("@shaxda/db", () => ({
  STATS_BACKFILL_JOB: "h4.statsBackfill",
  runNightlyStatsBackfill: stats,
  FINALIZE_DELETION_JOB: "a3.finalize",
  RELEASE_USERNAME_JOB: "a3.release",
  runAccountDeletionJob: deletion,
  AUTH_PURGE_JOB: "auth.purge",
  runAuthPurgeJob: purge,
}));
vi.mock("@shaxda/db/rating", () => ({ processPendingRatings: rate }));
vi.mock("@shaxda/db/analytics", () => ({
  ANALYTICS_JOB_NAME: "x1.nightly",
  runAnalyticsNightly: run,
}));

const start = Date.parse("2026-11-14T00:15:00Z");
const all = vi.fn();
const bind = vi.fn(() => ({ all }));
const prepare = vi.fn(() => ({ bind }));
const secret = "local-test-secret-at-least-32-bytes-long";
const env = {
  DB: { prepare },
  BETTER_AUTH_SECRET: secret,
  APPLE_CLIENT_SECRET: "service-secret",
  APPLE_NATIVE_CLIENT_SECRET: "native-secret",
} as unknown as Parameters<typeof scheduled>[1];

async function tick(now: number, cron = "* * * * *") {
  const pending: Promise<unknown>[] = [];
  scheduled({ scheduledTime: now, cron }, env, {
    waitUntil: (promise) => {
      pending.push(promise);
    },
  });
  await Promise.all(pending);
}

beforeEach(() => {
  vi.clearAllMocks();
  all.mockResolvedValue({ results: [] });
  run.mockResolvedValue(undefined);
  rate.mockResolvedValue(0);
});

describe("scheduled dispatcher", () => {
  it("skips the state read before 00:15 and resumes until success", async () => {
    await tick(start - 60_000);
    expect(prepare).not.toHaveBeenCalled();
    expect(rate).toHaveBeenCalledWith(env.DB);
    await tick(start);
    expect(stats).toHaveBeenCalledWith(
      env.DB,
      expect.objectContaining({ deriveMatchStats: expect.any(Function) }),
    );
    expect(deletion.mock.calls).toEqual([
      [env.DB, "a3.finalize", start, undefined, expect.any(Function)],
      [env.DB, "a3.release", start, undefined, undefined],
    ]);
    expect(purge.mock.calls).toEqual([[env.DB, start]]);
    await tick(start + 60_000);
    expect(run.mock.calls).toEqual([
      [env.DB, start],
      [env.DB, start + 60_000],
    ]);
    all.mockResolvedValue({
      results: [{ name: "x1.nightly", last_success_at: start + 60_000 }],
    });
    await tick(start + 2 * 60_000);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("supports the Wrangler test cron and sanitizes a rejected job", async () => {
    run.mockRejectedValueOnce(Error("raw D1 details"));
    await expect(tick(start - 60_000, "15 0 * * *")).rejects.toThrow(
      /^Scheduled job failed\.$/,
    );
    expect(run).toHaveBeenCalledOnce();
  });

  it("revokes stored Apple tokens before finalizing and logs only the outcome", async () => {
    await tick(start - 60_000, "16 0 * * *");
    const beforeFinalize = deletion.mock.calls[0][4] as (
      userId: string,
    ) => Promise<void>;
    const requests: URLSearchParams[] = [];
    const answers = [
      new Response(null, { status: 200 }),
      new Response('{"error":"invalid_client"}', { status: 400 }),
    ];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      expect(url).toBe("https://appleid.apple.com/auth/revoke");
      requests.push(new URLSearchParams(String(init.body)));
      const answer = answers.shift();
      if (!answer) throw new TypeError("network");
      return answer;
    });
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      all.mockResolvedValueOnce({
        results: [
          {
            refresh_token: await sealAppleToken(
              secret,
              "app.shaxda.play.signin",
              "android-refresh",
            ),
          },
          {
            refresh_token: await sealAppleToken(
              secret,
              "app.shaxda.play",
              "ios-refresh",
            ),
          },
          { refresh_token: "not-a-sealed-value" },
          { refresh_token: null },
        ],
      });
      await beforeFinalize("user-1");
      expect(bind).toHaveBeenLastCalledWith("user-1");
      expect(requests.map((form) => Object.fromEntries(form))).toEqual([
        {
          client_id: "app.shaxda.play.signin",
          client_secret: "service-secret",
          token: "android-refresh",
          token_type_hint: "refresh_token",
        },
        {
          client_id: "app.shaxda.play",
          client_secret: "native-secret",
          token: "ios-refresh",
          token_type_hint: "refresh_token",
        },
      ]);
      expect(info.mock.calls).toEqual([["appleToken", { outcome: "revoked" }]]);
      expect(warn.mock.calls).toEqual([
        ["appleToken", { outcome: "revoke-failed" }],
        ["appleToken", { outcome: "revoke-failed" }],
      ]);
      // A network failure is a failed revoke too, never a thrown error.
      all.mockResolvedValueOnce({
        results: [
          {
            refresh_token: await sealAppleToken(
              secret,
              "app.shaxda.play",
              "ios-refresh",
            ),
          },
        ],
      });
      await expect(beforeFinalize("user-2")).resolves.toBeUndefined();
      expect(warn).toHaveBeenLastCalledWith("appleToken", {
        outcome: "revoke-failed",
      });
    } finally {
      vi.unstubAllGlobals();
      info.mockRestore();
      warn.mockRestore();
    }
  });
});
