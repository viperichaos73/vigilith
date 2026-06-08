import {
  createActionExecutionPlan,
  createActionIntent,
  createInputSummary,
} from "@vigilith/actions";
import type { ActionRouter, RouteActionResult } from "@vigilith/action-router";
import { createInMemoryCapabilityRegistry } from "@vigilith/capability-registry";
import type { CapabilityLookupFoundResult } from "@vigilith/capability-registry";
import {
  appendRuntimeAuditEvent,
  createRuntimeAuditTrace,
  summarizeRuntimeAuditTrace,
} from "@vigilith/core";
import type {
  RuntimeAuditTrace,
  RuntimeAuditTraceSummary,
} from "@vigilith/core";
import {
  createPlanDraft,
  evaluatePlanDraft,
} from "@vigilith/decision-engine";
import type { PlanDecision, PlanDraft } from "@vigilith/decision-engine";
import type { PermissionGrant } from "@vigilith/policy-engine";
import {
  createTaskGraphDryRunRuntime,
  createTaskGraphPlan,
  createTaskNodePolicyMetadata,
} from "@vigilith/task-graph-runtime";
import type {
  TaskGraphDryRunResult,
  TaskGraphPlan,
} from "@vigilith/task-graph-runtime";

export const syntheticAgentKernelDefaultCreatedAt =
  "2026-06-07T09:00:00.000Z";
export const syntheticAgentKernelDefaultEvaluatedAt =
  "2026-06-07T09:00:01.000Z";
export const syntheticAgentKernelDefaultPlannedAt =
  "2026-06-07T09:00:02.000Z";
export const syntheticAgentKernelDefaultRecordedAt =
  "2026-06-07T09:00:03.000Z";
export const syntheticAgentKernelDefaultGrantGrantedAt =
  "2026-06-07T08:50:00.000Z";
export const syntheticAgentKernelDefaultGrantExpiresAt =
  "2026-06-07T10:00:00.000Z";

export interface SyntheticAgentKernelRunnerInput {
  readonly createdAt?: string;
  readonly evaluatedAt?: string;
  readonly plannedAt?: string;
  readonly recordedAt?: string;
}

export interface SyntheticAgentKernelInvocationSummary {
  readonly routeCalls: number;
  readonly modelInvocationCount: 0;
  readonly adapterInvocationCount: 0;
  readonly externalRuntimeInvocationCount: 0;
  readonly executorInvocationCount: 0;
}

export interface SyntheticAgentKernelSafetyBoundary {
  readonly dataSource: "synthetic_metadata_only";
  readonly usesSyntheticFixturesOnly: true;
  readonly plannerRecordedMetadataOnly: true;
  readonly capabilityLookupMetadataOnly: true;
  readonly taskGraphDryRunOnly: true;
  readonly runtimeAuditInMemoryOnly: true;
  readonly policyEvaluationRequired: true;
  readonly realModelInvocationAvailable: false;
  readonly realAdapterInvocationAvailable: false;
  readonly realRuntimeInvocationAvailable: false;
  readonly realExecutorInvocationAvailable: false;
  readonly rawSensitiveContentIncluded: false;
  readonly persistsSensitiveData: false;
  readonly transmitsSensitiveData: false;
}

export interface SyntheticAgentKernelResult {
  readonly dataSource: "synthetic_metadata_only";
  readonly planDraft: PlanDraft;
  readonly planDecision: PlanDecision;
  readonly capabilityLookup: CapabilityLookupFoundResult;
  readonly permissionGrant: PermissionGrant;
  readonly taskGraphPlan: TaskGraphPlan;
  readonly taskGraphResult: TaskGraphDryRunResult;
  readonly runtimeAuditTrace: RuntimeAuditTrace;
  readonly runtimeAuditSummary: RuntimeAuditTraceSummary;
  readonly nodeRouteResult: RouteActionResult;
  readonly invocationSummary: SyntheticAgentKernelInvocationSummary;
  readonly safetyBoundary: SyntheticAgentKernelSafetyBoundary;
}

export interface SyntheticAgentKernelSummary {
  readonly dataSource: "synthetic_metadata_only";
  readonly policyOutcome: RuntimeAuditTraceSummary["policyOutcomes"][number];
  readonly taskGraphStatus: TaskGraphDryRunResult["status"];
  readonly executionMode: TaskGraphPlan["executionMode"];
  readonly executed: false;
  readonly performedEffects: 0;
  readonly policyEvaluationRequired: true;
  readonly rawSensitiveContentIncluded: false;
  readonly sensitiveDetailsRedacted: true;
  readonly auditEventCount: number;
  readonly actionDryRunCount: number;
  readonly timelineOutcome: RuntimeAuditTraceSummary["timeline"][number]["outcome"];
  readonly routeCalls: number;
  readonly modelInvocationCount: 0;
  readonly adapterInvocationCount: 0;
  readonly externalRuntimeInvocationCount: 0;
  readonly executorInvocationCount: 0;
}

