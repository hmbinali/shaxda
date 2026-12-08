import { useCallback, useState } from "react";
import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { roomCodeSchema } from "@shaxda/shared";
import { Lobby } from "@/features/online/Lobby";
import { Room } from "@/features/online/Room";
import type { RoomInvite } from "@/net/invite";

export default function OnlineScreen() {
  const { room } = useLocalSearchParams<{ room?: string | string[] }>();
  const code = roomCodeSchema.safeParse(
    typeof room === "string" ? room.trim().toUpperCase() : room,
  );
  if (room !== undefined && !code.success) return <Redirect href="/online" />;
  return <Online key={code.data ?? ""} code={code.data} />;
}

function Online({ code }: { code?: string }) {
  const router = useRouter();
  const [invite, setInvite] = useState<RoomInvite | null>(null);
  // A room found by quick match is opened on this route too. Its header
  // should not say "play a friend".
  const [quick, setQuick] = useState(false);
  const markQuick = useCallback(() => setQuick(true), []);
  return (
    <>
      {quick && <Stack.Screen options={{ title: quickMatch.title }} />}
      {invite ? (
        <Room
          invite={invite}
          onQuick={markQuick}
          onLeave={() => {
            if (code) router.replace("/online");
            else {
              setInvite(null);
              setQuick(false);
            }
          }}
        />
      ) : (
        <Lobby code={code} onJoin={setInvite} />
      )}
    </>
  );
}
