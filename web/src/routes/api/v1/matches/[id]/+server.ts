import { matchPanels } from "./_panels";
import { matchEndpoints } from "@shaxda/shared/api";
import { participant } from "../../_participant";
import { route } from "../../_http";
import { visibleMatch } from "./_access";

export const GET = route(matchEndpoints[0], async (event, { params }) => {
  const { match, db, viewerSeat } = await visibleMatch(event, params.id);
  const { players, ...details } = match;
  function seat(key: "A" | "B") {
    const { profile, ...facts } = players[key];
    return {
      ...facts,
      participant: participant(profile),
      isViewer: viewerSeat === key,
    };
  }
  return {
    match: details,
    visibility: match.rated ? "public" : "participants",
    viewerSeat,
    players: { A: seat("A"), B: seat("B") },
    ...(await matchPanels(db, match)),
  };
});
