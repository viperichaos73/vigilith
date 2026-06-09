import assert from "node:assert/strict";
import test from "node:test";

import {
  createDesktopKernelPreviewShell,
  createDesktopKernelReadinessSummary,
} from "../src/kernel-preview-shell.ts";

const expectedStateContract = {
  active: {
    previewSurface: "interactive",
    experienceState: "active",
    runtimeStatus: "synthetic",
    runtimeCanAcceptFutureWork: true,
    desktopBlockReasons: [],
    gateStatus: "unavailable",
    gateBlockReasons: [
      "capability_unavailable",
      "requirements_missing",
      "milestone_incomplete",
    ],
  },
  preview: {
    previewSurface: "agent_kernel",
    experienceState: "review_required",
    runtimeStatus: "preview",
    runtimeCanAcceptFutureWork: true,
    desktopBlockReasons: [],
    gateStatus: "unavailable",
    gateBlockReasons: [
      "capability_unavailable",
      "requirements_missing",
      "milestone_incomplete",
    ],
  },
  paused: {
    previewSurface: "synthetic",
    experienceState: "paused",
    runtimeStatus: "paused",
    runtimeCanAcceptFutureWork: false,
    desktopBlockReasons: ["runtime_paused"],
    gateStatus: "paused",
    gateBlockReasons: [
      "runtime_paused",
      "requirements_missing",
      "milestone_incomplete",
    ],
  },
  revoked: {
    previewSurface: "synthetic",
    experienceState: "revoked",
    runtimeStatus: "synthetic",
    runtimeCanAcceptFutureWork: false,
    desktopBlockReasons: ["permission_revoked"],
    gateStatus: "revoked",
    gateBlockReasons: [
      "permission_revoked",
      "requirements_missing",
      "milestone_incomplete",
    ],
  },
  blocked: {
    previewSurface: "synthetic",
    experienceState: "blocked",
    runtimeStatus: "blocked",
    runtimeCanAcceptFutureWork: false,
    desktopBlockReasons: ["policy_blocked"],
    gateStatus: "blocked",
    gateBlockReasons: [
      "policy_blocked",
      "requirements_missing",
      "milestone_incomplete",
    ],
  },
};

test("desktop kernel preview shell composes active preview paused revoked and blocked contracts", () => {
  for (const [state, expected] of Object.entries(expectedStateContract)) {
    const shell = createDesktopKernelPreviewShell({ state });

    assert.equal(shell.kind, "desktop_kernel_preview_shell_contract");
    assert.equal(shell.state, state);
    assert.equal(shell.currentPreviewSurface, expected.previewSurface);
    assert.equal(shell.appShell.experienceState, expected.experienceState);
    assert.equal(shell.runtimeBoundary.status, expected.runtimeStatus);
    assert.equal(shell.runtimeBoundary.workGate.canAcceptFutureWork, expected.runtimeCanAcceptFutureWork);
    assert.deepEqual(shell.runtimeBoundary.workGate.blockReasons, expected.desktopBlockReasons);
    assert.equal(shell.canExecuteActions, false);
    assert.equal(shell.canAcceptFutureWork, false);
    assert.equal(shell.workAcceptance.canAcceptFutureWork, false);
    assert.equal(shell.workAcceptance.failClosed, true);
    assert.equal(shell.workAcceptance.desktopRuntimeCanAcceptFutureWork, expected.runtimeCanAcceptFutureWork);
    assert.equal(shell.workAcceptance.readinessGatesCanAcceptFutureWork, false);

    for (const capability of shell.readinessSummary.capabilities) {
      assert.equal(capability.readinessStatus, expected.gateStatus, capability.capability);
      assert.equal(capability.canAcceptFutureWork, false, capability.capability);
      assert.deepEqual(capability.blockReasons, expected.gateBlockReasons, capability.capability);
      assert.ok(capability.missingRequirementCount > 0, capability.capability);
      assert.ok(capability.visibleControlRequirementCount > 0, capability.capability);
      assert.ok(capability.policyRequirementCount > 0, capability.capability);
      assert.ok(capability.auditRequirementCount > 0, capability.capability);
      assert.ok(capability.retentionRequirementCount > 0, capability.capability);
    }
  }
});

