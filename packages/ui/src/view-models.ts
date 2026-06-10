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

export type PolicyOutcomeUiState =
  | "allowed_without_confirmation"
  | "requires_confirmation"
  | "blocked_by_policy";

export type PolicyAuditOutcome = Extract<
  AuditOutcome,
  "allowed" | "asked" | "denied"
>;

export type ModelInvocationPreviewStatus =
  | "disabled"
  | "unavailable"
  | "mock-only"
  | "awaiting_policy"
  | "blocked";

export type ModelInvocationPreviewAdapterStatus =
  | "unavailable"
  | "disabled";

export type ModelInvocationPreviewCredentialBoundary =
  "opaque-reference-only";

export interface ModelInvocationPreviewApiBoundaryModel {
  readonly adapterStatus: ModelInvocationPreviewAdapterStatus;
  readonly readinessStatus: ModelInvocationPreviewStatus;
  readonly credentialBoundary: ModelInvocationPreviewCredentialBoundary;
  readonly apiKeyRead: false;
  readonly processEnvRead: false;
  readonly networkAvailable: false;
  readonly networkCalled: false;
  readonly sdkAvailable: false;
  readonly sdkLoaded: false;
  readonly sdkInvoked: false;
  readonly modelInvocationAvailable: false;
  readonly policyRequiredBeforeInvoke: true;
  readonly realAdapterAvailable: false;
}

export type ModelInvocationPreviewPolicyOutcome =
  | PolicyOutcome
  | "not_evaluated";

export type ModelInvocationPreviewRedactionStatus =
  "redacted_metadata_only";

export type ModelInvocationPreviewRetention =
  | "do_not_store"
  | "session"
  | "expires_at";

export type ModelInvocationPreviewDataBoundary =
  | "local_ephemeral"
  | "local_persistent"
  | "external";

export interface ModelInvocationPreviewApprovalBoundaryModel {
  readonly approvalDoesNotInvokeModel: true;
  readonly approvalDoesNotExecuteAction: true;
  readonly modelInvocationRequiresSeparatePolicyEvaluation: true;
  readonly actionExecutionRequiresSeparatePolicyEvaluation: true;
}

export interface ModelInvocationPreviewAuditModel {
  readonly id: string;
  readonly providerId: string;
  readonly status: ModelInvocationPreviewStatus;
  readonly apiBoundary: ModelInvocationPreviewApiBoundaryModel;
  readonly approvalBoundary: ModelInvocationPreviewApprovalBoundaryModel;
  readonly policyOutcome: ModelInvocationPreviewPolicyOutcome;
  readonly policyDecisionId?: string;
  readonly redactionStatus: ModelInvocationPreviewRedactionStatus;
  readonly rawPromptIncluded: false;
  readonly fullContextIncluded: false;
  readonly rawSensitiveInputIncluded: false;
  readonly rawSensitiveOutputIncluded: false;
  readonly modelInvocationPerformed: false;
  readonly externalIo: false;
  readonly retention: ModelInvocationPreviewRetention;
  readonly dataBoundary: ModelInvocationPreviewDataBoundary;
  readonly auditCategory: "system" | "policy";
  readonly auditOutcome: AuditOutcome;
  readonly relatedIds: readonly string[];
  readonly sensitiveDetailsRedacted: true;
  readonly confirmationReceiptCreated: false;
  readonly actionExecuted: false;
  readonly adapterCalled: false;
  readonly executorCalled: false;
  readonly performedEffects: readonly [];
  readonly summary: string;
}

export function policyOutcomeToUiState(
  outcome: PolicyOutcome,
): PolicyOutcomeUiState {
  const mapping: Readonly<Record<PolicyOutcome, PolicyOutcomeUiState>> = {
    allowed: "allowed_without_confirmation",
    requires_confirmation: "requires_confirmation",
    blocked: "blocked_by_policy",
  };

  return mapping[outcome];
}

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

export type ConfirmationDataBoundary =
  | "local_ephemeral"
  | "local_persistent"
  | "external";

export type ConfirmationActionImpact =
  | "financial"
  | "external_communication"
  | "destructive"
  | "privacy_sensitive";

export type ConfirmationReviewIntentType =
  | "approve_confirmation_requested"
  | "deny_confirmation_requested"
  | "revoke_confirmation_requested"
  | "pause_requested";

