import {
  POINT_IDS,
  applyActionLog,
  createInitialState,
  type BoardOccupancy,
  type GameAction,
  type GameState,
  type PlayerId,
  type PointId,
} from "@shaxda/game-engine";
import { blockedPlayerFixture, learningFixtures } from "@shaxda/shared";

/** Each player has 11 stones once both initial removals are made. */
const STONES_AFTER_REMOVAL = 11;

/** A placement position: the points are placed in turn, seat A first. */
function placed(points: readonly PointId[]): GameState {
  const log = points.map((point, index): GameAction => ({
    type: "place",
    player: index % 2 === 0 ? "A" : "B",
    point,
  }));
  const result = applyActionLog(createInitialState("A"), log);
  if (!result.ok)
    throw new Error(
      `lesson position failed at placement ${result.actionIndex}: ${result.error}`,
    );
  return result.state;
}

/** A movement position with few stones, seat A to move. */
export function movementPosition(
  pieces: Partial<Record<PointId, PlayerId>>,
): GameState {
  const board = Object.fromEntries(
    POINT_IDS.map((point) => [point, pieces[point] ?? null]),
  ) as BoardOccupancy;
  const onBoard = (player: PlayerId) =>
    POINT_IDS.filter((point) => board[point] === player).length;
  return {
    ...createInitialState("A"),
    phase: "movement",
    board,
    players: {
      A: { inHand: 0, captured: STONES_AFTER_REMOVAL - onBoard("B") },
      B: { inHand: 0, captured: STONES_AFTER_REMOVAL - onBoard("A") },
    },
    firstAdvantage: "A",
    initialRemoval: { removedBy: { A: true, B: true } },
  };
}

// The opening that beats 2 and 3 share: seat A lines up O1 and O2, and later
// completes the top side.
const opening = ["O1", "M6", "O2", "I2"] as const;

export const positions = {
  /** Beat 1: nothing placed. */
  empty: createInitialState("A"),
  /** Beat 2: seat A has two in a line on the top side and is to place. */
  twoInLine: placed(opening),
  /**
   * Beat 3: 22 stones placed, seat A to place its last stone. Seat A made the
   * only jare (O1-O2-O3), so it holds first advantage. Neither empty point
   * completes a line for either seat.
   */
  nearlyFull: placed([
    ...opening,
    "O3",
    "M5",
    "M7",
    "O8",
    "M4",
    "I4",
    "O6",
    "O4",
    "M3",
    "I8",
    "I1",
    "O5",
    "M2",
    "I6",
    "I5",
    "M1",
    "M8",
    "I7",
  ]),
  /** Beat 4: three stones each, nothing close to a jare. */
  openBoard: movementPosition({
    M6: "A",
    O7: "A",
    I4: "A",
    O3: "B",
    M2: "B",
    I8: "B",
  }),
  /** Beat 5: O4 to O3 is the one move that completes a jare. */
  oneMoveFromJare: movementPosition({
    O1: "A",
    O2: "A",
    O4: "A",
    M7: "A",
    I5: "A",
    O6: "B",
    M5: "B",
    M1: "B",
    I7: "B",
    I3: "B",
  }),
  /** Beat 6: seat A's jare stands on the top side; seat B is down to three. */
  standingJare: movementPosition({
    O1: "A",
    O2: "A",
    O3: "A",
    M7: "A",
    I5: "A",
    O6: "B",
    M5: "B",
    I7: "B",
  }),
  /** Optional: seat A's jare is open and seat B cannot reach the gap. */
  irmaan: learningFixtures.repeatedJareOpened,
  /** Optional: seat B has no move and seat A must make space. */
  blocked: blockedPlayerFixture,
} as const;
