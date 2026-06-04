import assert from "node:assert/strict";
import test from "node:test";

import { createDesktopAppShell } from "../src/app-shell.ts";

test("desktop app shell preserves supplied UI state without executing actions", () => {
  const uiState = { source: "synthetic-fixture" };
  const shell = createDesktopAppShell(uiState);

  assert.equal(shell.mode, "placeholder");
  assert.equal(shell.experienceState, "active");
  assert.equal(shell.uiState, uiState);
  assert.equal(shell.canExecuteActions, false);
  assert.equal(shell.safetyDisclosure.realSensingAvailable, false);
  assert.equal(shell.safetyDisclosure.realActionExecutionAvailable, false);
  assert.equal(shell.safetyDisclosure.usesSyntheticStateOnly, true);
  assert.ok(shell.controls.every((control) => control.behavior === "emit_intent_only"));
  assert.ok(shell.controls.every((control) => control.visibility === "always"));
});

test("desktop shell models paused, active, review-required, and blocked states", () => {
  for (const state of ["paused", "active", "review_required", "blocked"]) {
    const shell = createDesktopAppShell({}, state);
    const controlIds = shell.controls.map((control) => control.id);

    assert.equal(shell.experienceState, state);
    assert.equal(shell.canExecuteActions, false);
    assert.match(shell.banner, /No sensing or actions are available/i);
    assert.deepEqual(controlIds, [
      "pause",
      "review_permissions",
      "review_audit_log",
    ]);
    assert.ok(shell.controls.every((control) => control.visibility === "always"));
    assert.match(shell.safetyDisclosure.summary, /No real sensing/i);
  }
});