test("desktop kernel preview shell keeps agent-kernel inspector dry-run and inert", () => {
  const shell = createDesktopKernelPreviewShell();

  assert.equal(shell.currentPreviewSurface, "agent_kernel");
  assert.equal(shell.agentKernelInspector.synthetic, true);
  assert.equal(shell.agentKernelInspector.boundary.dryRunOnly, true);
  assert.equal(shell.agentKernelInspector.boundary.realRunnerConnected, false);
  assert.equal(shell.agentKernelInspector.boundary.realSensingAvailable, false);
  assert.equal(shell.agentKernelInspector.boundary.modelInvocationAllowed, false);
  assert.equal(shell.agentKernelInspector.boundary.adapterInvocationAllowed, false);
  assert.equal(shell.agentKernelInspector.boundary.actionExecutionAllowed, false);
  assert.equal(shell.agentKernelInspector.boundary.remoteTransmissionAllowed, false);
  assert.equal(shell.agentKernelInspector.boundary.sensitivePersistenceAllowed, false);
  assert.equal(shell.agentKernelInspector.boundary.approvalDoesNotExecute, true);
  assert.equal(shell.agentKernelInspector.boundary.confirmationReceiptCreated, false);
  assert.equal(shell.agentKernelInspector.taskGraph.executed, false);
  assert.equal(shell.agentKernelInspector.taskGraph.performedEffects, 0);
  assert.equal(shell.agentKernelInspector.policyDryRun.wouldExecute, false);
  assert.equal(shell.agentKernelInspector.policyDryRun.actionExecuted, false);
  assert.equal(shell.agentKernelInspector.policyDryRun.adapterCalled, false);
  assert.equal(shell.agentKernelInspector.policyDryRun.executorCalled, false);
  assert.deepEqual(shell.agentKernelInspector.policyDryRun.performedEffects, []);
  assert.equal(shell.agentKernelInspector.runtimeAuditTrace.actionsExecuted, false);
  assert.equal(shell.agentKernelInspector.runtimeAuditTrace.externalTransmission, false);
  assert.deepEqual(shell.agentKernelInspector.runtimeAuditTrace.performedEffects, []);
});

test("desktop kernel preview shell exposes only intent-only controls", () => {
  const shell = createDesktopKernelPreviewShell({ state: "preview" });

  assert.ok(shell.controls.length > shell.appShell.controls.length);

  for (const control of shell.controls) {
    assert.equal(control.behavior, "emit_intent_only", control.id);
    assert.equal(control.visible, true, control.id);
    assert.equal(control.approvalDoesNotExecute, true, control.id);
    assert.equal(control.wouldExecuteAction, false, control.id);
  }

  assert.ok(
    shell.controls.some(
      (control) =>
        control.source === "agent_kernel_inspector" &&
        control.intent === "approve_confirmation_requested" &&
        control.enabled === false,
    ),
  );
});

test("desktop kernel readiness summary keeps real runtime API boundary disconnected", () => {
  const summary = createDesktopKernelReadinessSummary();

  assert.equal(summary.kind, "desktop_kernel_readiness_summary");
  assert.equal(summary.canAcceptFutureWork, false);
  assert.equal(summary.runtimeApiBoundary.desktopFrameworkApiConnected, false);
  assert.equal(summary.runtimeApiBoundary.osApiConnected, false);
  assert.equal(summary.runtimeApiBoundary.sensorApiConnected, false);
  assert.equal(summary.runtimeApiBoundary.actionExecutorConnected, false);
  assert.deepEqual(
    summary.capabilities.map((capability) => capability.capability),
    [
      "real_sensing",
      "model_invocation",
      "adapter_io",
      "persistent_memory",
      "action_execution",
    ],
  );
});
