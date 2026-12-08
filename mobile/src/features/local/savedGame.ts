import AsyncStorage from "@react-native-async-storage/async-storage";
import { AI_LEVELS, type AiLevel } from "@shaxda/ai";
import {
  deserialize,
  POINT_IDS,
  serialize,
  type GameState,
} from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";

const key = "shaxda:local-game:v1";
const computerKey = "shaxda:ai-game:v1";
// A newly mounted screen must see the last move, even if its write is in flight.
let pending: Promise<unknown> = Promise.resolve();

export function saveGame(state: GameState): Promise<void> {
  const snapshot = serialize(state);
  const write = pending
    .then(() => AsyncStorage.setItem(key, snapshot))
    .catch(() => {});
  pending = write;
  return write;
}

export function loadGame(): Promise<GameState | null> {
  const read = pending
    .then(async () => {
      const raw = await AsyncStorage.getItem(key);
      if (raw === null) return null;
      try {
        return gameStateSchema.parse(deserialize(raw));
      } catch {
        await AsyncStorage.removeItem(key);
        return null;
      }
    })
    .catch(() => null);
  pending = read;
  return read;
}

/**
 * The game against the computer. `state` is null between games: the record
 * then only remembers the level the player last chose.
 */
export interface ComputerGame {
  level: AiLevel;
  state: GameState | null;
}

export function saveComputerGame(game: ComputerGame): Promise<void> {
  const snapshot = JSON.stringify({
    level: game.level,
    state: game.state && serialize(game.state),
  });
  const write = pending
    .then(() => AsyncStorage.setItem(computerKey, snapshot))
    .catch(() => {});
  pending = write;
  return write;
}

export function loadComputerGame(): Promise<ComputerGame | null> {
  const read = pending
    .then(async () => {
      const raw = await AsyncStorage.getItem(computerKey);
      if (raw === null) return null;
      try {
        const saved: unknown = JSON.parse(raw);
        if (typeof saved !== "object" || saved === null) throw new Error();
        const { level, state } = saved as { level?: unknown; state?: unknown };
        const known = AI_LEVELS.find((name) => name === level);
        if (!known) throw new Error();
        return {
          level: known,
          state:
            typeof state === "string"
              ? gameStateSchema.parse(deserialize(state))
              : null,
        };
      } catch {
        await AsyncStorage.removeItem(computerKey);
        return null;
      }
    })
    .catch(() => null);
  pending = read;
  return read;
}

/** A game worth coming back to: someone has played, and it is not over. */
export function isUnfinished(state: GameState | null | undefined): boolean {
  return (
    !!state &&
    state.phase !== "gameOver" &&
    (state.phase !== "placement" ||
      POINT_IDS.some((point) => state.board[point] !== null))
  );
}
