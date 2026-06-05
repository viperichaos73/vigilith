import { MockActionRouter, PolicyEngineGate } from "@vigilith/action-router";
import type {
  PolicyGateEvaluation,
  RouteActionResult,
} from "@vigilith/action-router";
import { createActionProposal, createInputSummary } from "@vigilith/actions";
import type {
  ActionProposal,
  ActionRisk,
  ActionRiskFactor,
  InputSummaryCounts,
} from "@vigilith/actions";
import {
  ContextAssembler,
  runSyntheticFixtureFlow,
} from "@vigilith/context-engine";
import type {
  ContextGrant,
  SyntheticFixtureFlowResult,
} from "@vigilith/context-engine";
import { MockEventDetector } from "@vigilith/event-detector";
import type {
  EventCandidate,
  ShouldInterruptDecision,
} from "@vigilith/event-detector";
import { MockPerceptionProvider } from "@vigilith/perception";
import type {
  BoundedObservationContract,
  Observation,
  ObservationGrant,
  PerceptionSource,
} from "@vigilith/perception";
import { DefaultPolicyEngine } from "@vigilith/policy-engine";
import type {
  ActionImpact,
  ConfirmationReceipt,
  DataBoundary,
  DataSensitivity,
  PermissionGrant,
  PermissionRetention,
  PolicyRuleSet,
} from "@vigilith/policy-engine";
import type { UiStateModel } from "@vigilith/ui";

import { createSyntheticE2eUiState } from "./synthetic-e2e-ui.ts";

export const syntheticE2eDefaultOccurredAt = "2026-06-04T12:00:00.000Z";
export const syntheticE2eDefaultWindowStartsAt =
  "2026-06-04T11:55:00.000Z";
export const syntheticE2eDefaultWindowEndsAt =
  "2026-06-04T12:30:00.000Z";
export const syntheticE2eDefaultPurpose = "synthetic-assist";
export const syntheticE2eInternalPayloadRef =
  "fixture://synthetic-e2e-redacted-payload";

export const syntheticE2ePolicyRules = {
  create_local_draft: {
    risk: "low",
    scope: "local_draft:create",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
  },
  persist_local_memory: {
    risk: "medium",
    scope: "memory:write",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
  },
  send_over_network: {
    risk: "high",
    scope: "network:send",
    confirmation: "requires_confirmation",
    maxSensitivity: "sensitive",
    dataBoundary: "external",
    retention: "session",
    impacts: ["external_communication", "privacy_sensitive"],
  },
  delete_file: {
    risk: "high",
    scope: "filesystem:delete",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: ["destructive"],
  },
  make_payment: {
    risk: "critical",
    scope: "payment:make",
    confirmation: "blocked",
    maxSensitivity: "personal",
    dataBoundary: "external",
    retention: "session",
    impacts: ["financial"],
  },
  read_api_token: {
    risk: "critical",
    scope: "api_token:read",
    confirmation: "blocked",
    maxSensitivity: "highly_sensitive",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: ["privacy_sensitive"],
  },
} as const satisfies PolicyRuleSet;

interface SyntheticE2eActionFixture {
  readonly type: string;
  readonly scope: string;
  readonly risk: ActionRisk;
  readonly riskFactors: readonly ActionRiskFactor[];
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly maxSensitivity: DataSensitivity;
}

export const syntheticE2eActionFixtures = {
  create_local_draft: {
    type: "local.draft.preview",
    scope: "local_draft:create",
    risk: "low",
    riskFactors: [],
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    maxSensitivity: "personal",
  },
  persist_local_memory: {
    type: "memory.persist",
    scope: "memory:write",
    risk: "medium",
    riskFactors: ["privacy_sensitive"],
    sensitivity: "personal",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
    maxSensitivity: "personal",
  },
  send_over_network: {
    type: "network.send",
    scope: "network:send",
    risk: "high",
    riskFactors: ["external_communication", "privacy_sensitive"],
    sensitivity: "sensitive",
    dataBoundary: "external",
    retention: "session",
    impacts: ["external_communication", "privacy_sensitive"],
    maxSensitivity: "sensitive",
  },
  delete_file: {
    type: "filesystem.delete",
    scope: "filesystem:delete",
    risk: "high",
    riskFactors: ["destructive"],
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: ["destructive"],
    maxSensitivity: "personal",
  },
  make_payment: {
    type: "payment.make",
    scope: "payment:make",
    risk: "critical",
    riskFactors: ["financial"],
    sensitivity: "personal",
    dataBoundary: "external",
    retention: "session",
    impacts: ["financial"],
    maxSensitivity: "personal",
  },
  read_api_token: {
    type: "credential.read",
    scope: "api_token:read",
    risk: "critical",
    riskFactors: ["credential_access", "privacy_sensitive"],
    sensitivity: "highly_sensitive",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: ["privacy_sensitive"],
    maxSensitivity: "highly_sensitive",
  },
} as const satisfies Record<string, SyntheticE2eActionFixture>;

