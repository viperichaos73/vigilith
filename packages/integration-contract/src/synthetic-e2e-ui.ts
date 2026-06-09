import type { RouteActionResult } from "@vigilith/action-router";
import type { ContextSnapshot } from "@vigilith/context-engine";
import type {
  AmbientMode,
  ConfirmationActionImpact,
  ConfirmationDataBoundary,
  ConfirmationReceiptPreviewModel,
  ConfirmationReviewControlsModel,
  ConfirmationReviewModel,
  CoreSensitivityLevel,
  DryRunActionModel,
  InterventionSuggestionModel,
  PolicyAuditOutcome,
  PolicyOutcome,
  PolicyOutcomeUiState,
  UiStateModel,
} from "@vigilith/ui";

export interface SyntheticE2eUiStateInput {
  readonly occurredAt: string;
  readonly perceptionGrantId: string;
  readonly actionGrantId: string;
  readonly eventCandidateId: string;
  readonly eventSummary: string;
  readonly snapshot: ContextSnapshot;
  readonly actionSensitivity: CoreSensitivityLevel;
  readonly actionDataBoundary: ConfirmationDataBoundary;
  readonly actionImpacts: readonly ConfirmationActionImpact[];
  readonly actionResult: RouteActionResult;
}

export function createSyntheticE2eUiState(
  input: SyntheticE2eUiStateInput,
): UiStateModel {
  const usedGrantIds = [
    ...new Set([
      ...input.snapshot.items.map((item) => item.metadata.permissionGrantId),
      input.actionGrantId,
    ]),
  ];
  const mode = policyOutcomeToAmbientMode(input.actionResult.policyDecision.outcome);
  const dryRunStatus = actionStatusToUiStatus(input.actionResult.status);
  const suggestionState = policyOutcomeToSuggestionState(
    input.actionResult.policyDecision.outcome,
  );
  const policyDecisionId = `policy-${input.actionResult.actionId}`;
  const suggestionId = `suggestion-${input.eventCandidateId}`;
  const confirmationReview = createConfirmationReview({
    occurredAt: input.occurredAt,
    policyDecisionId,
    usedGrantIds,
    actionSensitivity: input.actionSensitivity,
    actionDataBoundary: input.actionDataBoundary,
    actionImpacts: input.actionImpacts,
    actionResult: input.actionResult,
  });

  return {
    safetyBoundary: {
      label: "Synthetic e2e boundary",
      dataSource: "synthetic_fixtures_only",
      realSensingAvailable: false,
      realActionExecutionAvailable: false,
      persistsSensitiveData: false,
      transmitsSensitiveData: false,
      explanation:
        "This model is assembled from synthetic fixtures and dry-run results only.",
    },
    ambientStatus: {
      mode,
      summary: "Synthetic e2e flow assembled a dry-run-only action preview.",
      statusReason: input.actionResult.policyDecision.reason,
      activeSourceLabels: ["Synthetic application fixture"],
      pendingPermissionPrompts: 1,
      lastActivityAt: input.occurredAt,
      lastUpdatedAt: input.occurredAt,
      synthetic: true,
      pauseControlAlwaysVisible: true,
      permissionControlAlwaysVisible: true,
      auditControlAlwaysVisible: true,
    },
    permissionPanel: {
      title: "Permissions visible for synthetic e2e",
      summary: "The synthetic observation grant is visible and revocable.",
      grants: [
        {
          grantId: input.perceptionGrantId,
          capabilityLabel: "Synthetic application observation",
          scopeSummary: "Synthetic application summary metadata only",
          state: "granted",
          usedFor: "Assemble the minimized context snapshot",
          revocable: true,
        },
        {
          grantId: "grant-revoked-example",
          capabilityLabel: "Revoked synthetic example",
          scopeSummary: "No future access",
          state: "revoked",
          usedFor: "Demonstrate revocation state visibility",
          revocable: true,
        },
      ],
      alwaysVisible: true,
      reviewIntent: "review_permissions_requested",
      revokeIntent: "revoke_permission_requested",
    },
    contextSnapshot: {
      id: input.snapshot.id,
      assembledAt: input.snapshot.createdAt,
      summary: input.snapshot.items.map((item) => item.summary).join(" "),
      includedContext: input.snapshot.items.map((item) => item.summary),
      omittedContext: input.snapshot.explainability.itemExplanations
        .filter((explanation) => explanation.decision === "omitted")
        .map((explanation) => ({
          category: explanation.itemId,
          reason: explanation.detail,
        })),
      usedGrantIds,
      maxSensitivity: input.snapshot.window.maxSensitivity,
      retentionSummary: "Held in process memory for the synthetic test only.",
      rawSensitiveContentIncluded: false,
      synthetic: true,
    },
    interventionSuggestion: {
      id: suggestionId,
      createdAt: input.occurredAt,
      title: "Review synthetic local draft preview",
      whyNow: input.eventSummary,
      whyIntervene:
        "A local dry-run preview can be shown without changing external state.",
      contextSnapshotId: input.snapshot.id,
      usedGrantIds,
      proposedActionSummary: input.actionResult.summary,
      risk: input.actionResult.risk,
      state: suggestionState,
    },
    policyDecision: {
      id: policyDecisionId,
      evaluatedAt: input.actionResult.policyDecision.evaluatedAt,
      outcome: input.actionResult.policyDecision.outcome,
      reason: input.actionResult.policyDecision.reason,
      matchedRule: "policy-engine-gate",
      usedGrantIds: [input.actionGrantId],
      requiresConfirmation:
        input.actionResult.policyDecision.outcome === "requires_confirmation",
      blockers:
        input.actionResult.policyDecision.outcome === "allowed"
          ? []
          : [...input.actionResult.policyDecision.constraints],
    },
    confirmationReviews: [confirmationReview],
    dryRunAction: {
      id: input.actionResult.actionId,
      suggestionId,
      status: dryRunStatus,
      summary: input.actionResult.summary,
      wouldExecute: false,
      performedEffects: [],
      executionPreventedReason: input.actionResult.summary,
      policyDecisionId,
    },
    auditTimeline: {
      title: "Synthetic e2e timeline",
      explanationSummary:
        "Consent, minimized context, event detection, policy, and dry-run action are auditable.",
      latestAt: input.occurredAt,
      alwaysVisible: true,
      items: [
        {
          id: "audit-e2e-consent",
          occurredAt: input.occurredAt,
          category: "consent",
          title: "Mock grant used",
          summary: "Used a synthetic observation grant.",
          explanation: "The grant is visible and revocable.",
          outcome: "allowed",
          risk: "low",
          relatedIds: [input.perceptionGrantId],
          sensitiveDetailsRedacted: true,
        },
        {
          id: "audit-e2e-context",
          occurredAt: input.occurredAt,
          category: "context",
          title: "Minimized context assembled",
          summary: "Context contains summaries and metadata only.",
          explanation: "Raw payload references are not included.",
          outcome: "info",
          risk: "low",
          relatedIds: [input.snapshot.id],
          sensitiveDetailsRedacted: true,
        },
        {
          id: "audit-e2e-event",
          occurredAt: input.occurredAt,
          category: "event",
          title: "Synthetic event candidate emitted",
          summary: input.eventSummary,
          explanation:
            "The interrupt result is only a suggestion and does not authorize action.",
          outcome: "info",
          risk: input.actionResult.risk,
          relatedIds: [input.eventCandidateId, input.snapshot.id],
          sensitiveDetailsRedacted: true,
        },
        {
          id: "audit-e2e-policy",
          occurredAt: input.actionResult.policyDecision.evaluatedAt,
          category: "policy",
          title: "Policy gate evaluated proposal",
          summary: input.actionResult.policyDecision.reason,
          explanation: "The policy outcome is mapped to audit presentation only.",
          outcome: policyOutcomeToAuditOutcome(
            input.actionResult.policyDecision.outcome,
          ),
          risk: input.actionResult.risk,
          relatedIds: [policyDecisionId, input.actionResult.actionId],
          sensitiveDetailsRedacted: true,
        },
        {
          id: "audit-e2e-action",
          occurredAt: input.actionResult.recordedAt,
          category: "action",
          title: "Action recorded as dry run",
          summary: input.actionResult.summary,
          explanation: "The router records no performed effects.",
          outcome: "dry_run",
          risk: input.actionResult.risk,
          relatedIds: [input.actionResult.actionId, policyDecisionId],
          sensitiveDetailsRedacted: true,
        },
      ],
    },
    consentStatuses: [
      {
        capabilityId: "synthetic-application-observation",
        label: "Synthetic application observation",
        state: "granted",
        scope: "Synthetic application summary metadata only",
        dataDestinations: ["local-ephemeral-only"],
        retentionSummary: "Discarded when the synthetic test process exits.",
        revocable: true,
        grantedAt: input.occurredAt,
      },
      {
        capabilityId: "revoked-synthetic-example",
        label: "Revoked synthetic example",
        state: "revoked",
        scope: "No future access",
        dataDestinations: [],
        retentionSummary: "No data is collected.",
        revocable: true,
      },
      {
        capabilityId: "screen-capture",
        label: "Screen capture",
        state: "not_requested",
        scope: "No screen access",
        dataDestinations: [],
        retentionSummary: "No data is collected.",
        revocable: true,
      },
      {
        capabilityId: "microphone",
        label: "Microphone",
        state: "not_requested",
        scope: "No microphone access",
        dataDestinations: [],
        retentionSummary: "No data is collected.",
        revocable: true,
      },
      {
        capabilityId: "camera",
        label: "Camera",
        state: "not_requested",
        scope: "No camera access",
        dataDestinations: [],
        retentionSummary: "No data is collected.",
        revocable: true,
      },
    ],
    permissionPrompts: [
      {
        id: "prompt-synthetic-e2e",
        requestedAt: input.occurredAt,
        capability: "Review synthetic dry-run preview",
        requestedScope: "Synthetic summary metadata only",
        title: "Review the synthetic dry-run preview?",
        explanation:
          "Approval of this prompt does not execute, persist, or transmit anything.",
        risk: input.actionResult.risk,
        consequences: ["Reviews a local dry-run preview only"],
        dataDestinations: ["local-ephemeral-only"],
        retentionSummary: "Discarded when the synthetic test process exits.",
        state: "pending",
        canDeny: true,
        canRevokeAfterGrant: true,
        approvalDoesNotExecute: true,
        approveOnceLabel: "Approve mock review once",
        denyLabel: "Deny",
      },
    ],
  };
}

