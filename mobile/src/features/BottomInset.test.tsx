import { render, screen } from "@testing-library/react-native";
import { Platform } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { BottomInset } from "./BottomInset";

const insets = { top: 24, right: 0, bottom: 48, left: 0 };
const os = Platform.OS;
// The spacer is hidden from screen readers, so queries must include it.
const hidden = { includeHiddenElements: true };

function renderWith(value: typeof insets | null) {
  return render(
    <SafeAreaInsetsContext.Provider value={value}>
      <BottomInset />
    </SafeAreaInsetsContext.Provider>,
  );
}

afterEach(() => {
  Platform.OS = os;
});

test("pads Android scroll content by the navigation bar inset", async () => {
  Platform.OS = "android";
  await renderWith(insets);
  expect(screen.getByTestId("bottom-inset", hidden)).toHaveStyle({
    height: 48,
  });
});

test("leaves iOS to the automatic content inset", async () => {
  Platform.OS = "ios";
  await renderWith(insets);
  expect(screen.queryByTestId("bottom-inset", hidden)).toBeNull();
});

test("renders nothing without a safe-area provider", async () => {
  Platform.OS = "android";
  await renderWith(null);
  expect(screen.queryByTestId("bottom-inset", hidden)).toBeNull();
});
