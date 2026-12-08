import { createInitialState, type GameState } from "@shaxda/game-engine";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import MatchBoard from "@/features/local/MatchBoard";
import { isUnfinished, loadGame, saveGame } from "@/features/local/savedGame";
import { useMatch } from "@/features/local/useMatch";

function PassAndPlay({ initial }: { initial: GameState }) {
  const { position, play, restart } = useMatch(initial, saveGame);
  return (
    <MatchBoard
      position={position}
      onAction={play}
      onNewGame={restart}
      onExit={() => router.back()}
    />
  );
}

export default function LocalScreen() {
  const [initial, setInitial] = useState<GameState | null>(null);
  useEffect(() => {
    let active = true;
    void loadGame().then((saved) => {
      // A finished or untouched game is not worth restoring: start fresh.
      if (active)
        setInitial(
          saved && isUnfinished(saved) ? saved : createInitialState("A"),
        );
    });
    return () => {
      active = false;
    };
  }, []);
  return initial ? <PassAndPlay initial={initial} /> : <ActivityIndicator />;
}