export async function runSyntheticAgentKernel(
  input: SyntheticAgentKernelRunnerInput = {},
): Promise<SyntheticAgentKernelResult> {
  const createdAt = input.createdAt ?? syntheticAgentKernelDefaultCreatedAt;
  const evaluatedAt =
    input.evaluatedAt ?? syntheticAgentKernelDefaultEvaluatedAt;
  const plannedAt = input.plannedAt ?? syntheticAgentKernelDefaultPlannedAt;
  const recordedAt = input.recordedAt ?? syntheticAgentKernelDefaultRecordedAt;

  let routeCalls = 0;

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
  const requiredCapability = getFirst(
    planDraft.requiredCapabilities,
    "Synthetic agent-kernel runner expected one required capability.",
  );
  const policyRequirement = getFirst(
    planDraft.policyRequirements,
    "Synthetic agent-kernel runner expected one plan policy requirement.",
  );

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
  const lookupResult = capabilityRegistry.lookup(requiredCapability.id);

  if (lookupResult.status !== "found") {
    throw new Error(
      `Synthetic agent-kernel runner expected a registered capability, received ${lookupResult.reason}.`,
    );
  }

  const capabilityLookup = lookupResult;
  const permissionGrant: PermissionGrant = {
    state: "granted",
    id: "grant-local-draft",
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    grantedAt: syntheticAgentKernelDefaultGrantGrantedAt,
    expiresAt: syntheticAgentKernelDefaultGrantExpiresAt,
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
        policy: createTaskNodePolicyMetadata(policyRequirement),
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
        permissionGrants: [permissionGrant],
      },
    ],
    edges: [],
  });
  const taskNode = getFirst(
    taskGraphPlan.nodes,
    "Synthetic agent-kernel runner expected one task node.",
  );

  const router: ActionRouter = {
    async route(proposal, evaluation = {}) {
      routeCalls += 1;

      const permissionGrants = evaluation.permissionGrants ?? [];
      if (
        evaluation.sensitivity !== "personal" ||
        evaluation.dataBoundary !== "local_ephemeral" ||
        evaluation.retention !== "session" ||
        (evaluation.impacts?.length ?? 0) !== 0 ||
        permissionGrants.length !== 1
      ) {
        throw new Error(
          "Synthetic agent-kernel runner expected personal/local-ephemeral/session policy context with one permission grant.",
        );
      }
      const gateDecision = {
        outcome: "allowed" as const,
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
          permissionGrants.map((candidate) => candidate.id),
        ),
        "allowed",
        gateDecision.constraints,
        plannedAt,
      );

      return {
        ...proposal,
        status: "dry_run" as const,
        recordedAt,
        executed: false as const,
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
  const nodeRouteResult = expectRouteResult(taskGraphResult);

  const runtimeAuditTrace = appendAgentKernelAuditEvents(
    createRuntimeAuditTrace({
      id: "trace-agent-kernel",
      createdAt,
      purpose:
        "Trace a synthetic Vigilith-native planner to capability to task graph dry run chain.",
      rootIds: [planDraft.id, taskGraphPlan.id, taskNode.id],
    }),
    {
      createdAt,
      evaluatedAt,
      plannedAt,
      recordedAt,
      planDraft,
      planDecision,
      capabilityLookup,
      permissionGrant,
      taskGraphPlan,
      nodeRouteResult,
    },
  );
  const runtimeAuditSummary = summarizeRuntimeAuditTrace(runtimeAuditTrace);

  const invocationSummary: SyntheticAgentKernelInvocationSummary = {
    routeCalls,
    modelInvocationCount: 0,
    adapterInvocationCount: 0,
    externalRuntimeInvocationCount: 0,
    executorInvocationCount: 0,
  };
  const safetyBoundary: SyntheticAgentKernelSafetyBoundary = {
    dataSource: "synthetic_metadata_only",
    usesSyntheticFixturesOnly: true,
    plannerRecordedMetadataOnly: true,
    capabilityLookupMetadataOnly: true,
    taskGraphDryRunOnly: true,
    runtimeAuditInMemoryOnly: true,
    policyEvaluationRequired: true,
    realModelInvocationAvailable: false,
    realAdapterInvocationAvailable: false,
    realRuntimeInvocationAvailable: false,
    realExecutorInvocationAvailable: false,
    rawSensitiveContentIncluded: false,
    persistsSensitiveData: false,
    transmitsSensitiveData: false,
  };

  return {
    dataSource: "synthetic_metadata_only",
    planDraft,
    planDecision,
    capabilityLookup,
    permissionGrant,
    taskGraphPlan,
    taskGraphResult,
    runtimeAuditTrace,
    runtimeAuditSummary,
    nodeRouteResult,
    invocationSummary,
    safetyBoundary,
  };
}

export async function runSyntheticAgentKernelSummary(
  input: SyntheticAgentKernelRunnerInput = {},
): Promise<SyntheticAgentKernelSummary> {
  const result = await runSyntheticAgentKernel(input);

  return {
    dataSource: result.dataSource,
    policyOutcome: result.runtimeAuditSummary.policyOutcomes[0] ?? "allowed",
    taskGraphStatus: result.taskGraphResult.status,
    executionMode: result.taskGraphPlan.executionMode,
    executed: false,
    performedEffects: result.taskGraphResult.performedEffects,
    policyEvaluationRequired: true,
    rawSensitiveContentIncluded: false,
    sensitiveDetailsRedacted: true,
    auditEventCount: result.runtimeAuditSummary.eventCount,
    actionDryRunCount: result.runtimeAuditSummary.actionDryRunCount,
    timelineOutcome:
      result.runtimeAuditSummary.timeline.at(-1)?.outcome ?? "dry_run",
    routeCalls: result.invocationSummary.routeCalls,
    modelInvocationCount: result.invocationSummary.modelInvocationCount,
    adapterInvocationCount: result.invocationSummary.adapterInvocationCount,
    externalRuntimeInvocationCount:
      result.invocationSummary.externalRuntimeInvocationCount,
    executorInvocationCount: result.invocationSummary.executorInvocationCount,
  };
}

function expectRouteResult(
  taskGraphResult: TaskGraphDryRunResult,
): RouteActionResult {
  const nodeResult = taskGraphResult.nodeResults[0];

  if (nodeResult?.routeResult === undefined) {
    throw new Error(
      "Synthetic agent-kernel runner expected a dry-run route result.",
    );
  }

  return nodeResult.routeResult;
}

function appendAgentKernelAuditEvents(
  trace: RuntimeAuditTrace,
  input: {
    readonly createdAt: string;
    readonly evaluatedAt: string;
    readonly plannedAt: string;
    readonly recordedAt: string;
    readonly planDraft: PlanDraft;
    readonly planDecision: PlanDecision;
    readonly capabilityLookup: CapabilityLookupFoundResult;
    readonly permissionGrant: PermissionGrant;
    readonly taskGraphPlan: TaskGraphPlan;
    readonly nodeRouteResult: RouteActionResult;
  },
): RuntimeAuditTrace {
  const taskNode = getFirst(
    input.taskGraphPlan.nodes,
    "Synthetic agent-kernel runner expected an audited task node.",
  );

  const withPlanner = appendRuntimeAuditEvent(trace, {
    id: "event-planner",
    occurredAt: input.createdAt,
    stage: "planner",
    eventType: "planner_decision",
    category: "event",
    summary:
      "Planner drafted a local-only plan with shared policy metadata and no model invocation.",
    relatedIds: [input.planDraft.id, input.planDecision.id],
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
      recordedAt: input.createdAt,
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
    occurredAt: input.plannedAt,
    stage: "task",
    eventType: "task_candidate",
    category: "event",
    summary:
      "Task graph candidate was assembled from planner policy metadata and capability manifest lookup only.",
    relatedIds: [
      input.taskGraphPlan.id,
      taskNode.id,
      input.capabilityLookup.capabilityId,
    ],
    parentEventIds: ["event-planner"],
    permissionReferences: [
      {
        grantId: input.permissionGrant.id,
        state: input.permissionGrant.state,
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
      recordedAt: input.plannedAt,
      summary: "Task graph composition remained dry-run-only metadata.",
      executed: false,
      performedEffects: [],
      sensitiveDetailsRedacted: true,
    },
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  });

  return appendRuntimeAuditEvent(withTask, {
    id: "event-action",
    occurredAt: input.recordedAt,
    stage: "action",
    eventType: "action_dry_run",
    category: "action",
    summary:
      "Task graph dry run routed a local draft proposal without adapter or executor execution.",
    relatedIds: [
      taskNode.action.actionId,
      input.capabilityLookup.capabilityId,
      taskNode.id,
    ],
    parentEventIds: ["event-task"],
    policy: {
      policyDecisionId: `${taskNode.action.actionId}:policy`,
      evaluatedAt: input.evaluatedAt,
      outcome: input.nodeRouteResult.policyDecision.outcome,
      risk: input.nodeRouteResult.policyDecision.risk ?? input.nodeRouteResult.risk,
      summary: input.nodeRouteResult.policyDecision.reason,
      sensitiveDetailsRedacted: true,
    },
    permissionReferences: [
      {
        grantId: input.permissionGrant.id,
        state: input.permissionGrant.state,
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
      recordedAt: input.recordedAt,
      summary: input.nodeRouteResult.summary,
      executed: false,
      performedEffects: [],
      sensitiveDetailsRedacted: true,
    },
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  });
}

function getFirst<T>(values: readonly T[], message: string): T {
  const value = values[0];

  if (value === undefined) {
    throw new Error(message);
  }

  return value;
}
