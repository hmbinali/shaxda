import { QueueClient } from "./client";
import {
  openQueueSocket,
  readQueueEntry,
  type AuthTokenSource,
} from "./transport";

export const quickMatchClient = new QueueClient(openQueueSocket);
let session: (() => AuthTokenSource) | undefined;

// The integrator supplies @/net/session's getAuthTokenSource at app startup.
export function configureQuickMatchSession(source: () => AuthTokenSource) {
  session = source;
}

export function loadQueueEntry() {
  return session
    ? readQueueEntry(session())
    : Promise.resolve({ kind: "signedOut" } as const);
}
