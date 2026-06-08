import {
  actionImpacts,
  dataBoundaries,
  dataSensitivities,
  dataSensitivityRank,
  mandatoryConfirmationImpacts,
  permissionRetentions,
  permissionRetentionRank,
  riskLevels,
} from "@vigilith/permissions";
import type {
  ActionImpact as SharedActionImpact,
  DangerousActionReason as SharedDangerousActionReason,
  DataBoundary as SharedDataBoundary,
  DataSensitivity as SharedDataSensitivity,
  PermissionRetention as SharedPermissionRetention,
  PolicyOutcome as SharedPolicyOutcome,
  RiskLevel as SharedRiskLevel,
} from "@vigilith/permissions";

export type InterventionMode = "stay-quiet" | "suggest" | "propose-action";

export type RiskLevel = SharedRiskLevel;
export type DataSensitivity = SharedDataSensitivity;
export type DataBoundary = SharedDataBoundary;
export type PermissionRetention = SharedPermissionRetention;
export type ActionImpact = SharedActionImpact;
export type PolicyOutcome = SharedPolicyOutcome;
export type DangerousActionReason = SharedDangerousActionReason;

export interface Decision {
  id: string;
  createdAt: string;
  mode: InterventionMode;
  confidence: number;
  rationale: string;
  proposedAction?: {
    type: string;
    input: unknown;
  };
}

export interface DecisionEngine<TContext = unknown> {
  decide(context: TContext): Promise<Decision>;
}

export interface PlanIntent {
  readonly id: string;
  readonly mode: InterventionMode;
  readonly purpose: string;
  readonly scope: string;
  readonly summary: string;
}

export interface PlanCapabilityRequirement {
  readonly id: string;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly policyEvaluationRequired: true;
}

export interface PlanStep {
  readonly id: string;
  readonly sequence: number;
  readonly title?: string;
  readonly purpose: string;
  readonly scope: string;
  readonly risk: RiskLevel;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly dangerousReasons: readonly DangerousActionReason[];
  readonly requiredCapabilities: readonly PlanCapabilityRequirement[];
  readonly policyEvaluationRequired: true;
}

export interface PlanRiskSummary {
  readonly risk: RiskLevel;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundaries: readonly DataBoundary[];
  readonly retentions: readonly PermissionRetention[];
  readonly impacts: readonly ActionImpact[];
  readonly dangerousReasons: readonly DangerousActionReason[];
  readonly stepCount: number;
  readonly policyEvaluationRequired: true;
}

export interface PlanPolicyRequirement {
  readonly id: string;
  readonly stepId: string;
  readonly scope: string;
  readonly purpose: string;
  readonly risk: RiskLevel;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly dangerousReasons: readonly DangerousActionReason[];
  readonly requiredOutcome: PolicyOutcome;
  readonly policyEvaluationRequired: true;
}

export interface PlanBoundary {
  readonly planOnly: true;
  readonly modelInvocationAllowed: false;
  readonly adapterInvocationAllowed: false;
  readonly actionExecutionAllowed: false;
  readonly remoteTransmissionAllowed: false;
  readonly sensitivePersistenceAllowed: false;
}

export interface PlanDraft {
  readonly id: string;
  readonly createdAt: string;
  readonly intent: PlanIntent;
  readonly explanation: string;
  readonly steps: readonly PlanStep[];
  readonly requiredCapabilities: readonly PlanCapabilityRequirement[];
  readonly riskSummary: PlanRiskSummary;
  readonly policyRequirements: readonly PlanPolicyRequirement[];
  readonly boundary: PlanBoundary;
}

export type PlanDecisionReason =
  | "plan_allowed_for_policy_routing"
  | "fresh_confirmation_required_before_execution"
  | "critical_plan_blocked_by_default"
  | "unknown_or_unclassified_plan"
  | "malformed_plan"
  | "invalid_planner_clock";

