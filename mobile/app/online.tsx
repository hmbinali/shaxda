import { useState } from "react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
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
  return invite ? (
    <Room
      invite={invite}
      onLeave={() => {
        if (code) router.replace("/online");
        else setInvite(null);
      }}
    />
  ) : (
    <Lobby code={code} onJoin={setInvite} />
  );
}
