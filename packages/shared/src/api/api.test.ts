import { describe, expect, it } from "vitest";
import { encodeHistoryCursor } from "../history/schemas";
import { ownerProgressFixtures } from "../progression-fixtures";
import { playerRatingReadSchema } from "../rating";
import {
  accountPrivacyFixtures,
  blockListReadSchema,
  blockListSchema,
  blockRequest,
  cosmeticsRequest,
  endpoints,
  errorEnvelopeReadSchema,
  errorEnvelopeSchema,
  friendlyMatchFixture,
  historyQuerySchema,
  leaderboardQuerySchema,
  matchDetailSchema,
  meSchema,
  participantProfileFixture,
  playerRatingWithProgressSchema,
  playerRatingWithProgressReadSchema,
  profileQuerySchema,
  profileSchema,
  profileReadSchema,
  progressReadSchema,
  progressSchema,
  reportRequest,
  responseFixtures,
  standingSchema,
} from "./index";

// Inject an additive field at every object boundary, including array elements.
function addFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(addFields);
  if (value === null || typeof value !== "object") return value;
  const fields = Object.entries(value).map(([key, child]) => [
    key,
    addFields(child),
  ]);
  return { ...Object.fromEntries(fields), futureField: true };
}

describe("mobile v1 registry", () => {
  it("has a fixture, a unique id and a unique versioned route for every endpoint", () => {
    const ids = endpoints.map(({ id }) => id);
    expect(Object.keys(responseFixtures).sort()).toEqual([...ids].sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      new Set(endpoints.map(({ method, path }) => method + " " + path)).size,
    ).toBe(ids.length);
    for (const endpoint of endpoints) {
      expect(endpoint.path).toMatch(/^\/api\/v1\//);
      expect(endpoint.errors.length).toBeGreaterThan(0);
      for (const { status, code } of endpoint.errors) {
        expect(status).toBeGreaterThanOrEqual(400);
        expect(errorEnvelopeSchema.parse({ error: { code } })).toEqual({
          error: { code },
        });
      }
    }
  });

  it.each(endpoints)(
    "$id validates its fixture and reads additive fields at every depth",
    ({ id, response, read }) => {
      const fixture = responseFixtures[id];
      expect(response.parse(fixture)).toEqual(fixture);
      expect(
        response.safeParse({ ...fixture, futureField: true }).success,
      ).toBe(false);
      expect(read.parse(addFields(fixture))).toEqual(fixture);
    },
  );

  it.each(endpoints)(
    "$id rejects caller-supplied ownership in all request components",
    ({ path, request }) => {
      const params = path.includes(":username")
        ? { username: "cali" }
        : path.includes(":id")
          ? { id: responseFixtures.matchDetail.match.id }
          : {};
      expect(request.params.parse(params)).toEqual(params);
      for (const schema of Object.values(request)) {
        const parsed = schema.safeParse({ userId: "untrusted" });
        expect(parsed.success).toBe(false);
        expect(
          parsed.error?.issues.some(
            (issue) => issue.code === "unrecognized_keys",
          ),
        ).toBe(true);
      }
    },
  );
});

describe("privacy projections", () => {
  it("exposes the private email only in the owner's account settings", () => {
    expect(meSchema.parse(accountPrivacyFixtures.owner)).toEqual(
      accountPrivacyFixtures.owner,
    );
    expect(accountPrivacyFixtures.owner.settings.email).toBe(
      "cali@example.test",
    );
    expect(accountPrivacyFixtures.owner.settings.username).toBe(
      accountPrivacyFixtures.public.profile.username,
    );
    for (const view of [
      accountPrivacyFixtures.public,
      responseFixtures.playerRating,
      responseFixtures.leaderboard,
      responseFixtures.matchDetail,
    ]) {
      expect(JSON.stringify(view)).not.toMatch(
        /"(?:email|providerId|providerAccountId|userId|firstName|roomCode|ticket|seq|rd|volatility)"\s*:/i,
      );
    }
    for (const key of ["email", "providerId", "userId", "firstName"]) {
      const profile = { ...responseFixtures.profile.profile, [key]: "private" };
      expect(
        profileSchema.safeParse({ ...responseFixtures.profile, profile })
          .success,
      ).toBe(false);
      expect(
        playerRatingWithProgressSchema.safeParse({
          ...responseFixtures.playerRating,
          [key]: "private",
        }).success,
      ).toBe(false);
    }
  });

  it("keeps private meetings in the participant view", () => {
    expect(profileSchema.parse(participantProfileFixture)).toEqual(
      participantProfileFixture,
    );
    expect(participantProfileFixture.headToHead.friendly.games).toBe(1);
    expect(responseFixtures.profile.headToHead).toBeNull();
    expect(
      profileSchema.safeParse({ ...participantProfileFixture, isOwner: true })
        .success,
    ).toBe(false);
  });

  it("requires a participant on a friendly detail and strips all identity from a neutral seat", () => {
    expect(matchDetailSchema.parse(friendlyMatchFixture)).toEqual(
      friendlyMatchFixture,
    );
    expect(
      matchDetailSchema.safeParse({ ...friendlyMatchFixture, viewerSeat: null })
        .success,
    ).toBe(false);
    const { players } = friendlyMatchFixture;
    const B = {
      ...players.B,
      participant: { kind: "neutral", href: "/u/xamdi" },
    };
    expect(
      matchDetailSchema.safeParse({
        ...friendlyMatchFixture,
        players: { ...players, B },
      }).success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({
        ...responseFixtures.profile,
        profile: {
          ...responseFixtures.profile.profile,
          imageUrl: "https://lh3.googleusercontent.com/private",
        },
      }).success,
    ).toBe(false);
  });

  it("limits a pending account to its due time, including the signed-out standing view", () => {
    const pending = {
      status: "pendingDeletion",
      dueAt: responseFixtures.requestDeletion.dueAt,
    };
    expect(meSchema.parse(pending)).toEqual(pending);
    expect(
      standingSchema.parse({ status: "signedOut", account: pending }),
    ).toEqual({ status: "signedOut", account: pending });
    expect(
      meSchema.safeParse({ ...pending, settings: responseFixtures.me.settings })
        .success,
    ).toBe(false);
    expect(
      standingSchema.safeParse({
        status: "signedOut",
        account: pending,
        standing: responseFixtures.leaderboardMe.standing,
      }).success,
    ).toBe(false);
  });
});

describe("pagination and compatibility", () => {
  it("requires both catalog ids and rejects any extra equip input", () => {
    const pair = responseFixtures.equipCosmetics.equipped;
    expect(cosmeticsRequest.body.parse(pair)).toEqual(pair);
    for (const invalid of [
      { board: pair.board },
      { stones: pair.stones },
      { ...pair, board: "qori" },
      { ...pair, stones: "asal" },
      { ...pair, userId: "other" },
      { ...pair, level: 10 },
    ])
      expect(cosmeticsRequest.body.safeParse(invalid).success).toBe(false);
  });

  it("requires equipment from current public writers and reads cached G1a responses", () => {
    for (const [fixture, writer, reader] of [
      [responseFixtures.profile, profileSchema, profileReadSchema],
      [
        responseFixtures.playerRating,
        playerRatingWithProgressSchema,
        playerRatingWithProgressReadSchema,
      ],
    ] as const) {
      const { equipped, ...cached } = fixture;
      expect(writer.safeParse(cached).success).toBe(false);
      expect(reader.parse(cached)).toEqual(cached);
      for (const schema of [writer, reader]) {
        expect(
          schema.safeParse({
            ...cached,
            equipped: { ...equipped, stones: "asal" },
          }).success,
        ).toBe(false);
      }
      const { title, level, dhibco, ...disabled } = cached;
      expect(writer.parse(disabled)).toEqual(disabled);
      for (const partial of [{ title }, { level }, { dhibco }, { equipped }]) {
        expect(reader.safeParse({ ...disabled, ...partial }).success).toBe(
          false,
        );
      }
    }
  });

  it("uses the H2 keyset token, filter fallback and page size", () => {
    const { id: matchId, endedAt } = responseFixtures.matchDetail.match;
    const cursor = encodeHistoryCursor({ matchId, endedAt });
    expect(responseFixtures.history.nextCursor).toBe(cursor);
    expect(
      historyQuerySchema.parse({ cursor, limit: "1", filter: "wins" }),
    ).toEqual({ cursor, limit: 1, filter: "wins" });
    expect(
      historyQuerySchema.parse({ cursor: "?", filter: "?" }),
    ).toMatchObject({ filter: "all", limit: 20 });
    expect(historyQuerySchema.parse({ cursor: "?" }).cursor).toBeUndefined();
    expect(historyQuerySchema.parse({})).toEqual({ filter: "all", limit: 20 });
  });
  it("checks the leaderboard tuple and both limits on the wire", () => {
    const cursor = btoa("[1,1534.675,7]").replace(/=+$/, "");
    expect(leaderboardQuerySchema.parse({ cursor })).toEqual({
      cursor,
      limit: 50,
    });
    for (const invalid of [
      "?",
      btoa("[2,1,1]"),
      btoa('[1,1,"cali"]'),
      btoa("[1,1500,-1]"),
    ]) {
      expect(
        leaderboardQuerySchema.safeParse({ cursor: invalid }).success,
      ).toBe(false);
    }
    for (const query of [leaderboardQuerySchema, historyQuerySchema]) {
      for (const limit of [0, "51", "1.5", true, null, ""])
        expect(query.safeParse({ limit }).success).toBe(false);
      expect(query.parse({ limit: "50" }).limit).toBe(50);
    }
    expect(profileQuerySchema.parse({ days: "7" }).days).toBe(7);
    expect(profileQuerySchema.parse({ days: "365" }).days).toBe(30);
  });
  it("preserves G1a validations and the pre-G1 rating reader", () => {
    for (const fixture of Object.values(ownerProgressFixtures)) {
      expect(progressSchema.parse(fixture)).toEqual(fixture);
      expect(progressReadSchema.parse(addFields(fixture))).toEqual(fixture);
    }
    const { rating, provisional, rated } = responseFixtures.playerRating;
    expect(playerRatingReadSchema.parse(responseFixtures.playerRating)).toEqual(
      { rated, rating, provisional },
    );
    const invalid = { ...responseFixtures.progress, nextAt: 999 };
    expect(progressReadSchema.safeParse(invalid).success).toBe(false);
  });
  it("also tolerates additive error fields on the client", () => {
    const envelope = { error: { code: "match-not-found" } };
    expect(errorEnvelopeSchema.safeParse(addFields(envelope)).success).toBe(
      false,
    );
    expect(errorEnvelopeReadSchema.parse(addFields(envelope))).toEqual(
      envelope,
    );
  });
});

describe("moderation requests", () => {
  const account = { kind: "account", username: "xamdi" } as const;
  const guest = {
    kind: "guest",
    displayName: "Ayaan",
    roomCode: "ABCD2345",
  } as const;

  it("accepts account reports in both contexts and guest reports in a room", () => {
    for (const context of ["profile", "room"] as const) {
      expect(
        reportRequest.body.safeParse({
          target: account,
          context,
          reason: "name",
        }).success,
      ).toBe(true);
    }
    expect(
      reportRequest.body.safeParse({
        target: guest,
        context: "room",
        reason: "behaviour",
      }).success,
    ).toBe(true);
    expect(
      reportRequest.body.safeParse({
        target: guest,
        context: "profile",
        reason: "other",
      }).success,
    ).toBe(false);
  });

  it("rejects ids, free text and malformed targets", () => {
    for (const body of [
      { target: { ...account, userId: "u1" }, context: "room", reason: "name" },
      { target: account, context: "room", reason: "name", note: "free text" },
      { target: account, context: "room", reason: "spam" },
      {
        target: { ...guest, roomCode: "abc" },
        context: "room",
        reason: "name",
      },
      {
        target: { ...guest, displayName: "" },
        context: "room",
        reason: "name",
      },
      {
        target: { kind: "account", username: "a" },
        context: "room",
        reason: "name",
      },
    ]) {
      expect(reportRequest.body.safeParse(body).success).toBe(false);
    }
  });

  it("takes exactly a boolean to block or unblock", () => {
    expect(blockRequest.body.parse({ blocked: false })).toEqual({
      blocked: false,
    });
    expect(blockRequest.body.safeParse({ blocked: "true" }).success).toBe(
      false,
    );
    expect(blockRequest.body.safeParse({}).success).toBe(false);
  });

  it("caps the served block list but reads a longer one", () => {
    const blocked = Array.from({ length: 201 }, (_, i) => ({
      username: `player_${i}`,
    }));
    expect(blockListSchema.safeParse({ blocked }).success).toBe(false);
    expect(blockListReadSchema.parse({ blocked }).blocked).toHaveLength(201);
  });
});