export interface PlanDecision {
  readonly id: string;
  readonly planId?: string;
  readonly outcome: PolicyOutcome;
  readonly reason: PlanDecisionReason;
  readonly evaluatedAt: string;
  readonly risk: RiskLevel;
  readonly riskSummary: PlanRiskSummary;
  readonly policyRequirements: readonly PlanPolicyRequirement[];
  readonly constraints: readonly string[];
  readonly boundary: PlanBoundary;
}

export interface Planner<TContext = unknown> {
  plan(context: TContext): Promise<PlanDraft>;
}

export interface PlanIntentInput {
  readonly id: string;
  readonly mode: InterventionMode;
  readonly purpose: string;
  readonly scope: string;
  readonly summary: string;
}

export interface PlanCapabilityRequirementInput {
  readonly id: string;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly policyEvaluationRequired: true;
}

export interface PlanStepInput {
  readonly id: string;
  readonly sequence: number;
  readonly title?: string;
  readonly purpose: string;
  readonly scope: string;
  readonly risk: RiskLevel;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly dangerousReasons?: readonly DangerousActionReason[];
  readonly requiredCapabilities?: readonly PlanCapabilityRequirementInput[];
  readonly policyEvaluationRequired: true;
}

export interface PlanDraftInput {
  readonly id: string;
  readonly createdAt: string;
  readonly intent: PlanIntentInput;
  readonly explanation: string;
  readonly steps: readonly PlanStepInput[];
  readonly requiredCapabilities?: readonly PlanCapabilityRequirementInput[];
}

export type PlanClock = () => string;

export const planBoundary: PlanBoundary = {
  planOnly: true,
  modelInvocationAllowed: false,
  adapterInvocationAllowed: false,
  actionExecutionAllowed: false,
  remoteTransmissionAllowed: false,
  sensitivePersistenceAllowed: false,
} as const;

const interventionModes: readonly InterventionMode[] = [
  "stay-quiet",
  "suggest",
  "propose-action",
] as const;

const dangerousActionReasons: readonly DangerousActionReason[] = [
  "destructive_change",
  "arbitrary_code_execution",
  "external_communication",
  "financial_transaction",
  "credential_access",
  "credential_use",
  "sensitive_sensor_access",
  "sensitive_data_transmission",
  "system_configuration_change",
  "acts_as_user",
  "supply_chain_change",
  "permission_change",
] as const;

const blockedDangerousReasons: readonly DangerousActionReason[] = [
  "arbitrary_code_execution",
  "financial_transaction",
  "credential_access",
  "credential_use",
  "system_configuration_change",
  "permission_change",
] as const;

const riskRank: Readonly<Record<RiskLevel, number>> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
} as const;

const dataBoundaryRank: Readonly<Record<DataBoundary, number>> = {
  local_ephemeral: 0,
  local_persistent: 1,
  external: 2,
} as const;

const defaultClock: PlanClock = () => new Date().toISOString();

class PlanValidationError extends TypeError {
  readonly reason: Extract<
    PlanDecisionReason,
    "malformed_plan" | "unknown_or_unclassified_plan"
  >;

  constructor(
    reason: PlanValidationError["reason"],
    message = "Plan draft failed validation.",
  ) {
    super(message);
    this.name = "PlanValidationError";
    this.reason = reason;
  }
}

export function createPlanIntent(input: PlanIntentInput): PlanIntent {
  const record = requireRecord(input);

  return {
    id: readNonEmptyString(record, "id"),
    mode: readInterventionMode(record, "mode"),
    purpose: readNonEmptyString(record, "purpose"),
    scope: readNonEmptyString(record, "scope"),
    summary: readNonEmptyString(record, "summary"),
  };
}

