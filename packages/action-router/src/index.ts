import {
  DryRunActionExecutor,
  createActionExecutionPlan,
  createActionIntent,
  resolveSafeDisposition,
} from "@vigilith/actions";
import type {
  ActionDisposition,
  ActionExecutionPlan,
  ActionExecutor,
  ActionProposal,
  ActionRiskFactor,
  DryRunResult,
} from "@vigilith/actions";
import type {
  ActionImpact,
  ActionRequest,
  ConfirmationReceipt,
  DataBoundary,
  DataSensitivity,
  PermissionGrant,
  PermissionRetention,
  PolicyDecision as PolicyEngineDecision,
  PolicyEngine,
} from "@vigilith/policy-engine";

export type RouterPolicyOutcome = ActionDisposition;
export type PolicyGateOutcome = RouterPolicyOutcome;

export type PolicyMemoryMappingStatus =
  "draft_mapping_not_default_policy_engine_request";

export type PolicyMemorySensitivityLevel =
  | "redacted_summary_only"
  | "privacy_sensitive"
  | "credential_sensitive"
  | "sensitive_sensor"
  | "unknown_or_unclassified";

export interface PolicyMemorySensitivityMapping {
  readonly level: PolicyMemorySensitivityLevel;
  readonly rawSensitiveInputIncluded: false;
  readonly mappedFromRiskFactors: readonly ActionRiskFactor[];
}

export interface PolicyMemoryDataBoundaryMapping {
  readonly mode: "redacted_summary_only";
  readonly rawInputIncluded: false;
  readonly externalTransmission: false;
  readonly persistence: "none";
}

export interface PolicyMemoryImpactMapping {
  readonly factor: ActionRiskFactor | "critical_risk" | "high_risk";
  readonly dispositionFloor: RouterPolicyOutcome;
  readonly mappedFrom: "risk" | "risk_factor";
}

export interface PolicyMemoryGrantMapping {
  readonly grantIds: readonly string[];
  readonly mappingSource: "proposal_has_no_grants";
}

export interface PolicyMemoryConfirmationReceiptMapping {
  readonly receiptIds: readonly string[];
  readonly mappingSource: "proposal_has_no_receipts";
}

export interface PolicyGateDecision {
  readonly outcome: PolicyGateOutcome;
  readonly reason: string;
  readonly evaluatedAt: string;
  readonly constraints: readonly string[];
  readonly risk?: ActionProposal["risk"];
  readonly confirmationRequest?: PolicyEngineDecision["confirmationRequest"];
  readonly confirmationReceiptId?: string;
}

