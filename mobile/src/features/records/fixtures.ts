import {
  friendlyMatchFixture,
  participantProfileFixture,
  periodPointsRequest,
  responseFixtures as f,
} from "@shaxda/shared/api";
import { periodRange } from "@shaxda/shared/progression";
import type { History, RecordsTransport } from "./client";

const rated = f.matchDetail;
const friendly = {
  ...friendlyMatchFixture,
  match: {
    ...friendlyMatchFixture.match,
    startedAt: rated.match.startedAt - 86_400_000,
    endedAt: rated.match.endedAt - 86_400_000,
  },
};
const secondPlayer = rated.players.B.participant.profile;
const secondRow = {
  ...f.leaderboard.rows[0],
  ...secondPlayer,
  rank: 2,
  rating: 1470,
};
const boardCursor = "WzEsMTU0MCwxXQ";
const ok = (body: unknown) => ({ status: 200, body });
const missing = (code: string, status = 404) => ({
  status,
  body: { error: { code } },
});

export type FixtureViewer = "owner" | "opponent" | "signedOut" | "unrelated";

// Personas are confined to the in-memory fixture transport, never a request field.
// Use one-row pages so both lists can be exercised on a small fixture set.
export function fixtureTransport(
  viewer: FixtureViewer = "owner",
): RecordsTransport {
  const viewerSeat =
    viewer === "owner" ? "A" : viewer === "opponent" ? "B" : null;
  return async ({ endpoint, query, params }) => {
    switch (endpoint.id) {
      case "history": {
        if (viewer === "signedOut") return missing("signed-out", 401);
        const all: History["rows"] = viewerSeat
          ? (viewer === "owner" ? [rated, friendly] : [rated]).map(
              ({ match, players }) => {
                const self = players[viewerSeat],
                  other = players[viewerSeat === "A" ? "B" : "A"];
                return {
                  ...match,
                  result: self.result,
                  piecesLeft: self.piecesLeft,
                  opponentPiecesLeft: other.piecesLeft,
                  opponent: other.participant,
                };
              },
            )
          : [];
        const summary = {
          games: all.length,
          wins: 0,
          losses: 0,
          draws: 0,
          recent: all.map((r) => r.result),
        };
        for (const row of all)
          summary[
            ({ win: "wins", loss: "losses", draw: "draws" } as const)[
              row.result
            ]
          ]++;
        const filter = query.filter;
        const rows = all.filter(
          (row) =>
            filter === "all" ||
            (filter === "rated" && row.rated) ||
            (filter === "friendly" && !row.rated) ||
            filter ===
              ({ win: "wins", loss: "losses", draw: "draws" } as const)[
                row.result
              ],
        );
        const older = query.cursor === f.history.nextCursor;
        return ok({
          ...f.history,
          filter,
          rows: rows.slice(older ? 1 : 0, older ? 2 : 1),
          summary: older ? null : summary,
          nextCursor: !older && rows.length > 1 ? f.history.nextCursor : null,
        });
      }
      case "matchDetail":
      case "matchRating": {
        const match =
          params.id === rated.match.id
            ? rated
            : params.id === friendly.match.id && viewer === "owner"
              ? friendly
              : null;
        if (!match) return missing("match-not-found");
        if (endpoint.id === "matchRating")
          return ok(
            match.match.rated
              ? f.matchRating
              : {
                  ...f.matchRating,
                  status: "skipped",
                  reason: "friendly",
                  seats: null,
                },
          );
        return ok({
          ...match,
          viewerSeat,
          players: {
            A: { ...match.players.A, isViewer: viewerSeat === "A" },
            B: { ...match.players.B, isViewer: viewerSeat === "B" },
          },
        });
      }
      case "leaderboard":
        return ok({
          ...f.leaderboard,
          rows: query.cursor ? [secondRow] : f.leaderboard.rows,
          nextCursor: query.cursor ? null : boardCursor,
        });
      case "leaderboardMe":
        if (viewer === "signedOut")
          return ok({ status: "signedOut", account: null });
        if (viewer === "unrelated")
          return ok({
            ...f.leaderboardMe,
            account: { ...f.leaderboardMe.account, username: "fixture_3" },
            standing: {
              kind: "unranked",
              rating: null,
              provisional: true,
              ratedGames: 0,
              reasons: ["tooFewGames"],
            },
          });
        return ok(
          viewer === "owner"
            ? {
                ...f.leaderboardMe,
                standing: { ...f.leaderboardMe.standing, below: [secondRow] },
              }
            : {
                ...f.leaderboardMe,
                account: { status: "complete", ...secondPlayer },
                standing: {
                  kind: "ranked",
                  rank: 2,
                  row: secondRow,
                  above: f.leaderboard.rows,
                  below: [],
                },
              },
        );
      case "mostActive":
        return ok(f.mostActive);
      case "periodBoard": {
        const { period } = periodPointsRequest.query.parse(query);
        const player = f.leaderboardMe.account;
        return ok({
          ...f.periodBoard,
          period,
          ...periodRange(period, f.periodBoard.asOf),
          rows: [
            {
              ...f.periodBoard.rows[0],
              username: player.username,
              avatar: {
                mode: player.avatarMode,
                imageUrl: player.imageUrl,
                color: player.avatarColor,
                initial: player.initial,
              },
            },
          ],
        });
      }
      case "ownerPeriodPoints":
        if (viewer === "signedOut") return missing("signed-out", 401);
        return ok(
          viewer === "owner" ? f.ownerPeriodPoints : { dhibco: 0, games: 0 },
        );
      case "profile": {
        const first = params.username === f.profile.profile.username;
        if (!first && params.username !== secondPlayer.username)
          return missing("player-not-found");
        const isOwner = viewer === (first ? "owner" : "opponent");
        const days = Number(query.days);
        const baseline = f.profile.ratingHistory;
        const match = f.profile.matches[0];
        const after = 1470,
          before = 1480;
        const chart = first
          ? baseline
          : {
              ...baseline,
              high: after,
              low: after,
              start: { ...baseline.start, rating: before },
              points: [
                {
                  ...baseline.points[0],
                  result: "loss",
                  before,
                  after,
                  change: after - before,
                },
              ],
              peak: { ...baseline.peak, rating: after },
            };
        const h2h = participantProfileFixture.headToHead;
        return ok({
          ...f.profile,
          isOwner,
          profile: first ? f.profile.profile : secondPlayer,
          record: first
            ? f.profile.record
            : { ...f.profile.record, rating: after, peak: after, rank: 2 },
          matches: first
            ? f.profile.matches
            : [
                {
                  ...match,
                  outcome: "loss",
                  opponent: rated.players.A.participant,
                  rating: { kind: "processed", delta: -10 },
                },
              ],
          headToHead:
            isOwner || viewer === "signedOut"
              ? null
              : viewer === "unrelated"
                ? {
                    rated: { games: 0, viewerWins: 0, targetWins: 0, draws: 0 },
                    friendly: {
                      games: 0,
                      viewerWins: 0,
                      targetWins: 0,
                      draws: 0,
                    },
                    lastMeeting: null,
                    rating: { kind: "unavailable" },
                  }
                : {
                    ...h2h,
                    friendly: {
                      games: 0,
                      viewerWins: 0,
                      targetWins: 0,
                      draws: 0,
                    },
                    ...(!first && {
                      rated: {
                        games: 1,
                        viewerWins: 1,
                        targetWins: 0,
                        draws: 0,
                      },
                      lastMeeting: { ...h2h.lastMeeting, result: "win" },
                      rating: {
                        ...h2h.rating,
                        viewer: 1540,
                        target: 1470,
                        difference: 70,
                      },
                    }),
                  },
          ratingHistory: {
            ...chart,
            days,
            windowStart: chart.asOf - days * 86_400_000,
            start: { ...chart.start, at: chart.asOf - days * 86_400_000 },
          },
        });
      }
      default:
        throw new Error("Unexpected records endpoint");
    }
  };
}
