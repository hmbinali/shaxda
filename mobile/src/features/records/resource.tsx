import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createRecordsClient,
  RecordsError,
  type RecordsTransport,
} from "./client";
import { fixtureTransport } from "./fixtures";

export type RecordsClient = ReturnType<typeof createRecordsClient>;
const offline: RecordsTransport = async () => {
  throw new RecordsError("service-unavailable");
};
const RecordsContext = createContext(
  createRecordsClient(__DEV__ ? fixtureTransport() : offline),
);

// Change the provider key when the session changes to discard private screen state.
export function RecordsProvider({
  client,
  children,
}: {
  client: RecordsClient;
  children: ReactNode;
}) {
  return (
    <RecordsContext.Provider value={client}>{children}</RecordsContext.Provider>
  );
}
export function useRecords() {
  return useContext(RecordsContext);
}

export type Resource<T> =
  | { kind: "loading" }
  | { kind: "error"; code: string }
  | { kind: "ready"; data: T };
export function useResource<T>(load: () => Promise<T>, scope?: object) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    attempt: number;
    scope?: object;
    value: Resource<T>;
  }>();
  useEffect(() => {
    let current = true;
    load().then(
      (data) => {
        if (current)
          setResult({ load, attempt, scope, value: { kind: "ready", data } });
      },
      (error: unknown) => {
        if (current)
          setResult({
            load,
            scope,
            attempt,
            value: {
              kind: "error",
              code:
                error instanceof RecordsError
                  ? error.code
                  : "service-unavailable",
            },
          });
      },
    );
    return () => {
      current = false;
    };
  }, [load, attempt, scope]);
  return {
    value:
      result?.load === load && result.attempt === attempt
        ? result.value
        : ({ kind: "loading" } as const),
    previous:
      scope && result?.scope === scope && result.value.kind === "ready"
        ? result.value.data
        : undefined,
    retry: () => setAttempt((n) => n + 1),
  };
}