export interface ConfirmationReviewActionModel {
  readonly actionId: string;
  readonly actionKind: string;
  readonly summary: string;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly risk: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: ConfirmationDataBoundary;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly dataDestinations: readonly string[];
  readonly retentionSummary: string;
  readonly usedGrantIds: readonly string[];
}

export interface ConfirmationReceiptPreviewModel {
  readonly id: string;
  readonly confirmationRequestId: string;
  readonly actionId: string;
  readonly actionKind: string;
  readonly policyDecisionId: string;
  readonly confirmationRequestedAt: string;
  readonly previewedAt: string;
  readonly wouldRecordConfirmedAt: string;
  readonly expiresAt: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: ConfirmationDataBoundary;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly revocable: true;
  readonly previewOnly: true;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecute: false;
  readonly performedEffects: readonly [];
  readonly executionRequiresSeparatePolicyEvaluation: true;
}

export interface ConfirmationReviewControlModel {
  readonly label: string;
  readonly intentType: ConfirmationReviewIntentType;
  readonly behavior: "emit_intent_only";
  readonly visible: true;
  readonly enabled: boolean;
  readonly wouldExecuteAction: false;
}

export interface ConfirmationReviewControlsModel {
  readonly approve: ConfirmationReviewControlModel & {
    readonly intentType: "approve_confirmation_requested";
  };
  readonly deny: ConfirmationReviewControlModel & {
    readonly intentType: "deny_confirmation_requested";
  };
  readonly revoke: ConfirmationReviewControlModel & {
    readonly intentType: "revoke_confirmation_requested";
  };
  readonly pause: ConfirmationReviewControlModel & {
    readonly intentType: "pause_requested";
  };
}

export interface ConfirmationReviewModel {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly policyDecisionId: string;
  readonly policyOutcome: PolicyOutcome;
  readonly policyOutcomeUiState: PolicyOutcomeUiState;
  readonly confirmationRequired: boolean;
  readonly requestedAt: string;
  readonly expiresAt?: string;
  readonly action: ConfirmationReviewActionModel;
  readonly denialPathVisible: true;
  readonly approvalDoesNotExecute: true;
  readonly revokeControlVisible: true;
  readonly pauseControlVisible: true;
  readonly controls: ConfirmationReviewControlsModel;
  readonly receiptPreview?: ConfirmationReceiptPreviewModel;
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
  readonly confirmationReviews: readonly ConfirmationReviewModel[];
  readonly dryRunAction: DryRunActionModel;
  readonly auditTimeline: AuditTimelineModel;
  readonly consentStatuses: readonly ConsentStatus[];
  readonly permissionPrompts: readonly PermissionPromptModel[];
  readonly intentLog?: UiIntentLogModel;
}

export type UiIntent =
  | {
      readonly type: "pause_requested";
      readonly wouldExecuteAction: false;
    }
  | {
      readonly type: "resume_requested";
    }
  | {
      readonly type: "select_scenario_requested";
      readonly scenarioId: string;
    }
  | {
      readonly type: "review_permissions_requested";
    }
  | {
      readonly type: "revoke_permission_requested";
      readonly grantId: string;
    }
  | {
      readonly type: "approve_confirmation_requested";
      readonly reviewId: string;
      readonly receiptPreviewId: string;
      readonly wouldExecuteAction: false;
    }
  | {
      readonly type: "deny_confirmation_requested";
      readonly reviewId: string;
      readonly wouldExecuteAction: false;
    }
  | {
      readonly type: "revoke_confirmation_requested";
      readonly reviewId: string;
      readonly receiptPreviewId?: string;
      readonly wouldExecuteAction: false;
    }
  | {
      readonly type: "review_audit_requested";
    }
  | {
      readonly type: "permission_response_submitted";
      readonly promptId: string;
      readonly response: "approve_once" | "deny";
    };

export type UiIntentLogIntentType =
  | "approve"
  | "deny"
  | "revoke"
  | "pause"
  | "resume"
  | "select_scenario"
  | "review_permissions"
  | "review_audit"
  | "permission_response";

export interface UiIntentLogEvent {
  readonly occurredAt: string;
  readonly intent: UiIntent;
  readonly id?: string;
}

