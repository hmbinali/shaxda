import { summarizeReplay, type CompactReplay } from "@shaxda/game-engine";
import {
  buildReplayFrames,
  getReplayAdapter,
  type ReplayFacts,
} from "@shaxda/board";
import { describe, expect, it } from "vitest";
import { maximumReplay } from "../../../../packages/game-engine/src/fixtures/e4-maximum";

// The E4 budget for the viewer: the longest legal replay builds once and every
// seek reads a prebuilt frame. Frame logic itself is tested in @shaxda/board.
const ready = (replay: CompactReplay) => ({ rulesV: 1, replayV: 1, replay });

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

describe("replay budget", () => {
  it("builds the largest replay and seeks without reapplying actions", () => {
    const facts = factsFor(maximumReplay);
    expect(facts.endReason).toBe("opponentBelowThree");
    expect(maximumReplay.a).toHaveLength(1403);
    expect(JSON.stringify(maximumReplay)).toHaveLength(13922);
    const adapter = getReplayAdapter(1, 1)!;
    let applied = 0;
    const start = performance.now();
    const result = buildReplayFrames(ready(maximumReplay), facts, {
      ...adapter,
      applyAction: (...args) => {
        applied++;
        return adapter.applyAction(...args);
      },
    });
    expect(performance.now() - start).toBeLessThan(500);
    if (!result.ok) throw new Error(result.reason);
    expect(result.frames).toHaveLength(1404);
    expect(applied).toBe(1403);
    let found = 0;
    const seekStart = performance.now();
    for (let i = 0; i < 1000; i++) {
      found += Number(result.frames[(i * 97) % 1404] !== undefined);
    }
    for (let i = 0; i < 1404; i++) {
      found += Number(result.frames[i] !== undefined);
      found += Number(result.frames[1403 - i] !== undefined);
    }
    expect(performance.now() - seekStart).toBeLessThan(500);
    expect(found).toBe(3808);
    expect(applied).toBe(1403);
  });
});
