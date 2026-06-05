import { policyOutcomeToUiState } from "./view-models.ts";
import type {
  PolicyOutcome,
  PolicyOutcomeUiState,
} from "./view-models.js";

export type DevUiPermissionLifecycleState =
  | "requested"
  | "granted"
  | "denied"
  | "revoked"
  | "expired";

export type DevUiLocalMode = "active" | "paused" | "blocked";

export type DevUiIntentType =
  | "approve"
  | "deny"
  | "revoke"
  | "pause"
  | "resume"
  | "select_scenario";

export type DevUiIntentTarget = "permission" | "confirmation";

export type DevUiConfirmationLocalDecision =
  | "none"
  | "approved_intent_recorded"
  | "denied_intent_recorded"
  | "revoked_intent_recorded";

export interface DevUiPermissionLifecycleModel {
  readonly id: string;
  readonly label: string;
  readonly state: DevUiPermissionLifecycleState;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly dataDestinations: readonly string[];
  readonly retentionSummary: string;
  readonly approvalDoesNotExecute: true;
  readonly grantedAt?: string;
  readonly deniedAt?: string;
  readonly revokedAt?: string;
  readonly expiresAt?: string;
}

export interface DevUiConfirmationReviewStateModel {
  readonly id: string;
  readonly actionId: string;
  readonly title: string;
  readonly summary: string;
  readonly state: PolicyOutcome;
  readonly uiState: PolicyOutcomeUiState;
  readonly confirmationRequired: boolean;
  readonly localDecision: DevUiConfirmationLocalDecision;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecute: false;
  readonly performedEffects: readonly [];
  readonly confirmationReceiptIssued: false;
  readonly receiptId: null;
  readonly blockedReason?: string;
  readonly lastIntentAt?: string;
}

export interface DevUiScenarioModel {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly permission: DevUiPermissionLifecycleModel;
  readonly confirmationReview: DevUiConfirmationReviewStateModel;
}

export type DevUiStateMachineAuditOutcome =
  | "local_state_updated"
  | "blocked";

export interface DevUiStateMachineAuditItem {
  readonly id: string;
  readonly occurredAt: string;
  readonly intentType: DevUiIntentType | "invalid_intent";
  readonly category: "permission" | "confirmation" | "system" | "scenario";
  readonly outcome: DevUiStateMachineAuditOutcome;
  readonly summary: string;
  readonly reason: string;
  readonly sensitiveDetailsRedacted: true;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecute: false;
}

export interface DevUiStateMachineState {
  readonly id: string;
  readonly selectedScenarioId: string;
  readonly localMode: DevUiLocalMode;
  readonly permission: DevUiPermissionLifecycleModel;
  readonly confirmationReview: DevUiConfirmationReviewStateModel;
  readonly scenarios: readonly DevUiScenarioModel[];
  readonly audit: readonly DevUiStateMachineAuditItem[];
  readonly approvalDoesNotExecute: true;
  readonly wouldExecute: false;
  readonly performedEffects: readonly [];
  readonly confirmationReceiptIssued: false;
  readonly receiptId: null;
}

export interface DevUiTargetedIntent {
  readonly type: Extract<DevUiIntentType, "approve" | "deny" | "revoke">;
  readonly target: DevUiIntentTarget;
  readonly reason?: string;
}

export interface DevUiPermissionIntent extends DevUiTargetedIntent {
  readonly target: "permission";
  readonly permissionId: string;
}

export interface DevUiConfirmationIntent extends DevUiTargetedIntent {
  readonly target: "confirmation";
  readonly reviewId: string;
}

export interface DevUiPauseIntent {
  readonly type: "pause";
  readonly reason?: string;
}

export interface DevUiResumeIntent {
  readonly type: "resume";
}

export interface DevUiSelectScenarioIntent {
  readonly type: "select_scenario";
  readonly scenarioId: string;
}

export type DevUiIntent =
  | DevUiPermissionIntent
  | DevUiConfirmationIntent
  | DevUiPauseIntent
  | DevUiResumeIntent
  | DevUiSelectScenarioIntent;

export interface CreateDevUiStateMachineStateInput {
  readonly id?: string;
  readonly now: string;
  readonly selectedScenarioId?: string;
  readonly scenarios?: readonly DevUiScenarioModel[];
}

