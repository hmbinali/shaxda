import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { changeUsername, resolveProfile } from "./account";
import { deletionScrubStatements } from "./account-deletion";
import {
  BLOCK_LIMIT,
  REPORT_LIMIT,
  dismissReports,
  fileReport,
  forceRename,
  listBlockedUsernames,
  listOpenReports,
  parseReportKey,
  setBlock,
} from "./moderation";

const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
beforeAll(() => applyD1Migrations(DB, TEST_MIGRATIONS));

async function account(id: string, username: string) {
  await DB.batch([
    DB.prepare(
      "INSERT INTO user (id, name, email, username, username_changed_at) VALUES (?1, ?2, ?3, ?2, 1)",
    ).bind(id, username, `${id}@example.test`),
    DB.prepare(
      "INSERT INTO username_claim (username, user_id, claimed_at) VALUES (?1, ?2, 1)",
    ).bind(username, id),
  ]);
}

beforeEach(async () => {
  await DB.batch([
    DB.prepare("DELETE FROM player_report"),
    DB.prepare("DELETE FROM player_block"),
    DB.prepare("DELETE FROM moderation_action"),
    DB.prepare("DELETE FROM username_claim"),
    DB.prepare("DELETE FROM user"),
  ]);
  await account("reporter", "cabdi");
  await account("target", "bad_name");
  await account("other", "hodan");
});

const NOW = 10_000_000_000;
const report = (over: Partial<Parameters<typeof fileReport>[1]> = {}) =>
  fileReport(DB, {
    reporterId: "reporter",
    target: { kind: "account", userId: "target", name: "bad_name" },
    context: "profile",
    reason: "name",
    now: NOW,
    ...over,
  });

describe("reports", () => {
  it("stores one open report per reporter and account, and a guest seat report", async () => {
    expect(await report()).toBe("received");
    expect(await report({ reason: "other", now: NOW + 1 })).toBe("received");
    expect(
      await report({
        target: { kind: "guest", name: "Wasmo boy", roomCode: "ABC234" },
        context: "room",
        reason: "behaviour",
      }),
    ).toBe("received");
    const rows = await DB.prepare(
      "SELECT target_user_id, target_name, room_code, reason FROM player_report ORDER BY id",
    ).all();
    expect(rows.results).toEqual([
      {
        target_user_id: "target",
        target_name: "bad_name",
        room_code: null,
        reason: "name",
      },
      {
        target_user_id: null,
        target_name: "Wasmo boy",
        room_code: "ABC234",
        reason: "behaviour",
      },
    ]);
  });

  it("rejects a guest report outside a room", async () => {
    await expect(
      report({
        target: { kind: "guest", name: "x", roomCode: "ABC234" },
        context: "profile",
      }),
    ).rejects.toThrow();
  });

  it(`limits a reporter to ${REPORT_LIMIT} reports in 24 hours`, async () => {
    for (let i = 0; i < REPORT_LIMIT; i++) {
      expect(
        await report({
          target: { kind: "guest", name: `g${i}`, roomCode: "ABC234" },
          context: "room",
          now: NOW + i,
        }),
      ).toBe("received");
    }
    expect(await report({ now: NOW + 100 })).toBe("limited");
    expect(await report({ now: NOW + 24 * 60 * 60 * 1000 + 1 })).toBe(
      "received",
    );
  });

  it("groups open reports by target and dismisses them with an audit row", async () => {
    await report();
    await DB.prepare(
      "INSERT INTO player_report (reporter_user_id, target_user_id, target_name, context, reason, created_at) VALUES ('other', 'target', 'bad_name', 'room', 'behaviour', ?1)",
    )
      .bind(NOW + 5)
      .run();
    await report({
      target: { kind: "guest", name: "Ayaan: x", roomCode: "ABC234" },
      context: "room",
    });
    const groups = await listOpenReports(DB);
    expect(groups[0]).toMatchObject({
      key: "account:target",
      kind: "account",
      currentName: "bad_name",
      count: 2,
      reasons: ["behaviour", "name"],
      firstAt: NOW,
      lastAt: NOW + 5,
    });
    expect(groups[1]).toMatchObject({
      key: "guest:ABC234:Ayaan: x",
      kind: "guest",
      roomCode: "ABC234",
      count: 1,
    });

    const guest = parseReportKey(groups[1]!.key)!;
    expect(guest).toEqual({
      kind: "guest",
      roomCode: "ABC234",
      name: "Ayaan: x",
    });
    expect(await dismissReports(DB, "operator", guest, NOW + 10)).toBe(1);
    expect(
      await dismissReports(
        DB,
        "operator",
        parseReportKey("account:target")!,
        NOW + 10,
      ),
    ).toBe(2);
    expect(await dismissReports(DB, "operator", guest, NOW + 11)).toBe(0);
    expect(await listOpenReports(DB)).toEqual([]);
    const actions = await DB.prepare(
      "SELECT target_user_id, action, report_count FROM moderation_action ORDER BY id",
    ).all();
    expect(actions.results).toEqual([
      { target_user_id: null, action: "dismiss", report_count: 1 },
      { target_user_id: "target", action: "dismiss", report_count: 2 },
    ]);
  });

  it("rejects malformed report keys", () => {
    expect(parseReportKey("user:target")).toBeNull();
    expect(parseReportKey("guest:nocolon")).toBeNull();
  });
});