export interface PolicyGateEvaluation {
  readonly sensitivity?: DataSensitivity;
  readonly dataBoundary?: DataBoundary;
  readonly retention?: PermissionRetention;
  readonly impacts?: readonly ActionImpact[];
  readonly permissionGrants?: readonly PermissionGrant[];
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface PolicyEngineEvaluationContext extends PolicyGateEvaluation {
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly permissionGrants: readonly PermissionGrant[];
}

export interface PolicyGate {
  evaluate(
    proposal: ActionProposal,
    evaluation?: PolicyGateEvaluation,
  ): Promise<PolicyGateDecision>;
}

export interface ActionRouter {
  route(
    proposal: ActionProposal,
    evaluation?: PolicyGateEvaluation,
  ): Promise<RouteActionResult>;
}

export interface RouteActionResult extends DryRunResult {
  readonly policyDecision: PolicyGateDecision;
  readonly gateDecision: PolicyGateDecision;
  readonly executionPlan: ActionExecutionPlan;
}

export interface PolicyGateRequest {
  readonly policyMemoryMappingStatus: PolicyMemoryMappingStatus;
  readonly actionId: string;
  readonly kind: string;
  readonly type: string;
  readonly scope: string;
  readonly risk: ActionProposal["risk"];
  readonly riskFactors: ActionProposal["riskFactors"];
  readonly purpose: string;
  readonly createdAt: string;
  readonly inputSummary: ActionProposal["inputSummary"];
  readonly sensitivity: PolicyMemorySensitivityMapping;
  readonly dataBoundary: PolicyMemoryDataBoundaryMapping;
  readonly impacts: readonly PolicyMemoryImpactMapping[];
  readonly permissionGrants: PolicyMemoryGrantMapping;
  readonly confirmationReceipts: PolicyMemoryConfirmationReceiptMapping;
}

export type PolicySourceOutcome = "deny" | "ask" | "allow";

export interface PolicySourceDecision {
  readonly outcome: PolicySourceOutcome;
  readonly reason: string;
  readonly evaluatedAt: string;
  readonly constraints: readonly string[];
}

export interface PolicyDecisionSource<TRequest = PolicyGateRequest> {
  evaluate(request: TRequest): Promise<PolicySourceDecision>;
}

export type PolicyRequestMapper<TRequest> = (
  proposal: ActionProposal,
) => TRequest;

/**
 * Adapts a policy decision source to the router's canonical outcome names.
 * It maps contracts only and intentionally contains no policy business logic.
 */
export class PolicyGateAdapter<TRequest = PolicyGateRequest>
  implements PolicyGate
{
  private readonly source: PolicyDecisionSource<TRequest>;
  private readonly requestMapper: PolicyRequestMapper<TRequest>;

  constructor(
    source: PolicyDecisionSource<TRequest>,
    requestMapper: PolicyRequestMapper<TRequest>,
  ) {
    this.source = source;
    this.requestMapper = requestMapper;
  }

  async evaluate(proposal: ActionProposal): Promise<PolicyGateDecision> {
    return mapPolicyDecision(
      await this.source.evaluate(this.requestMapper(proposal)),
    );
  }
}

/**
 * Adapts policy-memory's PolicyEngine to the router gate. The caller must
 * provide explicit policy context; the router never infers grants or raw data
 * boundaries from an action proposal.
 */
export class PolicyEngineGate implements PolicyGate {
  private readonly policyEngine: PolicyEngine;
  private readonly now: () => string;

  constructor(
    policyEngine: PolicyEngine,
    now: () => string = () => new Date().toISOString(),
  ) {
    this.policyEngine = policyEngine;
    this.now = now;
  }