export interface UiIntentLogItemBase {
  readonly id: string;
  readonly occurredAt: string;
  readonly intentType: UiIntentLogIntentType;
  readonly sourceIntentType: UiIntent["type"];
  readonly relatedIds: readonly [string, ...string[]];
  readonly summary: string;
  readonly sensitiveDetailsRedacted: true;
  readonly createsConfirmationReceipt: false;
  readonly wouldExecuteAction: false;
  readonly actionExecuted: false;
  readonly adapterCalled: false;
  readonly performedEffects: readonly [];
}

export type ApprovalUiIntentLogItem = UiIntentLogItemBase & {
  readonly intentType: "approve";
  readonly approvalDoesNotExecute: true;
};

export type UiIntentLogItem =
  | ApprovalUiIntentLogItem
  | (UiIntentLogItemBase & {
      readonly intentType: Exclude<
        UiIntentLogIntentType,
        "approve"
      >;
    });

export interface UiIntentLogModel {
  readonly title: string;
  readonly explanationSummary: string;
  readonly latestAt?: string;
  readonly items: readonly UiIntentLogItem[];
  readonly alwaysVisible: true;
  readonly sensitiveDetailsRedacted: true;
  readonly createsConfirmationReceipts: false;
  readonly actionsExecuted: false;
  readonly adaptersCalled: false;
  readonly revokeIntentsVisible: true;
  readonly pauseIntentsVisible: true;
}

export interface UiIntentSink {
  submit(intent: UiIntent): void;
}

export type AgentKernelInspectorSource = "local_synthetic_fixture";

export type AgentKernelDataBoundary =
  | "local_ephemeral"
  | "local_persistent"
  | "external";

export type AgentKernelPermissionRetention =
  | "do_not_store"
  | "session"
  | "expires_at";

export type AgentKernelInterventionMode =
  | "stay-quiet"
  | "suggest"
  | "propose-action";

export type AgentKernelCapabilityLookupStatus = "found" | "blocked";

export type AgentKernelTaskNodeDryRunStatus =
  | "dry_run"
  | "review_required"
  | "blocked";

export type AgentKernelTraceStorage = "in_memory_only";

export type AgentKernelTraceDryRunStatus =
  | "not_applicable"
  | "local_only"
  | "dry_run"
  | "requires_confirmation"
  | "blocked";

export type AgentKernelTraceStage =
  | "planner"
  | "task"
  | "action"
  | "ui_intent"
  | "policy"
  | "permission"
  | "runtime";

export interface AgentKernelInspectorBoundaryModel {
  readonly synthetic: true;
  readonly dryRunOnly: true;
  readonly realRunnerConnected: false;
  readonly realSensingAvailable: false;
  readonly modelInvocationAllowed: false;
  readonly adapterInvocationAllowed: false;
  readonly actionExecutionAllowed: false;
  readonly remoteTransmissionAllowed: false;
  readonly sensitivePersistenceAllowed: false;
  readonly approvalDoesNotExecute: true;
  readonly confirmationReceiptCreated: false;
  readonly explanation: string;
}

export interface AgentKernelInspectorInvocationSummaryModel {
  readonly routeCalls: number;
  readonly modelInvocationCount: 0;
  readonly adapterInvocationCount: 0;
  readonly externalRuntimeInvocationCount: 0;
  readonly executorInvocationCount: 0;
}

export interface AgentKernelPlanIntentModel {
  readonly id: string;
  readonly mode: AgentKernelInterventionMode;
  readonly purpose: string;
  readonly scope: string;
  readonly summary: string;
}

export interface AgentKernelRequiredCapabilityModel {
  readonly id: string;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: AgentKernelDataBoundary;
  readonly retention: AgentKernelPermissionRetention;
  readonly policyEvaluationRequired: true;
}

export interface AgentKernelPlanStepModel {
  readonly id: string;
  readonly sequence: number;
  readonly title: string;
  readonly purpose: string;
  readonly scope: string;
  readonly risk: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: AgentKernelDataBoundary;
  readonly retention: AgentKernelPermissionRetention;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly dangerousReasons: readonly string[];
  readonly requiredCapabilityIds: readonly string[];
  readonly policyEvaluationRequired: true;
}

