import {
  intentLogTypeForUiIntent,
  relatedIdsForUiIntent,
} from "./intent-log.ts";
import type {
  UiIntent,
  UiIntentLogIntentType,
} from "./view-models.js";

export type RuntimeIntentBoundaryDisposition =
  | "local_only"
  | "blocked"
  | "dry_run";

export type RuntimeIntentBoundaryReason =
  | "local_intent_recorded"
  | "requires_runtime_policy_evaluation"
  | "requires_runtime_permission_revocation"
  | "requires_runtime_pause"
  | "requires_runtime_resume"
  | "requires_runtime_permission_review"
  | "requires_runtime_audit_review"
  | "requires_runtime_permission_response"
  | "local_scenario_selected"
  | "malformed_intent"
  | "unknown_intent";

export interface RuntimeIntentBoundaryOptions {
  readonly occurredAt: string;
}

export interface RuntimeIntentBoundaryResult {
  readonly id: string;
  readonly occurredAt: string;
  readonly disposition: RuntimeIntentBoundaryDisposition;
  readonly reason: RuntimeIntentBoundaryReason;
  readonly reasons: readonly RuntimeIntentBoundaryReason[];
  readonly summary: string;
  readonly sourceIntentType: UiIntent["type"] | "unknown";
  readonly intentType: UiIntentLogIntentType | "unknown";
  readonly relatedIds: readonly string[];
  readonly requiresRuntimePolicyEvaluation: boolean;
  readonly localIntentRecorded: boolean;
  readonly futureRuntimeMustHandle: boolean;
  readonly confirmationReceiptCreated: false;
  readonly confirmationReceiptId: null;
  readonly modelInvocationPerformed: false;
  readonly providerInvoked: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly actionExecuted: false;
  readonly adapterCalled: false;
  readonly executorCalled: false;
  readonly wouldExecuteAction: false;
  readonly performedEffects: readonly [];
  readonly persistsSensitiveData: false;
  readonly transmitsSensitiveData: false;
  readonly sensitiveDetailsRedacted: true;
}

type KnownIntentResultInput = {
  readonly intent: UiIntent;
  readonly occurredAt: string;
  readonly disposition: RuntimeIntentBoundaryDisposition;
  readonly reason: RuntimeIntentBoundaryReason;
  readonly reasons?: readonly RuntimeIntentBoundaryReason[];
  readonly summary: string;
  readonly requiresRuntimePolicyEvaluation?: boolean;
  readonly futureRuntimeMustHandle?: boolean;
};

export function evaluateUiIntentRuntimeBoundary(
  intent: unknown,
  options: RuntimeIntentBoundaryOptions,
): RuntimeIntentBoundaryResult {
  if (!isRecord(intent) || typeof intent.type !== "string") {
    return createRejectedIntentResult(
      options.occurredAt,
      "malformed_intent",
      "Malformed UI intent failed closed before any runtime, adapter, or executor was called.",
    );
  }

  if (!isUiIntent(intent)) {
    const reason = isKnownUiIntentType(intent.type)
      ? "malformed_intent"
      : "unknown_intent";

    return createRejectedIntentResult(
      options.occurredAt,
      reason,
      reason === "malformed_intent"
        ? "Malformed UI intent failed closed before any runtime, adapter, or executor was called."
        : "Unknown UI intent failed closed before any runtime, adapter, or executor was called.",
    );
  }

  switch (intent.type) {
    case "approve_confirmation_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "dry_run",
        reason: "requires_runtime_policy_evaluation",
        reasons: [
          "requires_runtime_policy_evaluation",
          "local_intent_recorded",
        ],
        summary:
          "Approval intent recorded locally only; no confirmation receipt was created and future execution requires runtime policy evaluation.",
        requiresRuntimePolicyEvaluation: true,
        futureRuntimeMustHandle: true,
      });
    case "deny_confirmation_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "local_only",
        reason: "local_intent_recorded",
        reasons: ["local_intent_recorded"],
        summary:
          "Denial intent recorded locally only; no action, adapter, executor, or runtime state change occurred.",
      });
    case "revoke_confirmation_requested":
    case "revoke_permission_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "blocked",
        reason: "requires_runtime_permission_revocation",
        reasons: [
          "requires_runtime_permission_revocation",
          "local_intent_recorded",
        ],
        summary:
          "Revocation intent is blocked at the UI boundary until the owning permission system confirms revocation.",
        futureRuntimeMustHandle: true,
      });
    case "pause_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "blocked",
        reason: "requires_runtime_pause",
        reasons: ["requires_runtime_pause", "local_intent_recorded"],
        summary:
          "Pause intent is blocked at the UI boundary until the owning runtime confirms collection and action processing have stopped.",
        futureRuntimeMustHandle: true,
      });
    case "resume_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "blocked",
        reason: "requires_runtime_resume",
        reasons: ["requires_runtime_resume", "local_intent_recorded"],
        summary:
          "Resume intent is blocked at the UI boundary until the owning runtime confirms resume policy and state.",
        futureRuntimeMustHandle: true,
      });
    case "select_scenario_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "local_only",
        reason: "local_scenario_selected",
        reasons: ["local_scenario_selected", "local_intent_recorded"],
        summary:
          "Scenario selection recorded for local development UI only; it does not affect runtime state.",
      });
    case "review_permissions_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "local_only",
        reason: "requires_runtime_permission_review",
        reasons: [
          "requires_runtime_permission_review",
          "local_intent_recorded",
        ],
        summary:
          "Permission review intent recorded locally only; it grants, denies, or revokes no authority.",
        futureRuntimeMustHandle: true,
      });
    case "review_audit_requested":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition: "local_only",
        reason: "requires_runtime_audit_review",
        reasons: ["requires_runtime_audit_review", "local_intent_recorded"],
        summary:
          "Audit review intent recorded locally only; it reads no runtime audit store and performs no action.",
        futureRuntimeMustHandle: true,
      });
    case "permission_response_submitted":
      return createKnownIntentResult({
        intent,
        occurredAt: options.occurredAt,
        disposition:
          intent.response === "approve_once" ? "dry_run" : "local_only",
        reason:
          intent.response === "approve_once"
            ? "requires_runtime_policy_evaluation"
            : "requires_runtime_permission_response",
        reasons:
          intent.response === "approve_once"
            ? [
                "requires_runtime_policy_evaluation",
                "local_intent_recorded",
              ]
            : [
                "requires_runtime_permission_response",
                "local_intent_recorded",
              ],
        summary:
          intent.response === "approve_once"
            ? "Permission approval response recorded locally only; approval does not execute and future use requires runtime policy evaluation."
            : "Permission denial response recorded locally only; no runtime permission state changed.",
        requiresRuntimePolicyEvaluation: intent.response === "approve_once",
        futureRuntimeMustHandle: true,
      });
    default:
      return assertNever(intent);
  }
}

