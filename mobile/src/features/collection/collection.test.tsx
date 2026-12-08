import {
  BASE_EQUIPPED,
  COSMETIC_CATALOG,
  midPlacementFixture,
} from "@shaxda/shared";
import { responseFixtures } from "@shaxda/shared/api";
import { messages, siteContent } from "@shaxda/i18n";
import { appRecords } from "@shaxda/i18n/app-records";
import { act, fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";
import { Board } from "@/board";
import MatchBoard from "@/features/local/MatchBoard";
import { CollectionScreen } from "./CollectionScreen";
import { CollectionEntry } from "./CollectionEntry";
import {
  refreshCollection,
  startEquippedSkin,
  useCollection,
} from "./equippedSkin";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";

jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  useFocusEffect: (callback: () => void) =>
    jest.requireActual("react").useEffect(callback, [callback]),
}));
jest.mock("@/board", () => ({
  ...jest.requireActual("@/board"),
  Board: jest.fn(() => null),
}));
jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "sha256" },
  digestStringAsync: async (algorithm: string, token: string) =>
    jest
      .requireActual("node:crypto")
      .createHash(algorithm)
      .update(token)
      .digest("hex"),
}));
const mockStorage = new Map<string, string>();
jest.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => mockStorage.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      mockStorage.set(key, value);
    },
  },
}));
let mockToken: string | null;
let mockSessionChanged: () => void;
jest.mock("@/auth/session", () => ({
  webOrigin: "http://localhost:5173",
  subscribeSession: (fn: () => void) => {
    mockSessionChanged = fn;
    return () => {};
  },
}));
jest.mock("@/net/session", () => ({
  getAuthTokenSource: () => ({ getToken: async () => mockToken }),
}));

const { picker, boards, stones, level } = siteContent.so.progression;
const { signInAction } = messages.so.onlineGame.identity;
const lockedAt = (name: string, n: number) =>
  appRecords.collection.lockedAt
    .replace("{name}", name)
    .replace("{n}", String(n));
const { progress, equipCosmetics } = responseFixtures;
const credential = "test-session-one";
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status });
const http = jest.fn<Promise<Response>, [string, RequestInit]>();
const originalFetch = globalThis.fetch;
const announce = jest
  .spyOn(AccessibilityInfo, "announceForAccessibility")
  .mockImplementation(() => {});

async function switchSession(token: string | null) {
  await act(async () => {
    mockToken = token;
    mockSessionChanged();
    await refreshCollection();
  });
}

