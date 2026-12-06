// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { useCallback } from "react";
import { matchDetail, matchRating, type Match } from "./client";
import { useRecords, useResource } from "./resource";
import {
  Card,
  Heading,
  Metric,
  Nav,
  Page,
  Person,
  ReadView,
  RatingLabel,
  ShareMatch,
  Words,
  matchCopy as m,
  so,
  seats,
  formatDuration,
  formatMatchDateTime,
  nameOf,
  signed,
  gameCopy,
} from "./ui";
import { routeTitles } from "@/navigation/titles";
import { StatsPanel } from "./StatsPanel";

export function matchResult(data: Match) {
  const { winnerSeat } = data.match;
  return winnerSeat
    ? m.headline.win.replace(
        "{winner}",
        nameOf(data.players[winnerSeat].participant),
      )
    : m.headline.draw;
}
export function endReason(data: Match) {
  const { onlineEndReason, endReason, winnerSeat } = data.match;
  if (onlineEndReason && winnerSeat)
    return m.onlineEndReasons[onlineEndReason].replace(
      "{name}",
      nameOf(data.players[winnerSeat === "A" ? "B" : "A"].participant),
    );
  return gameCopy.result.reasons[endReason];
}
function MatchRating({ data }: { data: Match }) {
  const read = useRecords();
  const id = data.match.id;
  const load = useCallback(
    () => read(matchRating, { params: { id } }),
    [read, id],
  );
  const { value, retry } = useResource(load);
  return (
    <Card>
      <Heading>{so.rating.label}</Heading>
      {value.kind !== "ready" && <RatingLabel match={data.match} />}
      <ReadView resource={value} retry={retry}>
        {(r) => (
          <>
            <RatingLabel
              match={{
                ...data.match,
                ratingDecision: r.status === "pending" ? null : r,
                ratingCorrected: r.corrected,
              }}
            />
            {r.updating && <Words>{so.rating.updating}</Words>}
            {r.status === "processed" &&
              seats.map((s) => (
                <Metric
                  key={s}
                  label={nameOf(data.players[s].participant)}
                  value={
                    r.seats[s].before +
                    " → " +
                    r.seats[s].after +
                    " (" +
                    signed(r.seats[s].delta) +
                    ")" +
                    (r.seats[s].provisional
                      ? " · " + so.rating.provisional
                      : "")
                  }
                />
              ))}
          </>
        )}
      </ReadView>
    </Card>
  );
}
export function MatchScreen({ id }: { id: string }) {
  const read = useRecords();
  const load = useCallback(
    () => read(matchDetail, { params: { id } }),
    [read, id],
  );
  const { value, retry } = useResource(load);
  return (
    <Page>
      <ReadView resource={value} retry={retry}>
        {(data) => {
          const { match, players } = data;
          const d = m.details;
          return (
            <>
              <Heading>{matchResult(data)}</Heading>
              <Words>{endReason(data)}</Words>
              {seats.map((s) => (
                <Card key={s}>
                  <Person participant={players[s].participant} />
                  <Words>
                    {[
                      s,
                      players[s].isViewer && m.youLabel,
                      m.playerResult[players[s].result],
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Words>
                  <Metric label={d.pieces} value={players[s].piecesLeft} />
                  {data.stats.kind === "unavailable" && (
                    <Metric label={d.captures} value={players[s].captured} />
                  )}
                </Card>
              ))}
              <Card>
                <Heading>{d.heading}</Heading>
                <Metric
                  label={d.playedAt}
                  value={formatMatchDateTime(match.endedAt) + " " + d.utc}
                />
                <Metric
                  label={d.duration}
                  value={formatDuration(match.endedAt - match.startedAt)}
                />
                <Metric label={d.mode} value={m.modes[match.mode]} />
                <Metric
                  label={d.startingSeat}
                  value={nameOf(players[match.startingSeat].participant)}
                />
                <Metric
                  label={d.firstAdvantage}
                  value={
                    match.firstAdvantageSeat
                      ? [
                          nameOf(players[match.firstAdvantageSeat].participant),
                          match.firstAdvantageBy &&
                            d.firstAdvantageBy[match.firstAdvantageBy],
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : d.undecided
                  }
                />
                <Metric label={d.actions} value={match.actionCount} />
              </Card>
              {match.rated ? (
                <MatchRating data={data} />
              ) : (
                <RatingLabel match={match} />
              )}
              {data.replay.kind === "ready" ? (
                <Nav
                  href={{ pathname: "/match/[id]/replay", params: { id } }}
                  label={routeTitles["match/[id]/replay"]}
                />
              ) : (
                <Words>
                  {routeTitles["match/[id]/replay"]} ·{" "}
                  {so.adminStats.unrecorded}
                </Words>
              )}
              <StatsPanel data={data} />
              {data.visibility === "public" ? (
                <ShareMatch id={id} label={m.share.action} />
              ) : (
                <Words>{m.privateNote}</Words>
              )}
            </>
          );
        }}
      </ReadView>
    </Page>
  );
}
