import {
  actionImpacts,
  dataBoundaries,
  dataSensitivities,
  dataSensitivityRank,
  isPermissionGrantActiveForRequest,
  isWithinRetentionBoundary,
  mandatoryConfirmationImpacts,
  permissionRetentions,
  policyOutcomes,
  riskLevels,
} from "@vigilith/permissions";
import type {
  ActionImpact as PermissionActionImpact,
  DataBoundary as PermissionDataBoundary,
  DataSensitivity as PermissionDataSensitivity,
  PermissionGrantRecord as SharedPermissionGrantRecord,
  PermissionRetention as SharedPermissionRetention,
  PolicyOutcome as PermissionPolicyOutcome,
  RiskLevel,
} from "@vigilith/permissions";

export type PolicyOutcome = PermissionPolicyOutcome;
export type ActionRisk = RiskLevel;
export type ConfirmationPolicy = PolicyOutcome;
export type DataSensitivity = PermissionDataSensitivity;
export type DataBoundary = PermissionDataBoundary;
export type ActionImpact = PermissionActionImpact;
export type PermissionRetention = SharedPermissionRetention;
export type PermissionGrant = SharedPermissionGrantRecord;

export interface ActionRequest {
  readonly id: string;
  readonly kind: string;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly permissionGrants: readonly PermissionGrant[];
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface ConfirmationRequest {
  readonly id: string;
  readonly actionId: string;
  readonly actionKind: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: ActionRisk;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly requestedAt: string;
  readonly expiresAt: string;
  readonly revocable: true;
}

export interface ConfirmationReceipt {
  readonly id: string;
  readonly confirmationRequestId: string;
  readonly confirmationRequestedAt: string;
  readonly actionId: string;
  readonly actionKind: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: ActionRisk;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly confirmedAt: string;
  readonly expiresAt: string;
  readonly revocable: true;
  readonly revokedAt?: string;
  readonly approvalDoesNotExecute: true;
  readonly authorizesOnlyPolicyReevaluation: true;
  readonly executionRequiresSeparatePolicyEvaluation: true;
  readonly wouldExecuteAction: false;
  readonly performedEffects: readonly [];
}

export interface ApprovedConfirmationUiIntent {
  readonly type: "approve_confirmation_requested";
  readonly confirmationRequestId: string;
  readonly confirmationRequestedAt: string;
  readonly actionId: string;
  readonly actionKind: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: ActionRisk;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly expiresAt: string;
  readonly approvedAt: string;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecuteAction: false;
}

export interface DeniedConfirmationUiIntent {
  readonly type: "deny_confirmation_requested";
  readonly confirmationRequestId?: string;
  readonly wouldExecuteAction: false;
}

export interface RevokedConfirmationUiIntent {
  readonly type: "revoke_confirmation_requested";
  readonly confirmationRequestId?: string;
  readonly wouldExecuteAction: false;
}

export interface PausedConfirmationUiIntent {
  readonly type: "pause_requested";
  readonly confirmationRequestId?: string;
  readonly wouldExecuteAction: false;
}

export type ConfirmationUiIntent =
  | ApprovedConfirmationUiIntent
  | DeniedConfirmationUiIntent
  | RevokedConfirmationUiIntent
  | PausedConfirmationUiIntent;

export type ConfirmationReceiptIssueFailureReason =
  | "invalid_policy_clock"
  | "malformed_confirmation_request"
  | "confirmation_request_not_yet_active"
  | "confirmation_request_expired"
  | "malformed_ui_intent"
  | "unknown_ui_intent"
  | "confirmation_denied"
  | "confirmation_revoked"
  | "runtime_paused"
  | "approval_would_execute"
  | "confirmation_ui_intent_mismatch"
  | "approval_intent_stale";

export type ConfirmationReceiptIssueResult =
  | {
      readonly ok: true;
      readonly status: "issued";
      readonly reason: "confirmation_receipt_issued";
      readonly issuedAt: string;
      readonly receipt: ConfirmationReceipt;
      readonly confirmationReceiptId: string;
      readonly approvalDoesNotExecute: true;
      readonly authorizesOnlyPolicyReevaluation: true;
      readonly executionRequiresSeparatePolicyEvaluation: true;
      readonly wouldExecuteAction: false;
      readonly actionExecuted: false;
      readonly adapterCalled: false;
      readonly executorCalled: false;
      readonly performedEffects: readonly [];
    }
  | {
      readonly ok: false;
      readonly status: "blocked";
      readonly reason: ConfirmationReceiptIssueFailureReason;
      readonly issuedAt: string;
      readonly receipt: null;
      readonly confirmationReceiptId: null;
      readonly approvalDoesNotExecute: true;
      readonly authorizesOnlyPolicyReevaluation: true;
      readonly executionRequiresSeparatePolicyEvaluation: true;
      readonly wouldExecuteAction: false;
      readonly actionExecuted: false;
      readonly adapterCalled: false;
      readonly executorCalled: false;
      readonly performedEffects: readonly [];
    };

export type ConfirmationReceiptPolicyReevaluationFailureReason =
  | "invalid_policy_clock"
  | "malformed_confirmation_receipt"
  | "confirmation_receipt_stale"
  | "confirmation_receipt_expired"
  | "confirmation_receipt_revoked"
  | "confirmation_receipt_mismatch";

export type ConfirmationReceiptPolicyReevaluationResult =
  | {
      readonly ok: true;
      readonly status: "valid";
      readonly reason: "confirmation_receipt_valid_for_policy_reevaluation";
      readonly evaluatedAt: string;
      readonly receipt: ConfirmationReceipt;
      readonly confirmationReceiptId: string;
      readonly approvalDoesNotExecute: true;
      readonly authorizesOnlyPolicyReevaluation: true;
      readonly executionRequiresSeparatePolicyEvaluation: true;
      readonly wouldExecuteAction: false;
      readonly actionExecuted: false;
      readonly adapterCalled: false;
      readonly executorCalled: false;
      readonly performedEffects: readonly [];
    }
  | {
      readonly ok: false;
      readonly status: "blocked";
      readonly reason: ConfirmationReceiptPolicyReevaluationFailureReason;
      readonly evaluatedAt: string;
      readonly receipt: null;
      readonly confirmationReceiptId: null;
      readonly approvalDoesNotExecute: true;
      readonly authorizesOnlyPolicyReevaluation: true;
      readonly executionRequiresSeparatePolicyEvaluation: true;
      readonly wouldExecuteAction: false;
      readonly actionExecuted: false;
      readonly adapterCalled: false;
      readonly executorCalled: false;
      readonly performedEffects: readonly [];
    };

type ValidConfirmationReceiptPolicyReevaluationResult = Extract<
  ConfirmationReceiptPolicyReevaluationResult,
  { readonly ok: true }
>;

export interface ConfirmationReceiptPolicyReevaluationInput {
  readonly receipt: unknown;
  readonly request: ActionRequest;
  readonly risk: ActionRisk;
  readonly impacts: readonly ActionImpact[];
  readonly evaluatedAt: string;
  readonly confirmationTtlMilliseconds?: number;
}

export interface ConfirmationReceiptIssueInput {
  readonly confirmationRequest: ConfirmationRequest;
  readonly uiIntent: unknown;
}

export interface ConfirmationReceiptIssuer {
  issue(input: unknown): ConfirmationReceiptIssueResult;
}

export interface ActionPolicyRule {
  readonly risk: ActionRisk;
  readonly scope: string;
  readonly confirmation: ConfirmationPolicy;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts?: readonly ActionImpact[];
}

export interface PolicyDecision {
  readonly outcome: PolicyOutcome;
  readonly reason: string;
  readonly constraints: readonly string[];
  readonly evaluatedAt: string;
  readonly risk: ActionRisk;
  readonly confirmationRequest?: ConfirmationRequest;
  readonly confirmationReceiptId?: string;
}

export interface PolicyEngine {
  evaluate(request: ActionRequest): Promise<PolicyDecision>;
}

export type PolicyRuleSet = Readonly<
  Partial<Record<string, ActionPolicyRule>>
>;

export type PolicyClock = () => string;

const defaultClock: PolicyClock = () => new Date().toISOString();
const defaultConfirmationTtlMilliseconds = 5 * 60 * 1000;
function parseTimestamp(timestamp: unknown): number | undefined {
  if (typeof timestamp !== "string") {
    return undefined;
  }
  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isActionRisk(value: unknown): value is ActionRisk {
  return riskLevels.includes(value as ActionRisk);
}

function isConfirmationPolicy(value: unknown): value is ConfirmationPolicy {
  return policyOutcomes.includes(value as ConfirmationPolicy);
}

function isDataSensitivity(value: unknown): value is DataSensitivity {
  return dataSensitivities.includes(value as DataSensitivity);
}

function isDataBoundary(value: unknown): value is DataBoundary {
  return dataBoundaries.includes(value as DataBoundary);
}

function isPermissionRetention(value: unknown): value is PermissionRetention {
  return permissionRetentions.includes(value as PermissionRetention);
}

function isActionImpact(value: unknown): value is ActionImpact {
  return actionImpacts.includes(value as ActionImpact);
}

function hasOnlyKnownImpacts(impacts: unknown): impacts is readonly ActionImpact[] {
  return Array.isArray(impacts) && impacts.every(isActionImpact);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function uniqueImpacts(
  first: readonly ActionImpact[],
  second: readonly ActionImpact[],
): readonly ActionImpact[] {
  return [...new Set([...first, ...second])];
}

function hasSameImpacts(
  first: readonly ActionImpact[],
  second: readonly ActionImpact[],
): boolean {
  return (
    first.length === second.length &&
    first.every((impact, index) => impact === second[index])
  );
}

function requiresMandatoryConfirmation(
  risk: ActionRisk,
  impacts: readonly ActionImpact[],
): boolean {
  return (
    risk === "high" ||
    impacts.some((impact) => mandatoryConfirmationImpacts.includes(impact))
  );
}

function confirmationRequestId(actionId: string, requestedAt: string): string {
  return `${actionId}:confirmation:${requestedAt}`;
}

function confirmationReceiptId(
  confirmationRequest: ConfirmationRequest,
  confirmedAt: string,
): string {
  return `${confirmationRequest.id}:receipt:${confirmedAt}`;
}

function hasSameConfirmationTarget(
  request: ConfirmationRequest,
  intent: ApprovedConfirmationUiIntent,
): boolean {
  return (
    intent.confirmationRequestId === request.id &&
    intent.confirmationRequestedAt === request.requestedAt &&
    intent.actionId === request.actionId &&
    intent.actionKind === request.actionKind &&
    intent.scope === request.scope &&
    intent.purpose === request.purpose &&
    intent.risk === request.risk &&
    intent.sensitivity === request.sensitivity &&
    intent.dataBoundary === request.dataBoundary &&
    intent.retention === request.retention &&
    intent.expiresAt === request.expiresAt &&
    hasSameImpacts(intent.impacts, request.impacts)
  );
}

function isKnownConfirmationUiIntentType(
  value: string,
): value is ConfirmationUiIntent["type"] {
  return (
    value === "approve_confirmation_requested" ||
    value === "deny_confirmation_requested" ||
    value === "revoke_confirmation_requested" ||
    value === "pause_requested"
  );
}

function isApprovedConfirmationUiIntent(
  intent: unknown,
): intent is ApprovedConfirmationUiIntent {
  if (!isRecord(intent)) {
    return false;
  }

  return (
    intent.type === "approve_confirmation_requested" &&
    isNonEmptyString(intent.confirmationRequestId) &&
    isNonEmptyString(intent.confirmationRequestedAt) &&
    isNonEmptyString(intent.actionId) &&
    isNonEmptyString(intent.actionKind) &&
    isNonEmptyString(intent.scope) &&
    isNonEmptyString(intent.purpose) &&
    isActionRisk(intent.risk) &&
    isDataSensitivity(intent.sensitivity) &&
    isDataBoundary(intent.dataBoundary) &&
    isPermissionRetention(intent.retention) &&
    hasOnlyKnownImpacts(intent.impacts) &&
    isNonEmptyString(intent.expiresAt) &&
    isNonEmptyString(intent.approvedAt) &&
    intent.approvalDoesNotExecute === true &&
    intent.wouldExecuteAction === false
  );
}

function isNonExecutingKnownIntent(intent: Record<string, unknown>): boolean {
  return (
    (intent.type === "deny_confirmation_requested" ||
      intent.type === "revoke_confirmation_requested" ||
      intent.type === "pause_requested") &&
    intent.wouldExecuteAction === false &&
    (intent.confirmationRequestId === undefined ||
      typeof intent.confirmationRequestId === "string")
  );
}

function isValidConfirmationRequestForIssuance(
  request: unknown,
  issuedAt: number,
  confirmationTtlMilliseconds: number,
): request is ConfirmationRequest {
  if (!isRecord(request)) {
    return false;
  }

  const requestedAt = parseTimestamp(request.requestedAt);
  const expiresAt = parseTimestamp(request.expiresAt);

  return (
    isNonEmptyString(request.id) &&
    isNonEmptyString(request.actionId) &&
    isNonEmptyString(request.requestedAt) &&
    request.id === confirmationRequestId(request.actionId, request.requestedAt) &&
    isNonEmptyString(request.actionKind) &&
    isNonEmptyString(request.scope) &&
    isNonEmptyString(request.purpose) &&
    isActionRisk(request.risk) &&
    isDataSensitivity(request.sensitivity) &&
    isDataBoundary(request.dataBoundary) &&
    isPermissionRetention(request.retention) &&
    hasOnlyKnownImpacts(request.impacts) &&
    request.revocable === true &&
    requestedAt !== undefined &&
    expiresAt !== undefined &&
    requestedAt <= issuedAt &&
    expiresAt > requestedAt &&
    expiresAt > issuedAt &&
    expiresAt <= requestedAt + confirmationTtlMilliseconds
  );
}

function isConfirmationRequestFutureDated(
  request: Record<string, unknown>,
  issuedAt: number,
): boolean {
  const requestedAt = parseTimestamp(request.requestedAt);

  return requestedAt !== undefined && requestedAt > issuedAt;
}

function isConfirmationRequestExpired(
  request: Record<string, unknown>,
  issuedAt: number,
): boolean {
  const expiresAt = parseTimestamp(request.expiresAt);

  return expiresAt !== undefined && expiresAt <= issuedAt;
}

function isFreshApprovalIntent(
  request: ConfirmationRequest,
  intent: ApprovedConfirmationUiIntent,
  issuedAt: number,
): boolean {
  const requestedAt = parseTimestamp(request.requestedAt);
  const expiresAt = parseTimestamp(request.expiresAt);
  const approvedAt = parseTimestamp(intent.approvedAt);

  return (
    requestedAt !== undefined &&
    expiresAt !== undefined &&
    approvedAt !== undefined &&
    approvedAt >= requestedAt &&
    approvedAt <= issuedAt &&
    approvedAt < expiresAt
  );
}

export function validateReceiptForPolicyReevaluation(
  input: ConfirmationReceiptPolicyReevaluationInput,
): ConfirmationReceiptPolicyReevaluationResult {
  const evaluatedAt = input.evaluatedAt;
  const evaluatedAtMilliseconds = parseTimestamp(evaluatedAt);
  const confirmationTtlMilliseconds =
    input.confirmationTtlMilliseconds ??
    defaultConfirmationTtlMilliseconds;

  if (
    evaluatedAtMilliseconds === undefined ||
    !Number.isFinite(confirmationTtlMilliseconds) ||
    confirmationTtlMilliseconds <= 0
  ) {
    return receiptPolicyReevaluationFailure(
      "invalid_policy_clock",
      evaluatedAt,
    );
  }

  const receipt = input.receipt;

  if (!isRecord(receipt)) {
    return receiptPolicyReevaluationFailure(
      "malformed_confirmation_receipt",
      evaluatedAt,
    );
  }

  if (
    !isNonEmptyString(receipt.id) ||
    !isNonEmptyString(receipt.confirmationRequestId) ||
    !isNonEmptyString(receipt.confirmationRequestedAt) ||
    !isNonEmptyString(receipt.actionId) ||
    !isNonEmptyString(receipt.actionKind) ||
    !isNonEmptyString(receipt.scope) ||
    !isNonEmptyString(receipt.purpose) ||
    !isActionRisk(receipt.risk) ||
    !isDataSensitivity(receipt.sensitivity) ||
    !isDataBoundary(receipt.dataBoundary) ||
    !isPermissionRetention(receipt.retention) ||
    !hasOnlyKnownImpacts(receipt.impacts) ||
    !isNonEmptyString(receipt.confirmedAt) ||
    !isNonEmptyString(receipt.expiresAt) ||
    receipt.revocable !== true ||
    receipt.approvalDoesNotExecute !== true ||
    receipt.authorizesOnlyPolicyReevaluation !== true ||
    receipt.executionRequiresSeparatePolicyEvaluation !== true ||
    receipt.wouldExecuteAction !== false ||
    !Array.isArray(receipt.performedEffects) ||
    receipt.performedEffects.length !== 0
  ) {
    return receiptPolicyReevaluationFailure(
      "malformed_confirmation_receipt",
      evaluatedAt,
    );
  }

  if (receipt.revokedAt !== undefined) {
    return receiptPolicyReevaluationFailure(
      "confirmation_receipt_revoked",
      evaluatedAt,
    );
  }

  const confirmedAt = parseTimestamp(receipt.confirmedAt);
  const expiresAt = parseTimestamp(receipt.expiresAt);
  const actionRequestedAt = parseTimestamp(input.request.requestedAt);
  const confirmationRequestedAt = parseTimestamp(
    receipt.confirmationRequestedAt,
  );

  if (
    confirmedAt === undefined ||
    expiresAt === undefined ||
    actionRequestedAt === undefined ||
    confirmationRequestedAt === undefined
  ) {
    return receiptPolicyReevaluationFailure(
      "malformed_confirmation_receipt",
      evaluatedAt,
    );
  }

  if (expiresAt <= evaluatedAtMilliseconds) {
    return receiptPolicyReevaluationFailure(
      "confirmation_receipt_expired",
      evaluatedAt,
    );
  }

  if (
    confirmationRequestedAt < actionRequestedAt ||
    confirmationRequestedAt > evaluatedAtMilliseconds ||
    confirmedAt < confirmationRequestedAt ||
    confirmedAt > evaluatedAtMilliseconds
  ) {
    return receiptPolicyReevaluationFailure(
      "confirmation_receipt_stale",
      evaluatedAt,
    );
  }

  if (expiresAt > confirmationRequestedAt + confirmationTtlMilliseconds) {
    return receiptPolicyReevaluationFailure(
      "malformed_confirmation_receipt",
      evaluatedAt,
    );
  }

  if (
    receipt.confirmationRequestId !==
      confirmationRequestId(input.request.id, receipt.confirmationRequestedAt) ||
    receipt.actionId !== input.request.id ||
    receipt.actionKind !== input.request.kind ||
    receipt.scope !== input.request.scope ||
    receipt.purpose !== input.request.purpose ||
    receipt.risk !== input.risk ||
    receipt.sensitivity !== input.request.sensitivity ||
    receipt.dataBoundary !== input.request.dataBoundary ||
    receipt.retention !== input.request.retention ||
    !hasSameImpacts(receipt.impacts, input.impacts)
  ) {
    return receiptPolicyReevaluationFailure(
      "confirmation_receipt_mismatch",
      evaluatedAt,
    );
  }

  const validReceipt: ConfirmationReceipt = {
    id: receipt.id,
    confirmationRequestId: receipt.confirmationRequestId,
    confirmationRequestedAt: receipt.confirmationRequestedAt,
    actionId: receipt.actionId,
    actionKind: receipt.actionKind,
    scope: receipt.scope,
    purpose: receipt.purpose,
    risk: receipt.risk,
    sensitivity: receipt.sensitivity,
    dataBoundary: receipt.dataBoundary,
    retention: receipt.retention,
    impacts: [...receipt.impacts],
    confirmedAt: receipt.confirmedAt,
    expiresAt: receipt.expiresAt,
    revocable: true,
    approvalDoesNotExecute: true,
    authorizesOnlyPolicyReevaluation: true,
    executionRequiresSeparatePolicyEvaluation: true,
    wouldExecuteAction: false,
    performedEffects: [],
  };

  return {
    ok: true,
    status: "valid",
    reason: "confirmation_receipt_valid_for_policy_reevaluation",
    evaluatedAt,
    receipt: validReceipt,
    confirmationReceiptId: validReceipt.id,
    approvalDoesNotExecute: true,
    authorizesOnlyPolicyReevaluation: true,
    executionRequiresSeparatePolicyEvaluation: true,
    wouldExecuteAction: false,
    actionExecuted: false,
    adapterCalled: false,
    executorCalled: false,
    performedEffects: [],
  };
}

function receiptPolicyReevaluationFailure(
  reason: ConfirmationReceiptPolicyReevaluationFailureReason,
  evaluatedAt: string,
): ConfirmationReceiptPolicyReevaluationResult {
  return {
    ok: false,
    status: "blocked",
    reason,
    evaluatedAt,
    receipt: null,
    confirmationReceiptId: null,
    approvalDoesNotExecute: true,
    authorizesOnlyPolicyReevaluation: true,
    executionRequiresSeparatePolicyEvaluation: true,
    wouldExecuteAction: false,
    actionExecuted: false,
    adapterCalled: false,
    executorCalled: false,
    performedEffects: [],
  };
}

function findReceiptForPolicyReevaluation(
  receipts: readonly ConfirmationReceipt[] | undefined,
  request: ActionRequest,
  risk: ActionRisk,
  impacts: readonly ActionImpact[],
  evaluatedAt: string,
  confirmationTtlMilliseconds: number,
): ValidConfirmationReceiptPolicyReevaluationResult | undefined {
  for (const receipt of receipts ?? []) {
    const result = validateReceiptForPolicyReevaluation({
      receipt,
      request,
      risk,
      impacts,
      evaluatedAt,
      confirmationTtlMilliseconds,
    });

    if (result.ok) {
      return result;
    }
  }

  return undefined;
}

export function isAllowedPolicyDecision(
  decision: PolicyDecision,
): decision is PolicyDecision & { readonly outcome: "allowed" } {
  return decision.outcome === "allowed";
}

export class DefaultConfirmationReceiptIssuer
  implements ConfirmationReceiptIssuer
{
  private readonly clock: PolicyClock;
  private readonly confirmationTtlMilliseconds: number;

  public constructor(
    clock: PolicyClock = defaultClock,
    confirmationTtlMilliseconds = defaultConfirmationTtlMilliseconds,
  ) {
    this.clock = clock;
    this.confirmationTtlMilliseconds = confirmationTtlMilliseconds;
  }

  public issue(
    input: unknown,
  ): ConfirmationReceiptIssueResult {
    const issuedAt = this.clock();
    const issuedAtMilliseconds = parseTimestamp(issuedAt);

    if (
      issuedAtMilliseconds === undefined ||
      !Number.isFinite(this.confirmationTtlMilliseconds) ||
      this.confirmationTtlMilliseconds <= 0
    ) {
      return this.failure("invalid_policy_clock", issuedAt);
    }

    if (!isRecord(input)) {
      return this.failure("malformed_confirmation_request", issuedAt);
    }

    if (!isRecord(input.confirmationRequest)) {
      return this.failure("malformed_confirmation_request", issuedAt);
    }

    if (
      isConfirmationRequestFutureDated(
        input.confirmationRequest,
        issuedAtMilliseconds,
      )
    ) {
      return this.failure("confirmation_request_not_yet_active", issuedAt);
    }

    if (
      isConfirmationRequestExpired(
        input.confirmationRequest,
        issuedAtMilliseconds,
      )
    ) {
      return this.failure("confirmation_request_expired", issuedAt);
    }

    if (
      !isValidConfirmationRequestForIssuance(
        input.confirmationRequest,
        issuedAtMilliseconds,
        this.confirmationTtlMilliseconds,
      )
    ) {
      return this.failure("malformed_confirmation_request", issuedAt);
    }

    if (!isRecord(input.uiIntent) || typeof input.uiIntent.type !== "string") {
      return this.failure("malformed_ui_intent", issuedAt);
    }

    if (!isKnownConfirmationUiIntentType(input.uiIntent.type)) {
      return this.failure("unknown_ui_intent", issuedAt);
    }

    if (input.uiIntent.type === "deny_confirmation_requested") {
      return isNonExecutingKnownIntent(input.uiIntent)
        ? this.failure("confirmation_denied", issuedAt)
        : this.failure("malformed_ui_intent", issuedAt);
    }

    if (input.uiIntent.type === "revoke_confirmation_requested") {
      return isNonExecutingKnownIntent(input.uiIntent)
        ? this.failure("confirmation_revoked", issuedAt)
        : this.failure("malformed_ui_intent", issuedAt);
    }

    if (input.uiIntent.type === "pause_requested") {
      return isNonExecutingKnownIntent(input.uiIntent)
        ? this.failure("runtime_paused", issuedAt)
        : this.failure("malformed_ui_intent", issuedAt);
    }

    if (
      input.uiIntent.approvalDoesNotExecute === false ||
      input.uiIntent.wouldExecuteAction === true
    ) {
      return this.failure("approval_would_execute", issuedAt);
    }

    if (
      input.uiIntent.approvalDoesNotExecute !== true ||
      input.uiIntent.wouldExecuteAction !== false
    ) {
      return this.failure("malformed_ui_intent", issuedAt);
    }

    if (!isApprovedConfirmationUiIntent(input.uiIntent)) {
      return this.failure("malformed_ui_intent", issuedAt);
    }

    if (
      !hasSameConfirmationTarget(input.confirmationRequest, input.uiIntent)
    ) {
      return this.failure("confirmation_ui_intent_mismatch", issuedAt);
    }

    if (
      !isFreshApprovalIntent(
        input.confirmationRequest,
        input.uiIntent,
        issuedAtMilliseconds,
      )
    ) {
      return this.failure("approval_intent_stale", issuedAt);
    }

    const receipt: ConfirmationReceipt = {
      id: confirmationReceiptId(
        input.confirmationRequest,
        input.uiIntent.approvedAt,
      ),
      confirmationRequestId: input.confirmationRequest.id,
      confirmationRequestedAt: input.confirmationRequest.requestedAt,
      actionId: input.confirmationRequest.actionId,
      actionKind: input.confirmationRequest.actionKind,
      scope: input.confirmationRequest.scope,
      purpose: input.confirmationRequest.purpose,
      risk: input.confirmationRequest.risk,
      sensitivity: input.confirmationRequest.sensitivity,
      dataBoundary: input.confirmationRequest.dataBoundary,
      retention: input.confirmationRequest.retention,
      impacts: [...input.confirmationRequest.impacts],
      confirmedAt: input.uiIntent.approvedAt,
      expiresAt: input.confirmationRequest.expiresAt,
      revocable: true,
      approvalDoesNotExecute: true,
      authorizesOnlyPolicyReevaluation: true,
      executionRequiresSeparatePolicyEvaluation: true,
      wouldExecuteAction: false,
      performedEffects: [],
    };

    return {
      ok: true,
      status: "issued",
      reason: "confirmation_receipt_issued",
      issuedAt,
      receipt,
      confirmationReceiptId: receipt.id,
      approvalDoesNotExecute: true,
      authorizesOnlyPolicyReevaluation: true,
      executionRequiresSeparatePolicyEvaluation: true,
      wouldExecuteAction: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
    };
  }

  private failure(
    reason: ConfirmationReceiptIssueFailureReason,
    issuedAt: string,
  ): ConfirmationReceiptIssueResult {
    return {
      ok: false,
      status: "blocked",
      reason,
      issuedAt,
      receipt: null,
      confirmationReceiptId: null,
      approvalDoesNotExecute: true,
      authorizesOnlyPolicyReevaluation: true,
      executionRequiresSeparatePolicyEvaluation: true,
      wouldExecuteAction: false,
      actionExecuted: false,
      adapterCalled: false,
      executorCalled: false,
      performedEffects: [],
    };
  }
}

export class DefaultPolicyEngine implements PolicyEngine {
  private readonly rules: PolicyRuleSet;
  private readonly clock: PolicyClock;
  private readonly confirmationTtlMilliseconds: number;

  public constructor(
    rules: PolicyRuleSet = {},
    clock: PolicyClock = defaultClock,
    confirmationTtlMilliseconds = defaultConfirmationTtlMilliseconds,
  ) {
    this.rules = rules;
    this.clock = clock;
    this.confirmationTtlMilliseconds = confirmationTtlMilliseconds;
  }

  public async evaluate(request: ActionRequest): Promise<PolicyDecision> {
    const evaluatedAt = this.clock();
    const evaluatedAtMilliseconds = parseTimestamp(evaluatedAt);

    if (
      evaluatedAtMilliseconds === undefined ||
      !Number.isFinite(this.confirmationTtlMilliseconds) ||
      this.confirmationTtlMilliseconds <= 0
    ) {
      return this.decision(
        "blocked",
        "invalid_policy_clock",
        evaluatedAt,
        "critical",
      );
    }

    if (request === null || typeof request !== "object") {
      return this.decision(
        "blocked",
        "invalid_action_request",
        evaluatedAt,
        "critical",
      );
    }

    const rule = this.rules[request.kind];
    const risk = isActionRisk(rule?.risk) ? rule.risk : "critical";

    const requestedAt = parseTimestamp(request.requestedAt);
    if (
      !isNonEmptyString(request.id) ||
      !isNonEmptyString(request.kind) ||
      !isNonEmptyString(request.scope) ||
      !isNonEmptyString(request.purpose) ||
      requestedAt === undefined ||
      requestedAt > evaluatedAtMilliseconds ||
      !isDataSensitivity(request.sensitivity) ||
      !isDataBoundary(request.dataBoundary) ||
      !isPermissionRetention(request.retention) ||
      !hasOnlyKnownImpacts(request.impacts) ||
      !Array.isArray(request.permissionGrants) ||
      (request.confirmationReceipts !== undefined &&
        !Array.isArray(request.confirmationReceipts))
    ) {
      return this.decision(
        "blocked",
        "invalid_action_request",
        evaluatedAt,
        risk,
      );
    }

    if (rule === undefined || rule === null || rule.scope !== request.scope) {
      return this.decision(
        "blocked",
        "unknown_action_or_scope",
        evaluatedAt,
        risk,
      );
    }

    const ruleImpacts = rule.impacts ?? [];
    if (
      !isActionRisk(rule.risk) ||
      !isConfirmationPolicy(rule.confirmation) ||
      !isDataSensitivity(rule.maxSensitivity) ||
      !isDataBoundary(rule.dataBoundary) ||
      !isPermissionRetention(rule.retention) ||
      !hasOnlyKnownImpacts(ruleImpacts)
    ) {
      return this.decision(
        "blocked",
        "invalid_policy_rule",
        evaluatedAt,
        "critical",
      );
    }

    if (rule.risk === "critical") {
      return this.decision(
        "blocked",
        "critical_action_blocked_by_default",
        evaluatedAt,
        rule.risk,
      );
    }

    if (
      request.dataBoundary !== rule.dataBoundary ||
      dataSensitivityRank[request.sensitivity] >
        dataSensitivityRank[rule.maxSensitivity] ||
      !isWithinRetentionBoundary(request.retention, rule.retention)
    ) {
      return this.decision(
        "blocked",
        "policy_rule_boundary_mismatch",
        evaluatedAt,
        rule.risk,
      );
    }

    const hasActiveGrant = request.permissionGrants.some((grant) =>
      isPermissionGrantActiveForRequest(
        grant,
        {
          state: "requested",
          id: request.id,
          scope: request.scope,
          purpose: request.purpose,
          requestedAt: request.requestedAt,
          maxSensitivity: request.sensitivity,
          dataBoundary: request.dataBoundary,
          retention: request.retention,
        },
        evaluatedAt,
      ),
    );

    if (!hasActiveGrant) {
      return this.decision(
        "blocked",
        "no_active_matching_permission_grant",
        evaluatedAt,
        rule.risk,
      );
    }

    if (rule.confirmation === "blocked") {
      return this.decision(
        "blocked",
        "policy_blocks_action",
        evaluatedAt,
        rule.risk,
      );
    }

    const impacts = uniqueImpacts(ruleImpacts, request.impacts);
    const needsConfirmation =
      rule.confirmation === "requires_confirmation" ||
      requiresMandatoryConfirmation(rule.risk, impacts);

    if (needsConfirmation) {
      const receipt = findReceiptForPolicyReevaluation(
        request.confirmationReceipts,
        request,
        rule.risk,
        impacts,
        evaluatedAt,
        this.confirmationTtlMilliseconds,
      );

      if (receipt === undefined) {
        return this.confirmationDecision(
          request,
          rule.risk,
          impacts,
          evaluatedAt,
          evaluatedAtMilliseconds,
        );
      }

      return {
        ...this.confirmationDecision(
          request,
          rule.risk,
          impacts,
          evaluatedAt,
          evaluatedAtMilliseconds,
        ),
        reason: "confirmation_receipt_requires_policy_reevaluation_only",
        constraints: [
          "confirmation-receipt-valid-for-reevaluation-only",
          "receipt-does-not-authorize-execution",
          "fresh-policy-evaluation-still-required",
          "fail-closed",
        ],
        confirmationReceiptId: receipt.confirmationReceiptId,
      };
    }

    return this.decision(
      "allowed",
      "active_grant_and_policy_allow_action",
      evaluatedAt,
      rule.risk,
      [
        "scope_purpose_data_boundary_and_retention_limited",
        "evaluate_again_immediately_before_execution",
      ],
    );
  }

  private confirmationDecision(
    request: ActionRequest,
    risk: ActionRisk,
    impacts: readonly ActionImpact[],
    evaluatedAt: string,
    evaluatedAtMilliseconds: number,
  ): PolicyDecision {
    return {
      ...this.decision(
        "requires_confirmation",
        "fresh_exact_confirmation_required",
        evaluatedAt,
        risk,
      ),
      confirmationRequest: {
        id: confirmationRequestId(request.id, evaluatedAt),
        actionId: request.id,
        actionKind: request.kind,
        scope: request.scope,
        purpose: request.purpose,
        risk,
        sensitivity: request.sensitivity,
        dataBoundary: request.dataBoundary,
        retention: request.retention,
        impacts,
        requestedAt: evaluatedAt,
        expiresAt: new Date(
          evaluatedAtMilliseconds + this.confirmationTtlMilliseconds,
        ).toISOString(),
        revocable: true,
      },
    };
  }

  private decision(
    outcome: PolicyOutcome,
    reason: string,
    evaluatedAt: string,
    risk: ActionRisk,
    constraints: readonly string[] = [],
  ): PolicyDecision {
    return {
      outcome,
      reason,
      constraints,
      evaluatedAt,
      risk,
    };
  }
}
