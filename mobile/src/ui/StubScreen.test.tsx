import { siteContent } from "@shaxda/i18n";
import { fireEvent, render } from "@testing-library/react-native";
import NotFoundScreen from "../../app/+not-found";
import { routeTitles } from "../navigation/titles";
import StubScreen from "./StubScreen";

const mockRouter = { dismissTo: jest.fn(), replace: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
beforeEach(() => jest.clearAllMocks());

const { notFound, homeCta } = siteContent.so.errorPage;
const construction = "Waa la dhisayaa.";

test("a page that does not exist says so and leads back to Home", async () => {
  const screen = await render(<NotFoundScreen />);
  expect(
    screen.getByRole("header", { name: routeTitles["+not-found"] }),
  ).toBeVisible();
  expect(screen.getByText(notFound.description)).toBeVisible();
  // It is not a page that is still being built.
  expect(screen.queryByText(construction)).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: homeCta }));
  // Home is already under this page, so it is uncovered, not opened again.
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
  expect(mockRouter.replace).not.toHaveBeenCalled();
});

test("a stub shows a button only when it is given a way forward", async () => {
  const onPress = jest.fn();
  const plain = await render(<StubScreen title="Bog" />);
  expect(plain.getByText(construction)).toBeVisible();
  expect(plain.queryByRole("button")).toBeNull();
  await plain.unmount();

  const led = await render(
    <StubScreen
      title="Bog"
      message="Fariin"
      action={{ label: "Hore", onPress }}
    />,
  );
  expect(led.getByText("Fariin")).toBeVisible();
  expect(led.queryByText(construction)).toBeNull();
  await fireEvent.press(led.getByRole("button", { name: "Hore" }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
