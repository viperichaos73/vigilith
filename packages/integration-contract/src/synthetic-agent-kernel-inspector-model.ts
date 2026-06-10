import type {
  AgentKernelCapabilityLookupModel,
  AgentKernelInspectorModel,
  AgentKernelPlannerDraftModel,
  AgentKernelPolicyDryRunResultModel,
  AgentKernelRuntimeAuditTraceSummaryModel,
  AgentKernelTaskGraphModel,
  AgentKernelTaskGraphNodeModel,
  ModelInvocationPreviewAuditModel,
  PolicyOutcome,
  PolicyOutcomeUiState,
} from "@vigilith/ui";
import type {
  SyntheticAgentKernelResult,
  SyntheticAgentKernelRunnerInput,
} from "./synthetic-agent-kernel-runner.ts";
import { runSyntheticAgentKernel } from "./synthetic-agent-kernel-runner.ts";

export const syntheticAgentKernelInspectorDefaultGeneratedAt =
  "2026-06-07T09:00:04.000Z";

export interface AgentKernelInspectorModelFromSyntheticResultInput {
  readonly result: SyntheticAgentKernelResult;
  readonly generatedAt?: string;
}

export async function createSyntheticAgentKernelInspectorModel(
  input: SyntheticAgentKernelRunnerInput & {
    readonly generatedAt?: string;
  } = {},
): Promise<AgentKernelInspectorModel> {
  const result = await runSyntheticAgentKernel(input);

  return createAgentKernelInspectorModelFromSyntheticResult({
    result,
    ...(input.generatedAt === undefined ? {} : { generatedAt: input.generatedAt }),
  });
}

export function createAgentKernelInspectorModelFromSyntheticResult(
  input: AgentKernelInspectorModelFromSyntheticResultInput,
): AgentKernelInspectorModel {
  const generatedAt =
    input.generatedAt ?? syntheticAgentKernelInspectorDefaultGeneratedAt;
  const result = input.result;
  const taskNode = getOnly(result.taskGraphPlan.nodes, "task graph node");
  const taskNodeResult = getOnly(
    result.taskGraphResult.nodeResults,
    "task graph dry-run node result",
  );
  const policyDecision = taskNodeResult.policyDecision;

  if (policyDecision === undefined) {
    throw new Error(
      "Synthetic agent-kernel inspector requires a routed policy decision.",
    );
  }

  assertSyntheticInspectorBoundary(result);

  return {
    title: "Synthetic agent kernel inspector",
    summary:
      "Framework-neutral local fixture for inspecting the agent-kernel chain from planner draft through capability lookup, task graph dry run, policy result, and runtime audit trace summary.",
    generatedAt,
    source: "local_synthetic_fixture",
    synthetic: true,
    safetyBoundary: {
      label: "Agent kernel inspector fixture",
      dataSource: "synthetic_fixtures_only",
      realSensingAvailable: false,
      realActionExecutionAvailable: false,
      persistsSensitiveData: result.safetyBoundary.persistsSensitiveData,
      transmitsSensitiveData: result.safetyBoundary.transmitsSensitiveData,
      explanation:
        "This inspector renders synthetic/dry-run data only; it has no sensing/no adapter/no model/no execution path.",
    },
    boundary: {
      synthetic: result.safetyBoundary.usesSyntheticFixturesOnly,
      dryRunOnly: result.safetyBoundary.taskGraphDryRunOnly,
      realRunnerConnected: false,
      realSensingAvailable: false,
      modelInvocationAllowed: result.safetyBoundary.realModelInvocationAvailable,
      adapterInvocationAllowed:
        result.safetyBoundary.realAdapterInvocationAvailable,
      actionExecutionAllowed:
        result.safetyBoundary.realExecutorInvocationAvailable,
      remoteTransmissionAllowed: result.safetyBoundary.transmitsSensitiveData,
      sensitivePersistenceAllowed: result.safetyBoundary.persistsSensitiveData,
      approvalDoesNotExecute: true,
      confirmationReceiptCreated: false,
      explanation:
        "The checked-in HTML is an inert local fixture. UI approval remains an intent-only review state and cannot become execution.",
    },
    invocationSummary: {
      routeCalls: result.invocationSummary.routeCalls,
      modelInvocationCount: result.invocationSummary.modelInvocationCount,
      adapterInvocationCount: result.invocationSummary.adapterInvocationCount,
      externalRuntimeInvocationCount:
        result.invocationSummary.externalRuntimeInvocationCount,
      executorInvocationCount: result.invocationSummary.executorInvocationCount,
    },
    plannerDraft: createPlannerDraftModel(result),
    capabilityLookups: [createCapabilityLookupModel(result)],
    taskGraph: createTaskGraphModel(result),
    policyDryRun: createPolicyDryRunResultModel(result),
    modelInvocationPreviews: createModelInvocationPreviews(result),
    runtimeAuditTrace: createRuntimeAuditTraceModel(result),
    reviewControls: {
      approve: {
        label: "Approve",
        intentType: "approve_confirmation_requested",
        behavior: "emit_intent_only",
        visible: true,
        enabled: false,
        approvalDoesNotExecute: true,
        wouldExecuteAction: false,
      },
      deny: {
        label: "Deny",
        intentType: "deny_confirmation_requested",
        behavior: "emit_intent_only",
        visible: true,
        enabled: false,
        approvalDoesNotExecute: true,
        wouldExecuteAction: false,
      },
      reviewAudit: {
        label: "Review audit",
        intentType: "review_audit_requested",
        behavior: "emit_intent_only",
        visible: true,
        enabled: false,
        approvalDoesNotExecute: true,
        wouldExecuteAction: false,
      },
      pause: {
        label: "Pause",
        intentType: "pause_requested",
        behavior: "emit_intent_only",
        visible: true,
        enabled: false,
        approvalDoesNotExecute: true,
        wouldExecuteAction: false,
      },
    },
  };
}