interface ConfirmationReviewInput {
  readonly occurredAt: string;
  readonly policyDecisionId: string;
  readonly usedGrantIds: readonly string[];
  readonly actionSensitivity: CoreSensitivityLevel;
  readonly actionDataBoundary: ConfirmationDataBoundary;
  readonly actionImpacts: readonly ConfirmationActionImpact[];
  readonly actionResult: RouteActionResult;
}

function createConfirmationReview(
  input: ConfirmationReviewInput,
): ConfirmationReviewModel {
  const outcome = input.actionResult.policyDecision.outcome;
  const confirmationRequest =
    input.actionResult.policyDecision.confirmationRequest;
  const controls = confirmationControls(
    outcome === "requires_confirmation",
    outcome === "requires_confirmation",
  );
  const receiptPreview: ConfirmationReceiptPreviewModel | undefined =
    outcome === "requires_confirmation" && confirmationRequest !== undefined
      ? {
          id: `receipt-preview-${input.actionResult.actionId}`,
          confirmationRequestId: confirmationRequest.id,
          actionId: input.actionResult.actionId,
          actionKind: input.actionResult.kind,
          policyDecisionId: input.policyDecisionId,
          confirmationRequestedAt: confirmationRequest.requestedAt,
          previewedAt: input.occurredAt,
          wouldRecordConfirmedAt: input.occurredAt,
          expiresAt: confirmationRequest.expiresAt,
          scope: input.actionResult.scope,
          purpose: input.actionResult.purpose,
          risk: input.actionResult.risk,
          sensitivity: input.actionSensitivity,
          dataBoundary: input.actionDataBoundary,
          impacts: input.actionImpacts,
          revocable: true,
          previewOnly: true,
          approvalDoesNotExecute: true,
          wouldExecute: false,
          performedEffects: [],
          executionRequiresSeparatePolicyEvaluation: true,
        }
      : undefined;

  return {
    id: `confirmation-review-${input.actionResult.actionId}`,
    title: titleForPolicyOutcome(outcome),
    summary: summaryForPolicyOutcome(outcome),
    policyDecisionId: input.policyDecisionId,
    policyOutcome: outcome,
    policyOutcomeUiState: policyOutcomeToUiState(outcome),
    confirmationRequired: outcome === "requires_confirmation",
    requestedAt: input.actionResult.policyDecision.evaluatedAt,
    ...(confirmationRequest === undefined
      ? {}
      : { expiresAt: confirmationRequest.expiresAt }),
    action: {
      actionId: input.actionResult.actionId,
      actionKind: input.actionResult.kind,
      summary: input.actionResult.summary,
      scope: input.actionResult.scope,
      purpose: input.actionResult.purpose,
      requestedAt: input.actionResult.createdAt,
      risk: input.actionResult.risk,
      sensitivity: input.actionSensitivity,
      dataBoundary: input.actionDataBoundary,
      impacts: input.actionImpacts,
      dataDestinations: dataDestinationsForBoundary(input.actionDataBoundary),
      retentionSummary: retentionForBoundary(input.actionDataBoundary),
      usedGrantIds: input.usedGrantIds,
    },
    denialPathVisible: true,
    approvalDoesNotExecute: true,
    revokeControlVisible: true,
    pauseControlVisible: true,
    controls,
    ...(receiptPreview === undefined ? {} : { receiptPreview }),
  };
}

