// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { appRecords } from "@shaxda/i18n/app-records";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { leaderboard as copy } from "@shaxda/i18n/records";
import { useCallback, useState } from "react";
import { View } from "react-native";
import {
  active,
  leaderboard,
  ownerPeriodPoints,
  standing,
  type PeriodBoard,
  type Ranking,
  type Standing,
} from "./client";
import { useRecords, useResource } from "./resource";
import { useBlocks } from "@/features/moderation/blocks";
import {
  Button,
  formatLocalDateTime,
  Card,
  Heading,
  IdentityRow,
  Metric,
  Nav,
  Note,
  Page,
  PageError,
  Progress,
  ReadView,
  Words,
  historyCopy as h,
  so,
  styles,
} from "./ui";

type Row = Ranking["rows"][number];
const boardCopy = so.progression.board;
const filters = ["day", "week", "month", "all"] as const;
type Filter = (typeof filters)[number];
// R3: a place on the all-time board needs ten rated games.
const RANKED_GAMES = 10;
export function Form({ form }: { form: Row["form"] }) {
  if (!form.length) return null;
  return (
    <Metric
      label={copy.form.label}
      value={form.map((r) => h.row.outcome[r]).join(" · ")}
    />
  );
}
export function RecordCounts({
  record,
}: {
  record: Pick<Row, "wins" | "losses" | "draws" | "streak" | "form">;
}) {
  return (
    <>
      <Words>
        {[
          h.row.outcome.win + " " + record.wins,
          h.row.outcome.loss + " " + record.losses,
          h.row.outcome.draw + " " + record.draws,
        ].join(" · ")}
      </Words>
      {record.streak && (
        <Metric
          label={h.summary.streak}
          value={h.streak[record.streak.kind].replace(
            "{n}",
            String(record.streak.length),
          )}
        />
      )}
      <Form form={record.form} />
    </>
  );
}
function RankedPlayer({ row }: { row: Row | PeriodBoard["rows"][number] }) {
  const profile =
    "avatar" in row
      ? {
          username: row.username,
          avatarMode: row.avatar.mode,
          imageUrl: row.avatar.imageUrl,
          avatarColor: row.avatar.color,
          initial: row.avatar.initial,
        }
      : row;
  return (
    <Card>
      <IdentityRow profile={profile} />
      <Metric label={copy.columns.rank} value={"#" + row.rank} />
      {"dhibco" in row ? (
        <Metric label={so.progression.points.label} value={row.dhibco} />
      ) : (
        <Metric label={so.rating.label} value={row.rating} />
      )}
      {row.title && <Words>{so.progression.title[row.title]}</Words>}
      <Metric
        label={copy.columns.games}
        value={"games" in row ? row.games : row.ratedGames}
      />
      {"form" in row && <RecordCounts record={row} />}
    </Card>
  );
}
/** One update time for the page, in the phone's own time zone. */
function Updated({ asOf }: { asOf: number }) {
  return (
    <Note>
      {appRecords.leaderboard.updatedAt.replace(
        "{time}",
        formatLocalDateTime(asOf),
      )}
    </Note>
  );
}
function PersonalStanding({ data }: { data: Standing }) {
  if (data.status === "signedOut")
    return (
      <Card>
        <Words>{copy.me.signedOut}</Words>
        <Nav
          href={data.account ? "/account/delete" : "/login"}
          label={
            data.account ? so.topBar.pendingDeletion : so.pages.login.title
          }
        />
      </Card>
    );
  if (data.status === "incomplete")
    return <Nav href="/register" label={copy.me.incomplete} />;
  const me = data.standing;
  if (me.kind === "ranked")
    return (
      <>
        <Words>{copy.me.rank.replace("{rank}", String(me.rank))}</Words>
        <Heading>{copy.me.around}</Heading>
        {[...me.above, me.row, ...me.below].map((row) => (
          <RankedPlayer key={row.rank} row={row} />
        ))}
      </>
    );
  return (
    <Card>
      <Words>{copy.me.unranked}</Words>
      {/* Too few games is shown as progress; the other reasons stay in words. */}
      {me.reasons.includes("tooFewGames") ? (
        <Progress
          label={copy.columns.games}
          value={me.ratedGames}
          of={RANKED_GAMES}
        />
      ) : (
        <Metric label={copy.columns.games} value={me.ratedGames} />
      )}
      {me.rating !== null && (
        <Metric
          label={so.rating.label}
          value={
            me.rating +
            (me.provisional ? "? · " + copy.me.provisionalLabel : "")
          }
        />
      )}
      {me.reasons.map(
        (key) =>
          key !== "tooFewGames" && (
            <Words key={key}>{copy.me.reasons[key]}</Words>
          ),
      )}
      <Nav
        primary
        testID="standing-play"
        href="/quickmatch"
        label={quickMatch.start}
      />
    </Card>
  );
}
function EmptyBoard({ title }: { title: string }) {
  return (
    <Card>
      <Heading>{title}</Heading>
    </Card>
  );
}
function AllTimeBoard({
  me,
}: {
  me: ReturnType<typeof useResource<Standing>>;
}) {
  const read = useRecords();
  const [cursor, setCursor] = useState<string>();
  const list = useResource(
    useCallback(() => read(leaderboard, { query: { cursor } }), [read, cursor]),
  );
  const week = useResource(useCallback(() => read(active), [read]));
  const maintenance =
    (list.value.kind === "ready" && list.value.data.maintenance) ||
    (week.value.kind === "ready" && week.value.data.maintenance) ||
    (me.value.kind === "ready" &&
      me.value.data.status === "complete" &&
      me.value.data.maintenance);
  return (
    <PageError of={[list, me, week]}>
      {maintenance && <Words>{copy.maintenance}</Words>}
      <Heading>{copy.me.title}</Heading>
      <ReadView
        resource={me.value}
        retry={me.retry}
        loadingLabel={copy.me.loading}
      >
        {(data) => <PersonalStanding data={data} />}
      </ReadView>
      <Heading>{copy.title}</Heading>
      <ReadView resource={list.value} retry={list.retry}>
        {(page) => (
          <>
            {!page.rows.length && !cursor && (
              <EmptyBoard title={copy.empty.title} />
            )}
            {cursor && !page.nextCursor && <Words>{copy.endOfList}</Words>}
            {page.rows.map((row) => (
              <RankedPlayer key={row.rank} row={row} />
            ))}
            {page.nextCursor && (
              <Button
                testID="next-ranked-page"
                label={copy.next}
                onPress={() => setCursor(page.nextCursor ?? undefined)}
              />
            )}
          </>
        )}
      </ReadView>
      {cursor && (
        <Button label={copy.backToTop} onPress={() => setCursor(undefined)} />
      )}
      <Heading>{copy.active.title}</Heading>
      <Words>{copy.active.note}</Words>
      <ReadView resource={week.value} retry={week.retry}>
        {(data) => (
          <>
            {!data.rows.length && <Words>{so.adminStats.unrecorded}</Words>}
            {data.rows.map((row) => (
              <Card key={row.username}>
                <IdentityRow profile={row} />
                <Words>
                  {copy.active.games.replace("{n}", String(row.games))}
                </Words>
              </Card>
            ))}
          </>
        )}
      </ReadView>
      {list.value.kind === "ready" && <Updated asOf={list.value.data.asOf} />}
      {/* The listing rule is small print: the page leads with the players. */}
      <Note>{copy.intro}</Note>
    </PageError>
  );
}