beforeEach(async () => {
  mockToken = null;
  mockStorage.clear();
  jest.clearAllMocks();
  http.mockReset().mockImplementation(async () => json(progress));
  globalThis.fetch = http as typeof fetch;
  startEquippedSkin();
  await switchSession(null);
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

function itemLabel(name: string, n: number, state: string) {
  return [name, level.label.replace("{n}", String(n)), state].join(", ");
}
const openBoard = itemLabel(boards.alwaax, 2, picker.open);
const currentBoard = itemLabel(boards.asal, 1, picker.current);

test("guests browse both catalogs in order, with only the base items open; one sign-in prompt answers every tap", async () => {
  const page = await render(<CollectionScreen />);
  const items = page.getAllByRole("button");
  const labels = [
    ...COSMETIC_CATALOG.board.map(({ id, unlockLevel }) =>
      itemLabel(
        boards[id],
        unlockLevel,
        unlockLevel === 1 ? picker.current : picker.locked,
      ),
    ),
    ...COSMETIC_CATALOG.stones.map(({ id, unlockLevel }) =>
      itemLabel(
        stones[id],
        unlockLevel,
        unlockLevel === 1 ? picker.current : picker.locked,
      ),
    ),
  ];
  expect(items.map((item) => item.props.accessibilityLabel)).toEqual(labels);
  expect(page.getAllByText(picker.openCount.replace("{n}", "1"))).toHaveLength(
    2,
  );
  // Before any tap: one line that says why, and one real button.
  expect(page.getAllByText(picker.signIn)).toHaveLength(1);
  expect(page.queryByRole("alert")).toBeNull();
  const signIn = () => page.getAllByRole("link", { name: signInAction });
  expect(signIn()).toHaveLength(1);
  const prompt = () =>
    StyleSheet.flatten(page.getByTestId("collection-sign-in").props.style);
  expect(prompt().borderWidth).toBeUndefined();
  // A locked item, the guest's own base item and a stone all answer the tap.
  // The answer is the prompt that is already there: it is never repeated.
  for (const item of [items[1], items[0], items.at(-1)!]) {
    expect(item).toBeEnabled();
    await fireEvent.press(item);
    expect(page.getByRole("alert")).toHaveTextContent(picker.signIn);
    expect(page.getAllByText(picker.signIn)).toHaveLength(1);
    expect(signIn()).toHaveLength(1);
    expect(prompt().borderWidth).toBe(2);
  }
  expect(http).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
  await fireEvent.press(signIn()[0]);
  expect(jest.mocked(router.push).mock.calls).toEqual([["/login"]]);
});

test("session start and picker focus read progress; the level gate and current pair reach the Adiga entry", async () => {
  await switchSession(credential);
  expect(http).toHaveBeenCalledTimes(1);
  const page = await render(
    <>
      <CollectionEntry />
      <CollectionScreen />
    </>,
  );
  expect(http).toHaveBeenCalledTimes(2);
  expect(
    page.getAllByText(picker.openCount.replace("{n}", String(progress.level))),
  ).toHaveLength(2);
  expect(page.getByLabelText(openBoard)).toBeEnabled();
  // A locked item answers a tap with the level that opens it, in its section.
  expect(page.queryByRole("alert")).toBeNull();
  await fireEvent.press(
    page.getByLabelText(itemLabel(boards.dheri, 5, picker.locked)),
  );
  expect(page.getByRole("alert")).toHaveTextContent(lockedAt(boards.dheri, 5));
  await fireEvent.press(
    page.getByLabelText(itemLabel(stones.luul, 8, picker.locked)),
  );
  expect(page.getByRole("alert")).toHaveTextContent(lockedAt(stones.luul, 8));
  // VoiceOver does not read a new alert by itself.
  expect(announce.mock.calls).toEqual([
    [lockedAt(boards.dheri, 5)],
    [lockedAt(stones.luul, 8)],
  ]);
  expect(http).toHaveBeenCalledTimes(2);
  expect(page.queryByRole("link", { name: signInAction })).toBeNull();
  // The current item has nothing to say, and choosing an open one clears it.
  expect(page.getByLabelText(currentBoard)).toBeDisabled();
  http.mockResolvedValueOnce(
    json({ equipped: { board: "alwaax", stones: "qori" } }),
  );
  await fireEvent.press(page.getByLabelText(openBoard));
  expect(page.getByRole("alert")).toHaveTextContent(picker.chosen);
  expect(http).toHaveBeenCalledTimes(3);
  await fireEvent.press(
    page.getByRole("link", { name: new RegExp(picker.title) }),
  );
  expect(router.push).toHaveBeenCalledWith("/account/collection");
});

test("the store keeps the owner's title beside the level, and drops both on sign-out", async () => {
  function Rank() {
    const owner = useCollection().progress;
    return <Text>{owner ? owner.title + " " + owner.level : "guest"}</Text>;
  }
  await switchSession(credential);
  const page = await render(<Rank />);
  expect(page.getByText(progress.title + " " + progress.level)).toBeVisible();
  await switchSession(null);
  expect(page.getByText("guest")).toBeVisible();
});

test("equips each half independently, updates the gameplay Board only after confirmation, and resets it on sign-out", async () => {
  await switchSession(credential);
  const page = await render(
    <>
      <CollectionScreen />
      <MatchBoard
        position={{ state: midPlacementFixture, lastAction: null }}
        onAction={jest.fn()}
        onNewGame={jest.fn()}
      />
    </>,
  );
  const gameSkin = () =>
    jest
      .mocked(Board)
      .mock.calls.filter(([props]) => props.interactive)
      .at(-1)?.[0].skin;
  expect(gameSkin()).toEqual(BASE_EQUIPPED);
  let confirm!: (response: Response) => void;
  http.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        confirm = resolve;
      }),
  );
  await fireEvent.press(page.getByLabelText(openBoard));
  expect(gameSkin()).toEqual(BASE_EQUIPPED);
  const boardOnly = { board: "alwaax", stones: "qori" };
  expect(http).toHaveBeenLastCalledWith(
    "http://localhost:5173/api/v1/me/cosmetics",
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify(boardOnly),
    }),
  );
  await act(async () => confirm(json({ equipped: boardOnly, future: true })));
  expect(gameSkin()).toEqual(boardOnly);
  expect(page.getByRole("alert")).toHaveTextContent(picker.chosen);
  http.mockResolvedValueOnce(json(equipCosmetics));
  await fireEvent.press(
    page.getByLabelText(itemLabel(stones.quruurux, 2, picker.open)),
  );
  expect(http).toHaveBeenLastCalledWith(
    "http://localhost:5173/api/v1/me/cosmetics",
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify(equipCosmetics.equipped),
    }),
  );
  expect(gameSkin()).toEqual(equipCosmetics.equipped);
  await switchSession(null);
  expect(gameSkin()).toEqual(BASE_EQUIPPED);
});