export interface AgentKernelPlanRiskSummaryModel {
  readonly risk: CoreRiskLevel;
  readonly maxSensitivity: CoreSensitivityLevel;
  readonly dataBoundaries: readonly AgentKernelDataBoundary[];
  readonly retentions: readonly AgentKernelPermissionRetention[];
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly dangerousReasons: readonly string[];
  readonly stepCount: number;
  readonly policyEvaluationRequired: true;
}

export interface AgentKernelPlanPolicyRequirementModel {
  readonly id: string;
  readonly stepId: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: AgentKernelDataBoundary;
  readonly retention: AgentKernelPermissionRetention;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly dangerousReasons: readonly string[];
  readonly requiredOutcome: PolicyOutcome;
  readonly policyEvaluationRequired: true;
}

export interface AgentKernelPlanBoundaryModel {
  readonly planOnly: true;
  readonly modelInvocationAllowed: false;
  readonly adapterInvocationAllowed: false;
  readonly actionExecutionAllowed: false;
  readonly remoteTransmissionAllowed: false;
  readonly sensitivePersistenceAllowed: false;
}

export interface AgentKernelPlannerDraftModel {
  readonly id: string;
  readonly createdAt: string;
  readonly intent: AgentKernelPlanIntentModel;
  readonly explanation: string;
  readonly steps: readonly AgentKernelPlanStepModel[];
  readonly requiredCapabilities: readonly AgentKernelRequiredCapabilityModel[];
  readonly riskSummary: AgentKernelPlanRiskSummaryModel;
  readonly policyRequirements: readonly AgentKernelPlanPolicyRequirementModel[];
  readonly boundary: AgentKernelPlanBoundaryModel;
}

export interface AgentKernelCapabilityPolicyModel {
  readonly policyRequired: true;
  readonly bypassAllowed: false;
  readonly requiresConfirmation: boolean;
}

export interface AgentKernelCapabilityLookupModel {
  readonly id: string;
  readonly status: AgentKernelCapabilityLookupStatus;
  readonly reason: string;
  readonly capabilityId: string;
  readonly actionKind: string;
  readonly permissionScope: string;
  readonly purpose: string;
  readonly riskFloor: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: AgentKernelDataBoundary;
  readonly retention: AgentKernelPermissionRetention;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly policy: AgentKernelCapabilityPolicyModel;
  readonly providerNeutral: true;
  readonly executionMode: "dry_run_only";
  readonly realExecutionAvailable: false;
  readonly policyEvaluationRequired: true;
  readonly constraints: readonly string[];
  readonly diagnostics: readonly string[];
}

export interface AgentKernelTaskGraphEdgeModel {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: "depends_on";
}

export interface AgentKernelTaskGraphNodeModel {
  readonly id: string;
  readonly label: string;
  readonly capabilityId: string;
  readonly actionId: string;
  readonly actionKind: string;
  readonly actionType: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: CoreRiskLevel;
  readonly sensitivity: CoreSensitivityLevel;
  readonly dataBoundary: AgentKernelDataBoundary;
  readonly retention: AgentKernelPermissionRetention;
  readonly impacts: readonly ConfirmationActionImpact[];
  readonly permissionGrantIds: readonly string[];
  readonly policyRequirementId: string;
  readonly policyEvaluationRequired: true;
  readonly executed: false;
  readonly resultStatus: AgentKernelTaskNodeDryRunStatus;
  readonly resultReason: string;
  readonly recordedAt: string;
  readonly policyDecisionId: string;
  readonly policyOutcome: PolicyOutcome;
  readonly constraints: readonly string[];
  readonly performedEffects: 0;
}

export interface AgentKernelTaskGraphModel {
  readonly id: string;
  readonly createdAt: string;
  readonly plannerDecisionId: string;
  readonly executionMode: "dry_run";
  readonly policyEvaluationRequired: true;
  readonly executed: false;
  readonly performedEffects: 0;
  readonly nodes: readonly AgentKernelTaskGraphNodeModel[];
  readonly edges: readonly AgentKernelTaskGraphEdgeModel[];
}

