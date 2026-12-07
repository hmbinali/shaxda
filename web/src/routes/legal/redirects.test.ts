import { isRedirect } from "@sveltejs/kit";
import { describe, expect, it } from "vitest";
import { GET as privacy } from "../privacy/+server";
import { GET as terms } from "../terms/+server";

function redirectOf(handler: () => unknown) {
  try {
    handler();
  } catch (thrown) {
    if (isRedirect(thrown)) return thrown;
    throw thrown;
  }
  throw new Error("expected a redirect");
}

describe("legal page aliases", () => {
  it("sends /privacy to the one legal page", () => {
    const sent = redirectOf(() => privacy({} as never));
    expect(sent.status).toBe(308);
    expect(sent.location).toBe("/legal");
  });

  it("sends /terms to the terms section of the legal page", () => {
    const sent = redirectOf(() => terms({} as never));
    expect(sent.status).toBe(308);
    expect(sent.location).toBe("/legal#shuruudaha");
  });
});