test.each([
  "offline",
  "schema",
  "cosmeticLocked",
  "progressionDisabled",
] as const)(
  "%s leaves the choice unchanged; a server gate rereads the authoritative level",
  async (mode) => {
    await switchSession(credential);
    const page = await render(
      <>
        <CollectionEntry />
        <CollectionScreen />
      </>,
    );
    const before = [...mockStorage.values()];
    if (mode === "offline")
      http.mockRejectedValueOnce(new TypeError("network"));
    else if (mode === "schema")
      http.mockResolvedValueOnce(
        json({ equipped: { board: "bad", stones: "qori" } }),
      );
    else {
      http.mockResolvedValueOnce(json({ error: { code: mode } }, 403));
      const { progressionV, asOf, firstName } = progress;
      const base = {
        progressionV,
        asOf,
        firstName,
        level: 1,
        equipped: BASE_EQUIPPED,
      };
      http.mockResolvedValueOnce(
        json(
          mode === "progressionDisabled"
            ? base
            : { ...base, title: "bilow", dhibco: 0, nextAt: 10 },
        ),
      );
    }
    const beforeTap = http.mock.calls.length;
    await fireEvent.press(page.getByLabelText(openBoard));
    expect(page.getByLabelText(currentBoard)).toBeSelected();
    expect(page.queryByText(picker.chosen)).toBeNull();
    expect([...mockStorage.values()]).toEqual(before);
    if (mode === "offline" || mode === "schema") {
      expect(page.getByRole("alert")).toHaveTextContent(
        mode === "offline" ? picker.offline : picker.unavailable,
      );
      expect(http).toHaveBeenCalledTimes(beforeTap + 1);
    } else {
      expect(
        http.mock.calls.slice(beforeTap).map(([, init]) => init.method),
      ).toEqual(["PUT", "GET"]);
      // The reread level locks the item again, and a tap now names its level.
      await fireEvent.press(
        page.getByLabelText(itemLabel(boards.alwaax, 2, picker.locked)),
      );
      expect(page.getByTestId("collection-hint")).toHaveTextContent(
        lockedAt(boards.alwaax, 2),
      );
      expect(
        page.queryByRole("link", { name: new RegExp(picker.title) }) === null,
      ).toBe(mode === "progressionDisabled");
    }
  },
);

test("a bad progress reply preserves the last confirmed pair; a disabled read restores the supplied base", async () => {
  http.mockImplementation(async () => json({ ...progress, ...equipCosmetics }));
  await switchSession(credential);
  http.mockResolvedValueOnce(json({ ...progress, nextAt: -1 }));
  const page = await render(<CollectionScreen />);
  expect(
    page.getByLabelText(itemLabel(boards.alwaax, 2, picker.current)),
  ).toBeSelected();
  expect(page.getByRole("alert")).toHaveTextContent(picker.unavailable);
  const { progressionV, asOf, firstName } = progress;
  http.mockResolvedValueOnce(
    json({ progressionV, asOf, firstName, level: 1, equipped: BASE_EQUIPPED }),
  );
  await act(refreshCollection);
  expect(page.getByLabelText(currentBoard)).toBeSelected();
});

test("a fresh store restores only this session's confirmed pair offline", async () => {
  // Seed the real device cache from an independent module instance.
  const change = mockSessionChanged;
  mockToken = credential;
  http.mockImplementation(async () => json({ ...progress, ...equipCosmetics }));
  await jest.isolateModulesAsync(async () => {
    const store =
      jest.requireActual<typeof import("./equippedSkin")>("./equippedSkin");
    await store.refreshCollection();
  });
  mockSessionChanged = change;
  expect(mockStorage.size).toBe(1);
  expect([...mockStorage.values()][0]).not.toContain(credential);
  http.mockRejectedValue(new TypeError("network"));
  await switchSession(credential);
  const page = await render(<CollectionScreen />);
  expect(
    page.getByLabelText(itemLabel(boards.alwaax, 2, picker.current)),
  ).toBeSelected();
  expect(page.getByRole("alert")).toHaveTextContent(picker.offline);
  await switchSession("test-session-two");
  expect(page.getByLabelText(currentBoard)).toBeSelected();
  const [key, raw] = [...mockStorage.entries()][0];
  mockStorage.set(
    key,
    JSON.stringify({
      ...JSON.parse(raw),
      equipped: { board: "invalid", stones: "qori" },
    }),
  );
  await switchSession(credential);
  expect(page.getByLabelText(currentBoard)).toBeSelected();
});

test("a late equip response after sign-out cannot change a guest board", async () => {
  await switchSession(credential);
  const page = await render(<CollectionScreen />);
  let confirm!: (response: Response) => void;
  http.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        confirm = resolve;
      }),
  );
  await fireEvent.press(page.getByLabelText(openBoard));
  await switchSession(null);
  await act(async () => confirm(json(equipCosmetics)));
  expect(page.getByLabelText(currentBoard)).toBeSelected();
  expect(page.queryByText(picker.chosen)).toBeNull();
});
