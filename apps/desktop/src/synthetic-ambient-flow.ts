import type {
  AuditTimelineModel,
  ConfirmationReviewControlsModel,
  ConfirmationReviewModel,
  ContextSnapshotModel,
  DryRunActionModel,
  PermissionGrantUsageModel,
  PolicyAuditOutcome,
  PolicyOutcome,
  PolicyDecisionModel,
  UiStateModel,
} from "../../../packages/ui/src/index.js";
import { policyOutcomeToUiState } from "../../../packages/ui/src/index.ts";

export interface SyntheticEventCandidate {
  readonly id: string;
  readonly detectedAt: string;
  readonly title: string;
  readonly reason: string;
  readonly contextSnapshotId: string;
  readonly usedGrantIds: readonly string[];
  readonly synthetic: true;
}

export interface SyntheticAmbientFlow {
  readonly permissionGrant: PermissionGrantUsageModel;
  readonly contextSnapshot: ContextSnapshotModel;
  readonly eventCandidate: SyntheticEventCandidate;
  readonly policyDecision: PolicyDecisionModel;
  readonly confirmationReview: ConfirmationReviewModel;
  readonly dryRunAction: DryRunActionModel;
  readonly auditTimeline: AuditTimelineModel;
  readonly uiState: UiStateModel;
  readonly dataSource: "synthetic_fixtures_only";
  readonly performedEffects: readonly [];
}

const at = "2026-06-04T09:00:00.000Z";
const grantId = "grant-synthetic-focus-summary";
const contextId = "context-synthetic-focus-summary";
const eventId = "event-synthetic-focus-window";
const suggestionId = "suggestion-synthetic-focus-preview";
const policyDecisionId = "policy-synthetic-review-required";
const dryRunActionId = "dry-run-synthetic-focus-preview";
const syntheticPolicyOutcome: PolicyOutcome = "requires_confirmation";
const syntheticPolicyAuditOutcome: PolicyAuditOutcome = "asked";

