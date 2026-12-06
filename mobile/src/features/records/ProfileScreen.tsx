// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { Redirect } from "expo-router";
import { messages } from "@shaxda/i18n";
import { useCallback, useMemo } from "react";
import { profile, type Profile } from "./client";
import { useRecords, useResource } from "./resource";
import {
  Card,
  comebackLabel,
  Heading,
  IdentityRow,
  Metric,
  Nav,
  Page,
  Person,
  ReadView,
  Words,
  formatDuration,
  formatMatchDate,
  historyCopy as h,
  matchCopy,
  ratingChange,
  so,
} from "./ui";
import { RecordCounts } from "./LeaderboardScreen";
import { RatingChart, HeadToHead, type Days } from "./RatingChart";

type StatsText = Record<
  | "title"
  | "incomplete"
  | "captures"
  | "capturesPerGame"
  | "jare"
  | "repeatedJare"
  | "averageDuration"
  | "durationNote"
  | "fastestWin"
  | "noBoardWin",
  string
> & {
  wins: Record<
    | "starter"
    | "second"
    | "comeback"
    | "withAdvantage"
    | "withoutAdvantage"
    | "advantageUndecided",
    string
  >;
  draws: { drawTermination: string };
};
type ProfileCopy = {
  overview: Record<
    "title" | "explainer" | "peak" | "bestStreak" | "notRanked",
    string
  >;
  matches: { title: string; empty: string };
  stats: StatsText;
};
const copy = so.pages.profile as typeof so.pages.profile & Partial<ProfileCopy>;
function PublicStats({
  stats,
  username,
}: {
  stats: Profile["stats"];
  username: string;
}) {
  if (stats.kind === "none") return null;
  if (stats.kind === "incomplete")
    return (
      <Card>
        <Heading>{copy.stats?.title ?? matchCopy.details.heading}</Heading>
        <Words>
          {copy.stats?.incomplete.replace("{n}", String(stats.missingGames)) ??
            so.adminStats.unrecorded +
              " · " +
              h.summary.games +
              " " +
              stats.missingGames}
        </Words>
      </Card>
    );
  const text = copy.stats;
  const win = h.row.outcome.win;
  const starts = matchCopy.details.startingSeat;
  const advantage = matchCopy.details.firstAdvantage;
  const self = "@" + username;
  const opponent = h.row.opponent;
  const numbers = [
    [text?.captures ?? matchCopy.details.captures, stats.captures],
    [
      text?.capturesPerGame ??
        matchCopy.details.captures + " / " + h.summary.games,
      stats.capturesPerGame,
    ],
    [
      text?.jare ??
        so.pages.learn.sections.find((s) => s.id === "jare")!.navLabel,
      stats.jare,
    ],
    [
      text?.repeatedJare ?? messages.so.boardGallery.fixtureLabels.repeatedJare,
      stats.repeatedJare,
    ],
    [
      text?.averageDuration ?? h.row.duration + " / " + h.summary.games,
      formatDuration(stats.averageDurationMs),
    ],
    [
      text?.fastestWin ?? win + " · ↓ " + h.row.duration,
      stats.fastestWinMs === null
        ? (text?.noBoardWin ?? "—")
        : formatDuration(stats.fastestWinMs),
    ],
    [
      text?.wins.starter ?? [win, starts, self].join(" · "),
      stats.winsByStartingSeat.started,
    ],
    [
      text?.wins.second ?? [win, starts, opponent].join(" · "),
      stats.winsByStartingSeat.otherStarted,
    ],
    [
      text?.wins.withAdvantage ?? [win, advantage, self].join(" · "),
      stats.winsByFirstAdvantage.own,
    ],
    [
      text?.wins.withoutAdvantage ?? [win, advantage, opponent].join(" · "),
      stats.winsByFirstAdvantage.opponent,
    ],
    [
      text?.wins.advantageUndecided ??
        [win, advantage, matchCopy.details.undecided].join(" · "),
      stats.winsByFirstAdvantage.undecided,
    ],
    [text?.wins.comeback ?? comebackLabel(self, opponent), stats.comebackWins],
    [
      text?.draws.drawTermination ?? h.endReasons.drawTermination,
      stats.drawsByType.drawTermination,
    ],
    [
      h.endReasons.forcedJareSpaceMaking,
      stats.drawsByType.forcedJareSpaceMaking,
    ],
    [h.endReasons.bothBlocked, stats.drawsByType.bothBlocked],
  ] as const;
  return (
    <Card>
      <Heading>{text?.title ?? matchCopy.details.heading}</Heading>
      {numbers.map(
        ([label, value]) =>
          label && <Metric key={label} label={label} value={value} />,
      )}
    </Card>
  );
}
export function ProfileScreen({
  username,
  days,
  onDaysChange,
}: {
  username: string;
  days: Days;
  onDaysChange: (days: Days) => void;
}) {
  const read = useRecords();
  const load = useCallback(
    () => read(profile, { params: { username }, query: { days } }),
    [read, username, days],
  );
  // Keep scroll position across windows, but never carry a private comparison
  // across usernames, sessions, or failed access checks.
  const scope = useMemo(() => ({ username, read }), [username, read]);
  const { value, retry, previous } = useResource(load, scope);
  const page =
    value.kind === "loading" && previous
      ? { kind: "ready" as const, data: previous }
      : value;
  return (
    <Page>
      <ReadView resource={page} retry={retry}>
        {(data) => {
          if (data.profile.username !== username)
            return (
              <Redirect
                href={{
                  pathname: "/u/[username]",
                  params: {
                    username: data.profile.username,
                    days: String(days),
                  },
                }}
              />
            );
          const { record } = data;
          return (
            <>
              <Card>
                <IdentityRow profile={data.profile} heading />
                {data.title && (
                  <Words>
                    {so.progression.title[data.title]} ·{" "}
                    {so.progression.level.label.replace(
                      "{n}",
                      String(data.level),
                    )}
                  </Words>
                )}
                {data.dhibco !== undefined && (
                  <Metric
                    label={so.progression.points.label}
                    value={data.dhibco}
                  />
                )}
                {data.ratingsUpdating && <Words>{so.rating.updating}</Words>}
                <Heading>{copy.overview?.title ?? h.filters.rated}</Heading>
                {copy.overview?.explainer && (
                  <Words>{copy.overview.explainer}</Words>
                )}
                {record.kind === "notRated" ? (
                  <Words>{so.rating.unrated}</Words>
                ) : (
                  <>
                    <Metric
                      label={so.rating.label}
                      value={
                        record.rating +
                        (record.provisional
                          ? " · " + so.rating.provisional
                          : "")
                      }
                    />
                    <Metric
                      label={copy.overview?.peak ?? "↑ " + so.rating.label}
                      value={record.peak}
                    />
                    <Metric
                      label={so.progression.board.allTimeRank}
                      value={record.rank ?? copy.overview?.notRanked ?? "—"}
                    />
                    <Metric label={h.summary.games} value={record.games} />
                    <RecordCounts record={record} />
                    <Metric
                      label={h.summary.winRate}
                      value={record.winRatePercent + "%"}
                    />
                    <Metric
                      label={
                        copy.overview?.bestStreak ??
                        "↑ " + h.streak.win.replace("{n}", "").trim()
                      }
                      value={record.bestWinStreak}
                    />
                  </>
                )}
              </Card>
              <RatingChart
                history={data.ratingHistory}
                days={days}
                onChange={onDaysChange}
                busy={value.kind === "loading"}
              />
              <HeadToHead data={data} />
              <Heading>
                {copy.matches?.title ??
                  h.filters.rated + " · " + h.summary.form}
              </Heading>
              {!data.matches.length && (
                <Words>{copy.matches?.empty ?? h.emptyFiltered}</Words>
              )}
              {data.matches.map((match) => (
                <Card key={match.matchId}>
                  <Person participant={match.opponent} />
                  <Metric
                    label={h.row.result}
                    value={h.row.outcome[match.outcome]}
                  />
                  <Words>
                    {h.endReasons[match.reason]} ·{" "}
                    {formatMatchDate(match.endedAt)}
                  </Words>
                  {match.rating && (
                    <Words>
                      {match.rating.kind === "processed"
                        ? ratingChange(match.rating.delta)
                        : messages.so.ratedPlay.status[match.rating.kind]}
                    </Words>
                  )}
                  {match.corrected && match.rating?.kind !== "removed" && (
                    <Words>{so.rating.corrected}</Words>
                  )}
                  <Nav
                    href={{
                      pathname: "/match/[id]",
                      params: { id: match.matchId },
                    }}
                    label={h.row.view}
                  />
                </Card>
              ))}
              {data.isOwner && <Nav href="/history" label={h.title} />}
              <PublicStats
                stats={data.stats}
                username={data.profile.username}
              />
            </>
          );
        }}
      </ReadView>
    </Page>
  );
}
