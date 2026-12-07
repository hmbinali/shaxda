import { expect, it } from "vitest";
import { responseFixtures } from "./fixtures";
import { periodBoardSchema, periodPointsRequest } from "./period-points";

it("requires a single supported period and accepts no caller-selected clock or owner", () => {
  const { query } = periodPointsRequest;
  for (const period of ["day", "week", "month"])
    expect(query.parse({ period })).toEqual({ period });
  for (const input of [
    {},
    { period: "year" },
    { period: "day", asOf: 0 },
    { period: "week", userId: "other" },
  ])
    expect(query.safeParse(input).success).toBe(false);
});

it("checks the period, top-100 limit and public avatar on the wire", () => {
  const board = responseFixtures.periodBoard;
  const row = board.rows[0];
  for (const data of [
    { ...board, asOf: board.endMs },
    { ...board, rows: Array(101).fill(row) },
    { ...board, rows: [{ ...row, userId: "private" }] },
    {
      ...board,
      rows: [
        {
          ...row,
          avatar: {
            ...row.avatar,
            imageUrl: "https://lh3.googleusercontent.com/test",
          },
        },
      ],
    },
  ])
    expect(periodBoardSchema.safeParse(data).success).toBe(false);
});
