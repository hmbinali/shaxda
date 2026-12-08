import {
  RULES_VERSION,
  applyAction,
  encodeCompactReplay,
  getActingPlayer,
  replayActions,
  serialize,
  summarizeReplay,
  type CompactReplay,
} from "@shaxda/game-engine";
import {
  a2ConformanceActionScripts,
  fullGameActionScripts,
  parseStoredReplay,
} from "@shaxda/shared";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { describe, expect, it } from "vitest";
import { responseFixtures, matchDetailReadSchema } from "@shaxda/shared/api";
import {
  buildReplayCue,
  buildReplayFrames,
  getReplayAdapter,
  parseReplayPosition,
  type ReplayFacts,
} from "./replay";

const ready = (replay: CompactReplay) => ({
  kind: "ready" as const,
  rulesV: 1,
  replayV: 1,
  replay,
});

function factsFor(replay: CompactReplay): ReplayFacts {
  const summary = summarizeReplay(replay);
  if (!summary.ok) throw new Error("Invalid test replay");
  const { state } = summary;
  if (state.endReason === null) throw new Error("Test replay is unfinished");
  const onBoard = (seat: "A" | "B") =>
    Object.values(state.board).filter((owner) => owner === seat).length;
  return {
    actionCount: replay.a.length,
    startingSeat: replay.s,
    winnerSeat: state.winner,
    endReason: state.endReason,
    firstAdvantageSeat: state.firstAdvantage,
    firstAdvantageBy: summary.firstAdvantageBy,
    players: {
      A: {
        piecesLeft: onBoard("A"),
        captured: state.players.A.captured,
      },
      B: {
        piecesLeft: onBoard("B"),
        captured: state.players.B.captured,
      },
    },
  };
}

