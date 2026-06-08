import assert from "node:assert/strict";
import test from "node:test";

import {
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