  async evaluate(
    proposal: ActionProposal,
    evaluation: PolicyGateEvaluation = {},
  ): Promise<PolicyGateDecision> {
    if (!hasPolicyEngineEvaluationContext(evaluation)) {
      return {
        outcome: "blocked",
        reason: "policy_engine_evaluation_context_required",
        evaluatedAt: this.now(),
        constraints: [
          "policy-engine-required",
          "explicit-permission-grants-required",
          "explicit-sensitivity-boundary-and-retention-required",
          "fail-closed",
        ],
        risk: "critical",
      };
    }

    return mapPolicyEngineDecision(
      await this.policyEngine.evaluate(
        mapProposalToPolicyRequest(proposal, evaluation),
      ),
    );
  }
}

export function mapProposalToPolicyRequest(
  proposal: ActionProposal,
  evaluation: PolicyEngineEvaluationContext,
): ActionRequest {
  return {
    id: proposal.actionId,
    kind: proposal.kind,
    scope: proposal.scope,
    purpose: proposal.purpose,
    requestedAt: proposal.createdAt,
    sensitivity: evaluation.sensitivity,
    dataBoundary: evaluation.dataBoundary,
    retention: evaluation.retention,
    impacts: [...evaluation.impacts],
    permissionGrants: [...evaluation.permissionGrants],
    ...(evaluation.confirmationReceipts === undefined ||
    evaluation.confirmationReceipts.length === 0
      ? {}
      : { confirmationReceipts: [...evaluation.confirmationReceipts] }),
  };
}

export function attachReceiptToEvaluationContext<
  TEvaluation extends PolicyGateEvaluation,
>(
  evaluation: TEvaluation,
  receipt: ConfirmationReceipt,
): TEvaluation & { readonly confirmationReceipts: readonly ConfirmationReceipt[] } {
  return {
    ...evaluation,
    confirmationReceipts: [
      ...(evaluation.confirmationReceipts ?? []),
      receipt,
    ],
  };
}

export function mapPolicyEngineDecision(
  decision: PolicyEngineDecision,
): PolicyGateDecision {
  return {
    outcome: decision.outcome,
    reason: decision.reason,
    evaluatedAt: decision.evaluatedAt,
    constraints: [...decision.constraints],
    risk: decision.risk,
    ...(decision.confirmationRequest === undefined
      ? {}
      : { confirmationRequest: decision.confirmationRequest }),
    ...(decision.confirmationReceiptId === undefined
      ? {}
      : { confirmationReceiptId: decision.confirmationReceiptId }),
  };
}

export function mapProposalToPolicyGateRequest(
  proposal: ActionProposal,
): PolicyGateRequest {
  return {
    policyMemoryMappingStatus: "draft_mapping_not_default_policy_engine_request",
    actionId: proposal.actionId,
    kind: proposal.kind,
    type: proposal.type,
    scope: proposal.scope,
    risk: proposal.risk,
    riskFactors: [...proposal.riskFactors],
    purpose: proposal.purpose,
    createdAt: proposal.createdAt,
    inputSummary: proposal.inputSummary,
    sensitivity: mapSensitivity(proposal.riskFactors),
    dataBoundary: {
      mode: "redacted_summary_only",
      rawInputIncluded: false,
      externalTransmission: false,
      persistence: "none",
    },
    impacts: mapImpacts(proposal),
    permissionGrants: {
      grantIds: [],
      mappingSource: "proposal_has_no_grants",
    },
    confirmationReceipts: {
      receiptIds: [],
      mappingSource: "proposal_has_no_receipts",
    },
  };
}

export function mapPolicyDecision(
  decision: PolicySourceDecision,
): PolicyGateDecision {
  const outcome = mapPolicyOutcome(decision.outcome);

  return {
    outcome,
    reason:
      outcome === "blocked" && !isKnownPolicySourceOutcome(decision.outcome)
        ? "The policy source returned an unknown outcome, so the router failed closed."
        : decision.reason,
    evaluatedAt: decision.evaluatedAt,
    constraints:
      outcome === "blocked" && !isKnownPolicySourceOutcome(decision.outcome)
        ? [...decision.constraints, "unknown-policy-outcome", "fail-closed"]
        : [...decision.constraints],
  };
}

export function mapPolicyOutcome(
  outcome: PolicySourceOutcome | string,
): PolicyGateOutcome {
  if (outcome === "deny") {
    return "blocked";
  }

  if (outcome === "ask") {
    return "requires_confirmation";
  }

  if (outcome === "allow") {
    return "allowed";
  }

  return "blocked";
}

export class ConservativeMockPolicyGate implements PolicyGate {
  private readonly now: () => string;

  constructor(now: () => string = () => new Date().toISOString()) {
    this.now = now;
  }

  async evaluate(proposal: ActionProposal): Promise<PolicyGateDecision> {
    const outcome = resolveSafeDisposition(proposal, "allowed");

    return {
      outcome,
      reason: mockReasonFor(outcome),
      evaluatedAt: this.now(),
      constraints: ["mock-only", "dry-run-only", "no-execution"],
      risk: proposal.risk,
    };
  }
}

function isKnownPolicySourceOutcome(
  outcome: PolicySourceOutcome | string,
): outcome is PolicySourceOutcome {
  return outcome === "deny" || outcome === "ask" || outcome === "allow";
}

export class MockActionRouter implements ActionRouter {
  private readonly policyGate: PolicyGate;
  private readonly executor: ActionExecutor;
  private readonly now: () => string;

  constructor(
    policyGate: PolicyGate = new ConservativeMockPolicyGate(),
    executor?: ActionExecutor,
    now: () => string = () => new Date().toISOString(),
  ) {
    this.policyGate = policyGate;
    this.executor = executor ?? new DryRunActionExecutor(now);
    this.now = now;
  }

