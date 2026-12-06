import { describe, expect, it, vi } from "vitest";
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
