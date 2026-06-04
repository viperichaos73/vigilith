export type CoreRiskLevel = "low" | "medium" | "high" | "critical";

/**
 * `unknown` is only a display fallback for incomplete development state.
 * Core policy and permission contracts should emit a closed CoreRiskLevel.
 */
export type UiRiskLevel = CoreRiskLevel | "unknown";

export type CoreSensitivityLevel =
  | "public"
  | "personal"
  | "sensitive"
  | "highly_sensitive";

export type ConsentState =
  | "not_requested"
  | "pending"
  | "granted"
  | "denied"
  | "revoked"
  | "expired";

export type PermissionPromptState =
  | "pending"
  | "approved_once"
  | "denied"
  | "expired";

export type AuditOutcome =
  | "info"
  | "allowed"
  | "asked"
  | "denied"
  | "dry_run";

export type AmbientMode =
  | "paused"
  | "idle"
  | "active"
  | "review_required"
  | "blocked";

export type PolicyOutcome = "blocked" | "requires_confirmation" | "allowed";

export type PolicyAuditOutcome = Extract<
  AuditOutcome,
  "allowed" | "asked" | "denied"
>;

export function policyOutcomeToAuditOutcome(
  outcome: PolicyOutcome,
): PolicyAuditOutcome {
  const mapping: Readonly<Record<PolicyOutcome, PolicyAuditOutcome>> = {
    allowed: "allowed",
    requires_confirmation: "asked",
    blocked: "denied",
  };

  return mapping[outcome];
}

export interface ConsentStatus {
  readonly capabilityId: string;
  readonly label: string;
  readonly state: ConsentState;
  readonly scope: string;
  readonly dataDestinations: readonly string[];
  readonly retentionSummary: string;
  readonly revocable: boolean;
  readonly grantedAt?: string;
  readonly expiresAt?: string;
}

export interface SafetyBoundaryModel {
  readonly label: string;
  readonly dataSource: "synthetic_fixtures_only";
  readonly realSensingAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly persistsSensitiveData: false;
  readonly transmitsSensitiveData: false;
  readonly explanation: string;
}

export interface PermissionGrantUsageModel {
  readonly grantId: string;
  readonly capabilityLabel: string;
  readonly scopeSummary: string;
  readonly state: ConsentState;
  readonly usedFor: string;
  readonly revocable: boolean;
}

export interface PermissionPanelModel {
  readonly title: string;
  readonly summary: string;
  readonly grants: readonly PermissionGrantUsageModel[];
  readonly alwaysVisible: true;
  readonly reviewIntent: "review_permissions_requested";
  readonly revokeIntent: "revoke_permission_requested";
}

export interface ContextOmissionModel {
  readonly category: string;
  readonly reason: string;
}

export interface ContextSnapshotModel {
  readonly id: string;
  readonly assembledAt: string;
  readonly summary: string;
  readonly includedContext: readonly string[];
  readonly omittedContext: readonly ContextOmissionModel[];
  readonly usedGrantIds: readonly string[];
  readonly maxSensitivity: CoreSensitivityLevel;
  readonly retentionSummary: string;
  readonly rawSensitiveContentIncluded: false;
  readonly synthetic: true;
}

export interface InterventionSuggestionModel {
  readonly id: string;
  readonly createdAt: string;
  readonly title: string;
  readonly whyNow: string;
  readonly whyIntervene: string;
  readonly contextSnapshotId: string;
  readonly usedGrantIds: readonly string[];
  readonly proposedActionSummary: string;
  readonly risk: UiRiskLevel;
  readonly state: "suggested" | "review_required" | "blocked";
}

export interface PolicyDecisionModel {
  readonly id: string;
  readonly evaluatedAt: string;
  readonly outcome: PolicyOutcome;
  readonly reason: string;
  readonly matchedRule: string;
  readonly usedGrantIds: readonly string[];
  readonly requiresConfirmation: boolean;
  readonly blockers: readonly string[];
}

export interface DryRunActionModel {
  readonly id: string;
  readonly suggestionId: string;
  readonly status: "dry_run" | "review_required" | "blocked";
  readonly summary: string;
  readonly wouldExecute: false;
  readonly performedEffects: readonly [];
  readonly executionPreventedReason: string;
  readonly policyDecisionId: string;
}

export interface AuditLogItem {
  readonly id: string;
  readonly occurredAt: string;
  readonly category:
    | "consent"
    | "context"
    | "event"
    | "policy"
    | "action"
    | "system";
  readonly title: string;
  readonly summary: string;
  readonly explanation: string;
  readonly outcome: AuditOutcome;
  readonly risk: UiRiskLevel;
  readonly relatedIds: readonly string[];
  readonly sensitiveDetailsRedacted: boolean;
}

export interface AuditTimelineModel {
  readonly title: string;
  readonly explanationSummary: string;
  readonly latestAt: string;
  readonly items: readonly AuditLogItem[];
  readonly alwaysVisible: true;
}

export interface PermissionPromptModel {
  readonly id: string;
  readonly requestedAt: string;
  readonly expiresAt?: string;
  readonly capability: string;
  readonly requestedScope: string;
  readonly title: string;
  readonly explanation: string;
  readonly risk: UiRiskLevel;
  readonly consequences: readonly string[];
  readonly dataDestinations: readonly string[];
  readonly retentionSummary: string;
  readonly state: PermissionPromptState;
  readonly canDeny: true;
  readonly canRevokeAfterGrant: true;
  readonly approvalDoesNotExecute: true;
  readonly approveOnceLabel: string;
  readonly denyLabel: string;
}

export interface AmbientStatusModel {
  readonly mode: AmbientMode;
  readonly summary: string;
  readonly statusReason: string;
  readonly activeSourceLabels: readonly string[];
  readonly pendingPermissionPrompts: number;
  readonly lastActivityAt?: string;
  readonly lastUpdatedAt: string;
  readonly synthetic: boolean;
  readonly pauseControlAlwaysVisible: true;
  readonly permissionControlAlwaysVisible: true;
  readonly auditControlAlwaysVisible: true;
}

export interface UiStateModel {
  readonly safetyBoundary: SafetyBoundaryModel;
  readonly ambientStatus: AmbientStatusModel;
  readonly permissionPanel: PermissionPanelModel;
  readonly contextSnapshot: ContextSnapshotModel;
  readonly interventionSuggestion: InterventionSuggestionModel;
  readonly policyDecision: PolicyDecisionModel;
  readonly dryRunAction: DryRunActionModel;
  readonly auditTimeline: AuditTimelineModel;
  readonly consentStatuses: readonly ConsentStatus[];
  readonly permissionPrompts: readonly PermissionPromptModel[];
}

export type UiIntent =
  | {
      readonly type: "pause_requested";
    }
  | {
      readonly type: "resume_requested";
    }
  | {
      readonly type: "review_permissions_requested";
    }
  | {
      readonly type: "revoke_permission_requested";
      readonly grantId: string;
    }
  | {
      readonly type: "review_audit_requested";
    }
  | {
      readonly type: "permission_response_submitted";
      readonly promptId: string;
      readonly response: "approve_once" | "deny";
    };

export interface UiIntentSink {
  submit(intent: UiIntent): void;
}
