import assert from "node:assert/strict";
import test from "node:test";

import { createDesktopRuntimePlaceholder } from "../src/desktop-runtime-placeholder.ts";

test("desktop runtime placeholder disables sensitive capabilities", () => {
  const runtime = createDesktopRuntimePlaceholder();

  assert.equal(runtime.implementationStatus, "not_implemented");
  assert.equal(runtime.status, "real_unavailable");
  assert.equal(runtime.canExecuteActions, false);
  assert.equal(runtime.canAcceptFutureWork, false);
  assert.equal(runtime.persistsData, false);
  assert.equal(runtime.transmitsData, false);
  assert.equal(runtime.realSensingAvailable, false);
  assert.equal(runtime.realAdapterIoAvailable, false);
  assert.equal(runtime.realActionExecutionAvailable, false);
  assert.equal(runtime.runtimeBoundary.workGate.canAcceptFutureWork, false);
  assert.deepEqual(runtime.runtimeBoundary.workGate.blockReasons, [
    "real_runtime_unavailable",
  ]);

  for (const capability of [
    "screen_capture",
    "camera_access",
    "microphone_access",
    "message_access",
    "audio_capture",
    "video_capture",
    "device_state_access",
    "credential_access",
    "token_balance_access",
    "real_adapter_io",
    "automatic_clicking",
    "action_execution",
    "external_messaging",
    "payments",
    "file_deletion",
    "system_settings",
    "network_transmission",
  ]) {
    assert.ok(runtime.blockedCapabilities.includes(capability));
  }

  for (const [capability, available] of Object.entries(runtime.capabilityFlags)) {
    assert.equal(available, false, capability);
  }
});

test("desktop runtime placeholder propagates pause, revoke, and blocked gates", () => {
  const paused = createDesktopRuntimePlaceholder("paused");
  const revoked = createDesktopRuntimePlaceholder({
    status: "synthetic",
    permissionRevoked: true,
  });
  const blocked = createDesktopRuntimePlaceholder("blocked");

  assert.equal(paused.canAcceptFutureWork, false);
  assert.deepEqual(paused.runtimeBoundary.workGate.blockReasons, [
    "runtime_paused",
  ]);

  assert.equal(revoked.canAcceptFutureWork, false);
  assert.deepEqual(revoked.runtimeBoundary.workGate.blockReasons, [
    "permission_revoked",
  ]);

  assert.equal(blocked.canAcceptFutureWork, false);
  assert.deepEqual(blocked.runtimeBoundary.workGate.blockReasons, [
    "policy_blocked",
  ]);
});