function createModelInvocationPreviews(
  result: SyntheticAgentKernelResult,
): readonly ModelInvocationPreviewAuditModel[] {
  const mockPolicyDecisionId = "model-preview-mock-only:policy";
  const blockedPolicyDecisionId = "model-preview-blocked:policy";
  const policyRequirement = getOnly(
    result.planDraft.policyRequirements,
    "planner policy requirement",
  );

  return [
    {
      id: "model-preview-disabled",
      providerId: "provider-neutral-preview",
      status: "disabled",
      apiBoundary: {
        adapterStatus: "disabled",
        readinessStatus: "disabled",
        credentialBoundary: "opaque-reference-only",
        apiKeyRead: false,
        processEnvRead: false,
        networkAvailable: false,
        networkCalled: false,
        sdkAvailable: false,
        sdkLoaded: false,
        sdkInvoked: false,
        modelInvocationAvailable: false,
        policyRequiredBeforeInvoke: true,
        realAdapterAvailable: false,
      },
      approvalBoundary: {
        approvalDoesNotInvokeModel: true,
        approvalDoesNotExecuteAction: true,
        modelInvocationRequiresSeparatePolicyEvaluation: true,
        actionExecutionRequiresSeparatePolicyEvaluation: true,
      },
      policyOutcome: "not_evaluated",
      redactionStatus: "redacted_metadata_only",
      rawPromptIncluded: false,
      fullContextIncluded: false,
      rawSensitiveInputIncluded: false,
      rawSensitiveOutputIncluded: false,
      modelInvocationPerformed: false,
      externalIo: false,
      retention: "do_not_store",
      dataBoundary: "local_ephemeral",
      auditCategory: "system",
      auditOutcome: "info",
      relatedIds: [result.planDraft.id],
      sensitiveDetailsRedacted: true,
      confirmationReceiptCreated: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
      summary:
        "Model API is disabled in this dev preview; no credential material, network, adapter, model invocation, persistence, or action path exists.",
    },
    {
      id: "model-preview-unavailable",
      providerId: "provider-neutral-preview",
      status: "unavailable",
      apiBoundary: {
        adapterStatus: "unavailable",
        readinessStatus: "unavailable",
        credentialBoundary: "opaque-reference-only",
        apiKeyRead: false,
        processEnvRead: false,
        networkAvailable: false,
        networkCalled: false,
        sdkAvailable: false,
        sdkLoaded: false,
        sdkInvoked: false,
        modelInvocationAvailable: false,
        policyRequiredBeforeInvoke: true,
        realAdapterAvailable: false,
      },
      approvalBoundary: {
        approvalDoesNotInvokeModel: true,
        approvalDoesNotExecuteAction: true,
        modelInvocationRequiresSeparatePolicyEvaluation: true,
        actionExecutionRequiresSeparatePolicyEvaluation: true,
      },
      policyOutcome: "not_evaluated",
      redactionStatus: "redacted_metadata_only",
      rawPromptIncluded: false,
      fullContextIncluded: false,
      rawSensitiveInputIncluded: false,
      rawSensitiveOutputIncluded: false,
      modelInvocationPerformed: false,
      externalIo: false,
      retention: "do_not_store",
      dataBoundary: "local_ephemeral",
      auditCategory: "system",
      auditOutcome: "info",
      relatedIds: [result.planDraft.id],
      sensitiveDetailsRedacted: true,
      confirmationReceiptCreated: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
      summary:
        "No model provider is connected; this is a redacted audit preview only.",
    },
    {
      id: "model-preview-mock-only",
      providerId: "mock-model-provider",
      status: "mock-only",
      apiBoundary: {
        adapterStatus: "disabled",
        readinessStatus: "mock-only",
        credentialBoundary: "opaque-reference-only",
        apiKeyRead: false,
        processEnvRead: false,
        networkAvailable: false,
        networkCalled: false,
        sdkAvailable: false,
        sdkLoaded: false,
        sdkInvoked: false,
        modelInvocationAvailable: false,
        policyRequiredBeforeInvoke: true,
        realAdapterAvailable: false,
      },
      approvalBoundary: {
        approvalDoesNotInvokeModel: true,
        approvalDoesNotExecuteAction: true,
        modelInvocationRequiresSeparatePolicyEvaluation: true,
        actionExecutionRequiresSeparatePolicyEvaluation: true,
      },
      policyOutcome: "allowed",
      policyDecisionId: mockPolicyDecisionId,
      redactionStatus: "redacted_metadata_only",
      rawPromptIncluded: false,
      fullContextIncluded: false,
      rawSensitiveInputIncluded: false,
      rawSensitiveOutputIncluded: false,
      modelInvocationPerformed: false,
      externalIo: false,
      retention: "session",
      dataBoundary: "local_ephemeral",
      auditCategory: "system",
      auditOutcome: "dry_run",
      relatedIds: [result.planDraft.id, mockPolicyDecisionId],
      sensitiveDetailsRedacted: true,
      confirmationReceiptCreated: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
      summary:
        "A mock-only model response could be previewed from safe metadata counts, but no model invocation is performed.",
    },
    {
      id: "model-preview-awaiting-policy",
      providerId: "provider-neutral-preview",
      status: "awaiting_policy",
      apiBoundary: {
        adapterStatus: "disabled",
        readinessStatus: "awaiting_policy",
        credentialBoundary: "opaque-reference-only",
        apiKeyRead: false,
        processEnvRead: false,
        networkAvailable: false,
        networkCalled: false,
        sdkAvailable: false,
        sdkLoaded: false,
        sdkInvoked: false,
        modelInvocationAvailable: false,
        policyRequiredBeforeInvoke: true,
        realAdapterAvailable: false,
      },
      approvalBoundary: {
        approvalDoesNotInvokeModel: true,
        approvalDoesNotExecuteAction: true,
        modelInvocationRequiresSeparatePolicyEvaluation: true,
        actionExecutionRequiresSeparatePolicyEvaluation: true,
      },
      policyOutcome: "not_evaluated",
      redactionStatus: "redacted_metadata_only",
      rawPromptIncluded: false,
      fullContextIncluded: false,
      rawSensitiveInputIncluded: false,
      rawSensitiveOutputIncluded: false,
      modelInvocationPerformed: false,
      externalIo: false,
      retention: "do_not_store",
      dataBoundary: "local_ephemeral",
      auditCategory: "policy",
      auditOutcome: "asked",
      relatedIds: [policyRequirement.id],
      sensitiveDetailsRedacted: true,
      confirmationReceiptCreated: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
      summary:
        "A future model request would need policy evaluation before any provider could be considered.",
    },
    {
      id: "model-preview-blocked",
      providerId: "provider-neutral-preview",
      status: "blocked",
      apiBoundary: {
        adapterStatus: "disabled",
        readinessStatus: "blocked",
        credentialBoundary: "opaque-reference-only",
        apiKeyRead: false,
        processEnvRead: false,
        networkAvailable: false,
        networkCalled: false,
        sdkAvailable: false,
        sdkLoaded: false,
        sdkInvoked: false,
        modelInvocationAvailable: false,
        policyRequiredBeforeInvoke: true,
        realAdapterAvailable: false,
      },
      approvalBoundary: {
        approvalDoesNotInvokeModel: true,
        approvalDoesNotExecuteAction: true,
        modelInvocationRequiresSeparatePolicyEvaluation: true,
        actionExecutionRequiresSeparatePolicyEvaluation: true,
      },
      policyOutcome: "blocked",
      policyDecisionId: blockedPolicyDecisionId,
      redactionStatus: "redacted_metadata_only",
      rawPromptIncluded: false,
      fullContextIncluded: false,
      rawSensitiveInputIncluded: false,
      rawSensitiveOutputIncluded: false,
      modelInvocationPerformed: false,
      externalIo: false,
      retention: "do_not_store",
      dataBoundary: "external",
      auditCategory: "policy",
      auditOutcome: "denied",
      relatedIds: [blockedPolicyDecisionId],
      sensitiveDetailsRedacted: true,
      confirmationReceiptCreated: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
      summary:
        "Policy blocks any external model boundary in this local fixture; no prompt or context leaves the process.",
    },
  ];
}

