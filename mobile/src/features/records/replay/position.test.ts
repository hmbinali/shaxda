import { readPosition } from "./position";
test.each([
  ["002", 2],
  ["200", 4],
  ["-1", 0],
  ["1.5", 0],
  ["5e4", 0],
  ["9007199254740992", 0],
  [["2", "3"], 2],
  [undefined, 0],
] as const)("reads position %p", (raw, expected) =>
  expect(
    readPosition(
      Array.isArray(raw) ? [...raw] : (raw as string | undefined),
      4,
    ),
  ).toBe(expected),
);
