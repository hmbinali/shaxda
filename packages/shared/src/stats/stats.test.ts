import { expect, it } from "vitest";
import { summarizeReplay, type GameAction } from "@shaxda/game-engine";
import { sampleMatchPayloads } from "../match-fixtures";
import { fullGameActionScripts } from "../fixtures";
import { deriveMatchStats, serializeMatchStats, readMatchStats } from "./index";

function actions(name: keyof typeof sampleMatchPayloads) {
  const payload = sampleMatchPayloads[name];
  const decoded = summarizeReplay(JSON.parse(payload.replay));
  if (!decoded.ok) throw Error("Invalid fixture");
  return {
    replayV: 1,
    startingSeat: payload.startingSeat,
    actions: decoded.actions,
  };
}
function derive(input: ReturnType<typeof actions>) {
  const result = deriveMatchStats(input);
  if (!result.ok) throw Error(result.code);
  return result.stats;
}
it("counts scored movement turns, re-formed lines and space-making from the engine replay", () => {
  const { players, match } = derive(actions("M1"));
  expect(players.A).toEqual({
    capturesMade: 9,
    capturesSuffered: 0,
    jareEvents: 10,
    repeatedJareEvents: 6,
    firstPlacementJare: false,
    movementTurns: 17,
    turnsBeforeFirstCapture: 0,
    maxPieceAdvantage: 9,
    blockedPlayerEvents: 0,
    spaceMakingTurns: 1,
    comeback: false,
  });
  expect(players.B).toMatchObject({
    firstPlacementJare: true,
    blockedPlayerEvents: 1,
    capturesSuffered: 9,
    turnsBeforeFirstCapture: null,
  });
  expect(match.longestNoCaptureRun).toBe(7);
  expect(derive(actions("M3")).players.A).toMatchObject({
    movementTurns: 1,
    repeatedJareEvents: 1,
    capturesMade: 0,
  });
  expect(derive(actions("M5")).match.longestNoCaptureRun).toBe(80);
});
it("awards the comeback only to a winner who trailed by two captures", () => {
  const input = actions("M1");
  for (const captures of [1, 2]) {
    let seen = 0;
    const index = input.actions.findIndex(
      (a) => a.type === "capture" && ++seen === captures,
    );
    const resigned: GameAction = { type: "resign", player: "A" };
    const result = derive({
      ...input,
      actions: [...input.actions.slice(0, index + 1), resigned],
    });
    expect(result.players.B.comeback).toBe(captures === 2);
    expect(result.players.A.comeback).toBe(false);
  }
});
it("counts a double-line placement once and records the transition at resignation", () => {
  const points = [
    "O1",
    "I1",
    "O3",
    "I3",
    "M2",
    "I5",
    "I2",
    "I7",
    "O2",
  ] as const;
  const stats = derive({
    replayV: 1,
    startingSeat: "A",
    actions: [
      ...points.map((point, i) => ({
        type: "place" as const,
        point,
        player: i % 2 ? ("B" as const) : ("A" as const),
      })),
      { type: "resign", player: "B" },
    ],
  });
  expect(stats.players.A).toMatchObject({
    jareEvents: 1,
    firstPlacementJare: true,
    movementTurns: 0,
  });
  expect(stats.match.phaseTransitions).toEqual([
    { afterAction: 10, from: "placement", to: "gameOver" },
  ]);
});
it("preserves canonical bytes and distinguishes all unavailable states", () => {
  const input = actions("M2"),
    stats = derive(input);
  const json = serializeMatchStats(stats);
  const read = (
    statsStatus: string,
    statsV: number | null,
    statsJson: string | null,
  ) => readMatchStats({ statsStatus, statsV, statsJson });
  expect(
    serializeMatchStats({
      ...stats,
      players: { B: stats.players.B, A: stats.players.A },
    }),
  ).toBe(json);
  expect(read("ok", 1, json)).toEqual({ ok: true, stats });
  for (const [status, v, value, reason] of [
    ["none", null, null, "notDerived"],
    ["error", 1, null, "derivationFailed"],
    ["ok", 2, json, "unsupportedVersion"],
    ["ok", 1, "{", "invalid"],
    ["ok", 1, JSON.stringify({ ...stats, v: 2 }), "invalid"],
    ["ok", 1, JSON.stringify({ ...stats, extra: 1 }), "invalid"],
  ] as const)
    expect(read(status, v, value)).toEqual({ ok: false, reason });
  expect(deriveMatchStats({ ...input, replayV: 2 })).toEqual({
    ok: false,
    code: "unsupportedReplay",
  });
  expect(
    deriveMatchStats({
      ...input,
      actions: [input.actions[0]!, input.actions[0]!],
    }),
  ).toEqual({ ok: false, code: "illegalAction", actionIndex: 1 });
  for (const script of fullGameActionScripts) {
    const result = deriveMatchStats({
      replayV: 1,
      startingSeat: script.startingPlayer,
      actions: script.actions,
    });
    expect(result.ok).toBe(script.expectedFinalState.phase === "gameOver");
    if (!result.ok) expect(result.code).toBe("notFinished");
  }
});

it.each([
  [
    "forcedJareSpaceMaking",
    "P:M8 P:I6 P:I2 P:M5 P:M2 P:O3 P:M6 P:M4 P:M1 P:O2 P:I7 P:O6 P:M7 P:O7 P:M3 P:I4 P:O1 P:I1 P:I8 P:O5 P:O8 P:I3 P:O4 P:I5 X:I5 X:O4",
  ],
  [
    "drawTermination",
    "P:O7 P:I2 P:M3 P:O8 P:I3 P:I1 P:I8 P:M7 P:M6 P:M5 P:O1 P:O6 P:I7 P:M2 P:O4 P:M8 P:M4 P:O5 P:I4 P:I5 P:M1 P:O3 P:I6 P:O2 X:O8 X:I3 M:O7>O8 M:O6>O7 M:I4>I3 M:O7>O6 M:I3>I4 C:I5 M:O6>O7 M:M6>O6 M:M5>M6 M:I6>I5 M:M6>M5 M:I5>I6 M:M5>M6 M:I6>I5 M:M6>M5 M:I5>I6",
  ],
] as const)("counts the engine's terminal boundary for %s", (ending, codes) => {
  const decoded = summarizeReplay({ v: 1, s: "A", a: codes.split(" ") });
  if (!decoded.ok) throw Error("Invalid fixture");
  expect(decoded.state.endReason).toBe(ending);
  const result = derive({
    replayV: 1,
    startingSeat: "A",
    actions: decoded.actions,
  });
  expect(result.match.phaseTransitions.at(-1)).toMatchObject({
    afterAction: decoded.actionCount,
    to: "gameOver",
  });
  expect(result.players.A.comeback || result.players.B.comeback).toBe(false);
  if (ending === "forcedJareSpaceMaking") {
    expect(result.players.A).toMatchObject({
      blockedPlayerEvents: 1,
      movementTurns: 0,
      spaceMakingTurns: 0,
    });
    expect(result.match.longestNoCaptureRun).toBe(0);
  } else expect(result.match.longestNoCaptureRun).toBe(10);
});
