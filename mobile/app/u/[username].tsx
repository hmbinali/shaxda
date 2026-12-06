import { validateUsername } from "@shaxda/shared";
import { profileQuerySchema } from "@shaxda/shared/api";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ProfileScreen } from "@/features/records/ProfileScreen";
export default function ProfileRoute() {
  const { username, days } = useLocalSearchParams<{
    username: string | string[];
    days?: string | string[];
  }>();
  const parsed =
    typeof username === "string" ? validateUsername(username) : null;
  if (!parsed?.ok) return <Redirect href="/+not-found" />;
  const query = profileQuerySchema.parse({ days });
  return (
    <ProfileScreen
      key={parsed.username}
      username={parsed.username}
      days={query.days}
      onDaysChange={(next) => router.setParams({ days: String(next) })}
    />
  );
}
