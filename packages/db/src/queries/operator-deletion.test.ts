import { describe, expect, it } from "vitest";
import {
  checkDeletionTargets,
  maskEmail,
  parseDeletionLookup,
  type DeletionTarget,
} from "./operator-deletion";

const target = (state: DeletionTarget["state"]): DeletionTarget => ({
  id: "owner",
  username: "owner_name",
  maskedEmail: "o***@example.test",
  state,
});

describe("operator deletion arguments", () => {
  it("takes exactly one of email or username", () => {
    expect(() => parseDeletionLookup({})).toThrow("exactly one");
    expect(() =>
      parseDeletionLookup({ email: "a@example.test", username: "abc" }),
    ).toThrow("exactly one");
  });

  it("trims the email and normalizes the username", () => {
    expect(parseDeletionLookup({ email: "  Ana@Example.test " })).toEqual({
      email: "Ana@Example.test",
    });
    expect(parseDeletionLookup({ username: " Owner_Name " })).toEqual({
      username: "owner_name",
    });
  });

  it("rejects malformed values", () => {
    for (const email of ["", "no-at-sign", "two words@example.test", "a@"])
      expect(() => parseDeletionLookup({ email })).toThrow("Invalid email");
    for (const username of ["ab", "has-dash", "x".repeat(21)])
      expect(() => parseDeletionLookup({ username })).toThrow(
        "Invalid username",
      );
  });

  it("masks the local part of the email", () => {
    expect(maskEmail("ana.player@example.test")).toBe("a***@example.test");
    expect(maskEmail("abc123@privaterelay.appleid.com")).toBe(
      "a***@privaterelay.appleid.com",
    );
    expect(maskEmail("broken")).toBe("***");
  });
});

describe("operator deletion check", () => {
  it("accepts one active account and refuses everything else", () => {
    expect(checkDeletionTargets([target("active")])).toEqual({
      ok: true,
      target: target("active"),
    });
    expect(checkDeletionTargets([])).toEqual({ ok: false, reason: "notFound" });
    expect(checkDeletionTargets([target("active"), target("active")])).toEqual({
      ok: false,
      reason: "ambiguous",
    });
    expect(checkDeletionTargets([target("pending")])).toEqual({
      ok: false,
      reason: "pending",
    });
    expect(checkDeletionTargets([target("deleted")])).toEqual({
      ok: false,
      reason: "deleted",
    });
  });
});