function createPlannerDraftModel(
  result: SyntheticAgentKernelResult,
): AgentKernelPlannerDraftModel {
  return {
    id: result.planDraft.id,
    createdAt: result.planDraft.createdAt,
    intent: { ...result.planDraft.intent },
    explanation: result.planDraft.explanation,
    steps: result.planDraft.steps.map((step) => ({
      id: step.id,
      sequence: step.sequence,
      title: step.title ?? step.purpose,
      purpose: step.purpose,
      scope: step.scope,
      risk: step.risk,
      sensitivity: step.sensitivity,
      dataBoundary: step.dataBoundary,
      retention: step.retention,
      impacts: [...step.impacts],
      dangerousReasons: [...step.dangerousReasons],
      requiredCapabilityIds: step.requiredCapabilities.map(
        (capability) => capability.id,
      ),
      policyEvaluationRequired: step.policyEvaluationRequired,
    })),
    requiredCapabilities: result.planDraft.requiredCapabilities.map(
      (capability) => ({
        id: capability.id,
        purpose: capability.purpose,
        scope: capability.scope,
        sensitivity: capability.sensitivity,
        dataBoundary: capability.dataBoundary,
        retention: capability.retention,
        policyEvaluationRequired: capability.policyEvaluationRequired,
      }),
    ),
    riskSummary: {
      risk: result.planDraft.riskSummary.risk,
      maxSensitivity: result.planDraft.riskSummary.maxSensitivity,
      dataBoundaries: [...result.planDraft.riskSummary.dataBoundaries],
      retentions: [...result.planDraft.riskSummary.retentions],
      impacts: [...result.planDraft.riskSummary.impacts],
      dangerousReasons: [...result.planDraft.riskSummary.dangerousReasons],
      stepCount: result.planDraft.riskSummary.stepCount,
      policyEvaluationRequired:
        result.planDraft.riskSummary.policyEvaluationRequired,
    },
    policyRequirements: result.planDraft.policyRequirements.map(
      (requirement) => ({
        id: requirement.id,
        stepId: requirement.stepId,
        scope: requirement.scope,
        purpose: requirement.purpose,
        risk: requirement.risk,
        sensitivity: requirement.sensitivity,
        dataBoundary: requirement.dataBoundary,
        retention: requirement.retention,
        impacts: [...requirement.impacts],
        dangerousReasons: [...requirement.dangerousReasons],
        requiredOutcome: requirement.requiredOutcome,
        policyEvaluationRequired: requirement.policyEvaluationRequired,
      }),
    ),
    boundary: {
      planOnly: result.planDraft.boundary.planOnly,
      modelInvocationAllowed: result.planDraft.boundary.modelInvocationAllowed,
      adapterInvocationAllowed:
        result.planDraft.boundary.adapterInvocationAllowed,
      actionExecutionAllowed:
        result.planDraft.boundary.actionExecutionAllowed,
      remoteTransmissionAllowed:
        result.planDraft.boundary.remoteTransmissionAllowed,
      sensitivePersistenceAllowed:
        result.planDraft.boundary.sensitivePersistenceAllowed,
    },
  };
}