export type SyntheticE2eActionKind = keyof typeof syntheticE2eActionFixtures;
export type SyntheticE2eDemoOutput = "ui_state" | "demo_result";

export interface SyntheticE2eDemoInput {
  readonly actionKind?: SyntheticE2eActionKind;
  readonly actionRiskFactors?: readonly ActionRiskFactor[];
  readonly actionGrantExpiresAt?: string;
  readonly actionGrantRevokedAt?: string;
  readonly occurredAt?: string;
  readonly windowStartsAt?: string;
  readonly windowEndsAt?: string;
  readonly purpose?: string;
  readonly observationSummary?: string;
  readonly eventSummary?: string;
  readonly output?: SyntheticE2eDemoOutput;
}

export interface SyntheticE2eDemoResult {
  readonly dataSource: "synthetic_fixtures_only";
  readonly source: PerceptionSource;
  readonly perceptionGrant: ObservationGrant;
  readonly eventCandidate: EventCandidate;
  readonly fixtureFlow: SyntheticFixtureFlowResult<
    Observation,
    EventCandidate,
    ShouldInterruptDecision
  >;
  readonly actionProposal: ActionProposal;
  readonly actionEvaluation: SyntheticE2eActionEvaluation;
  readonly actionResult: RouteActionResult;
  readonly uiState: UiStateModel;
  readonly safetyBoundary: UiStateModel["safetyBoundary"];
}

export interface SyntheticE2eActionGrantInput {
  readonly scope: string;
  readonly purpose?: string;
  readonly maxSensitivity?: DataSensitivity;
  readonly dataBoundary?: DataBoundary;
  readonly retention?: PermissionRetention;
  readonly grantedAt?: string;
  readonly expiresAt?: string;
  readonly revokedAt?: string;
  readonly id?: string;
}

export interface SyntheticE2eActionProposalInput {
  readonly kind: SyntheticE2eActionKind;
  readonly actionId?: string;
  readonly type?: string;
  readonly scope?: string;
  readonly risk?: ActionRisk;
  readonly riskFactors?: readonly ActionRiskFactor[];
  readonly purpose?: string;
  readonly createdAt?: string;
  readonly inputSummary?: InputSummaryCounts;
}