export function createPlanCapabilityRequirement(
  input: PlanCapabilityRequirementInput,
): PlanCapabilityRequirement {
  const record = requireRecord(input);

  if (record.policyEvaluationRequired !== true) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan capability requirements must require policy evaluation.",
    );
  }

  return {
    id: readNonEmptyString(record, "id"),
    purpose: readNonEmptyString(record, "purpose"),
    scope: readNonEmptyString(record, "scope"),
    sensitivity: readDataSensitivity(record, "sensitivity"),
    dataBoundary: readDataBoundary(record, "dataBoundary"),
    retention: readPermissionRetention(record, "retention"),
    policyEvaluationRequired: true,
  };
}

export function createPlanStep(input: PlanStepInput): PlanStep {
  const record = requireRecord(input);

  if (record.policyEvaluationRequired !== true) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan steps must require policy evaluation.",
    );
  }

  const title = readOptionalNonEmptyString(record, "title");
  const step: PlanStep = {
    id: readNonEmptyString(record, "id"),
    sequence: readSequence(record, "sequence"),
    purpose: readNonEmptyString(record, "purpose"),
    scope: readNonEmptyString(record, "scope"),
    risk: readRiskLevel(record, "risk"),
    sensitivity: readDataSensitivity(record, "sensitivity"),
    dataBoundary: readDataBoundary(record, "dataBoundary"),
    retention: readPermissionRetention(record, "retention"),
    impacts: readActionImpacts(record, "impacts"),
    dangerousReasons: readDangerousReasons(record, "dangerousReasons"),
    requiredCapabilities: readCapabilityRequirements(
      record,
      "requiredCapabilities",
    ),
    policyEvaluationRequired: true,
  };

  return title === undefined ? step : { ...step, title };
}

export function createPlanDraft(input: PlanDraftInput): PlanDraft {
  const record = requireRecord(input);
  const intent = createPlanIntent(
    readRequired(record, "intent") as PlanIntentInput,
  );
  const steps = readPlanSteps(record, "steps", intent.mode);
  const requiredCapabilities = uniqueCapabilities([
    ...readCapabilityRequirements(record, "requiredCapabilities"),
    ...steps.flatMap((step) => step.requiredCapabilities),
  ]);
  const riskSummary = summarizePlanRisk(steps);
  const policyRequirements = steps.map(createPlanPolicyRequirement);

  return {
    id: readNonEmptyString(record, "id"),
    createdAt: readTimestamp(record, "createdAt"),
    intent,
    explanation: readNonEmptyString(record, "explanation"),
    steps,
    requiredCapabilities,
    riskSummary,
    policyRequirements,
    boundary: planBoundary,
  };
}

export function evaluatePlanDraft(
  input: unknown,
  clock: PlanClock = defaultClock,
): PlanDecision {
  const evaluatedAt = clock();

  if (!isTimestampString(evaluatedAt)) {
    return blockedPlanDecision(
      "invalid_planner_clock",
      "critical",
      emptyRiskSummary(),
      [],
      fallbackTimestamp(evaluatedAt),
    );
  }

  try {
    const draft = createPlanDraft(input as PlanDraftInput);
    const outcome = resolvePlanOutcome(draft.riskSummary);

    return planDecisionFor(draft, outcome, evaluatedAt);
  } catch (error) {
    const reason =
      error instanceof PlanValidationError ? error.reason : "malformed_plan";

    return blockedPlanDecision(
      reason,
      "critical",
      emptyRiskSummary(),
      [],
      evaluatedAt,
    );
  }
}

export function summarizePlanRisk(
  steps: readonly PlanStep[],
): PlanRiskSummary {
  if (steps.length === 0) {
    return emptyRiskSummary();
  }

  return {
    risk: highestByRank(
      steps.map((step) => step.risk),
      riskRank,
    ),
    maxSensitivity: highestByRank(
      steps.map((step) => step.sensitivity),
      dataSensitivityRank,
    ),
    dataBoundaries: uniqueSorted(
      steps.map((step) => step.dataBoundary),
      dataBoundaryRank,
    ),
    retentions: uniqueSorted(
      steps.map((step) => step.retention),
      permissionRetentionRank,
    ),
    impacts: uniqueInVocabulary(
      steps.flatMap((step) => step.impacts),
      actionImpacts,
    ),
    dangerousReasons: uniqueInVocabulary(
      steps.flatMap((step) => step.dangerousReasons),
      dangerousActionReasons,
    ),
    stepCount: steps.length,
    policyEvaluationRequired: true,
  };
}