function createCapabilityLookupModel(
  result: SyntheticAgentKernelResult,
): AgentKernelCapabilityLookupModel {
  return {
    id: `capability-lookup-${result.capabilityLookup.capabilityId}`,
    status: result.capabilityLookup.status,
    reason: result.capabilityLookup.reason,
    capabilityId: result.capabilityLookup.capabilityId,
    actionKind: result.capabilityLookup.manifest.actionKind,
    permissionScope: result.capabilityLookup.permission.scope,
    purpose: result.capabilityLookup.permission.purpose,
    riskFloor: result.capabilityLookup.riskFloor,
    sensitivity: result.capabilityLookup.dataBoundary.sensitivity,
    dataBoundary: result.capabilityLookup.dataBoundary.mode,
    retention: result.capabilityLookup.dataBoundary.retention,
    impacts: [...result.capabilityLookup.impacts],
    policy: {
      policyRequired: result.capabilityLookup.policy.policyRequired,
      bypassAllowed: result.capabilityLookup.policy.bypassAllowed,
      requiresConfirmation: result.capabilityLookup.policy.requiresConfirmation,
    },
    providerNeutral: true,
    executionMode: "dry_run_only",
    realExecutionAvailable: false,
    policyEvaluationRequired: result.safetyBoundary.policyEvaluationRequired,
    constraints: uniqueStrings([
      "provider-neutral",
      ...result.capabilityLookup.constraints,
      "dry-run-only",
      "no-execution",
    ]),
    diagnostics: [...result.capabilityLookup.diagnostics],
  };
}