export interface ApplyDevUiIntentOptions {
  readonly occurredAt: string;
}

const defaultTimestamp = "2026-06-04T00:00:00.000Z";

export const defaultDevUiScenarios = [
  createScenario({
    id: "permission-requested",
    label: "Permission requested",
    description: "A local synthetic permission request is awaiting review.",
    permissionState: "requested",
    confirmationState: "requires_confirmation",
  }),
  createScenario({
    id: "allowed",
    label: "Allowed",
    description: "Policy allows the local synthetic preview.",
    permissionState: "granted",
    confirmationState: "allowed",
  }),
  createScenario({
    id: "requires-confirmation",
    label: "Requires confirmation",
    description: "Policy requires explicit review before any future execution.",
    permissionState: "granted",
    confirmationState: "requires_confirmation",
  }),
  createScenario({
    id: "blocked",
    label: "Blocked",
    description: "Policy blocks the synthetic action and cannot be overridden.",
    permissionState: "granted",
    confirmationState: "blocked",
    blockedReason: "synthetic_policy_blocked",
  }),
  createScenario({
    id: "permission-denied",
    label: "Permission denied",
    description: "A local permission request has been denied.",
    permissionState: "denied",
    confirmationState: "blocked",
    blockedReason: "permission_denied",
  }),
  createScenario({
    id: "permission-revoked",
    label: "Permission revoked",
    description: "A previously granted local permission has been revoked.",
    permissionState: "revoked",
    confirmationState: "blocked",
    blockedReason: "permission_revoked",
  }),
  createScenario({
    id: "permission-expired",
    label: "Permission expired",
    description: "A previously granted local permission has expired.",
    permissionState: "expired",
    confirmationState: "blocked",
    blockedReason: "permission_expired",
  }),
] as const satisfies readonly DevUiScenarioModel[];

export function createDevUiStateMachineState(
  input: CreateDevUiStateMachineStateInput,
): DevUiStateMachineState {
  const scenarios = input.scenarios ?? defaultDevUiScenarios;
  const requestedScenarioId = input.selectedScenarioId ?? scenarios[0]?.id;
  const scenario = scenarios.find((item) => item.id === requestedScenarioId);

  if (scenario === undefined) {
    const fallback = createFailClosedScenario(
      requestedScenarioId ?? "missing-scenario",
      input.now,
      "initial_scenario_not_found",
    );

    return {
      id: input.id ?? "dev-ui-state-machine",
      selectedScenarioId: fallback.id,
      localMode: "blocked",
      permission: fallback.permission,
      confirmationReview: fallback.confirmationReview,
      scenarios,
      audit: [
        createAuditItem({
          state: undefined,
          occurredAt: input.now,
          intentType: "select_scenario",
          category: "scenario",
          outcome: "blocked",
          summary: "Initial scenario was not recognized; local UI failed closed.",
          reason: "initial_scenario_not_found",
        }),
      ],
      approvalDoesNotExecute: true,
      wouldExecute: false,
      performedEffects: [],
      confirmationReceiptIssued: false,
      receiptId: null,
    };
  }

  return {
    id: input.id ?? "dev-ui-state-machine",
    selectedScenarioId: scenario.id,
    localMode: localModeForConfirmationState(scenario.confirmationReview.state),
    permission: scenario.permission,
    confirmationReview: scenario.confirmationReview,
    scenarios,
    audit: [],
    approvalDoesNotExecute: true,
    wouldExecute: false,
    performedEffects: [],
    confirmationReceiptIssued: false,
    receiptId: null,
  };
}

