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
  assert.equal(shell.currentPreviewSurface, "interactive");
  assert.equal(shell.uiState, uiState);
  assert.equal(shell.canExecuteActions, false);
  assert.equal(shell.canAcceptFutureWork, true);
  assert.equal(shell.runtimeBoundary.status, "synthetic");
  assert.equal(shell.runtimeBoundary.controlContract.controlsEmitIntentOnly, true);
  assert.equal(shell.safetyDisclosure.realSensingAvailable, false);
  assert.equal(shell.safetyDisclosure.realAdapterIoAvailable, false);
  assert.equal(shell.safetyDisclosure.realActionExecutionAvailable, false);
  assert.equal(shell.safetyDisclosure.usesSyntheticStateOnly, true);
  assert.ok(shell.controls.every((control) => control.behavior === "emit_intent_only"));
  assert.deepEqual(
    shell.controls.map((control) => control.intent),
    expectedIntents,
  );
  assert.ok(shell.controls.every((control) => control.visibility === "always"));
});

test("desktop shell models every runtime boundary state", () => {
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

  const expectedRuntimeStatus = {
    paused: "paused",
    active: "synthetic",
    review_required: "preview",
    real_unavailable: "real_unavailable",
    revoked: "synthetic",
    blocked: "blocked",
  };
  const expectedPreviewSurface = {
    paused: "synthetic",
    active: "interactive",
    review_required: "agent_kernel",
    real_unavailable: "synthetic",
    revoked: "synthetic",
    blocked: "synthetic",
  };

  for (const state of [
    "paused",
    "active",
    "review_required",
    "real_unavailable",
    "revoked",
    "blocked",
  ]) {
    const shell = createDesktopAppShell({}, state);
    const controlIds = shell.controls.map((control) => control.id);

    assert.equal(shell.experienceState, state);
    assert.equal(shell.runtimeBoundary.status, expectedRuntimeStatus[state]);
    assert.equal(shell.currentPreviewSurface, expectedPreviewSurface[state]);
    assert.equal(shell.canExecuteActions, false);
    assert.equal(
      shell.canAcceptFutureWork,
      shell.runtimeBoundary.workGate.canAcceptFutureWork,
    );
    assert.match(shell.banner, /runtime|fixture|preview/i);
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

test("desktop shell keeps revoked runtime work blocked while controls emit intent", () => {
  const shell = createDesktopAppShell(
    {},
    {
      runtimeBoundaryStatus: "synthetic",
      permissionRevoked: true,
    },
  );

  assert.equal(shell.experienceState, "revoked");
  assert.equal(shell.currentPreviewSurface, "synthetic");
  assert.equal(shell.runtimeBoundary.permissionRevoked, true);
  assert.equal(shell.canAcceptFutureWork, false);
  assert.deepEqual(shell.runtimeBoundary.workGate.blockReasons, [
    "permission_revoked",
  ]);
  assert.ok(shell.controls.every((control) => control.behavior === "emit_intent_only"));
});

test("desktop shell can expose revoked state as a fail-closed surface", () => {
  const shell = createDesktopAppShell({}, "revoked");

  assert.equal(shell.experienceState, "revoked");
  assert.equal(shell.currentPreviewSurface, "synthetic");
  assert.equal(shell.runtimeBoundary.status, "synthetic");
  assert.equal(shell.runtimeBoundary.permissionRevoked, true);
  assert.equal(shell.canExecuteActions, false);
  assert.equal(shell.canAcceptFutureWork, false);
  assert.deepEqual(shell.runtimeBoundary.workGate.blockReasons, [
    "permission_revoked",
  ]);
  assert.ok(shell.controls.every((control) => control.behavior === "emit_intent_only"));
});