function confirmationControls(
  approvalEnabled: boolean,
  revokeEnabled: boolean,
): ConfirmationReviewControlsModel {
  return {
    approve: {
      label: "Approve",
      intentType: "approve_confirmation_requested",
      behavior: "emit_intent_only",
      visible: true,
      enabled: approvalEnabled,
      wouldExecuteAction: false,
    },
    deny: {
      label: "Deny",
      intentType: "deny_confirmation_requested",
      behavior: "emit_intent_only",
      visible: true,
      enabled: true,
      wouldExecuteAction: false,
    },
    revoke: {
      label: "Revoke",
      intentType: "revoke_confirmation_requested",
      behavior: "emit_intent_only",
      visible: true,
      enabled: revokeEnabled,
      wouldExecuteAction: false,
    },
    pause: {
      label: "Pause",
      intentType: "pause_requested",
      behavior: "emit_intent_only",
      visible: true,
      enabled: true,
      wouldExecuteAction: false,
    },
  };
}

function dataDestinationsForBoundary(
  boundary: ConfirmationDataBoundary,
): readonly string[] {
  if (boundary === "external") {
    return ["external-endpoint-preview"];
  }

  if (boundary === "local_persistent") {
    return ["local-persistent-preview"];
  }

  return ["local-ephemeral-only"];
}

