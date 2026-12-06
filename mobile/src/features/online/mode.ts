import { messages } from "@shaxda/i18n";
import type { RoomState } from "./roomState";

const copy = messages.so.ratedPlay;
export function roomMode(room: RoomState) {
  const status = room.status;
  const players = room.presence?.players;
  const accounts =
    players?.A?.kind === "account" && players?.B?.kind === "account";
  const requested = status?.ratedRequest === true;
  const quick = status?.mode === "quick";
  const rematch = (room.rematch?.matchNumber ?? 1) > 1;
  const consent = status?.consent;
  const agreed = consent?.A === true && consent.B === true;
  const declined = consent?.A === false || consent?.B === false;
  const beforePlay = status?.rated === null && room.state?.phase !== "gameOver";
  const voting =
    accounts &&
    requested &&
    !quick &&
    !rematch &&
    beforePlay &&
    !!consent &&
    room.connection === "connected" &&
    !room.disabled &&
    !room.outdated;
  const warn =
    accounts &&
    requested &&
    !quick &&
    !rematch &&
    beforePlay &&
    !agreed &&
    !declined &&
    !room.disabled;
  function label() {
    if (!status) return null;
    if (quick) return copy.lobby.quick;
    if (!room.presence?.started)
      return requested ? copy.mode.rated : copy.mode.friendly;
    if (!accounts) return requested ? copy.lobby.needsAccounts : null;
    if (!requested) return copy.mode.friendly;
    if (status.rated === true || (beforePlay && agreed))
      return copy.lobby.agreed;
    if (room.disabled) return messages.so.onlineGame.errors.ratedPlayDisabled;
    if (rematch) return copy.rematch.startedFriendly;
    if (declined) return copy.lobby.declined;
    return status.rated === false
      ? copy.lobby.startedUnagreed
      : copy.lobby.pending;
  }
  return { accounts, requested, quick, voting, warn, label: label() };
}
