import { parseReplayPosition } from "@shaxda/board";

// The replay position lives in the ?a= query parameter. The first one wins.
export function readReplayPosition(url: URL, total: number): number {
  return parseReplayPosition(url.searchParams.get("a"), total);
}

export function replayPositionUrl(url: URL, position: number): URL {
  const result = new URL(url);
  if (position === 0) {
    result.searchParams.delete("a");
  } else {
    result.searchParams.set("a", String(position));
  }
  return result;
}
