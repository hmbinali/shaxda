import { readOwnerSettings } from "@shaxda/db";
import {
  allowedGoogleAvatarUrl,
  avatarColorForUserId,
  avatarInitial,
  nextUsernameChangeAt,
  suggestUsernames,
} from "@shaxda/shared";
import { meEndpoints } from "@shaxda/shared/api";
import { database, owner, reject, route } from "../_http";

export const GET = route(meEndpoints[0], async (event) => {
  if (event.locals.pendingDeletion)
    return {
      status: "pendingDeletion",
      dueAt: event.locals.pendingDeletion.dueAt,
    };
  const { user } = owner(event.locals);
  const row = await readOwnerSettings(database(event), user.id);
  if (!row) reject("signed-out");
  if (row.deletion_due_at !== null)
    return { status: "pendingDeletion", dueAt: row.deletion_due_at };

  const imageUrl = allowedGoogleAvatarUrl(row.image);
  const avatarColor = avatarColorForUserId(user.id);
  if (row.username === null)
    return {
      status: "incomplete",
      email: row.email,
      registration: { imageUrl, avatarColor },
      suggestions: suggestUsernames(row.email),
    };
  const eligibleAt =
    row.username_changed_at === null
      ? 0
      : nextUsernameChangeAt(new Date(row.username_changed_at)).getTime();
  return {
    status: "complete",
    settings: {
      username: row.username,
      avatarMode: row.avatar_mode,
      imageUrl,
      avatarColor,
      initial: avatarInitial(row.username),
      email: row.email,
      joinedAt: row.created_at,
      nextChangeAt: eligibleAt > Date.now() ? eligibleAt : null,
    },
  };
});
