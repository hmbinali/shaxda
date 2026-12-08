import { describe, expect, it } from "vitest";
import { readReplayPosition, replayPositionUrl } from "./position";

describe("replay URL positions", () => {
  it.each([
    ["", 0],
    ["?a=", 0],
    ["?a=0", 0],
    ["?a=007", 7],
    ["?a=34", 20],
    ["?a=2&a=4", 2],
    ["?a=-1", 0],
    ["?a=%2B2", 0],
    ["?a=1.2", 0],
    ["?a=1e3", 0],
    ["?a=jare", 0],
    ["?a=9007199254740992", 0],
    ["?a=3%0A", 0],
    ["?a=%203", 0],
  ])("reads %s as %i", (search, position) => {
    expect(
      readReplayPosition(new URL("https://shaxda.test/match/id" + search), 20),
    ).toBe(position);
  });

  it("normalizes repeated positions and removes zero without changing other parameters", () => {
    const url = new URL(
      "https://shaxda.test/match/id?a=02&ref=history&a=6#board",
    );
    expect(replayPositionUrl(url, 2).search).toBe("?a=2&ref=history");
    expect(replayPositionUrl(url, 0).href).toBe(
      "https://shaxda.test/match/id?ref=history#board",
    );
  });
});
