import { act, renderHook } from "@testing-library/react-native";
import { randomUUID } from "expo-crypto";
import * as Sharing from "expo-sharing";
import * as cache from "./testing/shareFile";
import { useSharePng } from "./useSharePng";

jest.mock("expo-crypto", () => ({ randomUUID: jest.fn() }));
jest.mock("expo-file-system", () => jest.requireActual("./testing/shareFile"));
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

const png = "iVBORw0KGgo=";
const renderPng = jest.fn(async () => png);
const sheet = jest.mocked(Sharing.shareAsync);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(randomUUID).mockReturnValue("first");
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  sheet.mockResolvedValue(undefined);
});

test("writes base64 to a unique cache PNG and keeps it until the sheet closes", async () => {
  const { result } = await renderHook(useSharePng);
  let finishWrite!: () => void;
  cache.write.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finishWrite = resolve;
    }),
  );
  let close!: () => void;
  sheet.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      close = resolve;
    }),
  );

  let first!: Promise<void>;
  await act(() => {
    first = result.current.sharePng(renderPng);
  });
  expect(cache.File).toHaveBeenCalledWith(
    cache.Paths.cache,
    "shaxda-first.png",
  );
  expect(cache.write).toHaveBeenCalledWith(png, { encoding: "base64" });
  expect(sheet).not.toHaveBeenCalled();
  await act(() => finishWrite());
  await act(() => result.current.sharePng(renderPng));
  expect(renderPng).toHaveBeenCalledTimes(1);
  expect(sheet.mock.calls).toEqual([
    [
      "file:///cache/shaxda-first.png",
      { mimeType: "image/png", UTI: "public.png" },
    ],
  ]);
  expect(cache.remove).not.toHaveBeenCalled();
  await act(async () => {
    close();
    await first;
  });
  expect(result.current.failed).toBe(false);
  expect(cache.remove).toHaveBeenCalledTimes(1);

  jest.mocked(randomUUID).mockReturnValue("second");
  await act(() => result.current.sharePng(renderPng));
  expect(cache.File).toHaveBeenLastCalledWith(
    cache.Paths.cache,
    "shaxda-second.png",
  );
  expect(cache.remove).toHaveBeenCalledTimes(2);
});

test.each(["write", "sheet"] as const)(
  "cleans up a failed %s and allows retry",
  async (failure) => {
    (failure === "write" ? cache.write : sheet).mockRejectedValueOnce(
      new Error(failure),
    );
    const { result } = await renderHook(useSharePng);
    await act(() => result.current.sharePng(renderPng));
    expect(result.current.failed).toBe(true);
    expect(cache.remove).toHaveBeenCalledTimes(1);
    if (failure === "write") expect(sheet).not.toHaveBeenCalled();
    await act(() => result.current.sharePng(renderPng));
    expect(result.current.failed).toBe(false);
    expect(cache.remove).toHaveBeenCalledTimes(2);
  },
);