export function applyDevUiIntent(
  state: DevUiStateMachineState,
  intent: unknown,
  options: ApplyDevUiIntentOptions,
): DevUiStateMachineState {
  if (!isDevUiIntent(intent)) {
    return failClosed(state, {
      occurredAt: options.occurredAt,
      intentType: "invalid_intent",
      category: "system",
      summary: "Unknown UI intent was rejected and the local UI failed closed.",
      reason: "invalid_intent",
    });
  }

  switch (intent.type) {
    case "approve":
      return applyApproveIntent(state, intent, options.occurredAt);
    case "deny":
      return applyDenyIntent(state, intent, options.occurredAt);
    case "revoke":
      return applyRevokeIntent(state, intent, options.occurredAt);
    case "pause":
      return withAudit(
        {
          ...state,
          localMode: "paused",
        },
        {
          occurredAt: options.occurredAt,
          intentType: "pause",
          category: "system",
          outcome: "local_state_updated",
          summary: "Pause intent recorded in local UI state only.",
          reason: intent.reason ?? "user_requested_pause",
        },
      );
    case "resume":
      if (state.confirmationReview.state === "blocked") {
        return failClosed(state, {
          occurredAt: options.occurredAt,
          intentType: "resume",
          category: "system",
          summary: "Resume intent could not override a blocked review.",
          reason: "blocked_review_cannot_resume",
        });
      }

      return withAudit(
        {
          ...state,
          localMode: "active",
        },
        {
          occurredAt: options.occurredAt,
          intentType: "resume",
          category: "system",
          outcome: "local_state_updated",
          summary: "Resume intent recorded in local UI state only.",
          reason: "user_requested_resume",
        },
      );
    case "select_scenario":
      return applySelectScenarioIntent(state, intent, options.occurredAt);
    default:
      return assertNever(intent);
  }
}

function applyApproveIntent(
  state: DevUiStateMachineState,
  intent: DevUiPermissionIntent | DevUiConfirmationIntent,
  occurredAt: string,
): DevUiStateMachineState {
  if (intent.target === "permission") {
    if (intent.permissionId !== state.permission.id) {
      return failClosed(state, {
        occurredAt,
        intentType: "approve",
        category: "permission",
        summary: "Permission approval targeted an unknown permission.",
        reason: "permission_id_mismatch",
      });
    }

    if (state.permission.state !== "requested") {
      return failClosed(state, {
        occurredAt,
        intentType: "approve",
        category: "permission",
        summary:
          "Permission approval was rejected because only requested permissions can be granted.",
        reason: `permission_not_requested:${state.permission.state}`,
      });
    }

    return withAudit(
      {
        ...state,
        permission: grantPermission(state.permission, occurredAt),
      },
      {
        occurredAt,
        intentType: "approve",
        category: "permission",
        outcome: "local_state_updated",
        summary: "Permission approval intent recorded as a local grant state.",
        reason: intent.reason ?? "permission_approved_locally",
      },
    );
  }

  if (intent.reviewId !== state.confirmationReview.id) {
    return failClosed(state, {
      occurredAt,
      intentType: "approve",
      category: "confirmation",
      summary: "Confirmation approval targeted an unknown review.",
      reason: "review_id_mismatch",
    });
  }

  if (state.confirmationReview.state === "blocked") {
    return failClosed(state, {
      occurredAt,
      intentType: "approve",
      category: "confirmation",
      summary: "Approval intent could not override a blocked review.",
      reason: state.confirmationReview.blockedReason ?? "review_blocked",
    });
  }

  return withAudit(
    {
      ...state,
      confirmationReview: recordConfirmationDecision(
        state.confirmationReview,
        "approved_intent_recorded",
        occurredAt,
      ),
    },
    {
      occurredAt,
      intentType: "approve",
      category: "confirmation",
      outcome: "local_state_updated",
      summary:
        "Confirmation approval intent recorded locally without issuing a receipt.",
      reason: intent.reason ?? "confirmation_approved_intent_only",
    },
  );
}

function applyDenyIntent(
  state: DevUiStateMachineState,
  intent: DevUiPermissionIntent | DevUiConfirmationIntent,
  occurredAt: string,
): DevUiStateMachineState {
  if (intent.target === "permission") {
    if (intent.permissionId !== state.permission.id) {
      return failClosed(state, {
        occurredAt,
        intentType: "deny",
        category: "permission",
        summary: "Permission denial targeted an unknown permission.",
        reason: "permission_id_mismatch",
      });
    }

    if (state.permission.state !== "requested") {
      return failClosed(state, {
        occurredAt,
        intentType: "deny",
        category: "permission",
        summary:
          "Permission denial was rejected because only requested permissions can be denied.",
        reason: `permission_not_requested:${state.permission.state}`,
      });
    }

    return withAudit(
      {
        ...state,
        localMode: "blocked",
        permission: denyPermission(state.permission, occurredAt),
        confirmationReview: blockConfirmationReview(
          state.confirmationReview,
          "permission_denied",
        ),
      },
      {
        occurredAt,
        intentType: "deny",
        category: "permission",
        outcome: "local_state_updated",
        summary: "Permission denial intent recorded in local UI state.",
        reason: intent.reason ?? "permission_denied_locally",
      },
    );
  }

  if (intent.reviewId !== state.confirmationReview.id) {
    return failClosed(state, {
      occurredAt,
      intentType: "deny",
      category: "confirmation",
      summary: "Confirmation denial targeted an unknown review.",
      reason: "review_id_mismatch",
    });
  }

  return withAudit(
    {
      ...state,
      localMode: "blocked",
      confirmationReview: blockConfirmationReview(
        recordConfirmationDecision(
          state.confirmationReview,
          "denied_intent_recorded",
          occurredAt,
        ),
        "confirmation_denied",
      ),
    },
    {
      occurredAt,
      intentType: "deny",
      category: "confirmation",
      outcome: "local_state_updated",
      summary: "Confirmation denial intent recorded in local UI state.",
      reason: intent.reason ?? "confirmation_denied_locally",
    },
  );
}