describe("force rename", () => {
  it("retires the old name, clears the cooldown and actions the reports", async () => {
    await report();
    const result = await forceRename(
      DB,
      "operator",
      "target",
      NOW,
      () => "abc123",
    );
    expect(result).toEqual({ kind: "renamed", username: "ciyaaryahan_abc123" });
    expect(
      await DB.prepare(
        "SELECT username, username_changed_at FROM user WHERE id = 'target'",
      ).first(),
    ).toEqual({ username: "ciyaaryahan_abc123", username_changed_at: null });
    // The retired name neither redirects nor can be claimed again.
    expect(await resolveProfile(DB, "bad_name")).toEqual({ kind: "missing" });
    expect(await resolveProfile(DB, "ciyaaryahan_abc123")).toMatchObject({
      kind: "current",
    });
    expect(
      await changeUsername(DB, "target", "bad_name", new Date(NOW + 1)),
    ).toEqual({ kind: "taken" });
    expect(
      await changeUsername(DB, "target", "good_name", new Date(NOW + 1)),
    ).toEqual({ kind: "changed" });
    expect(
      await DB.prepare("SELECT status FROM player_report").first("status"),
    ).toBe("actioned");
    expect(
      await DB.prepare(
        "SELECT action, report_count FROM moderation_action",
      ).first(),
    ).toEqual({ action: "rename", report_count: 1 });
  });

  it("retries a colliding suffix and refuses a missing account", async () => {
    await account("taken", "ciyaaryahan_aaaaaa");
    const suffixes = ["aaaaaa", "bbbbbb"];
    expect(
      await forceRename(DB, "operator", "target", NOW, () => suffixes.shift()!),
    ).toEqual({ kind: "renamed", username: "ciyaaryahan_bbbbbb" });
    expect(await forceRename(DB, "operator", "nobody", NOW)).toEqual({
      kind: "missing",
    });
  });
});

describe("blocks", () => {
  it("blocks and unblocks idempotently and lists current usernames", async () => {
    expect(await setBlock(DB, "reporter", "target", true, NOW)).toBe("saved");
    expect(await setBlock(DB, "reporter", "target", true, NOW)).toBe("saved");
    expect(await setBlock(DB, "reporter", "other", true, NOW)).toBe("saved");
    expect(await listBlockedUsernames(DB, "reporter")).toEqual([
      "bad_name",
      "hodan",
    ]);
    await forceRename(DB, "operator", "target", NOW, () => "zzzzzz");
    expect(await listBlockedUsernames(DB, "reporter")).toEqual([
      "ciyaaryahan_zzzzzz",
      "hodan",
    ]);
    expect(await setBlock(DB, "reporter", "target", false, NOW)).toBe("saved");
    expect(await setBlock(DB, "reporter", "target", false, NOW)).toBe("saved");
    expect(await listBlockedUsernames(DB, "reporter")).toEqual(["hodan"]);
    await expect(
      setBlock(DB, "reporter", "reporter", true, NOW),
    ).rejects.toThrow();
  });

  it(`caps an owner at ${BLOCK_LIMIT} blocks`, async () => {
    const fill = Array.from({ length: BLOCK_LIMIT }, (_, i) =>
      DB.prepare(
        "INSERT INTO player_block (blocker_user_id, blocked_user_id, created_at) VALUES ('reporter', ?1, 1)",
      ).bind(`filler-${i}`),
    );
    await DB.batch(fill);
    expect(await setBlock(DB, "reporter", "target", true, NOW)).toBe("limited");
    expect(await setBlock(DB, "reporter", "filler-0", true, NOW)).toBe("saved");
  });
});

describe("account deletion scrub", () => {
  it("removes the account's reports and blocks in both directions", async () => {
    await report();
    await setBlock(DB, "reporter", "target", true, NOW);
    await setBlock(DB, "target", "other", true, NOW);
    await DB.prepare(
      "UPDATE user SET deletion_requested_at = ?1 - 1, deletion_due_at = ?1 WHERE id = 'target'",
    )
      .bind(NOW)
      .run();
    await DB.batch(
      deletionScrubStatements(DB, { id: "target", deleted_at: NOW }),
    );
    expect(
      await DB.prepare("SELECT COUNT(*) AS n FROM player_report").first("n"),
    ).toBe(0);
    expect(
      await DB.prepare("SELECT COUNT(*) AS n FROM player_block").first("n"),
    ).toBe(0);
  });
});

describe("query plans", () => {
  async function plan(sql: string, ...args: (string | number)[]) {
    const { results } = await DB.prepare("EXPLAIN QUERY PLAN " + sql)
      .bind(...args)
      .all<{ detail: string }>();
    return results.map(({ detail }) => detail).join("\n");
  }

  it("uses indexes for the rate limit, the open queue and the scrub", async () => {
    expect(
      await plan(
        "SELECT COUNT(*) FROM player_report WHERE reporter_user_id = ?1 AND created_at > ?2",
        "a",
        1,
      ),
    ).toContain("player_report_reporter_idx");
    expect(
      await plan(
        "SELECT * FROM player_report WHERE status = 'open' ORDER BY created_at",
      ),
    ).toContain("player_report_open_idx");
    expect(
      await plan(
        "SELECT * FROM player_block WHERE blocker_user_id = ?1 OR blocked_user_id = ?1",
        "a",
      ),
    ).toMatch(/player_block_blocked_idx/);
    expect(
      await plan(
        "SELECT * FROM player_report WHERE reporter_user_id = ?1 OR target_user_id = ?1",
        "a",
      ),
    ).toMatch(/player_report_target_idx/);
  });
});