function createKnownIntentResult(
  input: KnownIntentResultInput,
): RuntimeIntentBoundaryResult {
  return {
    id: createBoundaryResultId(input.intent.type, input.occurredAt),
    occurredAt: input.occurredAt,
    disposition: input.disposition,
    reason: input.reason,
    reasons: input.reasons ?? [input.reason],
    summary: input.summary,
    sourceIntentType: input.intent.type,
    intentType: intentLogTypeForUiIntent(input.intent),
    relatedIds: relatedIdsForUiIntent(input.intent),
    requiresRuntimePolicyEvaluation:
      input.requiresRuntimePolicyEvaluation ?? false,
    localIntentRecorded: true,
    futureRuntimeMustHandle: input.futureRuntimeMustHandle ?? false,
    confirmationReceiptCreated: false,
    confirmationReceiptId: null,
    modelInvocationPerformed: false,
    providerInvoked: false,
    externalIo: false,
    networkCalled: false,
    actionExecuted: false,
    adapterCalled: false,
    executorCalled: false,
    wouldExecuteAction: false,
    performedEffects: [],
    persistsSensitiveData: false,
    transmitsSensitiveData: false,
    sensitiveDetailsRedacted: true,
  };
}

function createRejectedIntentResult(
  occurredAt: string,
  reason: Extract<
    RuntimeIntentBoundaryReason,
    "malformed_intent" | "unknown_intent"
  >,
  summary: string,
): RuntimeIntentBoundaryResult {
  return {
    id: createBoundaryResultId(reason, occurredAt),
    occurredAt,
    disposition: "blocked",
    reason,
    reasons: [reason],
    summary,
    sourceIntentType: "unknown",
    intentType: "unknown",
    relatedIds: ["ui-intent-boundary"],
    requiresRuntimePolicyEvaluation: false,
    localIntentRecorded: false,
    futureRuntimeMustHandle: false,
    confirmationReceiptCreated: false,
    confirmationReceiptId: null,
    modelInvocationPerformed: false,
    providerInvoked: false,
    externalIo: false,
    networkCalled: false,
    actionExecuted: false,
    adapterCalled: false,
    executorCalled: false,
    wouldExecuteAction: false,
    performedEffects: [],
    persistsSensitiveData: false,
    transmitsSensitiveData: false,
    sensitiveDetailsRedacted: true,
  };
}

function isUiIntent(intent: Record<string, unknown>): intent is UiIntent {
  if (intent.type === "pause_requested") {
    return intent.wouldExecuteAction === false;
  }

  if (intent.type === "resume_requested") {
    return true;
  }

  if (intent.type === "select_scenario_requested") {
    return typeof intent.scenarioId === "string";
  }

  if (intent.type === "review_permissions_requested") {
    return true;
  }

  if (intent.type === "revoke_permission_requested") {
    return typeof intent.grantId === "string";
  }

  if (intent.type === "approve_confirmation_requested") {
    return (
      typeof intent.reviewId === "string" &&
      typeof intent.receiptPreviewId === "string" &&
      intent.wouldExecuteAction === false
    );
  }

  if (intent.type === "deny_confirmation_requested") {
    return (
      typeof intent.reviewId === "string" &&
      intent.wouldExecuteAction === false
    );
  }

  if (intent.type === "revoke_confirmation_requested") {
    return (
      typeof intent.reviewId === "string" &&
      (intent.receiptPreviewId === undefined ||
        typeof intent.receiptPreviewId === "string") &&
      intent.wouldExecuteAction === false
    );
  }

  if (intent.type === "review_audit_requested") {
    return true;
  }

  if (intent.type === "permission_response_submitted") {
    return (
      typeof intent.promptId === "string" &&
      (intent.response === "approve_once" || intent.response === "deny")
    );
  }

  return false;
}

function isKnownUiIntentType(value: string): value is UiIntent["type"] {
  return (
    value === "pause_requested" ||
    value === "resume_requested" ||
    value === "select_scenario_requested" ||
    value === "review_permissions_requested" ||
    value === "revoke_permission_requested" ||
    value === "approve_confirmation_requested" ||
    value === "deny_confirmation_requested" ||
    value === "revoke_confirmation_requested" ||
    value === "review_audit_requested" ||
    value === "permission_response_submitted"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function createBoundaryResultId(intentType: string, occurredAt: string): string {
  return [
    "runtime-intent-boundary",
    sanitizeIdPart(occurredAt),
    sanitizeIdPart(intentType),
  ].join("-");
}

function sanitizeIdPart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function assertNever(value: never): never {
  throw new Error(`Unhandled UI intent boundary input: ${JSON.stringify(value)}`);
}
