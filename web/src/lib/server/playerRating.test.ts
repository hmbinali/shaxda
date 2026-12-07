import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../routes/api/players/[username]/rating/+server";

const migrations = import.meta.glob<string>(
  "../../../../packages/db/migrations/*.sql",
  {
    eager: true,
    query: "?raw",
    import: "default",
  },
);
const lastRatedAt = Date.UTC(2026, 11, 1);
let sqlite: DatabaseSync;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const path of Object.keys(migrations).sort())
    sqlite.exec(migrations[path]!);
  sqlite.exec(
    "INSERT INTO user (id, name, email, username) VALUES ('1', 'Cali', 'cali@example.test', 'cali')",
  );
  vi.spyOn(Date, "now").mockReturnValue(lastRatedAt);
});

afterEach(() => {
  vi.restoreAllMocks();
  sqlite.close();
});

function addRating(rating: number, rd: number) {
  sqlite
    .prepare(
      `INSERT INTO player_rating
    (user_id, board_key, rating, rd, volatility, rated_games, rated_wins, rated_draws, rated_losses,
     streak_len, best_win_streak, form, peak_rating, peak_seq, last_rated_at, eligible_until, last_seq)
    VALUES ('1', 1, $rating, $rd, 0.06, 13, 6, 2, 5, 1, 2, 'WDLWL', $rating, 13, $lastRatedAt, $lastRatedAt, 13)`,
    )
    .run({ rating, rd, lastRatedAt });
}

// Exercise the route and its SQL through the same prepare/bind/first interface as D1.
function getRating(flag?: string) {
  const DB = {
    prepare: (sql: string) => ({
      bind: (username: string) => ({
        first: () => sqlite.prepare(sql).get(username) ?? null,
      }),
    }),
  };
  return GET({
    params: { username: "cali" },
    platform: { env: { DB, PROGRESSION_ENABLED: flag } },
  } as unknown as Parameters<typeof GET>[0]);
}

describe("public player rating", () => {
  it("gives an unrated account the starting progression", async () => {
    const response = await getRating("true");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      rated: false,
      title: "bilow",
      dhibco: 0,
      level: 1,
      equipped: { board: "asal", stones: "qori" },
    });
  });

  it.each([
    [1599.6, 110, false, "tartame"],
    [1600, 110, false, "xeeldheere"],
    [1600, 111, true, "bilow"],
  ] as const)(
    "derives the title at rating %s and RD %s from the unrounded record",
    async (rating, rd, provisional, title) => {
      addRating(rating, rd);
      expect(await (await getRating("true")).json()).toEqual({
        rated: true,
        rating: 1600,
        provisional,
        title,
        dhibco: 27,
        level: 3,
        equipped: { board: "asal", stones: "qori" },
      });
    },
  );

  it("uses effective RD for the title after inactivity", async () => {
    addRating(1600, 110);
    vi.mocked(Date.now).mockReturnValue(lastRatedAt + 86_400_000);
    expect(await (await getRating("true")).json()).toMatchObject({
      provisional: true,
      title: "bilow",
    });
  });

  it.each([undefined, "false", "TRUE"])(
    "keeps both original rating shapes for flag %s",
    async (flag) => {
      expect(await (await getRating(flag)).json()).toEqual({ rated: false });
      addRating(1599.6, 110);
      expect(await (await getRating(flag)).json()).toEqual({
        rated: true,
        rating: 1600,
        provisional: false,
      });
    },
  );

  it.each(["pending", "deleted"])(
    "returns 404 for a %s account with a rating",
    async (state) => {
      addRating(1600, 110);
      sqlite.exec(
        "UPDATE user SET deletion_requested_at = 1, deletion_due_at = 2",
      );
      if (state === "deleted")
        sqlite.exec("UPDATE user SET username = NULL, deleted_at = 2");
      const response = await getRating("true");
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ error: "player-not-found" });
    },
  );
});