export function createPlanPolicyRequirement(
  step: PlanStep,
): PlanPolicyRequirement {
  return {
    id: `${step.id}:policy`,
    stepId: step.id,
    scope: step.scope,
    purpose: step.purpose,
    risk: step.risk,
    sensitivity: step.sensitivity,
    dataBoundary: step.dataBoundary,
    retention: step.retention,
    impacts: [...step.impacts],
    dangerousReasons: [...step.dangerousReasons],
    requiredOutcome: resolveStepOutcome(step),
    policyEvaluationRequired: true,
  };
}

export function resolvePlanOutcome(
  summary: PlanRiskSummary,
): PolicyOutcome {
  if (
    summary.stepCount === 0 ||
    summary.risk === "critical" ||
    summary.dangerousReasons.some((reason) =>
      blockedDangerousReasons.includes(reason),
    )
  ) {
    return "blocked";
  }

  if (
    summary.risk === "high" ||
    summary.dataBoundaries.includes("external") ||
    summary.dataBoundaries.includes("local_persistent") ||
    summary.retentions.includes("expires_at") ||
    summary.impacts.some((impact) =>
      mandatoryConfirmationImpacts.includes(impact),
    ) ||
    summary.dangerousReasons.length > 0
  ) {
    return "requires_confirmation";
  }

  return "allowed";
}

export function isAllowedPlanDecision(
  decision: PlanDecision,
): decision is PlanDecision & { readonly outcome: "allowed" } {
  return decision.outcome === "allowed";
}

function planDecisionFor(
  draft: PlanDraft,
  outcome: PolicyOutcome,
  evaluatedAt: string,
): PlanDecision {
  const reason = reasonForOutcome(outcome);

  return {
    id: `${draft.id}:decision:${evaluatedAt}`,
    planId: draft.id,
    outcome,
    reason,
    evaluatedAt,
    risk: draft.riskSummary.risk,
    riskSummary: draft.riskSummary,
    policyRequirements: draft.policyRequirements,
    constraints: constraintsForOutcome(outcome),
    boundary: planBoundary,
  };
}

function blockedPlanDecision(
  reason: Extract<
    PlanDecisionReason,
    | "critical_plan_blocked_by_default"
    | "unknown_or_unclassified_plan"
    | "malformed_plan"
    | "invalid_planner_clock"
  >,
  risk: RiskLevel,
  riskSummary: PlanRiskSummary,
  policyRequirements: readonly PlanPolicyRequirement[],
  evaluatedAt: string,
): PlanDecision {
  return {
    id: `plan-decision:blocked:${evaluatedAt}`,
    outcome: "blocked",
    reason,
    evaluatedAt,
    risk,
    riskSummary,
    policyRequirements,
    constraints: ["fail-closed", "policy-engine-required", "no-execution"],
    boundary: planBoundary,
  };
}

function reasonForOutcome(outcome: PolicyOutcome): PlanDecisionReason {
  if (outcome === "blocked") {
    return "critical_plan_blocked_by_default";
  }

  if (outcome === "requires_confirmation") {
    return "fresh_confirmation_required_before_execution";
  }

  return "plan_allowed_for_policy_routing";
}

