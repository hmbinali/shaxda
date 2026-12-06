import { PROGRESSION_V } from "./progression";
import { ownerProgressSchema, type OwnerProgress } from "./progression-view";

const common = {
  progressionV: PROGRESSION_V,
  firstName: "Cali",
  asOf: Date.parse("2026-12-06T09:00:00Z"),
};

export const ownerProgressFixtures = {
  newcomer: ownerProgressSchema.parse({
    ...common,
    dhibco: 0,
    level: 1,
    nextAt: 10,
    title: "bilow",
    equipped: { board: "asal", stones: "qori" },
  }),
  provisional: ownerProgressSchema.parse({
    ...common,
    dhibco: 18,
    level: 2,
    nextAt: 25,
    title: "bilow",
    equipped: { board: "alwaax", stones: "qori" },
  }),
  designSample: ownerProgressSchema.parse({
    ...common,
    dhibco: 52,
    level: 4,
    nextAt: 70,
    title: "tartame",
    equipped: { board: "alwaax", stones: "quruurux" },
  }),
  expert: ownerProgressSchema.parse({
    ...common,
    dhibco: 340,
    level: 10,
    nextAt: null,
    title: "xeeldheere",
    equipped: { board: "dahab", stones: "dahab" },
  }),
} as const satisfies Readonly<Record<string, OwnerProgress>>;
