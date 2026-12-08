import { BASE_EQUIPPED, canEquipCosmetic } from "@shaxda/shared";
import {
  equippedSchema,
  type Equipped,
  type OwnerProgress,
} from "@shaxda/shared/progression-view";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { subscribeSession, webOrigin } from "@/auth/session";
import { getAuthTokenSource } from "@/net/session";
import { ApiError, requestApi } from "@/net/web";

type Collection = {
  access: "loading" | "owner" | "guest";
  equipped: Equipped;
  progress:
    | (Pick<OwnerProgress, "level"> &
        Partial<Pick<OwnerProgress, "dhibco" | "nextAt" | "title">>)
    | null;
  busy: boolean;
  notice: "offline" | "unavailable" | "chosen" | null;
};
const initial: Collection = {
  access: "loading",
  equipped: BASE_EQUIPPED,
  progress: null,
  busy: false,
  notice: null,
};
const cached = z.object({ session: z.string(), equipped: equippedSchema });
const storageKey = "shaxda:collection:v1:" + webOrigin;

let snapshot = initial;
const listeners = new Set<() => void>();
let writes = Promise.resolve();
type Session = {
  fingerprint?: string;
  reading?: Promise<void>;
  saving?: Promise<void>;
};
let current: Session | undefined;

function publish(patch: Partial<Collection>) {
  snapshot = { ...snapshot, ...patch };
  for (const listener of listeners) listener();
}

function deviceStorage() {
  const storage =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Resolve native storage inside the error boundary, as in feel/preferences.
    require("@react-native-async-storage/async-storage") as typeof import("@react-native-async-storage/async-storage");
  return storage.default;
}

function confirm(
  session: Session,
  equipped: Equipped,
  patch: Partial<Collection>,
) {
  if (session !== current) return;
  publish({ ...patch, equipped });
  if (!session.fingerprint) return;
  const value = JSON.stringify({ session: session.fingerprint, equipped });
  writes = writes
    .then(async () => {
      await deviceStorage().setItem(storageKey, value);
    })
    .catch(() => {
      /* Keep the confirmed in-memory pair if storage is full. */
    });
  return writes;
}

function failure(error: unknown): Collection["notice"] {
  return error instanceof ApiError || error instanceof z.ZodError
    ? "unavailable"
    : "offline";
}

async function readProgress(session: Session) {
  try {
    // The title rides along for the Adiga profile card; no extra request.
    const { equipped, level, dhibco, nextAt, title } =
      await requestApi("progress");
    await confirm(session, equipped, {
      progress: { level, dhibco, nextAt, title },
      notice: null,
    });
  } catch (error) {
    if (session === current) publish({ notice: failure(error) });
  }
}

async function restore(session: Session) {
  try {
    const token = await getAuthTokenSource().getToken();
    if (session !== current) return;
    if (!token) {
      publish({ access: "guest" });
      return;
    }
    publish({ access: "owner" });
    // Scope the single device cache to this restored credential without
    // copying the bearer to AsyncStorage or needing an online account read.
    try {
      session.fingerprint = await digestStringAsync(
        CryptoDigestAlgorithm.SHA256,
        token,
      );
      await writes;
      const raw = await deviceStorage().getItem(storageKey);
      if (raw) {
        const entry = cached.parse(JSON.parse(raw));
        if (entry.session === session.fingerprint && session === current) {
          publish({ equipped: entry.equipped });
        }
      }
    } catch {
      /* Missing or invalid cache: continue with the server read. */
    }
    if (session === current) await readProgress(session);
  } catch (error) {
    if (session === current) publish({ notice: failure(error) });
  }
}

function read(session: Session, task: () => Promise<void>) {
  publish({ busy: true });
  session.reading = task().finally(() => {
    session.reading = undefined;
    if (session === current) publish({ busy: false });
  });
  return session.reading;
}

function changeSession() {
  const session: Session = {};
  current = session;
  publish(initial);
  void read(session, () => restore(session));
}

/** Also safe to call immediately after initializeAuth at app startup. */
export function startEquippedSkin() {
  if (!current) {
    subscribeSession(changeSession);
    changeSession();
  }
}

export async function refreshCollection() {
  startEquippedSkin();
  const session = current!;
  if (session.saving) await session.saving;
  if (session !== current) return;
  if (session.reading) return session.reading;
  if (snapshot.access === "loading")
    return read(session, () => restore(session));
  if (snapshot.access === "owner")
    return read(session, () => readProgress(session));
}

export async function equipCosmetic<K extends keyof Equipped>(
  kind: K,
  id: Equipped[K],
) {
  const session = current;
  const { access, progress, equipped, busy } = snapshot;
  if (
    !session ||
    busy ||
    access !== "owner" ||
    progress?.dhibco === undefined ||
    !canEquipCosmetic(progress.level, kind, id) ||
    equipped[kind] === id
  )
    return;
  publish({ busy: true, notice: null });
  // requestApi validates the full pair, success payload and error envelope
  // with the frozen endpoint descriptor. Never apply an optimistic choice.
  session.saving = (async () => {
    try {
      // Wait for any queued sign-out/sign-in before the net client takes
      // its bearer. A press from the previous owner must expire with it.
      if (!(await getAuthTokenSource().getToken()) || session !== current)
        return;
      const saved = await requestApi("equipCosmetics", {
        body: { ...equipped, [kind]: id },
      });
      await confirm(session, saved.equipped, { notice: "chosen" });
    } catch (error) {
      if (session !== current) return;
      if (
        error instanceof ApiError &&
        (error.code === "cosmeticLocked" ||
          error.code === "progressionDisabled")
      ) {
        await readProgress(session);
      } else {
        publish({ notice: failure(error) });
      }
    }
  })().finally(() => {
    session.saving = undefined;
    if (session === current) publish({ busy: false });
  });
  return session.saving;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  startEquippedSkin();
  return () => {
    listeners.delete(listener);
  };
}

export function useCollection() {
  return useSyncExternalStore(subscribe, () => snapshot);
}
export function useEquippedSkin() {
  return useSyncExternalStore(subscribe, () => snapshot.equipped);
}
