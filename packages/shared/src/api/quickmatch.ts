// K1 §3.2 specifies its own frame family. Room schemas apply after handoff.
import {
  joinRoomClientMessageSchema,
  matchStatusServerMessageSchema,
  onlineIdentityTicketResponseSchema,
  protocolVersion,
} from "../schemas";
import { RATED_DISCLOSURE_V } from "../rated-play";

export const quickMatchSocket = {
  path: "/queue/ws",
  protocolVersion,
  disclosureVersion: RATED_DISCLOSURE_V,
  ticketPath: "/api/online/identity",
  ticketResponse: onlineIdentityTicketResponseSchema,
  roomJoin: joinRoomClientMessageSchema,
  roomStatus: matchStatusServerMessageSchema,
  spec: "K1 §3.1–3.2, §3.7",
} as const;
