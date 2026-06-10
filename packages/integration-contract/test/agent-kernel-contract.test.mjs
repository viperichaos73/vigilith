import assert from "node:assert/strict";
import test from "node:test";

import { mockAgentKernelInspectorModel } from "@vigilith/ui";

import {
  createAgentKernelInspectorModelFromSyntheticResult,
  createSyntheticAgentKernelInspectorModel,
  runSyntheticAgentKernel,
  runSyntheticAgentKernelSummary,
} from "../src/index.ts";

test("synthetic agent-kernel runner preserves dry-run-only policy-gated safety boundaries", async () => {
  const result = await runSyntheticAgentKernel();
  const summary = await runSyntheticAgentKernelSummary();
  const nodeResult = result.taskGraphResult.nodeResults[0];

  assert.equal(result.planDecision.outcome, "allowed");
  assert.equal(result.planDecision.boundary.actionExecutionAllowed, false);
  assert.equal(result.planDraft.policyRequirements[0].policyEvaluationRequired, true);

  assert.equal(result.capabilityLookup.status, "found");
  assert.equal(result.capabilityLookup.policy.policyRequired, true);
  assert.equal(result.capabilityLookup.policy.bypassAllowed, false);

  assert.equal(result.taskGraphPlan.policyEvaluationRequired, true);
  assert.equal(result.taskGraphPlan.executed, false);
  assert.equal(result.taskGraphPlan.nodes[0].policyEvaluationRequired, true);
  assert.equal(result.taskGraphPlan.nodes[0].policy.policyEvaluationRequired, true);

  assert.ok(nodeResult);
  assert.equal(result.taskGraphResult.status, "dry_run");
  assert.equal(result.taskGraphResult.executed, false);
  assert.equal(result.taskGraphResult.performedEffects, 0);
  assert.equal(nodeResult.executed, false);
  assert.equal(nodeResult.performedEffects, 0);
  assert.equal(nodeResult.policyEvaluationRequired, true);
  assert.equal(nodeResult.routeResult.executed, false);
  assert.equal(nodeResult.routeResult.executionPlan.executed, false);

  assert.equal(result.runtimeAuditSummary.actionDryRunCount, 1);
  assert.equal(result.runtimeAuditSummary.actionsExecuted, false);
  assert.equal(result.runtimeAuditSummary.rawSensitiveContentIncluded, false);
  assert.deepEqual(result.runtimeAuditSummary.policyOutcomes, ["allowed"]);
  assert.deepEqual(result.runtimeAuditSummary.performedEffects, []);
  assert.equal(result.runtimeAuditSummary.timeline.at(-1)?.outcome, "dry_run");
  assert.equal(
    result.runtimeAuditTrace.events.every(
      (event) =>
        event.executed === false &&
        event.rawSensitiveContentIncluded === false &&
        event.sensitiveDetailsRedacted === true,
    ),
    true,
  );

  assert.equal(result.nodeRouteResult.policyEvaluationRequired, true);
  assert.equal(result.nodeRouteResult.executed, false);
  assert.equal(result.nodeRouteResult.executionPlan.executed, false);

  assert.equal(result.invocationSummary.routeCalls, 1);
  assert.equal(result.invocationSummary.modelInvocationCount, 0);
  assert.equal(result.invocationSummary.adapterInvocationCount, 0);
  assert.equal(result.invocationSummary.externalRuntimeInvocationCount, 0);
  assert.equal(result.invocationSummary.executorInvocationCount, 0);

  assert.equal(result.safetyBoundary.policyEvaluationRequired, true);
  assert.equal(result.safetyBoundary.rawSensitiveContentIncluded, false);
  assert.equal(result.safetyBoundary.realModelInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realAdapterInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realRuntimeInvocationAvailable, false);
  assert.equal(result.safetyBoundary.realExecutorInvocationAvailable, false);

  assert.equal(summary.executed, false);
  assert.equal(summary.performedEffects, 0);
  assert.equal(summary.policyEvaluationRequired, true);
  assert.equal(summary.rawSensitiveContentIncluded, false);
  assert.equal(summary.routeCalls, 1);
  assert.equal(summary.modelInvocationCount, 0);
  assert.equal(summary.adapterInvocationCount, 0);
  assert.equal(summary.externalRuntimeInvocationCount, 0);
  assert.equal(summary.executorInvocationCount, 0);
});

