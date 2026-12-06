import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

test("mobile ESLint rejects web and unapproved workspace imports", () => {
  const cwd = resolve(__dirname, "../..");
  const result = spawnSync(
    process.execPath,
    [
      resolve(cwd, "../node_modules/eslint/bin/eslint.js"),
      "--stdin",
      "--stdin-filename",
      "src/navigation/fixture.ts",
      "--format",
      "json",
    ],
    {
      cwd,
      encoding: "utf8",
      input: readFileSync(
        resolve(__dirname, "__fixtures__/imports.ts.txt"),
        "utf8",
      ),
    },
  );
  expect(result.status).toBe(1);
  const [{ messages }] = JSON.parse(result.stdout) as [
    { messages: { ruleId: string; line: number }[] },
  ];
  expect(
    messages
      .filter((m) => m.ruleId === "mobile/workspace-imports")
      .map((m) => m.line),
  ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
}, 30000);