function constraintsForOutcome(outcome: PolicyOutcome): readonly string[] {
  const base = [
    "plan-only",
    "policy-engine-required-before-action-routing",
    "no-model-invocation",
    "no-adapter-invocation",
    "no-action-execution",
    "no-sensitive-persistence",
  ];

  if (outcome === "blocked") {
    return [...base, "fail-closed"];
  }

  if (outcome === "requires_confirmation") {
    return [...base, "fresh-user-confirmation-required-before-execution"];
  }

  return [...base, "evaluate-again-immediately-before-execution"];
}

function resolveStepOutcome(step: PlanStep): PolicyOutcome {
  return resolvePlanOutcome({
    risk: step.risk,
    maxSensitivity: step.sensitivity,
    dataBoundaries: [step.dataBoundary],
    retentions: [step.retention],
    impacts: [...step.impacts],
    dangerousReasons: [...step.dangerousReasons],
    stepCount: 1,
    policyEvaluationRequired: true,
  });
}

function emptyRiskSummary(): PlanRiskSummary {
  return {
    risk: "critical",
    maxSensitivity: "highly_sensitive",
    dataBoundaries: ["external"],
    retentions: ["expires_at"],
    impacts: [],
    dangerousReasons: [],
    stepCount: 0,
    policyEvaluationRequired: true,
  };
}

function readPlanSteps(
  record: Record<string, unknown>,
  field: string,
  mode: InterventionMode,
): readonly PlanStep[] {
  const rawSteps = readRequired(record, field);

  if (!Array.isArray(rawSteps)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan steps must be an array.",
    );
  }

  if (rawSteps.length === 0 && mode !== "stay-quiet") {
    throw new PlanValidationError(
      "malformed_plan",
      "Actionable plan drafts must include at least one step.",
    );
  }

  return rawSteps.map((step) => createPlanStep(step as PlanStepInput));
}

function readCapabilityRequirements(
  record: Record<string, unknown>,
  field: string,
): readonly PlanCapabilityRequirement[] {
  const value = record[field];

  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan capability requirements must be an array.",
    );
  }

  return value.map((item) =>
    createPlanCapabilityRequirement(item as PlanCapabilityRequirementInput),
  );
}

function uniqueCapabilities(
  capabilities: readonly PlanCapabilityRequirement[],
): readonly PlanCapabilityRequirement[] {
  const byId = new Map<string, PlanCapabilityRequirement>();

  for (const capability of capabilities) {
    byId.set(capability.id, capability);
  }

  return [...byId.values()];
}

function readActionImpacts(
  record: Record<string, unknown>,
  field: string,
): readonly ActionImpact[] {
  const value = readRequired(record, field);

  if (!Array.isArray(value)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan impacts must be an array.",
    );
  }

  return uniqueInVocabulary(
    value.map((impact) => {
      if (!isActionImpact(impact)) {
        throw new PlanValidationError(
          unknownOrUnclassifiedReason(impact),
          "Plan impacts must use known action impact classifications.",
        );
      }

      return impact;
    }),
    actionImpacts,
  );
}

function readDangerousReasons(
  record: Record<string, unknown>,
  field: string,
): readonly DangerousActionReason[] {
  const value = record[field];

  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan dangerous reasons must be an array.",
    );
  }

  return uniqueInVocabulary(
    value.map((reason) => {
      if (!isDangerousActionReason(reason)) {
        throw new PlanValidationError(
          unknownOrUnclassifiedReason(reason),
          "Plan dangerous reasons must use known classifications.",
        );
      }

      return reason;
    }),
    dangerousActionReasons,
  );
}

function readRiskLevel(
  record: Record<string, unknown>,
  field: string,
): RiskLevel {
  const value = readRequired(record, field);

  if (!isRiskLevel(value)) {
    throw new PlanValidationError(
      unknownOrUnclassifiedReason(value),
      "Plan risk must be low, medium, high, or critical.",
    );
  }

  return value;
}

