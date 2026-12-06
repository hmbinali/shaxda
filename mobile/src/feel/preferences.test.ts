const mockValues = new Map<string, string>();
const mockRead = jest.fn(async (keys: string[]) =>
  keys.map((key) => [key, mockValues.get(key) ?? null]),
);
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    multiGet: mockRead,
    setItem: async (key: string, value: string) => {
      mockValues.set(key, value);
    },
  },
}));

beforeEach(() => {
  jest.resetModules();
  mockValues.clear();
});

test("sound and haptics retain their independent settings across a fresh load", async () => {
  const first =
    jest.requireActual<typeof import("./preferences")>("./preferences");
  await first.loadFeelPreferences();
  const writes = [
    first.setPreference("haptics", false),
    first.setPreference("sound", false),
    first.setPreference("haptics", true),
  ];
  await Promise.all(writes);
  jest.resetModules();
  const next =
    jest.requireActual<typeof import("./preferences")>("./preferences");
  expect(next.feedbackEnabled("sound")).toBe(false);
  await next.loadFeelPreferences();
  expect(next.feedbackEnabled("sound")).toBe(false);
  expect(next.feedbackEnabled("haptics")).toBe(true);
});

test("a setting changed while the saved values load wins over the old value", async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  mockRead.mockImplementationOnce(async (keys) => {
    await gate;
    return keys.map((key) => [key, "true"]);
  });
  const prefs =
    jest.requireActual<typeof import("./preferences")>("./preferences");
  const loading = prefs.loadFeelPreferences();
  await prefs.setPreference("sound", false);
  release();
  await loading;
  expect(prefs.feedbackEnabled("sound")).toBe(false);
});
