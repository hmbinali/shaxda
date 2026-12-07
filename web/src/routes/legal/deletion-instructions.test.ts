import { render } from "@testing-library/svelte";
import { expect, it } from "vitest";
import Legal from "./+page.svelte";

it("gives a signed-out visitor public instructions linking to the protected deletion form", () => {
  const view = render(Legal);
  const instructions = view.container.querySelector("#tirtirid");
  expect(instructions).toHaveTextContent("Toddoba maalmood");
  expect(instructions).toHaveTextContent("30 maalmood");
  expect(instructions?.querySelector("a")).toHaveAttribute(
    "href",
    "/account/delete",
  );
  expect(instructions?.querySelector("form")).toBeNull();
});