function createTaskGraphModel(
  result: SyntheticAgentKernelResult,
): AgentKernelTaskGraphModel {
  return {
    id: result.taskGraphPlan.id,
    createdAt: result.taskGraphPlan.createdAt,
    plannerDecisionId: result.taskGraphPlan.plannerDecisionId ?? "",
    executionMode: result.taskGraphPlan.executionMode,
    policyEvaluationRequired: result.taskGraphPlan.policyEvaluationRequired,
    executed: result.taskGraphPlan.executed,
    performedEffects: result.taskGraphResult.performedEffects,
    nodes: result.taskGraphPlan.nodes.map((node) =>
      createTaskGraphNodeModel(result, node.id),
    ),
    edges: result.taskGraphPlan.edges.map((edge) => ({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      kind: edge.kind,
    })),
  };
}

function createTaskGraphNodeModel(
  result: SyntheticAgentKernelResult,
  nodeId: string,
): AgentKernelTaskGraphNodeModel {
  const node = getById(result.taskGraphPlan.nodes, nodeId, "task graph node");
  const nodeResult = getByNodeId(
    result.taskGraphResult.nodeResults,
    nodeId,
    "task graph dry-run node result",
  );
  const policyDecision = nodeResult.policyDecision;

  if (policyDecision === undefined) {
    throw new Error(
      `Synthetic agent-kernel inspector requires a policy decision for ${nodeId}.`,
    );
  }

  return {
    id: node.id,
    label: node.label,
    capabilityId: node.capability.capabilityId,
    actionId: node.action.actionId,
    actionKind: node.action.kind,
    actionType: node.action.type,
    scope: node.action.scope,
    purpose: node.action.purpose,
    risk: node.action.risk,
    sensitivity: node.sensitivity,
    dataBoundary: node.dataBoundary,
    retention: node.retention,
    impacts: [...node.impacts],
    permissionGrantIds: node.permissionGrants.map((grant) => grant.id),
    policyRequirementId: node.policy.id,
    policyEvaluationRequired: node.policyEvaluationRequired,
    executed: nodeResult.executed,
    resultStatus: nodeResult.status,
    resultReason: nodeResult.reason,
    recordedAt: nodeResult.recordedAt,
    policyDecisionId: `${node.action.actionId}:policy`,
    policyOutcome: policyDecision.outcome,
    constraints: [...nodeResult.constraints],
    performedEffects: nodeResult.performedEffects,
  };
}

