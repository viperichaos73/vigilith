import type {
  PolicyAuditOutcome,
  PolicyOutcome,
  UiStateModel,
} from "./view-models.js";

const mockTimestamp = "2026-06-04T00:00:00.000Z";
const mockGrantId = "grant-synthetic-calendar-summary";
const mockContextId = "context-synthetic-focus-window";
const mockSuggestionId = "suggestion-preview-focus-plan";
const mockPolicyDecisionId = "policy-review-local-preview";
const mockPolicyOutcome: PolicyOutcome = "requires_confirmation";
const mockPolicyAuditOutcome: PolicyAuditOutcome = "asked";

export const mockUiState: UiStateModel = {
  safetyBoundary: {
    label: "Development placeholder",
    dataSource: "synthetic_fixtures_only",
    realSensingAvailable: false,
    realActionExecutionAvailable: false,
    persistsSensitiveData: false,
    transmitsSensitiveData: false,
    explanation:
      "This state is built from synthetic fixtures only; no real sensing, persistence, transmission, or action execution is connected.",
  },
  ambientStatus: {
    mode: "review_required",
    summary: "A synthetic intervention suggestion is ready for review.",
    statusReason:
      "The mock policy decision requires confirmation before any future action.",
    activeSourceLabels: ["Synthetic calendar summary"],
    pendingPermissionPrompts: 1,
    lastActivityAt: mockTimestamp,
    lastUpdatedAt: mockTimestamp,
    synthetic: true,
    pauseControlAlwaysVisible: true,
    permissionControlAlwaysVisible: true,
    auditControlAlwaysVisible: true,
  },
  permissionPanel: {
    title: "Permissions used by this suggestion",
    summary: "One revocable synthetic-data grant was used.",
    grants: [
      {
        grantId: mockGrantId,
        capabilityLabel: "Synthetic calendar summary",
        scopeSummary: "Fixture labels and times only",
        state: "granted",
        usedFor: "Assemble the mock focus-window context snapshot",
        revocable: true,
      },
    ],
    alwaysVisible: true,
    reviewIntent: "review_permissions_requested",
    revokeIntent: "revoke_permission_requested",
  },
  contextSnapshot: {
    id: mockContextId,
    assembledAt: mockTimestamp,
    summary: "A synthetic focus block begins soon and no conflict is present.",
    includedContext: [
      "Synthetic focus block starts in 15 minutes",
      "Synthetic calendar reports no overlapping fixture",
    ],
    omittedContext: [
      {
        category: "event descriptions",
        reason: "Detailed text is unnecessary for this suggestion.",
      },
      {
        category: "attendee identities",
        reason: "Identity data is outside the granted synthetic scope.",
      },
    ],
    usedGrantIds: [mockGrantId],
    maxSensitivity: "public",
    retentionSummary: "Held in process memory for the synthetic demo only.",
    rawSensitiveContentIncluded: false,
    synthetic: true,
  },
  interventionSuggestion: {
    id: mockSuggestionId,
    createdAt: mockTimestamp,
    title: "Preview a short focus plan",
    whyNow: "The synthetic focus block begins in 15 minutes.",
    whyIntervene:
      "A small local preview could help prepare without changing external state.",
    contextSnapshotId: mockContextId,
    usedGrantIds: [mockGrantId],
    proposedActionSummary: "Show a synthetic focus-plan preview locally.",
    risk: "low",
    state: "review_required",
  },
  policyDecision: {
    id: mockPolicyDecisionId,
    evaluatedAt: mockTimestamp,
    outcome: mockPolicyOutcome,
    reason:
      "The demo requires visible confirmation even though the preview is local and synthetic.",
    matchedRule: "synthetic_demo_requires_review",
    usedGrantIds: [mockGrantId],
    requiresConfirmation: true,
    blockers: ["No confirmation has been recorded."],
  },
  dryRunAction: {
    id: "dry-run-focus-plan-preview",
    suggestionId: mockSuggestionId,
    status: "review_required",
    summary: "Would show a synthetic focus-plan preview in the local UI.",
    wouldExecute: false,
    performedEffects: [],
    executionPreventedReason:
      "This is a dry run and the mock policy decision requires confirmation.",
    policyDecisionId: mockPolicyDecisionId,
  },
  auditTimeline: {
    title: "Synthetic ambient flow timeline",
    explanationSummary:
      "Every step identifies its reason and remains a local, effect-free dry run.",
    latestAt: mockTimestamp,
    alwaysVisible: true,
    items: [
      {
        id: "audit-grant-used",
        occurredAt: mockTimestamp,
        category: "consent",
        title: "Synthetic grant used",
        summary: "Used fixture labels and times to assemble minimized context.",
        explanation: "The grant is visible, scoped, and revocable.",
        outcome: "allowed",
        risk: "low",
        relatedIds: [mockGrantId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-context-assembled",
        occurredAt: mockTimestamp,
        category: "context",
        title: "Minimized context assembled",
        summary: "Included two synthetic signals and omitted unnecessary detail.",
        explanation:
          "Only context needed to explain the suggestion was included.",
        outcome: "info",
        risk: "low",
        relatedIds: [mockContextId, mockGrantId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-suggestion-created",
        occurredAt: mockTimestamp,
        category: "event",
        title: "Intervention candidate created",
        summary: "Suggested a local synthetic focus-plan preview.",
        explanation:
          "The suggestion explains why intervention may be useful now.",
        outcome: "info",
        risk: "low",
        relatedIds: [mockSuggestionId, mockContextId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-policy-asked",
        occurredAt: mockTimestamp,
        category: "policy",
        title: "Policy requires review",
        summary: "No action may proceed without visible confirmation.",
        explanation:
          "The synthetic demo rule requires review and cannot authorize execution.",
        outcome: mockPolicyAuditOutcome,
        risk: "low",
        relatedIds: [mockPolicyDecisionId, mockSuggestionId],
        sensitiveDetailsRedacted: true,
      },
      {
        id: "audit-dry-run-only",
        occurredAt: mockTimestamp,
        category: "action",
        title: "Action held as dry run",
        summary: "Recorded what would be shown without performing effects.",
        explanation:
          "The dry run cannot execute and records the reason it was prevented.",
        outcome: "dry_run",
        risk: "low",
        relatedIds: ["dry-run-focus-plan-preview", mockPolicyDecisionId],
        sensitiveDetailsRedacted: true,
      },
    ],
  },
  consentStatuses: [
    {
      capabilityId: "synthetic-calendar-summary",
      label: "Synthetic calendar summary",
      state: "granted",
      scope: "Fixture labels and times only",
      dataDestinations: ["local-memory-only"],
      retentionSummary: "Discarded when the development process exits.",
      revocable: true,
      grantedAt: mockTimestamp,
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
      id: "prompt-dry-run-draft",
      requestedAt: mockTimestamp,
      capability: "Show a local synthetic preview",
      requestedScope: "Synthetic example content",
      title: "Review the dry-run preview?",
      explanation:
        "This demonstrates a confirmation UI. It does not execute, create a file, or send data.",
      risk: "low",
      consequences: [
        "Reviews synthetic content in memory",
        "Performs no external communication",
      ],
      dataDestinations: ["local-memory-only"],
      retentionSummary: "Discarded when the development process exits.",
      state: "pending",
      canDeny: true,
      canRevokeAfterGrant: true,
      approvalDoesNotExecute: true,
      approveOnceLabel: "Approve mock review once",
      denyLabel: "Deny",
    },
  ],
};