test("synthetic agent-kernel runner derives the inspector model contract without live integrations", async () => {
  const result = await runSyntheticAgentKernel();
  const model = createAgentKernelInspectorModelFromSyntheticResult({ result });
  const asyncModel = await createSyntheticAgentKernelInspectorModel();

  assert.deepEqual(asyncModel, model);
  assert.deepEqual(mockAgentKernelInspectorModel, model);
  assert.ok(model.plannerDraft);
  assert.equal(model.plannerDraft.id, result.planDraft.id);
  assert.equal(model.plannerDraft.boundary.planOnly, true);
  assert.equal(model.plannerDraft.boundary.modelInvocationAllowed, false);
  assert.equal(model.plannerDraft.steps.length, 1);

  assert.equal(model.capabilityLookups.length, 1);
  assert.equal(model.capabilityLookups[0].status, "found");
  assert.equal(model.capabilityLookups[0].capabilityId, "local-draft.create");
  assert.equal(model.capabilityLookups[0].executionMode, "dry_run_only");
  assert.equal(model.capabilityLookups[0].realExecutionAvailable, false);

  assert.equal(model.taskGraph.executionMode, "dry_run");
  assert.equal(model.taskGraph.executed, false);
  assert.equal(model.taskGraph.performedEffects, 0);
  assert.equal(model.taskGraph.nodes.length, 1);
  assert.equal(model.taskGraph.nodes[0].resultStatus, "dry_run");
  assert.equal(model.taskGraph.nodes[0].executed, false);
  assert.equal(model.taskGraph.nodes[0].performedEffects, 0);

  assert.equal(model.policyDryRun.actionExecuted, false);
  assert.equal(model.policyDryRun.adapterCalled, false);
  assert.equal(model.policyDryRun.executorCalled, false);
  assert.deepEqual(model.policyDryRun.performedEffects, []);

  assert.deepEqual(
    model.modelInvocationPreviews.map((preview) => preview.status),
    ["disabled", "unavailable", "mock-only", "awaiting_policy", "blocked"],
  );
  for (const preview of model.modelInvocationPreviews) {
    assert.ok(
      ["disabled", "unavailable"].includes(preview.apiBoundary.adapterStatus),
      preview.id,
    );
    assert.equal(preview.apiBoundary.readinessStatus, preview.status, preview.id);
    assert.equal(
      preview.apiBoundary.credentialBoundary,
      "opaque-reference-only",
      preview.id,
    );
    assert.equal(preview.apiBoundary.apiKeyRead, false, preview.id);
    assert.equal(preview.apiBoundary.processEnvRead, false, preview.id);
    assert.equal(preview.apiBoundary.networkAvailable, false, preview.id);
    assert.equal(preview.apiBoundary.networkCalled, false, preview.id);
    assert.equal(preview.apiBoundary.sdkAvailable, false, preview.id);
    assert.equal(preview.apiBoundary.sdkLoaded, false, preview.id);
    assert.equal(preview.apiBoundary.sdkInvoked, false, preview.id);
    assert.equal(
      preview.apiBoundary.modelInvocationAvailable,
      false,
      preview.id,
    );
    assert.equal(
      preview.apiBoundary.policyRequiredBeforeInvoke,
      true,
      preview.id,
    );
    assert.equal(preview.apiBoundary.realAdapterAvailable, false, preview.id);
    assert.equal(
      preview.approvalBoundary.approvalDoesNotInvokeModel,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.approvalDoesNotExecuteAction,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.modelInvocationRequiresSeparatePolicyEvaluation,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.actionExecutionRequiresSeparatePolicyEvaluation,
      true,
      preview.id,
    );
    assert.equal(preview.rawPromptIncluded, false, preview.id);
    assert.equal(preview.fullContextIncluded, false, preview.id);
    assert.equal(preview.modelInvocationPerformed, false, preview.id);
    assert.equal(preview.externalIo, false, preview.id);
    assert.equal(preview.confirmationReceiptCreated, false, preview.id);
    assert.equal(preview.actionExecuted, false, preview.id);
    assert.deepEqual(preview.performedEffects, [], preview.id);
  }

  assert.equal(model.runtimeAuditTrace.traceId, "trace-agent-kernel");
  assert.equal(model.runtimeAuditTrace.storage, "in_memory_only");
  assert.equal(model.runtimeAuditTrace.actionsExecuted, false);
  assert.equal(model.runtimeAuditTrace.rawSensitiveContentIncluded, false);
  assert.deepEqual(model.runtimeAuditTrace.performedEffects, []);
  assert.equal(model.runtimeAuditTrace.timeline.length, 3);
  assert.deepEqual(
    model.runtimeAuditTrace.timeline.map((item) => item.stage),
    ["planner", "task", "action"],
  );

  assert.equal(model.invocationSummary.modelInvocationCount, 0);
  assert.equal(model.invocationSummary.adapterInvocationCount, 0);
  assert.equal(model.invocationSummary.externalRuntimeInvocationCount, 0);
  assert.equal(model.invocationSummary.executorInvocationCount, 0);
});