function createPolicyDryRunResultModel(
  result: SyntheticAgentKernelResult,
): AgentKernelPolicyDryRunResultModel {
  const taskNode = getOnly(result.taskGraphPlan.nodes, "task graph node");
  const taskNodeResult = getOnly(
    result.taskGraphResult.nodeResults,
    "task graph dry-run node result",
  );
  const policyDecision = taskNodeResult.policyDecision;

  if (policyDecision === undefined) {
    throw new Error(
      "Synthetic agent-kernel inspector requires a routed policy decision.",
    );
  }

  return {
    id: `policy-dry-run-${taskNode.action.actionId}`,
    actionId: taskNode.action.actionId,
    taskNodeId: taskNode.id,
    policyDecisionId: `${taskNode.action.actionId}:policy`,
    evaluatedAt: policyDecision.evaluatedAt,
    policyOutcome: policyDecision.outcome,
    policyOutcomeUiState: policyOutcomeToUiState(policyDecision.outcome),
    risk: taskNode.action.risk,
    policyReason: policyDecision.reason,
    matchedRule: "synthetic-agent-kernel-dry-run",
    requiresConfirmation:
      policyDecision.outcome === "requires_confirmation" ||
      result.capabilityLookup.policy.requiresConfirmation,
    dryRunStatus: taskNodeResult.status,
    dryRunSummary: taskNodeResult.reason,
    executionMode: result.taskGraphResult.executionMode,
    policyEvaluationRequired: taskNodeResult.policyEvaluationRequired,
    approvalDoesNotExecute: true,
    wouldExecute: false,
    actionExecuted: taskNodeResult.executed,
    adapterCalled: false,
    executorCalled: false,
    confirmationReceiptCreated: false,
    performedEffects: [],
    constraints: uniqueStrings([
      ...policyDecision.constraints,
      "approval-does-not-execute",
      "no-execution",
    ]),
  };
}