export interface AgentKernelPolicyDryRunResultModel {
  readonly id: string;
  readonly actionId: string;
  readonly taskNodeId: string;
  readonly policyDecisionId: string;
  readonly evaluatedAt: string;
  readonly policyOutcome: PolicyOutcome;
  readonly policyOutcomeUiState: PolicyOutcomeUiState;
  readonly risk: CoreRiskLevel;
  readonly policyReason: string;
  readonly matchedRule: string;
  readonly requiresConfirmation: boolean;
  readonly dryRunStatus: AgentKernelTaskNodeDryRunStatus;
  readonly dryRunSummary: string;
  readonly executionMode: "dry_run";
  readonly policyEvaluationRequired: true;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecute: false;
  readonly actionExecuted: false;
  readonly adapterCalled: false;
  readonly executorCalled: false;
  readonly confirmationReceiptCreated: false;
  readonly performedEffects: readonly [];
  readonly constraints: readonly string[];
}

export interface AgentKernelRuntimeAuditTraceTimelineItemModel {
  readonly id: string;
  readonly occurredAt: string;
  readonly stage: AgentKernelTraceStage;
  readonly category: AuditLogItem["category"];
  readonly title: string;
  readonly summary: string;
  readonly outcome: AuditOutcome;
  readonly risk: CoreRiskLevel;
  readonly relatedIds: readonly string[];
  readonly sensitiveDetailsRedacted: true;
}

export interface AgentKernelRuntimeAuditTraceSummaryModel {
  readonly traceId: string;
  readonly createdAt: string;
  readonly purpose: string;
  readonly eventCount: number;
  readonly eventIds: readonly string[];
  readonly relatedIds: readonly string[];
  readonly policyOutcomes: readonly PolicyOutcome[];
  readonly permissionGrantIds: readonly string[];
  readonly revokedPermissionGrantIds: readonly string[];
  readonly dryRunStatuses: readonly AgentKernelTraceDryRunStatus[];
  readonly uiIntentTypes: readonly UiIntentLogIntentType[];
  readonly approvalIntentCount: number;
  readonly pauseIntentCount: number;
  readonly revokeIntentCount: number;
  readonly actionDryRunCount: number;
  readonly timeline: readonly AgentKernelRuntimeAuditTraceTimelineItemModel[];
  readonly storage: AgentKernelTraceStorage;
  readonly sensitiveDetailsRedacted: true;
  readonly rawSensitiveContentIncluded: false;
  readonly actionsExecuted: false;
  readonly externalTransmission: false;
  readonly performedEffects: readonly [];
  readonly latestAt: string;
}

export interface AgentKernelInspectorReviewControlModel {
  readonly label: string;
  readonly intentType: ConfirmationReviewIntentType | "review_audit_requested";
  readonly behavior: "emit_intent_only";
  readonly visible: true;
  readonly enabled: false;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecuteAction: false;
}

export interface AgentKernelInspectorReviewControlsModel {
  readonly approve: AgentKernelInspectorReviewControlModel & {
    readonly intentType: "approve_confirmation_requested";
  };
  readonly deny: AgentKernelInspectorReviewControlModel & {
    readonly intentType: "deny_confirmation_requested";
  };
  readonly reviewAudit: AgentKernelInspectorReviewControlModel & {
    readonly intentType: "review_audit_requested";
  };
  readonly pause: AgentKernelInspectorReviewControlModel & {
    readonly intentType: "pause_requested";
  };
}

export interface AgentKernelInspectorModel {
  readonly title: string;
  readonly summary: string;
  readonly generatedAt: string;
  readonly source: AgentKernelInspectorSource;
  readonly synthetic: true;
  readonly safetyBoundary: SafetyBoundaryModel;
  readonly boundary: AgentKernelInspectorBoundaryModel;
  readonly invocationSummary: AgentKernelInspectorInvocationSummaryModel;
  readonly plannerDraft: AgentKernelPlannerDraftModel;
  readonly capabilityLookups: readonly AgentKernelCapabilityLookupModel[];
  readonly taskGraph: AgentKernelTaskGraphModel;
  readonly policyDryRun: AgentKernelPolicyDryRunResultModel;
  readonly modelInvocationPreviews: readonly ModelInvocationPreviewAuditModel[];
  readonly runtimeAuditTrace: AgentKernelRuntimeAuditTraceSummaryModel;
  readonly reviewControls: AgentKernelInspectorReviewControlsModel;
}
