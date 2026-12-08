import {
  computeStreak,
  formatDuration,
  formatLocalDateTime,
  formatMatchDate,
  formatMatchDateTime,
} from "./format";

describe("history formatting", () => {
  it.each([
    [45_000, "45 il"],
    [182_000, "3 daq 2 il"],
    [3_900_000, "1 s 5 daq"],
  ])("formats a duration of %s ms", (duration, expected) =>
    expect(formatDuration(duration)).toBe(expected),
  );

  it("formats match times in UTC", () => {
    const instant = Date.UTC(2026, 10, 14, 23, 29);
    expect(formatMatchDate(instant)).toBe("14 Noofeembar 2026");
    expect(formatMatchDateTime(instant)).toBe("14 Noofeembar 2026, 23:29");
  });

  it("formats the board's update time in the phone's time zone", () => {
    // The Date constructor reads these fields in the local zone.
    const instant = new Date(2026, 11, 8, 14, 5).getTime();
    expect(formatLocalDateTime(instant)).toBe("8 Diseembar 2026, 14:05");
  });

  it("counts the newest streak and caps a full form window", () => {
    expect(computeStreak([])).toBeNull();
    expect(computeStreak(["draw", "draw", "win", "loss"])).toEqual({
      result: "draw",
      length: 2,
      capped: false,
    });
    expect(computeStreak(Array<"win">(20).fill("win"))).toEqual({
      result: "win",
      length: 20,
      capped: true,
    });
  });
});
