import { ownerProgressFixtures } from "../progression-fixtures";
import { periodRange } from "../period-range";
import type { endpoints } from "./index";

const ownerProgress = {
  ...ownerProgressFixtures.designSample,
  equipped: ownerProgressFixtures.newcomer.equipped,
};
const { asOf, title, dhibco, level, equipped } =
  ownerProgressFixtures.designSample;
const startedAt = asOf - 126_000;
const endedAt = asOf - 60_000;
const id = "ABCDEFGHJKLMNPQRST23";
const cali = {
  username: "cali",
  avatarMode: "initial",
  initial: "C",
  avatarColor: "#6e4327",
  imageUrl: null,
} as const;
const xamdi = {
  username: "xamdi",
  avatarMode: "initial",
  initial: "X",
  avatarColor: "#047857",
  imageUrl: null,
} as const;
const opponent = { kind: "member", profile: xamdi, href: "/u/xamdi" } as const;
const match = {
  id,
  mode: "invite",
  rated: true,
  endReason: "resignation",
  onlineEndReason: null,
  startedAt,
  endedAt,
  ratingDecision: { status: "processed" },
  ratingCorrected: false,
} as const;
const seatStats = {
  captures: 0,
  jare: 0,
  repeatedJare: 0,
  movementTurns: 0,
  comeback: false,
};
const matchDetail = {
  match: {
    ...match,
    startingSeat: "B",
    firstAdvantageSeat: null,
    firstAdvantageBy: null,
    winnerSeat: "A",
    actionCount: 4,
  },
  visibility: "public",
  viewerSeat: null,
  players: {
    A: {
      participant: { kind: "member", profile: cali, href: "/u/cali" },
      result: "win",
      piecesLeft: 1,
      captured: 0,
      isViewer: false,
    },
    B: {
      participant: opponent,
      result: "loss",
      piecesLeft: 2,
      captured: 0,
      isViewer: false,
    },
  },
  replay: {
    kind: "ready",
    rulesV: 1,
    replayV: 1,
    replay: { v: 1, s: "B", a: ["P:O1", "P:M1", "P:I1", "R:B"] },
  },
  stats: { kind: "ok", seats: { A: seatStats, B: seatStats } },
} as const;
const standingRow = {
  ...cali,
  rank: 1,
  rating: 1540,
  ratedGames: 24,
  wins: 12,
  losses: 8,
  draws: 4,
  streak: { kind: "win", length: 1 },
  form: ["win", "loss", "draw", "loss", "win"],
  title,
} as const;
const profile = {
  profile: cali,
  isOwner: false,
  ratingsUpdating: false,
  record: {
    kind: "rated",
    rating: 1540,
    peak: 1540,
    provisional: false,
    rank: 1,
    games: 24,
    wins: 12,
    losses: 8,
    draws: 4,
    winRatePercent: 50,
    streak: standingRow.streak,
    bestWinStreak: 3,
    form: standingRow.form,
  },
  matches: [
    {
      matchId: id,
      href: `/match/${id}`,
      outcome: "win",
      reason: "resignation",
      endedAt,
      opponent,
      rating: { kind: "processed", delta: 10 },
      corrected: false,
    },
  ],
  stats: { kind: "incomplete", missingGames: 2 },
  equipped,
  title,
  dhibco,
  level,
  headToHead: null,
  ratingHistory: {
    kind: "window",
    days: 7,
    windowStart: asOf - 7 * 86_400_000,
    asOf,
    games: 1,
    high: 1540,
    low: 1540,
    start: { rating: 1530, at: asOf - 7 * 86_400_000, beforeWindow: true },
    points: [
      {
        matchId: id,
        endedAt,
        result: "win",
        before: 1530,
        after: 1540,
        change: 10,
        peak: true,
      },
    ],
    peak: { rating: 1540, endedAt, inWindow: true },
  },
} as const;
const dueAt = asOf + 7 * 86_400_000;

