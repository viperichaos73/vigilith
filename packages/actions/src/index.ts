// Mirrors policy-memory/shared RiskLevel. Unknown or unclassified proposals are
// represented as risk factors or validation failures, not normal risk levels.
export type ActionRisk = "low" | "medium" | "high" | "critical";

export type ActionRiskFactor =
  | "external_communication"
  | "destructive"
  | "financial"
  | "credential_access"
  | "privacy_sensitive"
  | "arbitrary_code_execution"
  | "system_configuration_change"
  | "physical_device_control"
  | "sensitive_sensor_access"
  | "unknown"
  | "unclassified";

export type ActionDisposition =
  | "blocked"
  | "requires_confirmation"
  | "allowed";

export type ActionExecutionStatus =
  | "dry_run"
  | "blocked"
  | "requires_confirmation";

export type AdapterRiskFloor = "low" | "medium" | "high" | "critical";

export const confirmationRequiredRiskFactors: readonly ActionRiskFactor[] = [
  "external_communication",
  "destructive",
  "financial",
  "credential_access",
  "privacy_sensitive",
  "arbitrary_code_execution",
  "system_configuration_change",
  "physical_device_control",
  "sensitive_sensor_access",
] as const;

export const blockedRiskFactors: readonly ActionRiskFactor[] = [
  "unknown",
  "unclassified",
] as const;

const knownActionRiskFactors: readonly ActionRiskFactor[] = [
  ...confirmationRequiredRiskFactors,
  ...blockedRiskFactors,
] as const;

/**
 * A deliberately value-free summary. It can describe input size, but cannot
 * carry raw messages, secrets, tokens, prompts, or other sensitive values.
 */
export interface ActionInputSummary {
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
  readonly redacted: true;
  readonly containsRawSensitiveInput: false;
}

export interface AdapterDataBoundary {
  readonly mode: "mock_only";
  readonly externalIo: false;
  readonly retainsInput: false;
  readonly acceptsRawSensitiveInput: false;
}

export interface AdapterPolicyRequirement {
  readonly evaluationRequired: true;
  readonly bypassAllowed: false;
}

export interface AdapterExecutionContract {
  readonly mode: "dry_run_only";
  readonly realExecutionAvailable: false;
}

export interface AdapterCapabilityManifest {
  readonly adapterId: string;
  readonly supportedActionKinds: readonly string[];
  readonly riskFloor: AdapterRiskFloor;
  readonly requiresConfirmation: true;
  readonly execution: AdapterExecutionContract;
  readonly dataBoundary: AdapterDataBoundary;
  readonly policy: AdapterPolicyRequirement;
}

export interface MockOnlyAdapterManifestInput {
  readonly adapterId: string;
  readonly supportedActionKinds: readonly string[];
  readonly riskFloor: AdapterRiskFloor;
}