function applyRevokeIntent(
  state: DevUiStateMachineState,
  intent: DevUiPermissionIntent | DevUiConfirmationIntent,
  occurredAt: string,
): DevUiStateMachineState {
  if (intent.target === "permission") {
    if (intent.permissionId !== state.permission.id) {
      return failClosed(state, {
        occurredAt,
        intentType: "revoke",
        category: "permission",
        summary: "Permission revocation targeted an unknown permission.",
        reason: "permission_id_mismatch",
      });
    }

    if (state.permission.state !== "granted") {
      return failClosed(state, {
        occurredAt,
        intentType: "revoke",
        category: "permission",
        summary:
          "Permission revocation was rejected because only granted permissions can be revoked.",
        reason: `permission_not_granted:${state.permission.state}`,
      });
    }

    return withAudit(
      {
        ...state,
        localMode: "blocked",
        permission: revokePermission(state.permission, occurredAt),
        confirmationReview: blockConfirmationReview(
          state.confirmationReview,
          "permission_revoked",
        ),
      },
      {
        occurredAt,
        intentType: "revoke",
        category: "permission",
        outcome: "local_state_updated",
        summary: "Permission revocation intent recorded in local UI state.",
        reason: intent.reason ?? "permission_revoked_locally",
      },
    );
  }

  if (intent.reviewId !== state.confirmationReview.id) {
    return failClosed(state, {
      occurredAt,
      intentType: "revoke",
      category: "confirmation",
      summary: "Confirmation revocation targeted an unknown review.",
      reason: "review_id_mismatch",
    });
  }

  return withAudit(
    {
      ...state,
      localMode: "blocked",
      confirmationReview: blockConfirmationReview(
        recordConfirmationDecision(
          state.confirmationReview,
          "revoked_intent_recorded",
          occurredAt,
        ),
        "confirmation_revoked",
      ),
    },
    {
      occurredAt,
      intentType: "revoke",
      category: "confirmation",
      outcome: "local_state_updated",
      summary: "Confirmation revocation intent recorded in local UI state.",
      reason: intent.reason ?? "confirmation_revoked_locally",
    },
  );
}

function applySelectScenarioIntent(
  state: DevUiStateMachineState,
  intent: DevUiSelectScenarioIntent,
  occurredAt: string,
): DevUiStateMachineState {
  const scenario = state.scenarios.find((item) => item.id === intent.scenarioId);

  if (scenario === undefined) {
    return failClosed(state, {
      occurredAt,
      intentType: "select_scenario",
      category: "scenario",
      summary: "Scenario selection targeted an unknown scenario.",
      reason: "scenario_id_mismatch",
    });
  }

  return withAudit(
    {
      ...state,
      selectedScenarioId: scenario.id,
      localMode: localModeForConfirmationState(scenario.confirmationReview.state),
      permission: scenario.permission,
      confirmationReview: scenario.confirmationReview,
    },
    {
      occurredAt,
      intentType: "select_scenario",
      category: "scenario",
      outcome: "local_state_updated",
      summary: `Selected local development scenario: ${scenario.label}.`,
      reason: "scenario_selected",
    },
  );
}

