import { createInitialState } from "@shaxda/game-engine";
import { appMetadata } from "@shaxda/shared";
import { StyleSheet, Text, View } from "react-native";

export default function SmokeScreen() {
  const state = createInitialState("A");

  return (
    <View style={styles.screen}>
      <Text>{appMetadata.name} waa diyaar</Text>
      <Text>
        Waxaad haysataa {state.players[state.currentPlayer].inHand} dhagax.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center" },
});
