import assert from "node:assert/strict";
import test from "node:test";

import {
  canRuntimeReadinessGateAcceptFutureWork,
  createRuntimeReadinessGate,
  createRuntimeReadinessGates,
  createRuntimeReadinessMilestoneSummary,
  runtimeReadinessCapabilities,
  runtimeReadinessMilestoneCatalog,
  runtimeReadinessMilestoneStages,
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
    assert.ok(gate.blockReasons.includes("milestone_incomplete"), capability);
    assert.ok(gate.missingRequirements.length > 0, capability);
    assert.ok(gate.visibleControlsRequired.length > 0, capability);
    assert.ok(gate.policyRequirements.length > 0, capability);
    assert.ok(gate.auditRequirements.length > 0, capability);
    assert.ok(gate.retentionRequirements.length > 0, capability);
    assert.equal(gate.milestoneSummary.kind, "runtime_readiness_milestone_summary");
    assert.equal(gate.milestoneSummary.capability, capability);
    assert.equal(gate.milestoneSummary.currentStage, "unavailable");
    assert.equal(gate.milestoneSummary.nextStage, "contract_ready");
    assert.equal(gate.milestoneSummary.integrationReady, false);
    assert.equal(gate.milestoneSummary.allCriticalConditionsSatisfied, false);
    assert.ok(
      gate.milestoneSummary.missingCriticalConditionCount > 0,
      capability,
    );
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

test("runtime readiness milestone maps cover every capability and stage", () => {
  for (const capability of runtimeReadinessCapabilities) {
    const milestones = runtimeReadinessMilestoneCatalog[capability];

    assert.deepEqual(
      milestones.map((milestone) => milestone.stage),
      [...runtimeReadinessMilestoneStages],
      capability,
    );

    for (const milestone of milestones) {
      assert.ok(milestone.label.length > 0, `${capability}:${milestone.stage}`);
      assert.ok(
        milestone.entrySummary.length > 0,
        `${capability}:${milestone.stage}`,
      );

      if (milestone.stage === "unavailable") {
        assert.equal(milestone.conditions.length, 0, capability);
        continue;
      }

      assert.ok(milestone.conditions.length > 0, `${capability}:${milestone.stage}`);
      for (const condition of milestone.conditions) {
        assert.match(
          condition.id,
          new RegExp(`^${capability}:${milestone.stage}:`),
          condition.id,
        );
        assert.equal(condition.critical, true, condition.id);
        assert.ok(condition.summary.length > 0, condition.id);
      }
    }
  }
});

test("runtime readiness milestone summaries progress only when critical conditions are satisfied", () => {
  for (const capability of runtimeReadinessCapabilities) {
    const [firstCondition] = runtimeReadinessMilestoneCatalog[capability]
      .flatMap((milestone) => milestone.conditions);

    assert.ok(firstCondition, capability);

    const partial = createRuntimeReadinessMilestoneSummary(capability, {
      satisfiedConditionIds: [firstCondition.id],
    });

    assert.equal(partial.currentStage, "unavailable", capability);
    assert.equal(partial.nextStage, "contract_ready", capability);
    assert.equal(partial.integrationReady, false, capability);
    assert.equal(partial.allCriticalConditionsSatisfied, false, capability);
    assert.ok(partial.missingCriticalConditionCount > 0, capability);
    assert.ok(partial.nextMissingCriticalConditions.length > 0, capability);

    const complete = createRuntimeReadinessMilestoneSummary(capability, {
      satisfiedConditionIds: allMilestoneConditionIds(capability),
    });

    assert.equal(complete.currentStage, "integration_ready", capability);
    assert.equal(complete.nextStage, null, capability);
    assert.equal(complete.integrationReady, true, capability);
    assert.equal(complete.allCriticalConditionsSatisfied, true, capability);
    assert.equal(complete.missingCriticalConditionCount, 0, capability);
    assert.deepEqual(complete.nextMissingCriticalConditions, [], capability);
  }
});

test("ready status fails closed when any critical milestone condition is missing", () => {
  for (const capability of runtimeReadinessCapabilities) {
    const allConditionIds = allMilestoneConditionIds(capability);
    const gate = createRuntimeReadinessGate(capability, {
      readinessStatus: "ready",
      missingRequirements: [],
      satisfiedMilestoneConditionIds: allConditionIds.slice(1),
    });

    assert.equal(gate.canAcceptFutureWork, false, capability);
    assert.deepEqual(gate.blockReasons, ["milestone_incomplete"], capability);
    assert.equal(gate.milestoneSummary.integrationReady, false, capability);
    assert.equal(
      gate.milestoneSummary.allCriticalConditionsSatisfied,
      false,
      capability,
    );
  }
});

test("pause and revoke stop a readiness gate from accepting future work", () => {
  const readyGate = createRuntimeReadinessGate("action_execution", {
    readinessStatus: "ready",
    missingRequirements: [],
    satisfiedMilestoneConditionIds: allMilestoneConditionIds("action_execution"),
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
    milestoneInputs: allMilestoneInputs(),
  });

  assert.equal(readyGates.canAcceptFutureWork, true);

  for (const reason of ["pause", "revoke", "blocked"]) {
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
  assert.deepEqual(gate.blockReasons, [
    "requirements_missing",
    "milestone_incomplete",
  ]);
});

test("ready status can accept future work only when gate and milestone contracts are complete", () => {
  const gatesModel = createRuntimeReadinessGates({
    readinessStatus: "ready",
    gateInputs: {
      real_sensing: { missingRequirements: [] },
      model_invocation: { missingRequirements: [] },
      adapter_io: { missingRequirements: [] },
      persistent_memory: { missingRequirements: [] },
      action_execution: { missingRequirements: [] },
    },
    milestoneInputs: allMilestoneInputs(),
  });

  assert.equal(gatesModel.canAcceptFutureWork, true);

  for (const capability of runtimeReadinessCapabilities) {
    const gate = gatesModel.gates[capability];

    assert.equal(gate.canAcceptFutureWork, true, capability);
    assert.deepEqual(gate.blockReasons, [], capability);
    assert.equal(gate.milestoneSummary.integrationReady, true, capability);
    assert.equal(
      gate.milestoneSummary.allCriticalConditionsSatisfied,
      true,
      capability,
    );
  }
});

function allMilestoneConditionIds(capability) {
  return runtimeReadinessMilestoneCatalog[capability].flatMap((milestone) =>
    milestone.conditions.map((condition) => condition.id),
  );
}

function allMilestoneInputs() {
  return Object.fromEntries(
    runtimeReadinessCapabilities.map((capability) => [
      capability,
      { satisfiedConditionIds: allMilestoneConditionIds(capability) },
    ]),
  );
}
