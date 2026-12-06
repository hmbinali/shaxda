import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("depends only on the game engine at runtime", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );

  expect({
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  }).toEqual({ "@shaxda/game-engine": "workspace:*" });
});
