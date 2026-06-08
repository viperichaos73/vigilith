import assert from "node:assert/strict";
import test from "node:test";

import {
  canRuntimeReadinessGateAcceptFutureWork,
  createRuntimeReadinessGate,
  createRuntimeReadinessGates,
  runtimeReadinessCapabilities,
  runtimeReadinessNoRuntimeApiBoundary,
  stopRuntimeReadinessGate,
  stopRuntimeReadinessGates,
} from "../src/runtime-readiness-gates.ts";

test("runtime readiness gates default every real capability to unavailable and blocked", () => {
  const gatesModel = createRuntimeReadinessGates();

  assert.equal(gatesModel.kind, "runtime_readiness_gates");
  assert.equal(gatesModel.canAcceptFutureWork, false);
  assert.deepEqual(
    gatesModel.runtimeApiBoundary,
    runtimeReadinessNoRuntimeApiBoundary,
  );

  for (const capability of runtimeReadinessCapabilities) {
    const gate = gatesModel.gates[capability];

    assert.equal(gate.kind, "runtime_readiness_gate", capability);
    assert.equal(gate.capability, capability);
    assert.equal(gate.readinessStatus, "unavailable", capability);
    assert.equal(
      canRuntimeReadinessGateAcceptFutureWork(gate),
      false,
      capability,
    );
    assert.ok(gate.blockReasons.includes("capability_unavailable"), capability);
    assert.ok(gate.blockReasons.includes("requirements_missing"), capability);
    assert.ok(gate.missingRequirements.length > 0, capability);
    assert.ok(gate.visibleControlsRequired.length > 0, capability);
    assert.ok(gate.policyRequirements.length > 0, capability);
    assert.ok(gate.auditRequirements.length > 0, capability);
    assert.ok(gate.retentionRequirements.length > 0, capability);
    assert.deepEqual(
      gate.runtimeApiBoundary,
      {
        desktopFrameworkApiConnected: false,
        osApiConnected: false,
        sensorApiConnected: false,
        actionExecutorConnected: false,
      },
      capability,
    );
  }
});

test("runtime readiness gates cover the required capability categories", () => {
  assert.deepEqual([...runtimeReadinessCapabilities], [
    "real_sensing",
    "model_invocation",
    "adapter_io",
    "persistent_memory",
    "action_execution",
  ]);
});

test("pause and revoke stop a readiness gate from accepting future work", () => {
  const readyGate = createRuntimeReadinessGate("action_execution", {
    readinessStatus: "ready",
    missingRequirements: [],
  });

  assert.equal(readyGate.canAcceptFutureWork, true);

  const pausedGate = stopRuntimeReadinessGate(readyGate, "pause");
  const revokedGate = stopRuntimeReadinessGate(readyGate, "revoke");
  const blockedGate = stopRuntimeReadinessGate(readyGate, "blocked");

  assert.equal(pausedGate.readinessStatus, "paused");
  assert.equal(pausedGate.canAcceptFutureWork, false);
  assert.deepEqual(pausedGate.blockReasons, ["runtime_paused"]);

  assert.equal(revokedGate.readinessStatus, "revoked");
  assert.equal(revokedGate.canAcceptFutureWork, false);
  assert.deepEqual(revokedGate.blockReasons, ["permission_revoked"]);

  assert.equal(blockedGate.readinessStatus, "blocked");
  assert.equal(blockedGate.canAcceptFutureWork, false);
  assert.deepEqual(blockedGate.blockReasons, ["policy_blocked"]);
});

test("pause and revoke stop all readiness gates from accepting future work", () => {
  const readyGates = createRuntimeReadinessGates({
    readinessStatus: "ready",
    gateInputs: {
      real_sensing: { missingRequirements: [] },
      model_invocation: { missingRequirements: [] },
      adapter_io: { missingRequirements: [] },
      persistent_memory: { missingRequirements: [] },
      action_execution: { missingRequirements: [] },
    },
  });

  assert.equal(readyGates.canAcceptFutureWork, true);

  for (const reason of ["pause", "revoke"]) {
    const stoppedGates = stopRuntimeReadinessGates(readyGates, reason);

    assert.equal(stoppedGates.canAcceptFutureWork, false, reason);
    for (const capability of runtimeReadinessCapabilities) {
      assert.equal(
        stoppedGates.gates[capability].canAcceptFutureWork,
        false,
        `${reason}:${capability}`,
      );
    }
  }
});

test("ready status still blocks when requirements remain missing", () => {
  const gate = createRuntimeReadinessGate("model_invocation", {
    readinessStatus: "ready",
  });

  assert.equal(gate.canAcceptFutureWork, false);
  assert.deepEqual(gate.blockReasons, ["requirements_missing"]);
});
