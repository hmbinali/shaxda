import { describe, expect, it, vi } from "vitest";
import { formatSomaliDate } from "./dates";

describe("Somali dates", () => {
  it("names every month in Somali", () => {
    expect(
      Array.from({ length: 12 }, (_, month) =>
        formatSomaliDate(Date.UTC(2026, month, 1)),
      ),
    ).toEqual(
      Array.from(
        { length: 12 },
        (_, month) =>
          `1 ${new Intl.DateTimeFormat("so", { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month, 15))} 2026`,
      ),
    );
  });

  it("formats in UTC by default, with a 24-hour time when asked", () => {
    const instant = Date.UTC(2026, 10, 14, 23, 29);
    expect(formatSomaliDate(instant)).toBe("14 Noofeembar 2026");
    expect(formatSomaliDate(instant, { time: true })).toBe(
      "14 Noofeembar 2026, 23:29",
    );
    expect(
      formatSomaliDate(new Date(Date.UTC(2026, 0, 5, 7, 3)), { time: true }),
    ).toBe("5 Jannaayo 2026, 07:03");
  });

  it("does not depend on the runtime's locale data", () => {
    const english = Intl.DateTimeFormat;
    vi.stubGlobal(
      "Intl",
      Object.assign({}, Intl, {
        DateTimeFormat: (_: string, options?: Intl.DateTimeFormatOptions) =>
          new english("en", options),
      }),
    );
    try {
      expect(formatSomaliDate(Date.UTC(2026, 11, 7))).toBe("7 Diseembar 2026");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
