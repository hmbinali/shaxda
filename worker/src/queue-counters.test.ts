import { describe, expect, it, vi } from "vitest";
import { incrementCounters } from "@shaxda/db/counters";
import type { OnlineCounterName } from "@shaxda/shared/analytics/events";
import { countQueueTransition } from "./queue-counters";
describe("queue counters", () => {
  it("uses a single batch with only counter upserts, including two equal buckets", async () => {
    const bind = vi.fn((...args: unknown[]) => args);
    const db = { prepare: vi.fn(() => ({ bind })), batch: vi.fn() };
    const env = { ANALYTICS_ENABLED: "true", DB: db as unknown as D1Database };
    await countQueueTransition(
      env,
      ["queue_paired", "queue_wait_lt10s", "queue_wait_lt10s"],
      0,
    );
    expect(db.prepare).toHaveBeenCalledOnce();
    expect(db.prepare.mock.calls[0]).toEqual([
      expect.stringMatching(/^INSERT INTO event_daily /),
    ]);
    expect(db.batch).toHaveBeenCalledExactlyOnceWith([
      ["1970-01-01", "queue_paired", 0],
      ["1970-01-01", "queue_wait_lt10s", 0],
      ["1970-01-01", "queue_wait_lt10s", 0],
    ]);
  });
  it("skips disabled analytics and contains storage failure", async () => {
    const db = {
      prepare: vi.fn(() => {
        throw new Error("storage unavailable");
      }),
    };
    const env = { ANALYTICS_ENABLED: "false", DB: db as unknown as D1Database };
    await countQueueTransition(env, ["queue_joined"], 0);
    expect(db.prepare).not.toHaveBeenCalled();
    env.ANALYTICS_ENABLED = "true";
    await expect(
      countQueueTransition(env, ["queue_joined"], 0),
    ).resolves.toBeUndefined();
    expect(db.prepare).toHaveBeenCalledOnce();
  });
});

it("validates a whole counter batch before writing any increment", async () => {
  const db = { prepare: vi.fn(() => ({ bind: vi.fn() })), batch: vi.fn() };
  const binding = db as unknown as D1Database;
  await incrementCounters(binding, [], "1970-01-01", 0);
  expect(db.prepare).not.toHaveBeenCalled();
  await expect(
    incrementCounters(
      binding,
      ["queue_paired", "unexpected" as OnlineCounterName],
      "1970-01-01",
      0,
    ),
  ).rejects.toThrow();
  expect(db.batch).not.toHaveBeenCalled();
});