export interface SyntheticE2eActionEvaluationInput {
  readonly kind: SyntheticE2eActionKind;
  readonly purpose?: string;
  readonly grantedAt?: string;
  readonly expiresAt?: string;
  readonly revokedAt?: string;
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface SyntheticE2eActionEvaluation extends PolicyGateEvaluation {
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly permissionGrants: readonly [PermissionGrant];
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface SyntheticE2eActionRouterInput {
  readonly occurredAt?: string;
  readonly policyRules?: PolicyRuleSet;
}

export function createSyntheticE2eActionGrant(
  input: SyntheticE2eActionGrantInput,
): PermissionGrant {
  return {
    state: "granted",
    id: input.id ?? `grant-${input.scope}`,
    scope: input.scope,
    purpose: input.purpose ?? syntheticE2eDefaultPurpose,
    maxSensitivity: input.maxSensitivity ?? "personal",
    dataBoundary: input.dataBoundary ?? "local_ephemeral",
    retention: input.retention ?? "session",
    grantedAt: input.grantedAt ?? syntheticE2eDefaultWindowStartsAt,
    ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
    ...(input.revokedAt === undefined ? {} : { revokedAt: input.revokedAt }),
  };
}

export function createSyntheticE2eActionProposal(
  input: SyntheticE2eActionProposalInput,
): ActionProposal {
  const fixture = syntheticE2eActionFixtures[input.kind];

  return createActionProposal({
    actionId: input.actionId ?? `action-${input.kind}`,
    kind: input.kind,
    type: input.type ?? fixture.type,
    scope: input.scope ?? fixture.scope,
    risk: input.risk ?? fixture.risk,
    riskFactors: input.riskFactors ?? fixture.riskFactors,
    purpose: input.purpose ?? syntheticE2eDefaultPurpose,
    createdAt: input.createdAt ?? syntheticE2eDefaultOccurredAt,
    inputSummary: createInputSummary(
      input.inputSummary ?? {
        fieldCount: 3,
        itemCount: 1,
        byteCount: 96,
      },
    ),
  });
}

export function createSyntheticE2eActionEvaluation(
  input: SyntheticE2eActionEvaluationInput,
): SyntheticE2eActionEvaluation {
  const fixture = syntheticE2eActionFixtures[input.kind];
  const grant = createSyntheticE2eActionGrant({
    scope: fixture.scope,
    ...(input.purpose === undefined ? {} : { purpose: input.purpose }),
    maxSensitivity: fixture.maxSensitivity,
    dataBoundary: fixture.dataBoundary,
    retention: fixture.retention,
    ...(input.grantedAt === undefined ? {} : { grantedAt: input.grantedAt }),
    expiresAt: input.expiresAt ?? syntheticE2eDefaultWindowEndsAt,
    ...(input.revokedAt === undefined ? {} : { revokedAt: input.revokedAt }),
  });

  return {
    sensitivity: fixture.sensitivity,
    dataBoundary: fixture.dataBoundary,
    retention: fixture.retention,
    impacts: fixture.impacts,
    permissionGrants: [grant],
    ...(input.confirmationReceipts === undefined
      ? {}
      : { confirmationReceipts: input.confirmationReceipts }),
  };
}

export function createSyntheticE2eActionRouter(
  input: SyntheticE2eActionRouterInput = {},
): MockActionRouter {
  const occurredAt = input.occurredAt ?? syntheticE2eDefaultOccurredAt;

  return new MockActionRouter(
    new PolicyEngineGate(
      new DefaultPolicyEngine(
        input.policyRules ?? syntheticE2ePolicyRules,
        () => occurredAt,
      ),
      () => occurredAt,
    ),
    undefined,
    () => occurredAt,
  );
}

export function runSyntheticE2eDemo(
  input: SyntheticE2eDemoInput & { readonly output: "demo_result" },
): Promise<SyntheticE2eDemoResult>;
export function runSyntheticE2eDemo(
  input?: SyntheticE2eDemoInput & { readonly output?: "ui_state" },
): Promise<UiStateModel>;
export function runSyntheticE2eDemo(
  input: SyntheticE2eDemoInput,
): Promise<SyntheticE2eDemoResult | UiStateModel>;
export async function runSyntheticE2eDemo(
  input: SyntheticE2eDemoInput = {},
): Promise<SyntheticE2eDemoResult | UiStateModel> {
  const result = await runSyntheticE2eDemoResult(input);

  return input.output === "demo_result" ? result : result.uiState;
}

export async function runSyntheticE2eDemoResult(
  input: Omit<SyntheticE2eDemoInput, "output"> = {},
): Promise<SyntheticE2eDemoResult> {
  const occurredAt = input.occurredAt ?? syntheticE2eDefaultOccurredAt;
  const windowStartsAt =
    input.windowStartsAt ?? syntheticE2eDefaultWindowStartsAt;
  const windowEndsAt = input.windowEndsAt ?? syntheticE2eDefaultWindowEndsAt;
  const purpose = input.purpose ?? syntheticE2eDefaultPurpose;
  const actionKind = input.actionKind ?? "create_local_draft";
  const perceptionGrant = createPerceptionGrant({
    purpose,
    expiresAt: windowEndsAt,
  });
  const source: PerceptionSource = {
    id: "synthetic-application-fixture",
    kind: "application",
    description: "Synthetic fixture only; no real sensing API is connected.",
  };
  const observation: Observation = {
    id: "observation-synthetic-task",
    kind: "application",
    summary:
      input.observationSummary ??
      "A synthetic task summary is ready for local review.",
    metadata: {
      observedAt: occurredAt,
      sourceId: source.id,
      permissionGrantId: perceptionGrant.permissionGrantId,
      purpose,
      sensitivity: "personal",
      expiresAt: windowEndsAt,
    },
    payloadRef: syntheticE2eInternalPayloadRef,
  };
  const eventCandidate: EventCandidate = {
    id: "event-synthetic-task-ready",
    type: "synthetic-task-ready",
    detectedAt: occurredAt,
    purpose,
    confidence: 0.98,
    importance: "high",
    summary:
      input.eventSummary ??
      "Synthetic task looks ready for a local draft suggestion.",
    relatedObservationIds: [observation.id],
    permissionGrantIds: [perceptionGrant.permissionGrantId],
  };
  const fixtureFlow = await runSyntheticFixtureFlow<
    Observation,
    BoundedObservationContract,
    EventCandidate,
    ShouldInterruptDecision
  >({
    perception: new MockPerceptionProvider(source, [observation]),
    perceptionContract: {
      purpose,
      evaluatedAt: occurredAt,
      grants: [perceptionGrant],
      allowedKinds: ["application"],
      maxSensitivity: "personal",
      maxObservations: 1,
      maxSummaryLength: 120,
    },
    eventDetector: new MockEventDetector(
      "synthetic-detector",
      [[eventCandidate]],
      "high",
    ),
    contextEngine: new ContextAssembler(),
    eventCandidateId: eventCandidate.id,
    snapshotId: "snapshot-synthetic-task",
    createdAt: occurredAt,
    purpose,
    window: {
      startsAt: windowStartsAt,
      endsAt: windowEndsAt,
      maxItems: 3,
      maxSensitivity: "personal",
      grants: [perceptionGrantToContextGrant(perceptionGrant)],
      allowedKinds: ["application"],
    },
  });
  const actionProposal = createSyntheticE2eActionProposal({
    kind: actionKind,
    purpose,
    createdAt: occurredAt,
    ...(input.actionRiskFactors === undefined
      ? {}
      : { riskFactors: input.actionRiskFactors }),
  });
  const actionEvaluation = createSyntheticE2eActionEvaluation({
    kind: actionKind,
    purpose,
    grantedAt: windowStartsAt,
    expiresAt: input.actionGrantExpiresAt ?? windowEndsAt,
    ...(input.actionGrantRevokedAt === undefined
      ? {}
      : { revokedAt: input.actionGrantRevokedAt }),
  });
  const actionResult = await createSyntheticE2eActionRouter({
    occurredAt,
  }).route(actionProposal, actionEvaluation);
  const actionGrant = actionEvaluation.permissionGrants[0];
  const uiState = createSyntheticE2eUiState({
    occurredAt,
    perceptionGrantId: perceptionGrant.permissionGrantId,
    actionGrantId: actionGrant.id,
    eventCandidateId: eventCandidate.id,
    eventSummary: eventCandidate.summary,
    snapshot: fixtureFlow.snapshot,
    actionSensitivity: actionEvaluation.sensitivity,
    actionDataBoundary: actionEvaluation.dataBoundary,
    actionImpacts: actionEvaluation.impacts,
    actionResult,
  });

  return {
    dataSource: "synthetic_fixtures_only",
    source,
    perceptionGrant,
    eventCandidate,
    fixtureFlow,
    actionProposal,
    actionEvaluation,
    actionResult,
    uiState,
    safetyBoundary: uiState.safetyBoundary,
  };
}

function createPerceptionGrant(input: {
  readonly purpose: string;
  readonly expiresAt: string;
}): ObservationGrant {
  return {
    permissionGrantId: "grant-synthetic-observation",
    scope: ["application"],
    purpose: input.purpose,
    maxSensitivity: "personal",
    expiresAt: input.expiresAt,
  };
}

function perceptionGrantToContextGrant(grant: ObservationGrant): ContextGrant {
  return {
    permissionGrantId: grant.permissionGrantId,
    scope: [...grant.scope],
    purpose: grant.purpose,
    maxSensitivity: grant.maxSensitivity,
    expiresAt: grant.expiresAt,
    ...(grant.revokedAt === undefined ? {} : { revokedAt: grant.revokedAt }),
  };
}

export type SyntheticE2eScenarioName =
  | "allowed"
  | "requires_confirmation"
  | "blocked"
  | "revoked"
  | "expired"
  | "unknown/unclassified";

export type SyntheticE2eScenarioGrantState =
  | "active"
  | "revoked"
  | "expired";

export interface SyntheticE2eScenarioDefinition {
  readonly scenario: SyntheticE2eScenarioName;
  readonly description: string;
  readonly actionKind: SyntheticE2eActionKind;
  readonly actionRiskFactors?: readonly ActionRiskFactor[];
  readonly actionGrantExpiresAt?: string;
  readonly actionGrantRevokedAt?: string;
}

export interface SyntheticE2eScenarioSafetySummary {
  readonly dataSource: UiStateModel["safetyBoundary"]["dataSource"];
  readonly realSensingAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly persistsSensitiveData: false;
  readonly transmitsSensitiveData: false;
}

export interface SyntheticE2eScenarioSummary {
  readonly scenario: SyntheticE2eScenarioName;
  readonly description: string;
  readonly actionKind: SyntheticE2eActionKind;
  readonly risk: ActionRisk;
  readonly riskFactors: readonly ActionRiskFactor[];
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly actionGrantId: string;
  readonly actionGrantState: SyntheticE2eScenarioGrantState;
  readonly actionGrantScope: string;
  readonly actionGrantPurpose: string;
  readonly actionGrantRetention: PermissionRetention;
  readonly actionGrantExpiresAt?: string;
  readonly actionGrantRevokedAt?: string;
  readonly policyOutcome: RouteActionResult["policyDecision"]["outcome"];
  readonly policyReason: string;
  readonly dryRunStatus: RouteActionResult["status"];
  readonly executionMode: RouteActionResult["executionPlan"]["executionMode"];
  readonly confirmationReview: {
    readonly policyOutcome: UiStateModel["confirmationReviews"][number]["policyOutcome"];
    readonly confirmationRequired: boolean;
    readonly approvalDoesNotExecute: true;
    readonly approveIntentOnly: true;
    readonly denyIntentOnly: true;
    readonly revokeIntentOnly: true;
    readonly pauseIntentOnly: true;
  };
  readonly receiptPreview?: {
    readonly previewOnly: true;
    readonly approvalDoesNotExecute: true;
    readonly wouldExecute: false;
    readonly performedEffectCount: 0;
    readonly executionRequiresSeparatePolicyEvaluation: true;
  };
  readonly executed: false;
  readonly planExecuted: false;
  readonly auditCount: number;
  readonly performedEffectCount: number;
  readonly rawSensitiveContentIncluded: false;
  readonly safetyBoundary: SyntheticE2eScenarioSafetySummary;
}

export const syntheticE2eScenarioMatrix = [
  {
    scenario: "allowed",
    description: "Active grant and low-risk local draft preview.",
    actionKind: "create_local_draft",
  },
  {
    scenario: "requires_confirmation",
    description: "Privacy-sensitive local persistence needs fresh consent.",
    actionKind: "persist_local_memory",
  },
  {
    scenario: "blocked",
    description: "Critical financial action is blocked by policy.",
    actionKind: "make_payment",
  },
  {
    scenario: "revoked",
    description: "Previously valid local draft grant has been revoked.",
    actionKind: "create_local_draft",
    actionGrantRevokedAt: "2026-06-04T11:59:00.000Z",
  },
  {
    scenario: "expired",
    description: "Previously valid local draft grant expired before evaluation.",
    actionKind: "create_local_draft",
    actionGrantExpiresAt: "2026-06-04T11:59:59.000Z",
  },
  {
    scenario: "unknown/unclassified",
    description: "Unknown and unclassified factors fail closed.",
    actionKind: "create_local_draft",
    actionRiskFactors: ["unknown", "unclassified"],
  },
] as const satisfies readonly SyntheticE2eScenarioDefinition[];

export async function runSyntheticE2eScenarioSummary(
  definition: SyntheticE2eScenarioDefinition,
): Promise<SyntheticE2eScenarioSummary> {
  const result = await runSyntheticE2eDemoResult({
    actionKind: definition.actionKind,
    ...(definition.actionRiskFactors === undefined
      ? {}
      : { actionRiskFactors: definition.actionRiskFactors }),
    ...(definition.actionGrantExpiresAt === undefined
      ? {}
      : { actionGrantExpiresAt: definition.actionGrantExpiresAt }),
    ...(definition.actionGrantRevokedAt === undefined
      ? {}
      : { actionGrantRevokedAt: definition.actionGrantRevokedAt }),
  });
  const actionGrant = result.actionEvaluation.permissionGrants[0];
  const confirmationReview = result.uiState.confirmationReviews[0];
  if (confirmationReview === undefined) {
    throw new Error("Synthetic e2e scenario summary requires a review model.");
  }
  const receiptPreview = confirmationReview.receiptPreview;

  return {
    scenario: definition.scenario,
    description: definition.description,
    actionKind: definition.actionKind,
    risk: result.actionProposal.risk,
    riskFactors: [...result.actionProposal.riskFactors],
    sensitivity: result.actionEvaluation.sensitivity,
    dataBoundary: result.actionEvaluation.dataBoundary,
    retention: result.actionEvaluation.retention,
    impacts: [...result.actionEvaluation.impacts],
    actionGrantId: actionGrant.id,
    actionGrantState: summarizeGrantState(
      actionGrant,
      result.actionProposal.createdAt,
    ),
    actionGrantScope: actionGrant.scope,
    actionGrantPurpose: actionGrant.purpose,
    actionGrantRetention: actionGrant.retention,
    ...(actionGrant.expiresAt === undefined
      ? {}
      : { actionGrantExpiresAt: actionGrant.expiresAt }),
    ...(actionGrant.revokedAt === undefined
      ? {}
      : { actionGrantRevokedAt: actionGrant.revokedAt }),
    policyOutcome: result.actionResult.policyDecision.outcome,
    policyReason: result.actionResult.policyDecision.reason,
    dryRunStatus: result.actionResult.status,
    executionMode: result.actionResult.executionPlan.executionMode,
    confirmationReview: {
      policyOutcome: confirmationReview.policyOutcome,
      confirmationRequired: confirmationReview.confirmationRequired,
      approvalDoesNotExecute: confirmationReview.approvalDoesNotExecute,
      approveIntentOnly: true,
      denyIntentOnly: true,
      revokeIntentOnly: true,
      pauseIntentOnly: true,
    },
    ...(receiptPreview === undefined
      ? {}
      : {
          receiptPreview: {
            previewOnly: receiptPreview.previewOnly,
            approvalDoesNotExecute: receiptPreview.approvalDoesNotExecute,
            wouldExecute: receiptPreview.wouldExecute,
            performedEffectCount: receiptPreview.performedEffects.length,
            executionRequiresSeparatePolicyEvaluation:
              receiptPreview.executionRequiresSeparatePolicyEvaluation,
          },
        }),
    executed: result.actionResult.executed,
    planExecuted: result.actionResult.executionPlan.executed,
    auditCount: result.uiState.auditTimeline.items.length,
    performedEffectCount: result.uiState.dryRunAction.performedEffects.length,
    rawSensitiveContentIncluded:
      result.uiState.contextSnapshot.rawSensitiveContentIncluded,
    safetyBoundary: {
      dataSource: result.safetyBoundary.dataSource,
      realSensingAvailable: result.safetyBoundary.realSensingAvailable,
      realActionExecutionAvailable:
        result.safetyBoundary.realActionExecutionAvailable,
      persistsSensitiveData: result.safetyBoundary.persistsSensitiveData,
      transmitsSensitiveData: result.safetyBoundary.transmitsSensitiveData,
    },
  };
}

export async function runSyntheticE2eScenarioMatrix(): Promise<
  readonly SyntheticE2eScenarioSummary[]
> {
  return Promise.all(
    syntheticE2eScenarioMatrix.map((definition) =>
      runSyntheticE2eScenarioSummary(definition),
    ),
  );
}

function summarizeGrantState(
  grant: PermissionGrant,
  evaluatedAt: string,
): SyntheticE2eScenarioGrantState {
  if (grant.revokedAt !== undefined) {
    return "revoked";
  }

  if (
    grant.expiresAt !== undefined &&
    Date.parse(grant.expiresAt) <= Date.parse(evaluatedAt)
  ) {
    return "expired";
  }

  return "active";
}