export default function LeaderboardScreen() {
  const read = useRecords();
  useBlocks(true);
  const [filter, setFilter] = useState<Filter>("all");
  const me = useResource(useCallback(() => read(standing), [read]));
  const username =
    me.value.kind === "ready" && me.value.data.status === "complete"
      ? me.value.data.account.username
      : null;
  // Guud has no progression flag. The public day board also works for guests.
  const period = useResource(
    useCallback(
      () => read.periodBoard(filter === "all" ? "day" : filter),
      [read, filter],
    ),
  );
  const published = period.value.kind === "ready" ? period.value.data : null;
  const publicDisabled = published?.state === "disabled";
  const own = useResource(
    useCallback(
      () =>
        filter !== "all" && username && !publicDisabled
          ? read(ownerPeriodPoints, { query: { period: filter } })
          : Promise.resolve(null),
      [read, filter, username, publicDisabled],
    ),
  );
  const disabled =
    publicDisabled ||
    (own.value.kind === "error" && own.value.code === "progressionDisabled");
  const selected = disabled ? "all" : filter;
  const showPeriodFilters =
    !disabled && (filter !== "all" || period.value.kind !== "loading");
  const ownRank = published?.board.rows.find(
    (row) => row.username === username,
  )?.rank;
  return (
    <Page>
      <Heading>{so.progression.tabs.rank}</Heading>
      <View style={styles.row}>
        {filters
          .filter((key) => key === "all" || showPeriodFilters)
          .map((key) => (
            <Button
              key={key}
              label={boardCopy.filter[key]}
              selected={key === selected}
              onPress={() => {
                if (key !== selected) setFilter(key);
              }}
            />
          ))}
      </View>
      {selected === "all" ? (
        <AllTimeBoard me={me} />
      ) : (
        <PageError of={[period, me, own]}>
          <ReadView
            resource={me.value.kind === "ready" ? own.value : me.value}
            retry={me.value.kind === "ready" ? own.retry : me.retry}
            loadingLabel={copy.me.loading}
          >
            {(totals) =>
              totals && (
                <>
                  <Heading>{boardCopy.yourPlace}</Heading>
                  <Card>
                    {ownRank !== undefined && (
                      <Metric label={copy.columns.rank} value={"#" + ownRank} />
                    )}
                    <Metric
                      label={so.progression.points.label}
                      value={totals.dhibco}
                    />
                    <Metric label={copy.columns.games} value={totals.games} />
                  </Card>
                </>
              )
            }
          </ReadView>
          <Heading>{boardCopy.heading[selected]}</Heading>
          <ReadView resource={period.value} retry={period.retry}>
            {({ board, state }) => (
              <>
                {state === "ratings-updating" && (
                  <Words>{copy.maintenance}</Words>
                )}
                {!board.rows.length && <EmptyBoard title={boardCopy.empty} />}
                {board.rows.map((row) => (
                  <RankedPlayer key={row.rank} row={row} />
                ))}
                <Updated asOf={board.asOf} />
              </>
            )}
          </ReadView>
        </PageError>
      )}
    </Page>
  );
}
