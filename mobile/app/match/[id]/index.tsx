import { Redirect, useLocalSearchParams } from "expo-router";
import { isMatchId } from "@/navigation/params";
import { MatchScreen } from "@/features/records/MatchScreen";
import { withRecordsSession } from "@/navigation/RecordsSession";

function MatchRoute() {
  const { id, a } = useLocalSearchParams<{
    id: string | string[];
    a?: string | string[];
  }>();
  if (typeof id !== "string" || !isMatchId(id))
    return <Redirect href="/+not-found" />;
  if (a !== undefined)
    return (
      <Redirect
        href={{
          pathname: "/match/[id]/replay",
          params: { id, a: Array.isArray(a) ? a[0] : a },
        }}
      />
    );
  return <MatchScreen key={id} id={id} />;
}

export default withRecordsSession(MatchRoute);
