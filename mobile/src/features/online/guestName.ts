import { guestDisplayNameSchema } from "@shaxda/shared";

// Kept on this device only, and not tied to an account: it is still there
// after a sign-out.
const key = "shaxda:online:guest-name:v1";

function deviceStorage() {
  const storage =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Resolve native storage inside the error boundary, as in feel/preferences.
    require("@react-native-async-storage/async-storage") as typeof import("@react-native-async-storage/async-storage");
  return storage.default;
}

/** The guest name last used to enter a room, or "" when there is none. */
export async function loadGuestName(): Promise<string> {
  try {
    const saved = guestDisplayNameSchema.safeParse(
      await deviceStorage().getItem(key),
    );
    return saved.success ? saved.data : "";
  } catch {
    return "";
  }
}

/** A failed write is silent: the name is simply typed again next time. */
export async function saveGuestName(name: string): Promise<void> {
  try {
    await deviceStorage().setItem(key, name);
  } catch {
    // Nothing to tell the player.
  }
}
