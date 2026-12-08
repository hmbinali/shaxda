// The signed-in account's block list, kept in memory for the session
// (docs/mobile/release/ugc-safety.md §5.2). Screens that show other players'
// names refresh it when they open; every name renderer reads it.
import { useEffect, useSyncExternalStore } from "react";
import { subscribeSession } from "@/auth/session";
import { ApiError, requestApi } from "@/net/web";

type Snapshot = {
  names: ReadonlySet<string>;
  /** True once the server returned a list, so a block can be saved. */
  available: boolean;
};
const empty: Snapshot = { names: new Set(), available: false };
let snapshot = empty;
let generation = 0;
const listeners = new Set<() => void>();

function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
subscribeSession(() => {
  generation += 1;
  publish(empty);
});

export async function refreshBlocks() {
  const run = ++generation;
  try {
    const list = await requestApi("blockedPlayers");
    if (run === generation)
      publish({
        names: new Set(list.blocked.map((entry) => entry.username)),
        available: true,
      });
  } catch (error) {
    // Signed out, unfinished or pending deletion: there is no list to keep.
    // A server or network failure keeps what the session already knew.
    if (run === generation && error instanceof ApiError && error.status < 500)
      publish(empty);
  }
}

export function isBlocked(username: string | null | undefined) {
  return !!username && snapshot.names.has(username);
}

export function useBlocks(load = false) {
  useEffect(() => {
    if (load) void refreshBlocks();
  }, [load]);
  return useSyncExternalStore(subscribe, () => snapshot);
}

export async function saveBlock(
  username: string,
  blocked: boolean,
): Promise<"saved" | "limit" | "failed"> {
  try {
    const result = await requestApi("setBlock", {
      params: { username },
      body: { blocked },
    });
    const names = new Set(snapshot.names);
    names.delete(username);
    names.delete(result.username);
    if (result.blocked) names.add(result.username);
    publish({ names, available: true });
    return "saved";
  } catch (error) {
    return error instanceof ApiError && error.code === "block-limit"
      ? "limit"
      : "failed";
  }
}