export interface AdapterActionRequest {
  readonly actionId: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface AdapterDryRunResult {
  readonly actionId: string;
  readonly status: "dry_run";
  readonly executed: false;
  readonly summary: string;
}

export interface ActionMetadata {
  readonly actionId: string;
  readonly kind: string;
  readonly type: string;
  readonly scope: string;
  readonly risk: ActionRisk;
  readonly riskFactors: readonly ActionRiskFactor[];
  readonly purpose: string;
  readonly createdAt: string;
  readonly inputSummary: ActionInputSummary;
}

export interface ActionProposalInput
  extends Omit<ActionMetadata, "risk" | "riskFactors" | "inputSummary"> {
  readonly risk: unknown;
  readonly riskFactors?: readonly ActionRiskFactor[];
  readonly inputSummary: unknown;
}

export interface ActionProposal extends ActionMetadata {
  readonly policyEvaluationRequired: true;
}

export interface ActionIntent extends ActionMetadata {
  readonly policyEvaluationRequired: true;
  readonly permissionGrantIds: readonly string[];
}

export interface ActionExecutionPlan extends ActionMetadata {
  readonly policyEvaluationRequired: true;
  readonly disposition: ActionDisposition;
  readonly constraints: readonly string[];
  readonly plannedAt: string;
  readonly executionMode: "dry_run";
  readonly executed: false;
}

export interface DryRunResult extends ActionMetadata {
  readonly policyEvaluationRequired: true;
  readonly status: ActionExecutionStatus;
  readonly recordedAt: string;
  readonly executed: false;
  readonly summary: string;
}

export interface ActionExecutor {
  readonly actionTypes: readonly string[];
  execute(plan: ActionExecutionPlan): Promise<DryRunResult>;
}

export interface InputSummaryCounts {
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
}

export function createInputSummary(
  counts: InputSummaryCounts,
): ActionInputSummary {
  return {
    fieldCount: safeCount(counts.fieldCount),
    ...(counts.itemCount === undefined
      ? {}
      : { itemCount: safeCount(counts.itemCount) }),
    ...(counts.byteCount === undefined
      ? {}
      : { byteCount: safeCount(counts.byteCount) }),
    redacted: true,
    containsRawSensitiveInput: false,
  };
}

export function normalizeActionInputSummary(summary: unknown): ActionInputSummary {
  if (!isRecord(summary)) {
    throw new TypeError("Action input summary must be an object.");
  }

  if (summary.redacted !== true) {
    throw new TypeError("Action input summary must be redacted.");
  }

  if (summary.containsRawSensitiveInput !== false) {
    throw new TypeError(
      "Action input summary must not contain raw sensitive input.",
    );
  }

  return createInputSummary({
    fieldCount: readCount(summary, "fieldCount", true),
    ...readOptionalCount(summary, "itemCount"),
    ...readOptionalCount(summary, "byteCount"),
  });
}

export function createMockOnlyAdapterManifest(
  input: MockOnlyAdapterManifestInput,
): AdapterCapabilityManifest {
  return {
    adapterId: input.adapterId,
    supportedActionKinds: [...input.supportedActionKinds],
    riskFloor: input.riskFloor,
    requiresConfirmation: true,
    execution: {
      mode: "dry_run_only",
      realExecutionAvailable: false,
    },
    dataBoundary: {
      mode: "mock_only",
      externalIo: false,
      retainsInput: false,
      acceptsRawSensitiveInput: false,
    },
    policy: {
      evaluationRequired: true,
      bypassAllowed: false,
    },
  };
}

export function createActionProposal(input: ActionProposalInput): ActionProposal {
  return {
    actionId: input.actionId,
    kind: input.kind,
    type: input.type,
    scope: input.scope,
    risk: normalizeActionRisk(input.risk),
    riskFactors: normalizeActionRiskFactors(input.riskFactors ?? []),
    purpose: input.purpose,
    createdAt: input.createdAt,
    inputSummary: normalizeActionInputSummary(input.inputSummary),
    policyEvaluationRequired: true,
  };
}

export function createActionIntent(
  proposal: ActionProposal,
  permissionGrantIds: readonly string[] = [],
): ActionIntent {
  return {
    ...proposal,
    permissionGrantIds: [...permissionGrantIds],
  };
}

export function createActionExecutionPlan(
  intent: ActionIntent,
  disposition: ActionDisposition,
  constraints: readonly string[],
  plannedAt: string,
): ActionExecutionPlan {
  return {
    actionId: intent.actionId,
    kind: intent.kind,
    type: intent.type,
    scope: intent.scope,
    risk: intent.risk,
    riskFactors: [...intent.riskFactors],
    purpose: intent.purpose,
    createdAt: intent.createdAt,
    inputSummary: intent.inputSummary,
    policyEvaluationRequired: true,
    disposition: resolveSafeDisposition(intent, disposition),
    constraints: [...constraints],
    plannedAt,
    executionMode: "dry_run",
    executed: false,
  };
}

/**
 * Applies Vigilith's execution safety floor without replacing policy-engine
 * evaluation. A stricter policy decision is always preserved.
 */
export function resolveSafeDisposition(
  action: ActionMetadata,
  policyDisposition: ActionDisposition,
): ActionDisposition {
  if (
    policyDisposition === "blocked" ||
    action.risk === "critical" ||
    !isActionRisk(action.risk) ||
    hasAnyRiskFactor(action, blockedRiskFactors) ||
    isUnclassified(action)
  ) {
    return "blocked";
  }

  if (
    policyDisposition === "requires_confirmation" ||
    action.risk === "high" ||
    hasAnyRiskFactor(action, confirmationRequiredRiskFactors)
  ) {
    return "requires_confirmation";
  }

  return "allowed";
}

export class DangerousActionBlockedError extends Error {
  readonly code = "dangerous_action_blocked";
  readonly actionId: string;

