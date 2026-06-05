import assert from "node:assert/strict";
import test from "node:test";

import { createDesktopAppShell } from "../src/app-shell.ts";

test("desktop app shell preserves supplied UI state without executing actions", () => {
  const uiState = { source: "synthetic-fixture" };
  const shell = createDesktopAppShell(uiState);
  const expectedIntents = [
    "pause_requested",
    "review_permissions_requested",
    "review_audit_requested",
  ];

  assert.equal(shell.mode, "placeholder");
  assert.equal(shell.experienceState, "active");
  assert.equal(shell.uiState, uiState);
  assert.equal(shell.canExecuteActions, false);
  assert.equal(shell.safetyDisclosure.realSensingAvailable, false);
  assert.equal(shell.safetyDisclosure.realActionExecutionAvailable, false);
  assert.equal(shell.safetyDisclosure.usesSyntheticStateOnly, true);
  assert.ok(shell.controls.every((control) => control.behavior === "emit_intent_only"));
  assert.deepEqual(
    shell.controls.map((control) => control.intent),
    expectedIntents,
  );
  assert.ok(shell.controls.every((control) => control.visibility === "always"));
});

test("desktop shell models paused, active, review-required, and blocked states", () => {
  const expectedControlContract = {
    pause: {
      behavior: "emit_intent_only",
      activeIntent: "pause_requested",
      pausedIntent: "resume_requested",
    },
    review_permissions: {
      behavior: "emit_intent_only",
      intent: "review_permissions_requested",
    },
    review_audit_log: {
      behavior: "emit_intent_only",
      intent: "review_audit_requested",
    },
  };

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
    assert.ok(
      shell.controls.every((control) => control.behavior === "emit_intent_only"),
      state,
    );
    assert.deepEqual(
      Object.fromEntries(
        shell.controls.map((control) => [
          control.id,
          {
            behavior: control.behavior,
            intent: control.intent,
          },
        ]),
      ),
      {
        pause: {
          behavior: expectedControlContract.pause.behavior,
          intent:
            state === "paused"
              ? expectedControlContract.pause.pausedIntent
              : expectedControlContract.pause.activeIntent,
        },
        review_permissions: {
          behavior: expectedControlContract.review_permissions.behavior,
          intent: expectedControlContract.review_permissions.intent,
        },
        review_audit_log: {
          behavior: expectedControlContract.review_audit_log.behavior,
          intent: expectedControlContract.review_audit_log.intent,
        },
      },
    );
    assert.match(shell.safetyDisclosure.summary, /No real sensing/i);
  }
});