function retentionForBoundary(boundary: ConfirmationDataBoundary): string {
  if (boundary === "local_persistent") {
    return "Would require separate retention policy review before persistence.";
  }

  if (boundary === "external") {
    return "No external payload is sent by the UI confirmation preview.";
  }

  return "Held in process memory for the synthetic test only.";
}

function titleForPolicyOutcome(
  outcome: RouteActionResult["policyDecision"]["outcome"],
): string {
  if (outcome === "blocked") {
    return "Policy blocked the synthetic action";
  }

  if (outcome === "requires_confirmation") {
    return "Review required for the synthetic action";
  }

  return "Policy allowed the synthetic dry-run preview";
}

function summaryForPolicyOutcome(
  outcome: RouteActionResult["policyDecision"]["outcome"],
): string {
  if (outcome === "blocked") {
    return "The UI can show denial, revocation, and pause controls, but approval is unavailable and no receipt can authorize execution.";
  }

  if (outcome === "requires_confirmation") {
    return "The UI can preview a confirmation receipt, but approval only emits an intent and does not execute the action.";
  }

  return "The policy outcome is allowed, but this package still models presentation state only and executes nothing.";
}

function policyOutcomeToAmbientMode(
  outcome: RouteActionResult["policyDecision"]["outcome"],
): AmbientMode {
  if (outcome === "blocked") {
    return "blocked";
  }

  if (outcome === "requires_confirmation") {
    return "review_required";
  }

  return "active";
}

function policyOutcomeToSuggestionState(
  outcome: RouteActionResult["policyDecision"]["outcome"],
): InterventionSuggestionModel["state"] {
  if (outcome === "blocked") {
    return "blocked";
  }

  if (outcome === "requires_confirmation") {
    return "review_required";
  }

  return "suggested";
}

function actionStatusToUiStatus(
  status: RouteActionResult["status"],
): DryRunActionModel["status"] {
  if (status === "requires_confirmation") {
    return "review_required";
  }

  return status;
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

function policyOutcomeToAuditOutcome(
  outcome: PolicyOutcome,
): PolicyAuditOutcome {
  const mapping: Readonly<Record<PolicyOutcome, PolicyAuditOutcome>> = {
    allowed: "allowed",
    requires_confirmation: "asked",
    blocked: "denied",
  };

  return mapping[outcome];
}