function createScenario(input: {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly permissionState: DevUiPermissionLifecycleState;
  readonly confirmationState: PolicyOutcome;
  readonly blockedReason?: string;
}): DevUiScenarioModel {
  const permission = createPermission(input.permissionState);

  return {
    id: input.id,
    label: input.label,
    description: input.description,
    permission,
    confirmationReview: createConfirmationReview(
      input.blockedReason === undefined
        ? { state: input.confirmationState }
        : {
            state: input.confirmationState,
            blockedReason: input.blockedReason,
          },
    ),
  };
}

function createPermission(
  state: DevUiPermissionLifecycleState,
): DevUiPermissionLifecycleModel {
  const base = {
    id: "permission-local-synthetic-preview",
    label: "Local synthetic preview",
    state,
    scope: "synthetic_preview:show",
    purpose: "Develop and test consent-first UI state locally.",
    requestedAt: defaultTimestamp,
    dataDestinations: ["local-memory-only"],
    retentionSummary: "Held in process memory for the development session only.",
    approvalDoesNotExecute: true,
  } as const;

  if (state === "granted") {
    return { ...base, state, grantedAt: defaultTimestamp };
  }

  if (state === "denied") {
    return { ...base, state, deniedAt: defaultTimestamp };
  }

  if (state === "revoked") {
    return {
      ...base,
      state,
      grantedAt: defaultTimestamp,
      revokedAt: defaultTimestamp,
    };
  }

  if (state === "expired") {
    return {
      ...base,
      state,
      grantedAt: defaultTimestamp,
      expiresAt: defaultTimestamp,
    };
  }

  return base;
}

function createConfirmationReview(input: {
  readonly state: PolicyOutcome;
  readonly blockedReason?: string;
}): DevUiConfirmationReviewStateModel {
  const review = {
    id: "confirmation-review-local-synthetic-preview",
    actionId: "action-local-synthetic-preview",
    title: "Local synthetic preview",
    summary:
      "Review state for a local synthetic action; intents update UI state only.",
    state: input.state,
    uiState: policyOutcomeToUiState(input.state),
    confirmationRequired: input.state === "requires_confirmation",
    localDecision: "none",
    approvalDoesNotExecute: true,
    wouldExecute: false,
    performedEffects: [],
    confirmationReceiptIssued: false,
    receiptId: null,
  } as const satisfies DevUiConfirmationReviewStateModel;

  return input.blockedReason === undefined
    ? review
    : { ...review, blockedReason: input.blockedReason };
}

function createFailClosedScenario(
  requestedScenarioId: string,
  occurredAt: string,
  reason: string,
): DevUiScenarioModel {
  return {
    id: `blocked:${requestedScenarioId}`,
    label: "Blocked fail-closed state",
    description: "Unknown development state failed closed before any action.",
    permission: {
      ...createPermission("requested"),
      requestedAt: occurredAt,
    },
    confirmationReview: {
      ...createConfirmationReview({
        state: "blocked",
        blockedReason: reason,
      }),
      lastIntentAt: occurredAt,
    },
  };
}

function grantPermission(
  permission: DevUiPermissionLifecycleModel,
  grantedAt: string,
): DevUiPermissionLifecycleModel {
  return {
    id: permission.id,
    label: permission.label,
    state: "granted",
    scope: permission.scope,
    purpose: permission.purpose,
    requestedAt: permission.requestedAt,
    dataDestinations: permission.dataDestinations,
    retentionSummary: permission.retentionSummary,
    approvalDoesNotExecute: true,
    grantedAt,
    ...(permission.expiresAt === undefined ? {} : { expiresAt: permission.expiresAt }),
  };
}

function denyPermission(
  permission: DevUiPermissionLifecycleModel,
  deniedAt: string,
): DevUiPermissionLifecycleModel {
  return {
    id: permission.id,
    label: permission.label,
    state: "denied",
    scope: permission.scope,
    purpose: permission.purpose,
    requestedAt: permission.requestedAt,
    dataDestinations: permission.dataDestinations,
    retentionSummary: permission.retentionSummary,
    approvalDoesNotExecute: true,
    deniedAt,
    ...(permission.expiresAt === undefined ? {} : { expiresAt: permission.expiresAt }),
  };
}

function revokePermission(
  permission: DevUiPermissionLifecycleModel,
  revokedAt: string,
): DevUiPermissionLifecycleModel {
  return {
    id: permission.id,
    label: permission.label,
    state: "revoked",
    scope: permission.scope,
    purpose: permission.purpose,
    requestedAt: permission.requestedAt,
    dataDestinations: permission.dataDestinations,
    retentionSummary: permission.retentionSummary,
    approvalDoesNotExecute: true,
    grantedAt: permission.grantedAt ?? revokedAt,
    revokedAt,
    ...(permission.expiresAt === undefined ? {} : { expiresAt: permission.expiresAt }),
  };
}

