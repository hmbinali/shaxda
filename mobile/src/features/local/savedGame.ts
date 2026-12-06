import AsyncStorage from "@react-native-async-storage/async-storage";
import { deserialize, serialize, type GameState } from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";

const key = "shaxda:local-game:v1";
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
