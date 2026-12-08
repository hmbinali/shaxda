// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { quickMatch } from "@shaxda/i18n/quick-match";
import { profile as copy } from "@shaxda/i18n/records";
import { Redirect } from "expo-router";
import { messages } from "@shaxda/i18n";
import { useCallback, useMemo } from "react";
import { profile, type Profile } from "./client";
import { useRecords, useResource } from "./resource";
import {
  Button,
  Card,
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
  ratingChange,
  so,
} from "./ui";
import { RecordCounts } from "./LeaderboardScreen";
import { RatingChart, HeadToHead, type Days } from "./RatingChart";
import { Alert } from "react-native";
import { moderation } from "@shaxda/i18n/moderation";
import { saveBlock, useBlocks } from "@/features/moderation/blocks";
import { confirmBlock, reportPlayer } from "@/features/moderation/actions";

// UGC safety §4.1 and §5.2: report or block from someone else's profile.
function ProfileModeration({
  username,
  blocked,
  canBlock,
}: {
  username: string;
  blocked: boolean;
  canBlock: boolean;
}) {
  async function block() {
    if (!(await confirmBlock())) return;
    if ((await saveBlock(username, true)) === "limit")
      Alert.alert(moderation.blockLimit);
  }
  if (blocked)
    return (
      <Card>
        <Heading>{moderation.blockedName}</Heading>
        <Words>{moderation.blockedProfile}</Words>
        <Button
          testID="profile-unblock"
          label={moderation.unblock}
          onPress={() => void saveBlock(username, false)}
        />
      </Card>
    );
  return (
    <Card>
      <Button
        testID="profile-report"
        label={moderation.report}
        onPress={() =>
          void reportPlayer({
            name: "@" + username,
            target: { kind: "account", username },
            context: "profile",
          })
        }
      />
      {canBlock && (
        <Button
          testID="profile-block"
          label={moderation.block}
          onPress={() => void block()}
        />
      )}
    </Card>
  );
}

function PublicStats({ stats }: { stats: Profile["stats"] }) {
  const text = copy.stats;
  if (stats.kind === "none") return null;
  if (stats.kind === "incomplete")
    return (
      <Card>
        <Heading>{text.title}</Heading>
        <Words>
          {text.incomplete.replace("{n}", String(stats.missingGames))}
        </Words>
      </Card>
    );
  const numbers = [
    [text.captures, stats.captures],
    [text.capturesPerGame, stats.capturesPerGame],
    [text.jare, stats.jare],
    [text.repeatedJare, stats.repeatedJare],
    [text.averageDuration, formatDuration(stats.averageDurationMs)],
    [
      text.fastestWin,
      stats.fastestWinMs === null
        ? text.noBoardWin
        : formatDuration(stats.fastestWinMs),
    ],
    [text.wins.starter, stats.winsByStartingSeat.started],
    [text.wins.second, stats.winsByStartingSeat.otherStarted],
    [text.wins.withAdvantage, stats.winsByFirstAdvantage.own],
    [text.wins.withoutAdvantage, stats.winsByFirstAdvantage.opponent],
    [text.wins.advantageUndecided, stats.winsByFirstAdvantage.undecided],
    [text.wins.comeback, stats.comebackWins],
    [text.draws.drawTermination, stats.drawsByType.drawTermination],
    [
      h.endReasons.forcedJareSpaceMaking,
      stats.drawsByType.forcedJareSpaceMaking,
    ],
    [h.endReasons.bothBlocked, stats.drawsByType.bothBlocked],
  ] as const;
  return (
    <Card>
      <Heading>{text.title}</Heading>
      {numbers.map(([label, value]) => (
        <Metric key={label} label={label} value={value} />
      ))}
      <Words>{text.durationNote}</Words>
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
  const blocks = useBlocks(true);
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
          const blocked =
            !data.isOwner && blocks.names.has(data.profile.username);
          if (blocked)
            return (
              <ProfileModeration
                username={data.profile.username}
                blocked
                canBlock={blocks.available}
              />
            );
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
                <Heading>{copy.overview.title}</Heading>
                {record.kind === "notRated" ? (
                  // One line, and for the owner a way to get a first rating.
                  <>
                    <Words>{copy.overview.notRated}</Words>
                    {data.isOwner && (
                      <Nav
                        primary
                        testID="profile-play"
                        href="/quickmatch"
                        label={quickMatch.start}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <Words>{copy.overview.explainer}</Words>
                    <Metric
                      label={so.rating.label}
                      value={
                        record.rating +
                        (record.provisional
                          ? " · " + so.rating.provisional
                          : "")
                      }
                    />
                    <Metric label={copy.overview.peak} value={record.peak} />
                    <Metric
                      label={copy.overview.rank}
                      value={record.rank ?? copy.overview.notRanked}
                    />
                    {record.rank === null && (
                      <Words>{copy.overview.rankRule}</Words>
                    )}
                    <Metric label={copy.overview.games} value={record.games} />
                    <RecordCounts record={record} />
                    <Metric
                      label={h.summary.winRate}
                      value={record.winRatePercent + "%"}
                    />
                    <Metric
                      label={copy.overview.bestStreak}
                      value={record.bestWinStreak}
                    />
                  </>
                )}
              </Card>
              {!data.isOwner && (
                <ProfileModeration
                  username={data.profile.username}
                  blocked={false}
                  canBlock={blocks.available}
                />
              )}
              <RatingChart
                history={data.ratingHistory}
                days={days}
                onChange={onDaysChange}
                busy={value.kind === "loading"}
              />
              <HeadToHead data={data} />
              {/* An unrated profile with no games already says so above. */}
              {(record.kind === "rated" || data.matches.length > 0) && (
                <Heading>{copy.matches.title}</Heading>
              )}
              {record.kind === "rated" && !data.matches.length && (
                <Words>{copy.matches.empty}</Words>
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
              {data.isOwner && (
                <Nav href="/history" label={copy.matches.history} />
              )}
              <PublicStats stats={data.stats} />
            </>
          );
        }}
      </ReadView>
    </Page>
  );
}