// Keyed by descriptor id so that adding a route requires a mock.
export const responseFixtures = {
  me: {
    status: "complete",
    settings: {
      ...cali,
      email: "cali@example.test",
      joinedAt: asOf - 180 * 86_400_000,
      nextChangeAt: null,
    },
  },
  register: { username: "cali" },
  changeUsername: { username: "cali_7" },
  changeAvatar: { saved: true },
  deletionStatus: { username: "cali", dueAt: null, now: asOf, recent: true },
  requestDeletion: { dueAt },
  cancelDeletion: { cancelled: true },
  history: {
    filter: "wins",
    rows: [
      {
        ...match,
        result: "win",
        piecesLeft: 1,
        opponentPiecesLeft: 2,
        opponent,
      },
    ],
    summary: {
      games: 26,
      wins: 13,
      losses: 9,
      draws: 4,
      recent: [
        "win",
        "loss",
        "draw",
        "loss",
        "win",
        "win",
        "loss",
        "loss",
        "win",
        "draw",
        "win",
        "win",
        "loss",
        "draw",
        "win",
        "win",
        "loss",
        "win",
        "loss",
        "win",
      ],
    },
    nextCursor: "MTc5NjU0NzU0MDAwMDpBQkNERUZHSEpLTE1OUFFSU1QyMw",
  },
  matchDetail,
  matchRating: {
    status: "processed",
    reason: null,
    corrected: false,
    updating: false,
    seats: {
      A: { before: 1530, after: 1540, delta: 10, provisional: false },
      B: { before: 1480, after: 1470, delta: -10, provisional: false },
    },
  },
  playerRating: {
    rated: true,
    rating: 1540,
    provisional: false,
    equipped,
    title,
    dhibco,
    level,
  },
  profile,
  leaderboard: {
    rows: [standingRow],
    asOf,
    maintenance: false,
    nextCursor: null,
  },
  periodBoard: {
    period: "day",
    ...periodRange("day", asOf),
    asOf,
    rows: [
      {
        rank: 1,
        username: "board_test",
        avatar: {
          mode: "initial",
          imageUrl: null,
          initial: "B",
          color: "#355f5a",
        },
        title: "bilow",
        dhibco: 3,
        games: 1,
      },
    ],
  },
  ownerPeriodPoints: { dhibco: 3, games: 1 },
  leaderboardMe: {
    status: "complete",
    account: { status: "complete", ...cali },
    standing: {
      kind: "ranked",
      rank: 1,
      row: standingRow,
      above: [],
      below: [],
    },
    asOf,
    maintenance: false,
  },
  mostActive: {
    asOf,
    maintenance: false,
    rows: [
      { ...cali, games: 1 },
      { ...xamdi, games: 1 },
    ],
  },
  progress: ownerProgress,
  equipCosmetics: { equipped },
  reportPlayer: { received: true },
  blockedPlayers: { blocked: [{ username: "xamdi" }] },
  setBlock: { username: "xamdi", blocked: true },
} as const satisfies Record<(typeof endpoints)[number]["id"], unknown>;

// Same account, viewed by its owner and by a signed-out player.
export const accountPrivacyFixtures = {
  owner: responseFixtures.me,
  public: profile,
} as const;
export const participantProfileFixture = {
  ...profile,
  headToHead: {
    rated: { games: 1, viewerWins: 0, targetWins: 1, draws: 0 },
    friendly: { games: 1, viewerWins: 1, targetWins: 0, draws: 0 },
    lastMeeting: { matchId: id, endedAt, result: "loss", rated: true },
    rating: {
      viewer: 1470,
      target: 1540,
      difference: -70,
      viewerProvisional: false,
      targetProvisional: false,
    },
  },
} as const;
export const friendlyMatchFixture = {
  ...matchDetail,
  match: {
    ...matchDetail.match,
    id: "ABCDEFGHJKLMNPQRST24",
    rated: false,
    ratingDecision: null,
  },
  visibility: "participants",
  viewerSeat: "A",
  players: {
    A: { ...matchDetail.players.A, isViewer: true },
    B: { ...matchDetail.players.B, participant: { kind: "neutral" } },
  },
} as const;