  constructor(
    actionId: string,
    message = "The action was blocked because it is dangerous, unknown, or unclassified.",
  ) {
    super(message);
    this.name = "DangerousActionBlockedError";
    this.actionId = actionId;
  }
}

export class ConfirmationRequiredError extends Error {
  readonly code = "confirmation_required";
  readonly actionId: string;

  constructor(
    actionId: string,
    message = "The action requires explicit user confirmation.",
  ) {
    super(message);
    this.name = "ConfirmationRequiredError";
    this.actionId = actionId;
  }
}

export class DryRunActionExecutor implements ActionExecutor {
  readonly actionTypes = ["*"] as const;
  private readonly now: () => string;

  constructor(now: () => string = () => new Date().toISOString()) {
    this.now = now;
  }

  async execute(plan: ActionExecutionPlan): Promise<DryRunResult> {
    const disposition = resolveSafeDisposition(plan, plan.disposition);
    const status =
      disposition === "allowed" ? ("dry_run" as const) : disposition;

    return {
      actionId: plan.actionId,
      kind: plan.kind,
      type: plan.type,
      scope: plan.scope,
      risk: plan.risk,
      riskFactors: [...plan.riskFactors],
      purpose: plan.purpose,
      createdAt: plan.createdAt,
      inputSummary: plan.inputSummary,
      policyEvaluationRequired: true,
      status,
      recordedAt: this.now(),
      executed: false,
      summary: summaryFor(status),
    };
  }
}

function safeCount(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Input summary counts must be non-negative integers.");
  }

  return value;
}

function readCount(
  summary: Record<string, unknown>,
  field: "fieldCount" | "itemCount" | "byteCount",
  required: boolean,
): number {
  const value = summary[field];

  if (value === undefined && !required) {
    return 0;
  }

  if (typeof value !== "number") {
    throw new TypeError(`Action input summary ${field} must be a number.`);
  }

  return safeCount(value);
}

function readOptionalCount(
  summary: Record<string, unknown>,
  field: "itemCount" | "byteCount",
): Pick<InputSummaryCounts, "itemCount" | "byteCount"> {
  if (summary[field] === undefined) {
    return {};
  }

  return { [field]: readCount(summary, field, false) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeActionRisk(risk: unknown): ActionRisk {
  if (!isActionRisk(risk)) {
    throw new TypeError(
      "Action risk must be one of low, medium, high, or critical.",
    );
  }

  return risk;
}

function normalizeActionRiskFactors(
  riskFactors: readonly unknown[],
): readonly ActionRiskFactor[] {
  return riskFactors.map((factor) => {
    if (!isActionRiskFactor(factor)) {
      throw new TypeError("Action risk factors must be known classifications.");
    }

    return factor;
  });
}

function isActionRiskFactor(factor: unknown): factor is ActionRiskFactor {
  return (
    typeof factor === "string" &&
    knownActionRiskFactors.includes(factor as ActionRiskFactor)
  );
}

function isActionRisk(risk: unknown): risk is ActionRisk {
  return (
    risk === "low" ||
    risk === "medium" ||
    risk === "high" ||
    risk === "critical"
  );
}

function hasAnyRiskFactor(
  action: ActionMetadata,
  factors: readonly ActionRiskFactor[],
): boolean {
  return action.riskFactors.some((factor) => factors.includes(factor));
}

function isUnclassified(action: ActionMetadata): boolean {
  return (
    action.kind.trim().length === 0 ||
    action.type.trim().length === 0 ||
    action.scope.trim().length === 0
  );
}

function summaryFor(status: ActionExecutionStatus): string {
  if (status === "blocked") {
    return "Dry run only. The proposed action is blocked.";
  }

  if (status === "requires_confirmation") {
    return "Dry run only. Explicit user confirmation is required.";
  }

  return "Dry run completed without executing the proposed action.";
}
