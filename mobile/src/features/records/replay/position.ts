import { parseReplayPosition } from "@shaxda/board";

// Expo Router exposes repeated query parameters in order. H3 uses the first.
export function readPosition(
  value: string | string[] | undefined,
  total: number,
) {
  return parseReplayPosition(Array.isArray(value) ? value[0] : value, total);
}