  async route(
    proposal: ActionProposal,
    evaluation: PolicyGateEvaluation = {},
  ): Promise<RouteActionResult> {
    const gateDecision =
      proposal.policyEvaluationRequired === true
        ? await this.policyGate.evaluate(proposal, evaluation)
        : {
            outcome: "blocked" as const,
            reason: "policy_evaluation_required_flag_missing",
            evaluatedAt: this.now(),
            constraints: ["policy-engine-required", "no-bypass", "fail-closed"],
            risk: "critical" as const,
          };
    const safeOutcome = resolveSafeDisposition(proposal, gateDecision.outcome);
    const policyDecision = effectiveDecision(gateDecision, safeOutcome);
    const intent = createActionIntent(
      proposal,
      evaluation.permissionGrants?.map((grant) => grant.id) ?? [],
    );
    const executionPlan = createActionExecutionPlan(
      intent,
      policyDecision.outcome,
      policyDecision.constraints,
      this.now(),
    );
    const result = await this.executor.execute(executionPlan);

    return {
      ...result,
      policyDecision,
      gateDecision,
      executionPlan,
    };
  }
}

function effectiveDecision(
  gateDecision: PolicyGateDecision,
  safeOutcome: PolicyGateOutcome,
): PolicyGateDecision {
  if (safeOutcome === gateDecision.outcome) {
    return gateDecision;
  }

  return {
    ...gateDecision,
    outcome: safeOutcome,
    reason: "The action safety floor requires a stricter outcome.",
    constraints: [
      ...gateDecision.constraints,
      "safety-floor-applied",
      "dry-run-only",
      "no-execution",
    ],
  };
}

function hasPolicyEngineEvaluationContext(
  evaluation: PolicyGateEvaluation,
): evaluation is PolicyEngineEvaluationContext {
  return (
    evaluation.sensitivity !== undefined &&
    evaluation.dataBoundary !== undefined &&
    evaluation.retention !== undefined &&
    Array.isArray(evaluation.impacts) &&
    Array.isArray(evaluation.permissionGrants)
  );
}

function mapSensitivity(
  riskFactors: readonly ActionRiskFactor[],
): PolicyMemorySensitivityMapping {
  if (
    riskFactors.includes("unknown") ||
    riskFactors.includes("unclassified")
  ) {
    return {
      level: "unknown_or_unclassified",
      rawSensitiveInputIncluded: false,
      mappedFromRiskFactors: [...riskFactors],
    };
  }

  if (riskFactors.includes("credential_access")) {
    return {
      level: "credential_sensitive",
      rawSensitiveInputIncluded: false,
      mappedFromRiskFactors: [...riskFactors],
    };
  }

  if (riskFactors.includes("sensitive_sensor_access")) {
    return {
      level: "sensitive_sensor",
      rawSensitiveInputIncluded: false,
      mappedFromRiskFactors: [...riskFactors],
    };
  }

  if (riskFactors.includes("privacy_sensitive")) {
    return {
      level: "privacy_sensitive",
      rawSensitiveInputIncluded: false,
      mappedFromRiskFactors: [...riskFactors],
    };
  }

  return {
    level: "redacted_summary_only",
    rawSensitiveInputIncluded: false,
    mappedFromRiskFactors: [...riskFactors],
  };
}

function mapImpacts(proposal: ActionProposal): readonly PolicyMemoryImpactMapping[] {
  const impacts: PolicyMemoryImpactMapping[] = [];

  if (proposal.risk === "critical") {
    impacts.push({
      factor: "critical_risk",
      dispositionFloor: "blocked",
      mappedFrom: "risk",
    });
  } else if (proposal.risk === "high") {
    impacts.push({
      factor: "high_risk",
      dispositionFloor: "requires_confirmation",
      mappedFrom: "risk",
    });
  }

  for (const factor of proposal.riskFactors) {
    impacts.push({
      factor,
      dispositionFloor:
        factor === "unknown" || factor === "unclassified"
          ? "blocked"
          : "requires_confirmation",
      mappedFrom: "risk_factor",
    });
  }

  return impacts;
}

function mockReasonFor(outcome: PolicyGateOutcome): string {
  if (outcome === "blocked") {
    return "The conservative mock gate blocks this action classification.";
  }

  if (outcome === "requires_confirmation") {
    return "The conservative mock gate requires explicit user confirmation.";
  }

  return "The conservative mock gate allows a dry run only.";
}
