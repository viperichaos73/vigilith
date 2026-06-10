import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const packageJson = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);

test("root test script keeps workspace, script, and fixture checks wired", () => {
  assert.equal(
    packageJson.scripts?.test,
    "pnpm --recursive --if-present test && node --test scripts/*.test.mjs && pnpm model-api:check-boundary && pnpm examples:check-fixtures",
  );
  assert.deepEqual(packageJson.scripts?.test.split(" && "), [
    "pnpm --recursive --if-present test",
    "node --test scripts/*.test.mjs",
    "pnpm model-api:check-boundary",
    "pnpm examples:check-fixtures",
  ]);
  assert.equal(
    packageJson.scripts?.["model-api:check-boundary"],
    "node scripts/check-model-api-boundary.mjs",
  );
  assert.equal(
    packageJson.scripts?.["examples:check-fixtures"],
    "node scripts/check-dev-ui-fixtures.mjs --check",
  );
  assert.equal(
    packageJson.scripts?.["examples:write-fixtures"],
    "node scripts/check-dev-ui-fixtures.mjs --write",
  );
});
