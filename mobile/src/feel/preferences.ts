import { useSyncExternalStore } from "react";

const keys = {
  sound: "shaxda:sound-enabled:v1",
  haptics: "shaxda:haptics-enabled:v1",
} as const;
type Setting = keyof typeof keys;
type Preferences = Readonly<Record<Setting, boolean>>;

let snapshot: Preferences = { sound: true, haptics: true };
const listeners = new Set<() => void>();
const edited = new Set<Setting>();
let ready = false;
let loading: Promise<void> | undefined;
let writing = Promise.resolve();

function deviceStorage() {
  const storage =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Resolve inside the native storage error boundary.
    require("@react-native-async-storage/async-storage") as typeof import("@react-native-async-storage/async-storage");
  return storage.default;
}

function publish(next: Preferences) {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function loadFeelPreferences(): Promise<void> {
  return (loading ??= (async () => {
    try {
      const storage = deviceStorage();
      const saved = new Map(await storage.multiGet(Object.values(keys)));
      const next = { ...snapshot };
      for (const key of Object.keys(keys) as Setting[]) {
        if (!edited.has(key)) next[key] = saved.get(keys[key]) !== "false";
      }
      publish(next);
    } catch {
      // In-memory controls still work if device storage is unavailable.
    } finally {
      ready = true;
    }
  })());
}

export function feedbackEnabled(key: Setting): boolean {
  if (!ready && !edited.has(key)) {
    void loadFeelPreferences();
    return false;
  }
  return snapshot[key];
}

export function setPreference(key: Setting, enabled: boolean) {
  edited.add(key);
  publish({ ...snapshot, [key]: enabled });
  // Serialize rapid toggles so an older write cannot win after relaunch.
  writing = writing
    .then(async () => {
      const storage = deviceStorage();
      await storage.setItem(keys[key], String(enabled));
    })
    .catch(() => {});
  return writing;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadFeelPreferences();
  return () => {
    listeners.delete(listener);
  };
}
export function useFeelPreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => snapshot);
}