function confirmationControls(): ConfirmationReviewControlsModel {
  return {
    approve: {
      label: "Approve",
      intentType: "approve_confirmation_requested",
      behavior: "emit_intent_only",
      visible: true,
      enabled: true,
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
      enabled: true,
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

export function createSyntheticAmbientFlow(): SyntheticAmbientFlow {
  const permissionGrant: PermissionGrantUsageModel = {
    grantId,
    capabilityLabel: "Synthetic schedule summary",
    scopeSummary: "Fixture labels and times only",
    state: "granted",
    usedFor: "Build the synthetic focus-window context snapshot",
    revocable: true,
  };

  const contextSnapshot: ContextSnapshotModel = {
    id: contextId,
    assembledAt: at,
    summary: "A synthetic focus window starts soon with no fixture conflict.",
    includedContext: [
      "Synthetic focus window starts in 15 minutes",
      "Synthetic fixture reports no conflict",
    ],
    omittedContext: [
      {
        category: "descriptions",
        reason: "Detailed text is unnecessary for this intervention.",
      },
      {
        category: "identities",
        reason: "Identity information is outside the mock grant scope.",
      },
    ],
    usedGrantIds: [grantId],
    maxSensitivity: "public",
    retentionSummary: "Held in process memory for this demo only.",
    rawSensitiveContentIncluded: false,
    synthetic: true,
  };

  const eventCandidate: SyntheticEventCandidate = {
    id: eventId,
    detectedAt: at,
    title: "Synthetic focus window approaching",
    reason:
      "The minimized mock context indicates a useful preparation window.",
    contextSnapshotId: contextId,
    usedGrantIds: [grantId],
    synthetic: true,
  };

  const policyDecision: PolicyDecisionModel = {
    id: policyDecisionId,
    evaluatedAt: at,
    outcome: syntheticPolicyOutcome,
    reason:
      "The synthetic demo keeps intervention review visible before any future action.",
    matchedRule: "synthetic_demo_requires_review",
    usedGrantIds: [grantId],
    requiresConfirmation: true,
    blockers: ["No confirmation has been recorded."],
  };

  const dryRunAction: DryRunActionModel = {
    id: dryRunActionId,
    suggestionId,
    status: "review_required",
    summary: "Would show a synthetic focus-plan preview locally.",
    wouldExecute: false,
    performedEffects: [],
    executionPreventedReason:
      "The flow is dry-run-only and the policy decision requires review.",
    policyDecisionId,
  };

  const confirmationReview: ConfirmationReviewModel = {
    id: "confirmation-review-synthetic-focus-preview",
    title: "Review required for the synthetic focus preview",
    summary:
      "Approval only emits a confirmation intent for this placeholder and does not execute the dry-run action.",
    policyDecisionId,
    policyOutcome: syntheticPolicyOutcome,
    policyOutcomeUiState: policyOutcomeToUiState(syntheticPolicyOutcome),
    confirmationRequired: true,
    requestedAt: at,
    expiresAt: "2026-06-04T09:05:00.000Z",
    action: {
      actionId: dryRunActionId,
      actionKind: "create_local_draft",
      summary: dryRunAction.summary,
      scope: "local_draft:create",
      purpose: "Demonstrate desktop confirmation review state.",
      requestedAt: at,
      risk: "high",
      sensitivity: "public",
      dataBoundary: "local_ephemeral",
      impacts: [],
      dataDestinations: ["local-memory-only"],
      retentionSummary: contextSnapshot.retentionSummary,
      usedGrantIds: [grantId],
    },
    denialPathVisible: true,
    approvalDoesNotExecute: true,
    revokeControlVisible: true,
    pauseControlVisible: true,
    controls: confirmationControls(),
    receiptPreview: {
      id: "receipt-preview-synthetic-focus-preview",
      confirmationRequestId:
        "dry-run-synthetic-focus-preview:confirmation:2026-06-04T09:00:00.000Z",
      actionId: dryRunActionId,
      actionKind: "create_local_draft",
      policyDecisionId,
      confirmationRequestedAt: at,
      previewedAt: at,
      wouldRecordConfirmedAt: at,
      expiresAt: "2026-06-04T09:05:00.000Z",
      scope: "local_draft:create",
      purpose: "Demonstrate desktop confirmation review state.",
      risk: "high",
      sensitivity: "public",
      dataBoundary: "local_ephemeral",
      impacts: [],
      revocable: true,
      previewOnly: true,
      approvalDoesNotExecute: true,
      wouldExecute: false,
      performedEffects: [],
      executionRequiresSeparatePolicyEvaluation: true,
    },
  };

  const auditTimeline: AuditTimelineModel = {
    title: "Synthetic desktop ambient flow",
    explanationSummary:
      "The timeline explains consent, minimized context, intervention, policy, and dry-run handling.",
    latestAt: at,
    alwaysVisible: true,
    items: [
      {
        id: "audit-synthetic-grant",
        occurredAt: at,
        category: "consent",
        title: "Mock grant applied",
        summary: "Used fixture labels and times only.",
        explanation: "The displayed grant is explicit and revocable.",
        outcome: "allowed",
        risk: "low",
        relatedIds: [grantId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-synthetic-context",
        occurredAt: at,
        category: "context",
        title: "Mock context minimized",
        summary: "Included two signals and omitted unnecessary details.",
        explanation: "The snapshot shows what was used and intentionally omitted.",
        outcome: "info",
        risk: "low",
        relatedIds: [contextId, grantId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-synthetic-event",
        occurredAt: at,
        category: "event",
        title: "Mock event candidate detected",
        summary: "Detected a synthetic preparation window.",
        explanation: eventCandidate.reason,
        outcome: "info",
        risk: "low",
        relatedIds: [eventId, contextId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-synthetic-policy",
        occurredAt: at,
        category: "policy",
        title: "Mock policy asks for review",
        summary: "The proposal cannot proceed automatically.",
        explanation: policyDecision.reason,
        outcome: syntheticPolicyAuditOutcome,
        risk: "low",
        relatedIds: [policyDecisionId, eventId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-synthetic-dry-run",
        occurredAt: at,
        category: "action",
        title: "Mock action held as dry run",
        summary: dryRunAction.summary,
        explanation: dryRunAction.executionPreventedReason,
        outcome: "dry_run",
        risk: "low",
        relatedIds: [dryRunActionId, policyDecisionId],
        sensitiveDetailsRedacted: true,
      },
    ],
  };

  const uiState: UiStateModel = {
    safetyBoundary: {
      label: "Synthetic desktop placeholder",
      dataSource: "synthetic_fixtures_only",
      realSensingAvailable: false,
      realActionExecutionAvailable: false,
      persistsSensitiveData: false,
      transmitsSensitiveData: false,
      explanation:
        "The desktop demo uses fixture state only; no real sensor, persistence, network, or action execution path is connected.",
    },
    ambientStatus: {
      mode: "review_required",
      summary: "A synthetic focus-plan preview is ready for review.",
      statusReason: policyDecision.reason,
      activeSourceLabels: [permissionGrant.capabilityLabel],
      pendingPermissionPrompts: 1,
      lastActivityAt: at,
      lastUpdatedAt: at,
      synthetic: true,
      pauseControlAlwaysVisible: true,
      permissionControlAlwaysVisible: true,
      auditControlAlwaysVisible: true,
    },
    permissionPanel: {
      title: "Permission used by this synthetic flow",
      summary: "One revocable fixture-only grant was used.",
      grants: [permissionGrant],
      alwaysVisible: true,
      reviewIntent: "review_permissions_requested",
      revokeIntent: "revoke_permission_requested",
    },
    contextSnapshot,
    interventionSuggestion: {
      id: suggestionId,
      createdAt: at,
      title: "Review a synthetic focus-plan preview",
      whyNow: eventCandidate.reason,
      whyIntervene:
        "A local preview could help prepare without changing external state.",
      contextSnapshotId: contextId,
      usedGrantIds: [grantId],
      proposedActionSummary: dryRunAction.summary,
      risk: "low",
      state: "review_required",
    },
    policyDecision,
    confirmationReviews: [confirmationReview],
    dryRunAction,
    auditTimeline,
    consentStatuses: [
      {
        capabilityId: "synthetic-schedule-summary",
        label: permissionGrant.capabilityLabel,
        state: "granted",
        scope: permissionGrant.scopeSummary,
        dataDestinations: ["local-memory-only"],
        retentionSummary: contextSnapshot.retentionSummary,
        revocable: true,
        grantedAt: at,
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
        id: "prompt-synthetic-focus-preview",
        requestedAt: at,
        capability: "Review a local synthetic preview",
        requestedScope: "Synthetic fixture content only",
        title: "Review the synthetic focus-plan preview?",
        explanation:
          "This prompt demonstrates review state and cannot authorize execution.",
        risk: "low",
        consequences: ["Reviews a local, effect-free dry-run preview"],
        dataDestinations: ["local-memory-only"],
        retentionSummary: contextSnapshot.retentionSummary,
        state: "pending",
        canDeny: true,
        canRevokeAfterGrant: true,
        approvalDoesNotExecute: true,
        approveOnceLabel: "Approve mock review once",
        denyLabel: "Deny",
      },
    ],
  };

  return {
    permissionGrant,
    contextSnapshot,
    eventCandidate,
    policyDecision,
    confirmationReview,
    dryRunAction,
    auditTimeline,
    uiState,
    dataSource: "synthetic_fixtures_only",
    performedEffects: [],
  };
}
