import {
  applyD1Migrations,
  env,
  reset,
  type D1Migration,
} from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { claimUsername } from "./account";
import {
  DELETION_GRACE_MS,
  readDeletion,
  requestDeletion,
} from "./account-deletion";
import {
  checkDeletionTargets,
  confirmOperatorDeletion,
  findDeletionTargets,
} from "./operator-deletion";

const { DB: db, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
const now = Date.parse("2026-12-08T10:00:00Z");

async function addAccount(id: string, email = `${id}@example.test`) {
  await db
    .prepare(
      "INSERT INTO user (id, name, email, updated_at) VALUES (?1, ?1, ?2, ?3)",
    )
    .bind(id, email, now)
    .run();
}

beforeEach(() => applyD1Migrations(db, TEST_MIGRATIONS));
afterEach(() => reset());

describe("operator deletion", () => {
  it("finds an account by email or username and masks the email", async () => {
    await addAccount("owner", "ana.player@example.test");
    await claimUsername(db, "owner", "ana_player", "initial");
    const expected = [
      {
        id: "owner",
        username: "ana_player",
        maskedEmail: "a***@example.test",
        state: "active",
      },
    ];
    expect(
      await findDeletionTargets(db, { email: "ana.player@example.test" }),
    ).toEqual(expected);
    expect(
      await findDeletionTargets(db, { email: "Ana.Player@Example.test" }),
    ).toEqual(expected);
    expect(await findDeletionTargets(db, { username: "ana_player" })).toEqual(
      expected,
    );
    expect(
      await findDeletionTargets(db, { email: "nobody@example.test" }),
    ).toEqual([]);
  });

  it("uses the unique email and username indexes", async () => {
    const probes: [string, string, string[]][] = [
      ["email IN (?1, ?2)", "user_email_unique", ["a", "b"]],
      ["username = ?1", "user_username_unique", ["a"]],
    ];
    for (const [predicate, index, values] of probes) {
      const plan = await db
        .prepare(`EXPLAIN QUERY PLAN SELECT id FROM user WHERE ${predicate}`)
        .bind(...values)
        .all<{ detail: string }>();
      expect(plan.results.map(({ detail }) => detail).join(" ")).toContain(
        index,
      );
    }
  });

  it("records the same request as the app and refuses a pending one", async () => {
    await addAccount("owner");
    const [target] = await findDeletionTargets(db, {
      email: "owner@example.test",
    });
    const check = checkDeletionTargets(target ? [target] : []);
    expect(check.ok).toBe(true);

    expect(await confirmOperatorDeletion(db, "owner", now)).toBe(
      now + DELETION_GRACE_MS,
    );
    expect(await readDeletion(db, "owner")).toEqual({
      id: "owner",
      deletion_requested_at: now,
      deletion_due_at: now + DELETION_GRACE_MS,
      deleted_at: null,
    });

    const again = await findDeletionTargets(db, {
      email: "owner@example.test",
    });
    expect(checkDeletionTargets(again)).toEqual({
      ok: false,
      reason: "pending",
    });
    expect(await confirmOperatorDeletion(db, "owner", now + 1)).toBeNull();
    expect((await readDeletion(db, "owner"))?.deletion_due_at).toBe(
      now + DELETION_GRACE_MS,
    );
  });

  it("matches the due date of the in-app request exactly", async () => {
    await addAccount("app");
    await addAccount("operator");
    expect(await confirmOperatorDeletion(db, "operator", now)).toBe(
      await requestDeletion(db, "app", now),
    );
  });
});