function readDataSensitivity(
  record: Record<string, unknown>,
  field: string,
): DataSensitivity {
  const value = readRequired(record, field);

  if (!isDataSensitivity(value)) {
    throw new PlanValidationError(
      unknownOrUnclassifiedReason(value),
      "Plan sensitivity must use the shared sensitivity vocabulary.",
    );
  }

  return value;
}

function readDataBoundary(
  record: Record<string, unknown>,
  field: string,
): DataBoundary {
  const value = readRequired(record, field);

  if (!isDataBoundary(value)) {
    throw new PlanValidationError(
      unknownOrUnclassifiedReason(value),
      "Plan data boundary must use the shared data boundary vocabulary.",
    );
  }

  return value;
}

function readPermissionRetention(
  record: Record<string, unknown>,
  field: string,
): PermissionRetention {
  const value = readRequired(record, field);

  if (!isPermissionRetention(value)) {
    throw new PlanValidationError(
      unknownOrUnclassifiedReason(value),
      "Plan retention must use the shared retention vocabulary.",
    );
  }

  return value;
}

function readInterventionMode(
  record: Record<string, unknown>,
  field: string,
): InterventionMode {
  const value = readRequired(record, field);

  if (!interventionModes.includes(value as InterventionMode)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan intent mode must use the decision-engine intervention vocabulary.",
    );
  }

  return value as InterventionMode;
}

function readSequence(record: Record<string, unknown>, field: string): number {
  const value = readRequired(record, field);

  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan step sequence must be a non-negative integer.",
    );
  }

  return value;
}

function readTimestamp(record: Record<string, unknown>, field: string): string {
  const value = readNonEmptyString(record, field);

  if (!isTimestampString(value)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan timestamps must be parseable ISO 8601 strings.",
    );
  }

  return value;
}

function readNonEmptyString(
  record: Record<string, unknown>,
  field: string,
): string {
  const value = readRequired(record, field);

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan string fields must be non-empty.",
    );
  }

  return value;
}

function readOptionalNonEmptyString(
  record: Record<string, unknown>,
  field: string,
): string | undefined {
  const value = record[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new PlanValidationError(
      "malformed_plan",
      "Optional plan string fields must be non-empty when present.",
    );
  }

  return value;
}

function readRequired(record: Record<string, unknown>, field: string): unknown {
  if (!(field in record)) {
    throw new PlanValidationError("malformed_plan", "Plan field is missing.");
  }

  return record[field];
}

function requireRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new PlanValidationError(
      "malformed_plan",
      "Plan values must be objects.",
    );
  }

  return value as Record<string, unknown>;
}

function highestByRank<T extends string>(
  values: readonly T[],
  ranks: Readonly<Record<T, number>>,
): T {
  const first = values[0];

  if (first === undefined) {
    throw new PlanValidationError(
      "malformed_plan",
      "Ranked values are required.",
    );
  }

  return values.reduce((highest, value) =>
    ranks[value] > ranks[highest] ? value : highest,
  );
}

function uniqueSorted<T extends string>(
  values: readonly T[],
  ranks: Readonly<Record<T, number>>,
): readonly T[] {
  return [...new Set(values)].sort((left, right) => ranks[left] - ranks[right]);
}

function uniqueInVocabulary<T extends string>(
  values: readonly T[],
  vocabulary: readonly T[],
): readonly T[] {
  return vocabulary.filter((item) => values.includes(item));
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return riskLevels.includes(value as RiskLevel);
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

function isDangerousActionReason(
  value: unknown,
): value is DangerousActionReason {
  return dangerousActionReasons.includes(value as DangerousActionReason);
}

function unknownOrUnclassifiedReason(
  value: unknown,
): PlanValidationError["reason"] {
  return value === "unknown" || value === "unclassified"
    ? "unknown_or_unclassified_plan"
    : "malformed_plan";
}

function isTimestampString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function fallbackTimestamp(value: unknown): string {
  return typeof value === "string" && value.length > 0
    ? value
    : "1970-01-01T00:00:00.000Z";
}
