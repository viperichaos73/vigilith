import assert from "node:assert/strict";
import test from "node:test";

import {
  canDesktopRuntimeAcceptFutureWork,
  createDesktopRuntimeBoundary,
  desktopRuntimeNoRealCapabilityFlags,
  stopDesktopRuntimeBoundary,
} from "../src/runtime-boundary.ts";

test("desktop runtime boundary models every placeholder status", () => {
  const expected = {
    synthetic: {
      canAcceptFutureWork: true,
      acceptedWorkKinds: ["synthetic_fixture"],
      blockReasons: [],
    },
    preview: {
      canAcceptFutureWork: true,
      acceptedWorkKinds: ["preview_only"],
      blockReasons: [],
    },
    real_unavailable: {
      canAcceptFutureWork: false,
      acceptedWorkKinds: [],
      blockReasons: ["real_runtime_unavailable"],
    },
    paused: {
      canAcceptFutureWork: false,
      acceptedWorkKinds: [],
      blockReasons: ["runtime_paused"],
    },
    blocked: {
      canAcceptFutureWork: false,
      acceptedWorkKinds: [],
      blockReasons: ["policy_blocked"],
    },
  };

  for (const [status, expectation] of Object.entries(expected)) {
    const boundary = createDesktopRuntimeBoundary(status);

    assert.equal(boundary.kind, "desktop_runtime_boundary");
    assert.equal(boundary.status, status);
    assert.equal(
      canDesktopRuntimeAcceptFutureWork(boundary),
      expectation.canAcceptFutureWork,
      status,
    );
    assert.deepEqual(
      boundary.workGate.acceptedWorkKinds,
      expectation.acceptedWorkKinds,
      status,
    );
    assert.deepEqual(boundary.workGate.blockReasons, expectation.blockReasons);
    assert.equal(boundary.workGate.policyRequiredBeforeExecution, true);
    assert.equal(boundary.controlContract.controlsEmitIntentOnly, true);
    assert.equal(boundary.controlContract.confirmationCannotExecuteAction, true);
    assert.equal(boundary.controlContract.policyRequiredBeforeExecution, true);
  }
});

test("desktop runtime boundary exposes no real capability flags", () => {
  const boundary = createDesktopRuntimeBoundary("synthetic");

  assert.deepEqual(boundary.capabilities, desktopRuntimeNoRealCapabilityFlags);

  for (const [capability, available] of Object.entries(boundary.capabilities)) {
    assert.equal(available, false, capability);
  }
});

test("pause, revoke, and blocked transitions stop future runtime work", () => {
  const activeBoundary = createDesktopRuntimeBoundary("synthetic");

  const pausedBoundary = stopDesktopRuntimeBoundary(activeBoundary, "pause");
  const revokedBoundary = stopDesktopRuntimeBoundary(activeBoundary, "revoke");
  const blockedBoundary = stopDesktopRuntimeBoundary(activeBoundary, "blocked");

  assert.equal(pausedBoundary.status, "paused");
  assert.equal(pausedBoundary.workGate.canAcceptFutureWork, false);
  assert.deepEqual(pausedBoundary.workGate.blockReasons, ["runtime_paused"]);

  assert.equal(revokedBoundary.status, "synthetic");
  assert.equal(revokedBoundary.permissionRevoked, true);
  assert.equal(revokedBoundary.workGate.canAcceptFutureWork, false);
  assert.deepEqual(revokedBoundary.workGate.blockReasons, [
    "permission_revoked",
  ]);

  assert.equal(blockedBoundary.status, "blocked");
  assert.equal(blockedBoundary.workGate.canAcceptFutureWork, false);
  assert.deepEqual(blockedBoundary.workGate.blockReasons, ["policy_blocked"]);
});
