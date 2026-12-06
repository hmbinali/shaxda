import type { PublicProfile } from "@shaxda/db";
import { allowedGoogleAvatarUrl } from "@shaxda/shared";
import { participantFor } from "$lib/history/presentation";

export function participant(profile: PublicProfile | null) {
  return participantFor(
    profile && {
      ...profile,
      imageUrl: allowedGoogleAvatarUrl(profile.imageUrl),
    },
  );
}
