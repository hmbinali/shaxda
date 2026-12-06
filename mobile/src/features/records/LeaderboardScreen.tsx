// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { useCallback, useState } from "react";
import {
  active,
  leaderboard,
  standing,
  type Ranking,
  type Standing,
} from "./client";
import { useRecords, useResource } from "./resource";
import {
  Button,
  dayWindowLabel,
  Card,
  Heading,
  IdentityRow,
  Metric,
  Nav,
  Page,
  ReadView,
  Words,
  historyCopy as h,
  so,
} from "./ui";

type BoardCopy = {
  next: string;
  empty: { title: string };
  me: {
    unranked: string;
    reasons: Record<
      "inactive" | "excluded" | "tooFewGames" | "provisional",
      string
    >;
  };
  active: { title: string };
  form: { label: string };
};
const copy = (so.pages as typeof so.pages & { leaderboard?: BoardCopy })
  .leaderboard;
type Row = Ranking["rows"][number];
export function Form({ form }: { form: Row["form"] }) {
  if (!form.length) return null;
  return (
    <Metric
      label={copy?.form.label ?? h.filters.rated + " · " + h.summary.form}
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
function RankedPlayer({ row }: { row: Row }) {
  return (
    <Card>
      <IdentityRow profile={row} />
      <Metric label={so.progression.board.allTimeRank} value={"#" + row.rank} />
      <Metric label={so.rating.label} value={row.rating} />
      {row.title && <Words>{so.progression.title[row.title]}</Words>}
      <Metric label={h.summary.games} value={row.ratedGames} />
      <RecordCounts record={row} />
    </Card>
  );
}
function PersonalStanding({ data }: { data: Standing }) {
  if (data.status === "signedOut")
    return (
      <Nav
        href={data.account ? "/account/delete" : "/login"}
        label={data.account ? so.topBar.pendingDeletion : so.pages.login.title}
      />
    );
  if (data.status === "incomplete")
    return <Nav href="/register" label={so.nav.completeRegistration} />;
  const me = data.standing;
  if (me.kind === "ranked")
    return (
      <>
        {data.maintenance && <Words>{so.rating.updating}</Words>}
        {[...me.above, me.row, ...me.below].map((row) => (
          <RankedPlayer key={row.rank} row={row} />
        ))}
      </>
    );
  const reasons = {
    tooFewGames: h.filters.rated + " · " + me.ratedGames + " / 10",
    provisional: so.rating.provisional,
    inactive: h.filters.rated + " · " + dayWindowLabel(90) + " · 0",
    excluded: so.progression.board.allTimeRank + " · —",
  };
  return (
    <Card>
      {data.maintenance && <Words>{so.rating.updating}</Words>}
      <Words>
        {copy?.me.unranked ?? so.progression.board.allTimeRank + " · —"}
      </Words>
      <Metric
        label={so.rating.label}
        value={
          me.rating === null
            ? so.rating.unrated
            : me.rating + (me.provisional ? "?" : "")
        }
      />
      <Metric label={h.filters.rated} value={me.ratedGames} />
      {me.reasons.map((key) => (
        <Words key={key}>
          {copy?.me.reasons[key]?.replace(
            "{remaining}",
            String(Math.max(0, 10 - me.ratedGames)),
          ) ?? reasons[key]}
        </Words>
      ))}
    </Card>
  );
}
export default function LeaderboardScreen() {
  const read = useRecords();
  const [cursor, setCursor] = useState<string>();
  const list = useResource(
    useCallback(() => read(leaderboard, { query: { cursor } }), [read, cursor]),
  );
  const me = useResource(useCallback(() => read(standing), [read]));
  const week = useResource(useCallback(() => read(active), [read]));
  return (
    <Page>
      <Heading>{so.progression.tabs.rank}</Heading>
      <ReadView resource={list.value} retry={list.retry}>
        {(page) => (
          <>
            {page.maintenance && <Words>{so.rating.updating}</Words>}
            {!page.rows.length && (
              <Words>
                {copy?.empty.title ?? so.progression.board.allTimeRank + " · —"}
              </Words>
            )}
            {page.rows.map((row) => (
              <RankedPlayer key={row.rank} row={row} />
            ))}
            {page.nextCursor && (
              <Button
                testID="next-ranked-page"
                label={copy?.next ?? so.adminStats.players + " →"}
                onPress={() => setCursor(page.nextCursor ?? undefined)}
              />
            )}
          </>
        )}
      </ReadView>
      {cursor && (
        <Button label={h.first} onPress={() => setCursor(undefined)} />
      )}
      <Heading>{so.progression.board.yourPlace}</Heading>
      <ReadView resource={me.value} retry={me.retry}>
        {(data) => <PersonalStanding data={data} />}
      </ReadView>
      <Heading>
        {copy?.active.title ??
          so.adminStats.accounts + " · " + so.adminStats.days["7d"]}
      </Heading>
      <ReadView resource={week.value} retry={week.retry}>
        {(data) => (
          <>
            {data.maintenance && <Words>{so.rating.updating}</Words>}
            {!data.rows.length && <Words>{so.adminStats.unrecorded}</Words>}
            {data.rows.map((row) => (
              <Card key={row.username}>
                <IdentityRow profile={row} />
                <Metric label={h.filters.rated} value={row.games} />
              </Card>
            ))}
          </>
        )}
      </ReadView>
    </Page>
  );
}
