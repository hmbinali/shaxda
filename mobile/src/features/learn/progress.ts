import AsyncStorage from "@react-native-async-storage/async-storage";
import { deserialize, serialize, type GameState } from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";
import { FIRST_GAME_ID, guideIds, lessonTitles } from "./curriculum";

const prefix = "shaxda:learn:v1:";
const offerKey = prefix + "offered";
const guideKey = prefix + "hage";
const gameKey = prefix + FIRST_GAME_ID + ":state";

/** True until the player finishes the guide or says they know the game. */
export async function shouldOfferTutorial(): Promise<boolean> {
  const flags = await AsyncStorage.multiGet([offerKey, guideKey]).catch(
    () => [],
  );
  return flags.every(([, value]) => value !== "1");
}

export function dismissTutorialOffer(): Promise<void> {
  return AsyncStorage.setItem(offerKey, "1").catch(() => {});
}

export async function completeLesson(
  id: string,
  finishedGuide: boolean,
): Promise<void> {
  const flags: [string, string][] = [[prefix + id, "1"]];
  if (finishedGuide) flags.push([guideKey, "1"]);
  await AsyncStorage.multiSet(flags).catch(() => {});
}

/** Marks the guide finished without marking the skipped lessons done. */
export function finishGuide(): Promise<void> {
  return AsyncStorage.setItem(guideKey, "1").catch(() => {});
}

export async function completedLessons(): Promise<Set<string>> {
  const flags = await AsyncStorage.multiGet(
    Object.keys(lessonTitles).map((id) => prefix + id),
  ).catch(() => []);
  return new Set(
    flags
      .filter(([, value]) => value === "1")
      .map(([key]) => key.slice(prefix.length)),
  );
}

export interface GuideProgress {
  done: Set<string>;
  /** Index in `guideIds` of the first lesson not done; 0 once all are done. */
  next: number;
  /** At least one lesson is done, or a first game is in progress. */
  started: boolean;
  /** Every lesson of the guide is done. */
  complete: boolean;
}

export async function guideProgress(): Promise<GuideProgress> {
  const [done, game] = await Promise.all([
    completedLessons(),
    AsyncStorage.getItem(gameKey).catch(() => null),
  ]);
  const first = guideIds.findIndex((id) => !done.has(id));
  return {
    done,
    next: Math.max(first, 0),
    started: guideIds.some((id) => done.has(id)) || game !== null,
    complete: first === -1,
  };
}

// A newly mounted screen must see the last move, even if its write is in flight.
let pending: Promise<unknown> = Promise.resolve();

/** Saves the first game after an action; a finished game clears the save. */
export function saveFirstGame(state: GameState): Promise<void> {
  const write = pending
    .then(() =>
      state.phase === "gameOver"
        ? AsyncStorage.removeItem(gameKey)
        : AsyncStorage.setItem(gameKey, serialize(state)),
    )
    .catch(() => {});
  pending = write;
  return write;
}

export function loadFirstGame(): Promise<GameState | null> {
  const read = pending
    .then(async () => {
      const raw = await AsyncStorage.getItem(gameKey);
      if (raw === null) return null;
      try {
        return gameStateSchema.parse(deserialize(raw));
      } catch {
        await AsyncStorage.removeItem(gameKey);
        return null;
      }
    })
    .catch(() => null);
  pending = read;
  return read;
}