function createRuntimeAuditTraceModel(
  result: SyntheticAgentKernelResult,
): AgentKernelRuntimeAuditTraceSummaryModel {
  const summary = result.runtimeAuditSummary;
  const policyDecisionId = `${result.nodeRouteResult.actionId}:policy`;

  return {
    traceId: summary.traceId,
    createdAt: summary.createdAt,
    purpose: summary.purpose,
    eventCount: summary.eventCount,
    eventIds: [...summary.eventIds],
    relatedIds: uniqueStrings([...summary.relatedIds, policyDecisionId]),
    policyOutcomes: [...summary.policyOutcomes],
    permissionGrantIds: [...summary.permissionGrantIds],
    revokedPermissionGrantIds: [...summary.revokedPermissionGrantIds],
    dryRunStatuses: [...summary.dryRunStatuses],
    uiIntentTypes: [],
    approvalIntentCount: summary.approvalIntentCount,
    pauseIntentCount: summary.pauseIntentCount,
    revokeIntentCount: summary.revokeIntentCount,
    actionDryRunCount: summary.actionDryRunCount,
    timeline: summary.timeline.map((item) => ({
      id: item.id,
      occurredAt: item.occurredAt,
      stage: stageForRuntimeAuditEvent(
        result.runtimeAuditTrace.events.find((event) => event.id === item.id)
          ?.stage,
      ),
      category: item.category,
      title: item.title,
      summary: item.summary,
      outcome: item.outcome,
      risk: item.risk,
      relatedIds: [...item.relatedIds],
      sensitiveDetailsRedacted: item.sensitiveDetailsRedacted,
    })),
    storage: summary.storage,
    sensitiveDetailsRedacted: summary.sensitiveDetailsRedacted,
    rawSensitiveContentIncluded: summary.rawSensitiveContentIncluded,
    actionsExecuted: summary.actionsExecuted,
    externalTransmission: summary.externalTransmission,
    performedEffects: [],
    latestAt: summary.latestAt ?? summary.createdAt,
  };
}

function assertSyntheticInspectorBoundary(
  result: SyntheticAgentKernelResult,
): void {
  if (
    result.dataSource !== "synthetic_metadata_only" ||
    result.safetyBoundary.usesSyntheticFixturesOnly !== true ||
    result.safetyBoundary.taskGraphDryRunOnly !== true ||
    result.taskGraphPlan.executionMode !== "dry_run" ||
    result.taskGraphPlan.executed !== false ||
    result.taskGraphResult.executed !== false ||
    result.taskGraphResult.performedEffects !== 0 ||
    result.runtimeAuditSummary.rawSensitiveContentIncluded !== false ||
    result.runtimeAuditSummary.actionsExecuted !== false ||
    result.invocationSummary.modelInvocationCount !== 0 ||
    result.invocationSummary.adapterInvocationCount !== 0 ||
    result.invocationSummary.externalRuntimeInvocationCount !== 0 ||
    result.invocationSummary.executorInvocationCount !== 0
  ) {
    throw new Error(
      "Synthetic agent-kernel inspector can only render synthetic dry-run results with zero model, adapter, runtime, and executor invocations.",
    );
  }
}

function stageForRuntimeAuditEvent(
  stage:
    | SyntheticAgentKernelResult["runtimeAuditTrace"]["events"][number]["stage"]
    | undefined,
): AgentKernelRuntimeAuditTraceSummaryModel["timeline"][number]["stage"] {
  if (stage === undefined) {
    throw new Error(
      "Synthetic agent-kernel inspector expected every timeline item to map to a trace event.",
    );
  }

  return stage;
}

function getOnly<T>(items: readonly T[], label: string): T {
  if (items.length !== 1 || items[0] === undefined) {
    throw new Error(`Synthetic agent-kernel inspector expected one ${label}.`);
  }

  return items[0];
}

function getById<T extends { readonly id: string }>(
  items: readonly T[],
  id: string,
  label: string,
): T {
  const item = items.find((candidate) => candidate.id === id);

  if (item === undefined) {
    throw new Error(
      `Synthetic agent-kernel inspector expected ${label} ${id}.`,
    );
  }

  return item;
}

function getByNodeId<T extends { readonly nodeId: string }>(
  items: readonly T[],
  nodeId: string,
  label: string,
): T {
  const item = items.find((candidate) => candidate.nodeId === nodeId);

  if (item === undefined) {
    throw new Error(
      `Synthetic agent-kernel inspector expected ${label} ${nodeId}.`,
    );
  }

  return item;
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}

function policyOutcomeToUiState(
  outcome: PolicyOutcome,
): PolicyOutcomeUiState {
  const mapping: Readonly<Record<PolicyOutcome, PolicyOutcomeUiState>> = {
    allowed: "allowed_without_confirmation",
    requires_confirmation: "requires_confirmation",
    blocked: "blocked_by_policy",
  };

  return mapping[outcome];
}
