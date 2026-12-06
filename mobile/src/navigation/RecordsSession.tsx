import {
  useLayoutEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { subscribeSession } from "@/auth/session";
import {
  createRecordsClient,
  liveRecordsTransport,
} from "@/features/records/client";
import {
  RecordsProvider,
  type RecordsClient,
} from "@/features/records/resource";
import { webRequest } from "@/net/web";

// webRequest resolves paths at webOrigin() and supplies the active bearer when available.
const liveClient = createRecordsClient(
  liveRecordsTransport((path) => webRequest(path, "GET", undefined, false)),
);

export function RecordsSession({
  children,
  client = liveClient,
}: {
  children: ReactNode;
  client?: RecordsClient;
}) {
  const [generation, setGeneration] = useState(0);
  useLayoutEffect(
    () => subscribeSession(() => setGeneration((n) => n + 1)),
    [],
  );
  return (
    <RecordsProvider key={generation} client={client}>
      {children}
    </RecordsProvider>
  );
}

// Records routes each own a session-keyed provider, so a sign-in or sign-out
// resets their private data without remounting the rest of the app.
export function withRecordsSession<P extends object>(Screen: ComponentType<P>) {
  return function RecordsRoute(props: P) {
    return (
      <RecordsSession>
        <Screen {...props} />
      </RecordsSession>
    );
  };
}
