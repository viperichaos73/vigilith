import assert from "node:assert/strict";
import test from "node:test";

import {
  createAgentKernelInspectorModelFromSyntheticResult,
  runSyntheticAgentKernel,
} from "../../../packages/integration-contract/src/index.ts";
import {
  createRuntimeReadinessDashboardViewModel,
  runtimeReadinessDashboardCapabilities,
} from "../../../packages/ui/src/index.ts";
import {
  getPreviewFixtureByPath,
  previewFixtures,
  safetyBoundaries,
  servedPreviewPaths,
} from "../../../scripts/dev-preview.mjs";
import { createDesktopKernelPreviewShell } from "../src/kernel-preview-shell.ts";

const expectedPreviewRoutes = [
  "/",
  "/interactive",
  "/agent-kernel",
  "/synthetic",
  "/readiness",
];

test("kernel preview product loop stays synthetic local-only from runner through desktop preview routes", async () => {
  const result = await runSyntheticAgentKernel();
  const inspector =
    createAgentKernelInspectorModelFromSyntheticResult({ result });
  const shell = createDesktopKernelPreviewShell({
    state: "preview",
    currentPreviewSurface: "agent_kernel",
    agentKernelInspector: inspector,
  });
  const readinessDashboard = createRuntimeReadinessDashboardViewModel(
    shell.readinessSummary.gates,
    { title: "Kernel preview readiness acceptance" },
  );

  assert.equal(result.dataSource, "synthetic_metadata_only");
  assert.equal(result.safetyBoundary.usesSyntheticFixturesOnly, true);
  assert.equal(result.safetyBoundary.plannerRecordedMetadataOnly, true);
  assert.equal(result.safetyBoundary.capabilityLookupMetadataOnly, true);
  assert.equal(result.safetyBoundary.taskGraphDryRunOnly, true);
  assert.equal(result.safetyBoundary.runtimeAuditInMemoryOnly, true);
  assert.equal(result.safetyBoundary.rawSensitiveContentIncluded, false);
  assert.equal(result.safetyBoundary.persistsSensitiveData, false);
  assert.equal(result.safetyBoundary.transmitsSensitiveData, false);
  assert.equal(result.safetyBoundary.realModelInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realAdapterInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realRuntimeInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realExecutorInvocationAvailable, false);
  assert.equal(result.invocationSummary.modelInvocationCount, 0);
  assert.equal(result.invocationSummary.adapterInvocationCount, 0);
  assert.equal(result.invocationSummary.externalRuntimeInvocationCount, 0);
  assert.equal(result.invocationSummary.executorInvocationCount, 0);
  assert.equal(result.taskGraphPlan.executed, false);
  assert.equal(result.taskGraphResult.executed, false);
  assert.equal(result.taskGraphResult.performedEffects, 0);
  assert.equal(result.nodeRouteResult.executed, false);
  assert.equal(result.nodeRouteResult.executionPlan.executed, false);
  assert.equal(result.runtimeAuditSummary.actionsExecuted, false);
  assert.deepEqual(result.runtimeAuditSummary.performedEffects, []);

  assert.equal(inspector.synthetic, true);
  assert.equal(inspector.safetyBoundary.dataSource, "synthetic_fixtures_only");
  assert.equal(inspector.safetyBoundary.realSensingAvailable, false);
  assert.equal(inspector.safetyBoundary.realActionExecutionAvailable, false);
  assert.equal(inspector.safetyBoundary.persistsSensitiveData, false);
  assert.equal(inspector.safetyBoundary.transmitsSensitiveData, false);
  assert.equal(inspector.boundary.synthetic, true);
  assert.equal(inspector.boundary.dryRunOnly, true);
  assert.equal(inspector.boundary.realRunnerConnected, false);
  assert.equal(inspector.boundary.realSensingAvailable, false);
  assert.equal(inspector.boundary.modelInvocationAllowed, false);
  assert.equal(inspector.boundary.adapterInvocationAllowed, false);
  assert.equal(inspector.boundary.actionExecutionAllowed, false);
  assert.equal(inspector.boundary.remoteTransmissionAllowed, false);
  assert.equal(inspector.boundary.sensitivePersistenceAllowed, false);
  assert.equal(inspector.boundary.approvalDoesNotExecute, true);
  assert.equal(inspector.taskGraph.executed, false);
  assert.equal(inspector.taskGraph.performedEffects, 0);
  assert.equal(inspector.policyDryRun.approvalDoesNotExecute, true);
  assert.equal(inspector.policyDryRun.wouldExecute, false);
  assert.equal(inspector.policyDryRun.actionExecuted, false);
  assert.equal(inspector.policyDryRun.adapterCalled, false);
  assert.equal(inspector.policyDryRun.executorCalled, false);
  assert.deepEqual(inspector.policyDryRun.performedEffects, []);

  assert.equal(shell.kind, "desktop_kernel_preview_shell_contract");
  assert.equal(shell.currentPreviewSurface, "agent_kernel");
  assert.equal(shell.canExecuteActions, false);
  assert.equal(shell.canAcceptFutureWork, false);
  assert.equal(shell.workAcceptance.canAcceptFutureWork, false);
  assert.equal(shell.workAcceptance.failClosed, true);
  assert.equal(shell.workAcceptance.desktopRuntimeCanAcceptFutureWork, true);
  assert.equal(shell.workAcceptance.readinessGatesCanAcceptFutureWork, false);
  assert.equal(shell.appShell.safetyDisclosure.usesSyntheticStateOnly, true);
  assert.equal(shell.appShell.safetyDisclosure.realSensingAvailable, false);
  assert.equal(shell.appShell.safetyDisclosure.realAdapterIoAvailable, false);
  assert.equal(
    shell.appShell.safetyDisclosure.realActionExecutionAvailable,
    false,
  );
  assertNoRealDesktopCapability(shell.runtimeBoundary.capabilities);

  for (const control of shell.controls) {
    assert.equal(control.behavior, "emit_intent_only", control.id);
    assert.equal(control.approvalDoesNotExecute, true, control.id);
    assert.equal(control.wouldExecuteAction, false, control.id);
  }

  assert.deepEqual(
    shell.readinessSummary.capabilities.map(
      (capability) => capability.capability,
    ),
    [...runtimeReadinessDashboardCapabilities],
  );
  assert.equal(readinessDashboard.providerNeutral, true);
  assert.equal(readinessDashboard.staticRendererOnly, true);
  assert.equal(readinessDashboard.localOnly, true);
  assert.equal(readinessDashboard.canAcceptFutureWork, false);
  assert.equal(readinessDashboard.boundary.providerNeutral, true);
  assert.equal(readinessDashboard.boundary.localOnly, true);
  assert.equal(readinessDashboard.boundary.desktopFrameworkConnected, false);
  assert.equal(readinessDashboard.boundary.operatingSystemConnected, false);
  assert.equal(readinessDashboard.boundary.sensorConnected, false);
  assert.equal(readinessDashboard.boundary.actionExecutorConnected, false);
  assert.equal(readinessDashboard.boundary.realCapabilityConnected, false);
  assert.equal(readinessDashboard.boundary.remoteTransmissionAllowed, false);
  assert.equal(readinessDashboard.boundary.sensitivePersistenceAllowed, false);

  for (const gate of readinessDashboard.gates) {
    assert.equal(gate.canAcceptFutureWork, false, gate.capability);
    assert.ok(
      gate.blockReasons.includes("requirements_missing"),
      gate.capability,
    );
  }
  const actionExecutionGate = getReadinessDashboardGate(
    readinessDashboard,
    "action_execution",
  );
  assert.match(
    actionExecutionGate.missingRequirements
      .map((requirement) => requirement.summary)
      .join(" "),
    /No real executor for filesystem writes, shell commands/i,
  );

  assert.deepEqual(servedPreviewPaths, expectedPreviewRoutes);
  assert.deepEqual(
    previewFixtures.map((fixture) => [fixture.id, fixture.relativePath]),
    [
      [
        "interactive",
        "examples/local-interactive-dev-ui-shell/index.html",
      ],
      ["agent-kernel", "examples/local-agent-kernel-inspector/index.html"],
      ["synthetic", "examples/local-synthetic-dev-ui/index.html"],
      ["readiness", "examples/local-readiness-dashboard/index.html"],
    ],
  );
  assert.equal(getPreviewFixtureByPath("/agent-kernel")?.id, "agent-kernel");
  assert.equal(getPreviewFixtureByPath("/readiness")?.id, "readiness");
  assert.equal(getPreviewFixtureByPath("/index.html"), null);
  assert.equal(getPreviewFixtureByPath("/../package.json"), null);
  assert.deepEqual(safetyBoundaries, [
    "checked-in static HTML fixtures only",
    "binds local-only to 127.0.0.1",
    "no real sensing, sensors, adapters, or action execution",
    "no outbound network calls, persistence, credentials, or tokens",
    "approval in the page remains an in-page intent and never executes",
    "only the fixed preview route allowlist is served",
  ]);
});

