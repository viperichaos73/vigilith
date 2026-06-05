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
  readonly revocable: boolean;
  readonly revokedAt?: string;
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

function isValidConfirmationReceipt(
  receipt: ConfirmationReceipt,
  request: ActionRequest,
  risk: ActionRisk,
  impacts: readonly ActionImpact[],
  evaluatedAt: number,
  confirmationTtlMilliseconds: number,
): boolean {
  if (receipt === null || typeof receipt !== "object") {
    return false;
  }

  const confirmedAt = parseTimestamp(receipt.confirmedAt);
  const expiresAt = parseTimestamp(receipt.expiresAt);
  const actionRequestedAt = parseTimestamp(request.requestedAt);
  const confirmationRequestedAt = parseTimestamp(
    receipt.confirmationRequestedAt,
  );

  return (
    receipt.confirmationRequestId ===
      confirmationRequestId(request.id, receipt.confirmationRequestedAt) &&
    isNonEmptyString(receipt.id) &&
    receipt.actionId === request.id &&
    receipt.actionKind === request.kind &&
    receipt.scope === request.scope &&
    receipt.purpose === request.purpose &&
    receipt.risk === risk &&
    receipt.sensitivity === request.sensitivity &&
    receipt.dataBoundary === request.dataBoundary &&
    receipt.retention === request.retention &&
    hasOnlyKnownImpacts(receipt.impacts) &&
    hasSameImpacts(receipt.impacts, impacts) &&
    receipt.revocable &&
    receipt.revokedAt === undefined &&
    confirmedAt !== undefined &&
    actionRequestedAt !== undefined &&
    confirmationRequestedAt !== undefined &&
    confirmationRequestedAt >= actionRequestedAt &&
    confirmationRequestedAt <= evaluatedAt &&
    confirmedAt >= confirmationRequestedAt &&
    confirmedAt <= evaluatedAt &&
    expiresAt !== undefined &&
    expiresAt <= confirmationRequestedAt + confirmationTtlMilliseconds &&
    expiresAt > evaluatedAt
  );
}

export function isAllowedPolicyDecision(
  decision: PolicyDecision,
): decision is PolicyDecision & { readonly outcome: "allowed" } {
  return decision.outcome === "allowed";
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
      const receipt = request.confirmationReceipts?.find((candidate) =>
        isValidConfirmationReceipt(
          candidate,
          request,
          rule.risk,
          impacts,
          evaluatedAtMilliseconds,
          this.confirmationTtlMilliseconds,
        ),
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
        ...this.decision(
          "allowed",
          "active_grant_and_confirmation_allow_action",
          evaluatedAt,
          rule.risk,
          [
            "scope_purpose_data_boundary_and_retention_limited",
            "evaluate_again_immediately_before_execution",
          ],
        ),
        confirmationReceiptId: receipt.id,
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