describe("replay frames", () => {
  it("pins the adapter to v1 rules and replay", () => {
    expect(RULES_VERSION).toBe(1);
    expect(getReplayAdapter(1, 1)).not.toBeNull();
    expect(getReplayAdapter(2, 1)).toBeNull();
    expect(getReplayAdapter(1, 2)).toBeNull();
  });

  it.each(Object.entries(sampleMatchPayloads))(
    "builds every legal position for %s",
    (_, match) => {
      const replay = parseStoredReplay(match.replay);
      const facts = {
        ...match,
        players: { A: match.players[0], B: match.players[1] },
      };
      const result = buildReplayFrames(ready(replay), facts);
      const decoded = summarizeReplay(replay);
      if (!result.ok || !decoded.ok) throw new Error("Invalid sample fixture");
      expect(result.frames).toHaveLength(replay.a.length + 1);
      for (const [position, frame] of result.frames.entries()) {
        const prefix = replayActions(
          replay.s,
          decoded.actions.slice(0, position),
        );
        if (!prefix.ok) throw new Error("Invalid sample prefix");
        expect(serialize(frame.state)).toBe(serialize(prefix.state));
      }
    },
  );

  it("keeps the board on resignation and records the acting seat and phase", () => {
    const replay = parseStoredReplay(sampleMatchPayloads.M2.replay);
    const result = buildReplayFrames(ready(replay), factsFor(replay));
    if (!result.ok) throw new Error(result.reason);
    expect(result.frames[0]?.state.currentPlayer).toBe("B");
    expect(result.frames[4]?.state.board).toEqual(
      result.frames[3]?.state.board,
    );
    expect(result.frames[4]?.cue).toEqual({
      action: { type: "resign", player: "B" },
      jareLines: [],
      firstAdvantage: null,
      phaseEntered: "gameOver",
    });
  });

  it.each(fullGameActionScripts)(
    "replays the $name conformance positions",
    (script) => {
      const { actions, startingPlayer, expectedFinalState } = script;
      const terminalActions =
        expectedFinalState.phase === "gameOver"
          ? actions
          : ([
              ...actions,
              { type: "resign", player: getActingPlayer(expectedFinalState) },
            ] as const);
      const replay = encodeCompactReplay(startingPlayer, terminalActions);
      const result = buildReplayFrames(ready(replay), factsFor(replay));
      if (!result.ok) throw new Error(result.reason);
      for (const [position, frame] of result.frames.entries()) {
        const prefix = replayActions(
          startingPlayer,
          terminalActions.slice(0, position),
        );
        if (!prefix.ok) throw new Error("Invalid conformance prefix");
        expect(serialize(frame.state)).toBe(serialize(prefix.state));
      }
      expect(serialize(result.frames[actions.length]!.state)).toBe(
        serialize(expectedFinalState),
      );
    },
  );

  it("records both lines of a placement jare as one cue", () => {
    const replay: CompactReplay = {
      v: 1,
      s: "A",
      a: [
        "P:O1",
        "P:I1",
        "P:O3",
        "P:I3",
        "P:M2",
        "P:I5",
        "P:I2",
        "P:I7",
        "P:O2",
        "R:B",
      ],
    };
    const result = buildReplayFrames(ready(replay), factsFor(replay));
    if (!result.ok) throw new Error(result.reason);
    expect(result.frames[9]?.cue).toMatchObject({
      jareLines: expect.arrayContaining([
        ["O1", "O2", "O3"],
        ["O2", "M2", "I2"],
      ]),
      firstAdvantage: { seat: "A", by: "placementJare" },
    });
    expect(result.frames[9]?.cue?.jareLines).toHaveLength(2);
  });

  it("records the placement fallback and a space-making actor", () => {
    const codes =
      "I2 I1 I4 I3 I6 I5 I7 I8 M3 M1 M5 M2 M8 M4 O1 M6 O3 M7 O4 O2 O6 O5 O8 O7";
    const replay: CompactReplay = {
      v: 1,
      s: "A",
      a: [...codes.split(" ").map((point) => "P:" + point), "R:A"],
    };
    const result = buildReplayFrames(ready(replay), factsFor(replay));
    if (!result.ok) throw new Error(result.reason);
    expect(result.frames[24]?.cue).toMatchObject({
      jareLines: [],
      firstAdvantage: { seat: "B", by: "noJareFallback" },
      phaseEntered: "initialRemoval",
    });

    const script = a2ConformanceActionScripts.find(
      ({ name }) => name === "blocked-space-making",
    )!;
    const action = script.actions[0];
    const next = applyAction(script.initialState, action);
    if (!next.ok) throw new Error(next.error);
    // Space-making: the acting seat is not the seat whose turn it is.
    expect(getActingPlayer(script.initialState)).toBe("A");
    expect(script.initialState.currentPlayer).not.toBe("A");
    expect(
      buildReplayCue(script.initialState, action, next.state),
    ).toMatchObject({ action });
  });

  it("keeps the capture cue before an idle claim and recognizes both removals", () => {
    const replay = parseStoredReplay(sampleMatchPayloads.M3.replay);
    const result = buildReplayFrames(ready(replay), factsFor(replay));
    if (!result.ok) throw new Error(result.reason);
    expect(result.frames[25]?.cue?.action.type).toBe("removeInitial");
    expect(result.frames[26]?.cue?.action.type).toBe("removeInitial");
    expect(result.frames[27]?.cue).toMatchObject({ phaseEntered: "capture" });
    expect(result.frames[27]?.cue?.jareLines).toHaveLength(1);
    expect(result.frames[28]?.state.pendingCapture).toBeNull();
  });

  it("checks versions, malformed and illegal actions, and the final ledger facts", () => {
    const replay = parseStoredReplay(sampleMatchPayloads.M2.replay);
    const data = ready(replay);
    const facts = factsFor(replay);
    expect(buildReplayFrames({ ...data, replayV: 2 }, facts)).toEqual({
      ok: false,
      reason: "unsupportedVersion",
    });
    for (const code of ["Q:O1", "P:O1"]) {
      expect(
        buildReplayFrames(ready({ ...replay, a: ["P:O1", code] }), facts),
      ).toEqual({
        ok: false,
        reason: "illegalAction",
        position: 2,
      });
    }
    for (const [field, change] of Object.entries({
      actionCount: 5,
      startingSeat: "A",
      winnerSeat: "B",
      endReason: "bothBlocked",
      firstAdvantageSeat: "A",
      firstAdvantageBy: "placementJare",
    })) {
      expect(buildReplayFrames(data, { ...facts, [field]: change })).toEqual({
        ok: false,
        reason: "ledgerMismatch",
        field,
      });
    }
    for (const [field, key] of [
      ["piecesLeft", "piecesLeft"],
      ["captured", "captured"],
    ] as const) {
      expect(
        buildReplayFrames(data, {
          ...facts,
          players: { ...facts.players, A: { ...facts.players.A, [key]: 12 } },
        }),
      ).toEqual({ ok: false, reason: "ledgerMismatch", field });
    }
  });
});

describe("replay detail fixture", () => {
  it("disables playback for a bad action, wrong counts, or a wrong ending", () => {
    const data = matchDetailReadSchema.parse(responseFixtures.matchDetail);
    if (data.replay.kind !== "ready") throw new Error("Invalid fixture");
    const facts = { ...data.match, players: data.players };
    expect(buildReplayFrames(data.replay, facts)).toMatchObject({ ok: true });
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
      const players = {
        ...data.players,
        A: { ...data.players.A, [field]: 10 },
      };
      expect(
        buildReplayFrames(data.replay, { ...facts, players }),
      ).toMatchObject({ ok: false, reason: "ledgerMismatch", field });
    }
    expect(
      buildReplayFrames(data.replay, { ...facts, winnerSeat: "B" }),
    ).toMatchObject({ ok: false });
  });
});

describe("replay positions", () => {
  it.each([
    [undefined, 0],
    [null, 0],
    ["", 0],
    ["0", 0],
    ["002", 2],
    ["007", 7],
    ["34", 20],
    ["-1", 0],
    ["+2", 0],
    ["1.2", 0],
    ["1e3", 0],
    ["jare", 0],
    ["9007199254740992", 0],
    ["3\n", 0],
    [" 3", 0],
  ] as const)("reads %j as %i", (raw, position) => {
    expect(parseReplayPosition(raw, 20)).toBe(position);
  });
});
