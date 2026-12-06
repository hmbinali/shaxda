import {
  RULES_VERSION,
  replayActions,
  serialize,
  summarizeReplay,
} from "@shaxda/game-engine";
import { parseStoredReplay } from "@shaxda/shared";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { responseFixtures, matchDetailReadSchema } from "@shaxda/shared/api";
import { buildReplayFrames } from "./frames";
import { getReplayAdapter } from "./adapters";
test("only the pinned rules and encoding select the engine adapter", () => {
  expect(RULES_VERSION).toBe(1);
  expect(getReplayAdapter(1, 1)).not.toBeNull();
  expect(getReplayAdapter(2, 1)).toBeNull();
  expect(getReplayAdapter(1, 2)).toBeNull();
});
test.each(Object.entries(sampleMatchPayloads))(
  "builds positions from zero through the ledger ending for %s",
  (_, match) => {
    const replay = parseStoredReplay(match.replay);
    const facts = {
      ...match,
      players: { A: match.players[0], B: match.players[1] },
    };
    const built = buildReplayFrames(
      {
        kind: "ready",
        rulesV: 1,
        replayV: 1,
        replay: { ...replay, a: [...replay.a] },
      },
      facts,
    );
    const decoded = summarizeReplay(replay);
    if (!built.ok || !decoded.ok) throw Error("Invalid fixture");
    expect(built.frames).toHaveLength(match.actionCount + 1);
    expect(built.frames[0].cue).toBeNull();
    for (const p of [1, Math.floor(match.actionCount / 2), match.actionCount]) {
      const prefix = replayActions(replay.s, decoded.actions.slice(0, p));
      expect(prefix.ok && serialize(prefix.state)).toBe(
        serialize(built.frames[p].state),
      );
    }
    if (match === sampleMatchPayloads.M1) {
      expect(
        built.frames.some((f) => f.cue?.action.type === "removeInitial"),
      ).toBe(true);
      expect(built.frames.some((f) => f.cue?.action.type === "capture")).toBe(
        true,
      );
      expect(built.frames.some((f) => f.cue?.jareLines.length)).toBe(true);
      expect(built.frames.some((f) => f.cue?.firstAdvantage)).toBe(true);
    }
  },
);
test("a bad action, incorrect piece or capture counts, or an incorrect ending disables playback", () => {
  const data = matchDetailReadSchema.parse(responseFixtures.matchDetail);
  if (data.replay.kind !== "ready") throw Error("Invalid fixture");
  const facts = { ...data.match, players: data.players };
  expect(
    buildReplayFrames(
      {
        ...data.replay,
        replay: { ...data.replay.replay, a: ["P:M1", "P:M1"] },
      },
      facts,
    ),
  ).toMatchObject({ ok: false, reason: "illegalAction" });
  for (const field of ["captured", "piecesLeft"] as const) {
    const players = { ...data.players, A: { ...data.players.A, [field]: 10 } };
    expect(buildReplayFrames(data.replay, { ...facts, players })).toMatchObject(
      { ok: false, reason: "ledgerMismatch" },
    );
  }
  expect(
    buildReplayFrames(data.replay, { ...facts, winnerSeat: "B" }),
  ).toMatchObject({ ok: false });
});