test("kernel preview pause revoke and blocked states fail closed across shell and readiness dashboard", async () => {
  const result = await runSyntheticAgentKernel();
  const inspector =
    createAgentKernelInspectorModelFromSyntheticResult({ result });

  for (const [state, expectedStatus] of [
    ["paused", "paused"],
    ["revoked", "revoked"],
    ["blocked", "blocked"],
  ]) {
    const shell = createDesktopKernelPreviewShell({
      state,
      agentKernelInspector: inspector,
    });
    const readinessDashboard = createRuntimeReadinessDashboardViewModel(
      shell.readinessSummary.gates,
    );
    const failClosedState = readinessDashboard.failClosedStates.find(
      (candidate) => candidate.readinessStatus === expectedStatus,
    );

    assert.equal(shell.canExecuteActions, false, state);
    assert.equal(shell.canAcceptFutureWork, false, state);
    assert.equal(shell.workAcceptance.canAcceptFutureWork, false, state);
    assert.equal(shell.workAcceptance.failClosed, true, state);
    assert.equal(shell.runtimeBoundary.workGate.canAcceptFutureWork, false, state);
    assert.equal(shell.runtimeBoundary.workGate.acceptedWorkKinds.length, 0, state);
    assert.equal(shell.readinessSummary.canAcceptFutureWork, false, state);
    assert.equal(readinessDashboard.canAcceptFutureWork, false, state);
    assert.ok(failClosedState, state);
    assert.equal(failClosedState.canAcceptFutureWork, false, state);

    for (const capability of shell.readinessSummary.capabilities) {
      assert.equal(capability.readinessStatus, expectedStatus, state);
      assert.equal(capability.canAcceptFutureWork, false, state);
    }

    for (const gate of readinessDashboard.gates) {
      assert.equal(gate.readinessStatus, expectedStatus, state);
      assert.equal(gate.canAcceptFutureWork, false, state);
    }

    for (const gateState of failClosedState.gateStates) {
      assert.equal(gateState.readinessStatus, expectedStatus, state);
      assert.equal(gateState.canAcceptFutureWork, false, state);
    }
  }
});

function assertNoRealDesktopCapability(capabilities) {
  assert.equal(capabilities.realSensingAvailable, false);
  assert.equal(capabilities.realAdapterIoAvailable, false);
  assert.equal(capabilities.realActionExecutionAvailable, false);
  assert.equal(capabilities.screenCaptureAvailable, false);
  assert.equal(capabilities.messageAccessAvailable, false);
  assert.equal(capabilities.audioCaptureAvailable, false);
  assert.equal(capabilities.videoCaptureAvailable, false);
  assert.equal(capabilities.deviceStateAccessAvailable, false);
  assert.equal(capabilities.credentialAccessAvailable, false);
  assert.equal(capabilities.tokenBalanceAccessAvailable, false);
  assert.equal(capabilities.sensitiveDataPersistenceAvailable, false);
  assert.equal(capabilities.networkTransmissionAvailable, false);
}

function getReadinessDashboardGate(model, capability) {
  const gate = model.gates.find(
    (candidate) => candidate.capability === capability,
  );

  if (gate === undefined) {
    throw new Error(`Expected readiness dashboard gate: ${capability}`);
  }

  return gate;
}
