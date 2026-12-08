import { useContext } from "react";
import { Platform, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

// Pushed screens scroll their last control past the system bars. iOS adds the
// home-indicator inset through contentInsetAdjustmentBehavior; Android draws
// edge to edge, so the scroll content ends with a spacer of the bottom inset.
export function BottomInset() {
  const bottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  if (Platform.OS !== "android" || bottom <= 0) return null;
  return (
    <View
      testID="bottom-inset"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ height: bottom }}
    />
  );
}
