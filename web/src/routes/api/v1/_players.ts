import { resolveProfile } from "@shaxda/db";

/**
 * Resolves a username the way the profile route does: a current alias
 * follows to its account, a retired, pending or unknown name is null.
 */
export async function resolvePlayer(
  db: App.Platform["env"]["DB"],
  username: string,
): Promise<{ userId: string; username: string } | null> {
  let outcome = await resolveProfile(db, username);
  if (outcome.kind === "alias")
    outcome = await resolveProfile(db, outcome.currentUsername);
  return outcome.kind === "current"
    ? { userId: outcome.userId, username: outcome.profile.username }
    : null;
}
