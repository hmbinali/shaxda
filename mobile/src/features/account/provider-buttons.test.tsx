import { act, fireEvent, render } from "@testing-library/react-native";
import { Platform, StyleSheet } from "react-native";
import { signInWithApple, signInWithGoogle } from "@/auth/providers";
import { ProviderButtons } from "./ProviderButtons";
import { copy } from "./controls";

jest.mock("@/auth/providers", () => ({
  signInWithGoogle: jest.fn(async () => undefined),
  signInWithApple: jest.fn(async () => undefined),
}));
// The system button is a native view; record what it receives.
jest.mock("expo-apple-authentication", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    AppleAuthenticationButtonType: { SIGN_IN: 0, CONTINUE: 1 },
    AppleAuthenticationButtonStyle: { WHITE: 0, WHITE_OUTLINE: 1, BLACK: 2 },
    AppleAuthenticationButton: ({
      onPress,
      ...props
    }: {
      onPress: () => void;
    }) => createElement(View, { ...props, onTouchEnd: onPress }),
  };
});

const login = copy.pages.login;
afterEach(() => jest.clearAllMocks());

test("iOS shows Apple's system button with the Somali label at the Google button's size", async () => {
  jest.replaceProperty(Platform, "OS", "ios");
  const screen = await render(<ProviderButtons reauthenticate />);
  const google = screen.getByRole("button", { name: login.google });
  const apple = screen.getByTestId("login-apple");
  expect(apple.props).toMatchObject({
    accessibilityRole: "button",
    accessibilityLabel: login.apple,
    buttonType: 1,
    buttonStyle: 1,
  });
  const googleStyle = StyleSheet.flatten(google.props.style);
  const appleStyle = StyleSheet.flatten(apple.props.style);
  expect(appleStyle.height).toBe(googleStyle.minHeight);
  expect(appleStyle.width).toBe("100%");
  expect(apple.props.cornerRadius).toBe(googleStyle.borderRadius);
  await fireEvent(apple, "touchEnd");
  expect(signInWithApple).toHaveBeenCalledWith(true);
  await fireEvent.press(google);
  expect(signInWithGoogle).toHaveBeenCalledWith(true);
});

test.each(["google", "apple"] as const)(
  "a %s sign-in shows a spinner and its own line until it settles",
  async (provider) => {
    jest.replaceProperty(Platform, "OS", "ios");
    let settle!: () => void;
    const pending = new Promise<boolean>((resolve) => {
      settle = () => resolve(true);
    });
    jest
      .mocked(provider === "google" ? signInWithGoogle : signInWithApple)
      .mockReturnValueOnce(pending);
    const screen = await render(<ProviderButtons />);
    expect(screen.queryByTestId("login-progress")).toBeNull();
    if (provider === "google")
      await fireEvent.press(screen.getByRole("button", { name: login.google }));
    else await fireEvent(screen.getByTestId("login-apple"), "touchEnd");
    const progress = screen.getByTestId("login-progress");
    expect(progress).toHaveTextContent(
      provider === "google" ? login.loading : login.appleLoading,
    );
    expect(progress.props.accessibilityRole).toBe("progressbar");
    expect(screen.getByTestId("login-spinner")).toBeVisible();
    expect(screen.getByRole("button", { name: login.google })).toBeDisabled();
    await act(async () => settle());
    expect(screen.queryByTestId("login-progress")).toBeNull();
    expect(screen.getByRole("button", { name: login.google })).toBeEnabled();
  },
);

test("Android keeps the plain Apple button, labelled like Google's", async () => {
  jest.replaceProperty(Platform, "OS", "android");
  const screen = await render(<ProviderButtons />);
  expect(screen.getByRole("button", { name: login.google })).toBeVisible();
  await fireEvent.press(screen.getByRole("button", { name: login.apple }));
  expect(signInWithApple).toHaveBeenCalledWith(false);
});
