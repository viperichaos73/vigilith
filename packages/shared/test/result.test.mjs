import assert from "node:assert/strict";
import test from "node:test";

import { Err, Ok } from "../src/result.ts";

test("Ok creates a successful result", () => {
  const result = Ok({ id: "event-1" });

  assert.deepEqual(result, {
    ok: true,
    value: { id: "event-1" },
  });
});

test("Err creates a failed result", () => {
  const result = Err({ code: "not-found" });

  assert.deepEqual(result, {
    ok: false,
    error: { code: "not-found" },
  });
});