function recordConfirmationDecision(
  review: DevUiConfirmationReviewStateModel,
  localDecision: DevUiConfirmationLocalDecision,
  lastIntentAt: string,
): DevUiConfirmationReviewStateModel {
  return {
    ...review,
    localDecision,
    lastIntentAt,
    approvalDoesNotExecute: true,
    wouldExecute: false,
    performedEffects: [],
    confirmationReceiptIssued: false,
    receiptId: null,
  };
}

function blockConfirmationReview(
  review: DevUiConfirmationReviewStateModel,
  blockedReason: string,
): DevUiConfirmationReviewStateModel {
  return {
    ...review,
    state: "blocked",
    uiState: policyOutcomeToUiState("blocked"),
    confirmationRequired: false,
    blockedReason,
    approvalDoesNotExecute: true,
    wouldExecute: false,
    performedEffects: [],
    confirmationReceiptIssued: false,
    receiptId: null,
  };
}

function failClosed(
  state: DevUiStateMachineState,
  auditInput: Omit<AuditInput, "outcome">,
): DevUiStateMachineState {
  return withAudit(
    {
      ...state,
      localMode: "blocked",
      confirmationReview: blockConfirmationReview(
        state.confirmationReview,
        auditInput.reason,
      ),
      approvalDoesNotExecute: true,
      wouldExecute: false,
      performedEffects: [],
      confirmationReceiptIssued: false,
      receiptId: null,
    },
    {
      ...auditInput,
      outcome: "blocked",
    },
  );
}

interface AuditInput {
  readonly occurredAt: string;
  readonly intentType: DevUiIntentType | "invalid_intent";
  readonly category: DevUiStateMachineAuditItem["category"];
  readonly outcome: DevUiStateMachineAuditOutcome;
  readonly summary: string;
  readonly reason: string;
}

function withAudit(
  state: DevUiStateMachineState,
  auditInput: AuditInput,
): DevUiStateMachineState {
  return {
    ...state,
    audit: [
      ...state.audit,
      createAuditItem({
        state,
        ...auditInput,
      }),
    ],
    approvalDoesNotExecute: true,
    wouldExecute: false,
    performedEffects: [],
    confirmationReceiptIssued: false,
    receiptId: null,
  };
}

function createAuditItem(input: AuditInput & {
  readonly state: DevUiStateMachineState | undefined;
}): DevUiStateMachineAuditItem {
  const nextIndex = input.state === undefined ? 1 : input.state.audit.length + 1;

  return {
    id: `dev-ui-audit-${String(nextIndex).padStart(3, "0")}`,
    occurredAt: input.occurredAt,
    intentType: input.intentType,
    category: input.category,
    outcome: input.outcome,
    summary: input.summary,
    reason: input.reason,
    sensitiveDetailsRedacted: true,
    approvalDoesNotExecute: true,
    wouldExecute: false,
  };
}

function localModeForConfirmationState(state: PolicyOutcome): DevUiLocalMode {
  return state === "blocked" ? "blocked" : "active";
}

function isDevUiIntent(intent: unknown): intent is DevUiIntent {
  if (!isRecord(intent) || typeof intent.type !== "string") {
    return false;
  }

  if (intent.type === "pause") {
    return optionalString(intent.reason);
  }

  if (intent.type === "resume") {
    return true;
  }

  if (intent.type === "select_scenario") {
    return typeof intent.scenarioId === "string";
  }

  if (
    intent.type !== "approve" &&
    intent.type !== "deny" &&
    intent.type !== "revoke"
  ) {
    return false;
  }

  if (intent.target === "permission") {
    return typeof intent.permissionId === "string" && optionalString(intent.reason);
  }

  if (intent.target === "confirmation") {
    return typeof intent.reviewId === "string" && optionalString(intent.reason);
  }

  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function optionalString(value: unknown): boolean {
  return value === undefined || typeof value === "string";
}

function assertNever(value: never): never {
  throw new Error(`Unhandled dev UI intent: ${JSON.stringify(value)}`);
}
