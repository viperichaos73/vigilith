import assert from "node:assert/strict";
import test from "node:test";

import {
  createActionExecutionPlan,
  createActionIntent,
  createInputSummary,
} from "@vigilith/actions";
import { createInMemoryCapabilityRegistry } from "@vigilith/capability-registry";
import {
  appendRuntimeAuditEvent,
  createRuntimeAuditTrace,
  summarizeRuntimeAuditTrace,
} from "@vigilith/core";
import {
  createPlanDraft,
  evaluatePlanDraft,
} from "@vigilith/decision-engine";
import {
  createTaskGraphDryRunRuntime,
  createTaskGraphPlan,
  createTaskNodePolicyMetadata,
} from "@vigilith/task-graph-runtime";

const createdAt = "2026-06-07T09:00:00.000Z";
const evaluatedAt = "2026-06-07T09:00:01.000Z";
const plannedAt = "2026-06-07T09:00:02.000Z";
const recordedAt = "2026-06-07T09:00:03.000Z";

test("synthetic agent-kernel contract chains planner capability task graph and audit trace without execution", async () => {
  let routeCalls = 0;
  let adapterInvocationCount = 0;
  let externalRuntimeInvocationCount = 0;
  let executorInvocationCount = 0;

  const planDraft = createPlanDraft({
    id: "plan-agent-kernel",
    createdAt,
    intent: {
      id: "intent-agent-kernel",
      mode: "propose-action",
      purpose: "Prepare a local draft for user review.",
      scope: "local_draft:create",
      summary: "Draft a local note from minimized context.",
    },
    explanation:
      "The Vigilith-native planner records a draft only. It does not invoke a model, adapter, or executor.",
    requiredCapabilities: [
      {
        id: "local-draft.create",
        purpose: "Prepare a local draft for user review.",
        scope: "local_draft:create",
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        policyEvaluationRequired: true,
      },
    ],
    steps: [
      {
        id: "step-local-draft",
        sequence: 0,
        purpose: "Prepare a local draft for user review.",
        scope: "local_draft:create",
        risk: "low",
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
        requiredCapabilities: [
          {
            id: "local-draft.create",
            purpose: "Prepare a local draft for user review.",
            scope: "local_draft:create",
            sensitivity: "personal",
            dataBoundary: "local_ephemeral",
            retention: "session",
            policyEvaluationRequired: true,
          },
        ],
        policyEvaluationRequired: true,
      },
    ],
  });
  const planDecision = evaluatePlanDraft(planDraft, () => evaluatedAt);

  assert.equal(planDecision.outcome, "allowed");
  assert.equal(planDecision.boundary.actionExecutionAllowed, false);
  assert.equal(planDraft.policyRequirements[0].policyEvaluationRequired, true);

  const capabilityRegistry = createInMemoryCapabilityRegistry([
    {
      capabilityId: "local-draft.create",
      actionKind: "create_local_draft",
      permission: {
        scope: "local_draft:create",
        purpose: "Prepare a local draft for user review.",
      },
      riskFloor: "low",
      dataBoundary: {
        sensitivity: "personal",
        mode: "local_ephemeral",
        retention: "session",
      },
      impacts: [],
      policy: {
        policyRequired: true,
        bypassAllowed: false,
        requiresConfirmation: false,
      },
    },
  ]);
  const capabilityLookup = capabilityRegistry.lookup(
    planDraft.requiredCapabilities[0].id,
  );

  assert.equal(capabilityLookup.status, "found");
  assert.equal(capabilityLookup.policy.policyRequired, true);
  assert.equal(capabilityLookup.policy.bypassAllowed, false);

  const grant = {
    state: "granted",
    id: "grant-local-draft",
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    grantedAt: "2026-06-07T08:50:00.000Z",
    expiresAt: "2026-06-07T10:00:00.000Z",
  };

  const taskGraphPlan = createTaskGraphPlan({
    id: "task-graph-agent-kernel",
    createdAt: plannedAt,
    plannerDecisionId: planDecision.id,
    nodes: [
      {
        id: "task-node-local-draft",
        label: "Prepare local draft",
        capabilityId: capabilityLookup.capabilityId,
        action: {
          actionId: "action-local-draft",
          kind: "create_local_draft",
          type: "local.draft.preview",
          scope: "local_draft:create",
          risk: "low",
          riskFactors: [],
          purpose: "Prepare a local draft for user review.",
          createdAt,
          inputSummary: createInputSummary({ fieldCount: 2, itemCount: 1 }),
        },
        policy: createTaskNodePolicyMetadata(planDraft.policyRequirements[0]),
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
        permissionGrants: [grant],
      },
    ],
    edges: [],
  });

  const router = {
    async route(proposal, evaluation = {}) {
      routeCalls += 1;

      assert.equal(evaluation.sensitivity, "personal");
      assert.equal(evaluation.dataBoundary, "local_ephemeral");
      assert.equal(evaluation.retention, "session");
      assert.deepEqual(evaluation.impacts, []);
      assert.equal(evaluation.permissionGrants.length, 1);

      const gateDecision = {
        outcome: "allowed",
        reason: "synthetic_policy_allows_dry_run_only",
        evaluatedAt,
        constraints: [
          "policy-engine-required",
          "dry-run-only",
          "no-execution",
        ],
        risk: proposal.risk,
      };
      const executionPlan = createActionExecutionPlan(
        createActionIntent(
          proposal,
          evaluation.permissionGrants.map((candidate) => candidate.id),
        ),
        "allowed",
        gateDecision.constraints,
        plannedAt,
      );

      return {
        ...proposal,
        status: "dry_run",
        recordedAt,
        executed: false,
        summary: "Synthetic task graph dry run recorded zero performed effects.",
        policyDecision: gateDecision,
        gateDecision,
        executionPlan,
      };
    },
  };

  const taskRuntime = createTaskGraphDryRunRuntime({
    router,
    capabilityRegistry,
    now: (() => {
      const values = [plannedAt, recordedAt, recordedAt];
      let index = 0;
      return () => values[index++] ?? recordedAt;
    })(),
  });
  const taskGraphResult = await taskRuntime.dryRun(taskGraphPlan);

  assert.equal(taskGraphPlan.policyEvaluationRequired, true);
  assert.equal(taskGraphPlan.executed, false);
  assert.equal(taskGraphPlan.nodes[0].policyEvaluationRequired, true);
  assert.equal(taskGraphPlan.nodes[0].policy.policyEvaluationRequired, true);
  assert.equal(taskGraphResult.status, "dry_run");
  assert.equal(taskGraphResult.executed, false);
  assert.equal(taskGraphResult.performedEffects, 0);
  assert.equal(taskGraphResult.nodeResults[0].executed, false);
  assert.equal(taskGraphResult.nodeResults[0].performedEffects, 0);
  assert.equal(taskGraphResult.nodeResults[0].policyEvaluationRequired, true);
  assert.equal(taskGraphResult.nodeResults[0].routeResult.executed, false);
  assert.equal(
    taskGraphResult.nodeResults[0].routeResult.executionPlan.executed,
    false,
  );

  const trace = createRuntimeAuditTrace({
    id: "trace-agent-kernel",
    createdAt,
    purpose:
      "Trace a synthetic Vigilith-native planner to capability to task graph dry run chain.",
    rootIds: [planDraft.id, taskGraphPlan.id, taskGraphPlan.nodes[0].id],
  });
  const withPlanner = appendRuntimeAuditEvent(trace, {
    id: "event-planner",
    occurredAt: createdAt,
    stage: "planner",
    eventType: "planner_decision",
    category: "event",
    summary:
      "Planner drafted a local-only plan with shared policy metadata and no model invocation.",
    relatedIds: [planDraft.id, planDecision.id],
    parentEventIds: [],
    permissionReferences: [],
    retention: {
      retention: "session",
      dataBoundary: "local_ephemeral",
      traceStorage: "in_memory_only",
      storesRawSensitiveContent: false,
      externalTransmission: false,
    },
    dryRun: {
      status: "not_applicable",
      recordedAt: createdAt,
      summary: "Planning recorded metadata only and executed nothing.",
      executed: false,
      performedEffects: [],
      sensitiveDetailsRedacted: true,
    },
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  });
  const withTask = appendRuntimeAuditEvent(withPlanner, {
    id: "event-task",
    occurredAt: plannedAt,
    stage: "task",
    eventType: "task_candidate",
    category: "event",
    summary:
      "Task graph candidate was assembled from planner policy metadata and capability manifest lookup only.",
    relatedIds: [
      taskGraphPlan.id,
      taskGraphPlan.nodes[0].id,
      capabilityLookup.capabilityId,
    ],
    parentEventIds: ["event-planner"],
    permissionReferences: [
      {
        grantId: grant.id,
        state: grant.state,
        scopeSummary: "Local draft scope only.",
        purposeSummary: "Prepare a local draft for user review.",
        active: true,
        revocable: true,
      },
    ],
    retention: {
      retention: "session",
      dataBoundary: "local_ephemeral",
      traceStorage: "in_memory_only",
      storesRawSensitiveContent: false,
      externalTransmission: false,
    },
    dryRun: {
      status: "not_applicable",
      recordedAt: plannedAt,
      summary: "Task graph composition remained dry-run-only metadata.",
      executed: false,
      performedEffects: [],
      sensitiveDetailsRedacted: true,
    },
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  });
  const withAction = appendRuntimeAuditEvent(withTask, {
    id: "event-action",
    occurredAt: recordedAt,
    stage: "action",
    eventType: "action_dry_run",
    category: "action",
    summary:
      "Task graph dry run routed a local draft proposal without adapter or executor execution.",
    relatedIds: [
      taskGraphPlan.nodes[0].action.actionId,
      capabilityLookup.capabilityId,
      taskGraphPlan.nodes[0].id,
    ],
    parentEventIds: ["event-task"],
    policy: {
      policyDecisionId: `${taskGraphPlan.nodes[0].action.actionId}:policy`,
      evaluatedAt,
      outcome: taskGraphResult.nodeResults[0].policyDecision.outcome,
      risk: taskGraphResult.nodeResults[0].policyDecision.risk,
      summary: taskGraphResult.nodeResults[0].policyDecision.reason,
      sensitiveDetailsRedacted: true,
    },
    permissionReferences: [
      {
        grantId: grant.id,
        state: grant.state,
        scopeSummary: "Local draft scope only.",
        purposeSummary: "Prepare a local draft for user review.",
        active: true,
        revocable: true,
      },
    ],
    retention: {
      retention: "session",
      dataBoundary: "local_ephemeral",
      traceStorage: "in_memory_only",
      storesRawSensitiveContent: false,
      externalTransmission: false,
    },
    dryRun: {
      status: "dry_run",
      recordedAt,
      summary: taskGraphResult.nodeResults[0].routeResult.summary,
      executed: false,
      performedEffects: [],
      sensitiveDetailsRedacted: true,
    },
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  });
  const traceSummary = summarizeRuntimeAuditTrace(withAction);

  assert.equal(traceSummary.actionDryRunCount, 1);
  assert.equal(traceSummary.actionsExecuted, false);
  assert.equal(traceSummary.rawSensitiveContentIncluded, false);
  assert.deepEqual(traceSummary.policyOutcomes, ["allowed"]);
  assert.deepEqual(traceSummary.performedEffects, []);
  assert.equal(traceSummary.timeline.at(-1).outcome, "dry_run");
  assert.equal(
    withAction.events.every(
      (event) =>
        event.executed === false &&
        event.rawSensitiveContentIncluded === false &&
        event.sensitiveDetailsRedacted === true,
    ),
    true,
  );

  assert.equal(routeCalls, 1);
  assert.equal(adapterInvocationCount, 0);
  assert.equal(externalRuntimeInvocationCount, 0);
  assert.equal(executorInvocationCount, 0);
});
