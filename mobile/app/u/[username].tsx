import { validateUsername } from "@shaxda/shared";
import { Redirect, useLocalSearchParams } from "expo-router";
import { routeTitles } from "../../src/navigation/titles";
import StubScreen from "../../src/ui/StubScreen";

export default function ProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string | string[] }>();
  if (typeof username !== "string" || !validateUsername(username).ok) {
    return <Redirect href="/+not-found" />;
  }

  return <StubScreen title={routeTitles["u/[username]"]} lane="L6" />;
}
