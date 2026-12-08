// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { quickMatch } from "@shaxda/i18n/quick-match";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { history, type History } from "./client";
import { useRecords, useResource } from "./resource";
import { useBlocks } from "@/features/moderation/blocks";
import {
  Button,
  Card,
  Heading,
  Metric,
  Nav,
  Page,
  Person,
  RatingLabel,
  ReadView,
  Words,
  computeStreak,
  formatDuration,
  formatMatchDate,
  historyCopy as copy,
  styles,
} from "./ui";

const filters = [
  "all",
  "wins",
  "losses",
  "draws",
  "rated",
  "friendly",
] as const;
function Summary({ data }: { data: NonNullable<History["summary"]> }) {
  const streak = computeStreak(data.recent);
  return (
    <Card>
      <Heading>{copy.summary.caption}</Heading>
      <Metric label={copy.summary.games} value={data.games} />
      <Words>
        {(["win", "loss", "draw"] as const)
          .map(
            (k, i) =>
              copy.row.outcome[k] +
              " " +
              [data.wins, data.losses, data.draws][i],
          )
          .join(" · ")}
      </Words>
      <Metric
        label={copy.summary.winRate}
        value={new Intl.NumberFormat("so-SO", {
          style: "percent",
          maximumFractionDigits: 1,
        }).format(data.wins / data.games)}
      />
      {streak && (
        <Metric
          label={copy.summary.streak}
          value={copy.streak[streak.result].replace(
            "{n}",
            String(streak.length) + (streak.capped ? "+" : ""),
          )}
        />
      )}
      <Metric
        label={copy.summary.form}
        value={data.recent.map((r) => copy.row.outcome[r]).join(" · ")}
      />
    </Card>
  );
}
// No saved game at all: there is nothing to filter, so the page invites a
// first game. An empty filter over saved games keeps the filters instead.
function noSavedGames(page: History) {
  return (
    page.rows.length === 0 &&
    (page.summary?.games === 0 || page.filter === "all")
  );
}
export default function HistoryScreen() {
  const read = useRecords();
  useBlocks(true);
  const [filter, setFilter] = useState<History["filter"]>("all");
  const [cursor, setCursor] = useState<string>();
  const load = useCallback(
    () => read(history, { query: { filter, cursor } }),
    [read, filter, cursor],
  );
  // The last page read in this session decides whether there is anything to
  // filter, so the filters stay in place while another filter loads.
  const { value, retry, previous } = useResource(load, read);
  const known = value.kind === "ready" ? value.data : previous;
  return (
    <Page>
      <Heading>{copy.title}</Heading>
      {known && !noSavedGames(known) && (
        <View accessibilityLabel={copy.filters.label} style={styles.row}>
          {filters.map((f) => (
            <Button
              key={f}
              label={copy.filters[f]}
              selected={f === filter}
              onPress={() => {
                setFilter(f);
                setCursor(undefined);
              }}
            />
          ))}
        </View>
      )}
      <ReadView resource={value} retry={retry}>
        {(page) => (
          <>
            {!!page.summary?.games && <Summary data={page.summary} />}
            {noSavedGames(page) ? (
              <>
                <Words>{copy.empty.title}</Words>
                <Nav
                  primary
                  testID="history-play"
                  href="/quickmatch"
                  label={quickMatch.start}
                />
              </>
            ) : (
              page.rows.length === 0 && <Words>{copy.emptyFiltered}</Words>
            )}
            {page.rows.map((row) => (
              <Card key={row.id}>
                <Person participant={row.opponent} />
                <Heading>{copy.row.outcome[row.result]}</Heading>
                <Words>
                  {copy.endReasons[row.onlineEndReason ?? row.endReason]}
                </Words>
                {row.mode === "quick" && <Words>{copy.row.quick}</Words>}
                <RatingLabel match={row} />
                <Metric
                  label={copy.row.playedAt}
                  value={formatMatchDate(row.endedAt)}
                />
                <Metric
                  label={copy.row.duration}
                  value={formatDuration(row.endedAt - row.startedAt)}
                />
                <Metric
                  label={copy.row.pieces}
                  value={row.piecesLeft + " – " + row.opponentPiecesLeft}
                />
                <Nav
                  href={{ pathname: "/match/[id]", params: { id: row.id } }}
                  label={copy.row.view}
                />
              </Card>
            ))}
            {page.nextCursor && (
              <Button
                label={copy.older}
                onPress={() => setCursor(page.nextCursor ?? undefined)}
              />
            )}
          </>
        )}
      </ReadView>
      {cursor && (
        <Button label={copy.first} onPress={() => setCursor(undefined)} />
      )}
    </Page>
  );
}
