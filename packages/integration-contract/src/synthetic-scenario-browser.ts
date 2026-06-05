import {
  runSyntheticE2eScenarioMatrix,
  syntheticE2eDefaultOccurredAt,
} from "./synthetic-e2e-demo-runner.ts";
import type {
  SyntheticE2eActionKind,
  SyntheticE2eScenarioGrantState,
  SyntheticE2eScenarioName,
  SyntheticE2eScenarioSafetySummary,
  SyntheticE2eScenarioSummary,
} from "./synthetic-e2e-demo-runner.ts";

export const syntheticScenarioBrowserOrder = [
  "allowed",
  "requires_confirmation",
  "blocked",
  "revoked",
  "expired",
  "unknown/unclassified",
] as const satisfies readonly SyntheticE2eScenarioName[];

export interface SyntheticScenarioBrowserInput {
  readonly summaries?: readonly SyntheticE2eScenarioSummary[];
}

export interface SyntheticScenarioBrowserGrantSummary {
  readonly id: string;
  readonly state: SyntheticE2eScenarioGrantState;
  readonly scope: string;
  readonly purpose: string;
  readonly retention: SyntheticE2eScenarioSummary["actionGrantRetention"];
  readonly expiresAt?: string;
  readonly revokedAt?: string;
}

export interface SyntheticScenarioBrowserConfirmationReviewSummary {
  readonly policyOutcome: SyntheticE2eScenarioSummary["policyOutcome"];
  readonly confirmationRequired: boolean;
  readonly approvalDoesNotExecute: true;
  readonly approveIntentOnly: true;
  readonly denyIntentOnly: true;
  readonly revokeIntentOnly: true;
  readonly pauseIntentOnly: true;
  readonly receiptPreview?: SyntheticE2eScenarioSummary["receiptPreview"];
}

export interface SyntheticScenarioBrowserScenarioSummary {
  readonly id: SyntheticE2eScenarioName;
  readonly label: string;
  readonly description: string;
  readonly actionKind: SyntheticE2eActionKind;
  readonly policyOutcome: SyntheticE2eScenarioSummary["policyOutcome"];
  readonly dryRunStatus: SyntheticE2eScenarioSummary["dryRunStatus"];
  readonly executed: false;
  readonly retention: SyntheticE2eScenarioSummary["retention"];
  readonly grantState: SyntheticE2eScenarioGrantState;
  readonly grant: SyntheticScenarioBrowserGrantSummary;
  readonly confirmationReviewSummary: SyntheticScenarioBrowserConfirmationReviewSummary;
  readonly safetyBoundary: SyntheticE2eScenarioSafetySummary;
  readonly rawSensitiveContentIncluded: false;
  readonly performedEffectCount: number;
  readonly auditCount: number;
  readonly sourceSummary: "synthetic_fixtures_only";
  readonly originalSummary: SyntheticE2eScenarioSummary;
}

export interface SyntheticScenarioBrowserGroup {
  readonly id: SyntheticE2eScenarioName;
  readonly label: string;
  readonly scenarioIds: readonly SyntheticE2eScenarioName[];
}

export interface SyntheticScenarioBrowserModel {
  readonly id: "synthetic-scenario-browser";
  readonly title: "Synthetic scenario browser";
  readonly assembledAt: string;
  readonly dataSource: "synthetic_fixtures_only";
  readonly scenarioOrder: readonly SyntheticE2eScenarioName[];
  readonly scenarios: readonly SyntheticScenarioBrowserScenarioSummary[];
  readonly groups: readonly SyntheticScenarioBrowserGroup[];
  readonly safetyBoundary: SyntheticE2eScenarioSafetySummary;
  readonly realSensingAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly persistsSensitiveData: false;
  readonly transmitsSensitiveData: false;
}

export async function createSyntheticScenarioBrowserModel(
  input: SyntheticScenarioBrowserInput = {},
): Promise<SyntheticScenarioBrowserModel> {
  const summaries = input.summaries ?? (await runSyntheticE2eScenarioMatrix());

  return createSyntheticScenarioBrowserModelFromSummaries(summaries);
}

export function createSyntheticScenarioBrowserModelFromSummaries(
  summaries: readonly SyntheticE2eScenarioSummary[],
): SyntheticScenarioBrowserModel {
  const scenarios = syntheticScenarioBrowserOrder.map((scenarioName) => {
    const summary = summaries.find((row) => row.scenario === scenarioName);
    if (summary === undefined) {
      throw new Error(`Synthetic scenario missing from browser: ${scenarioName}`);
    }

    return toBrowserScenarioSummary(summary);
  });
  const [firstScenario] = scenarios;
  if (firstScenario === undefined) {
    throw new Error("Synthetic scenario browser requires at least one scenario.");
  }

  return {
    id: "synthetic-scenario-browser",
    title: "Synthetic scenario browser",
    assembledAt: syntheticE2eDefaultOccurredAt,
    dataSource: "synthetic_fixtures_only",
    scenarioOrder: [...syntheticScenarioBrowserOrder],
    scenarios,
    groups: scenarios.map((scenario) => ({
      id: scenario.id,
      label: scenario.label,
      scenarioIds: [scenario.id],
    })),
    safetyBoundary: firstScenario.safetyBoundary,
    realSensingAvailable: false,
    realActionExecutionAvailable: false,
    persistsSensitiveData: false,
    transmitsSensitiveData: false,
  };
}

function toBrowserScenarioSummary(
  row: SyntheticE2eScenarioSummary,
): SyntheticScenarioBrowserScenarioSummary {
  return {
    id: row.scenario,
    label: labelForScenario(row.scenario),
    description: row.description,
    actionKind: row.actionKind,
    policyOutcome: row.policyOutcome,
    dryRunStatus: row.dryRunStatus,
    executed: row.executed,
    retention: row.retention,
    grantState: row.actionGrantState,
    grant: {
      id: row.actionGrantId,
      state: row.actionGrantState,
      scope: row.actionGrantScope,
      purpose: row.actionGrantPurpose,
      retention: row.actionGrantRetention,
      ...(row.actionGrantExpiresAt === undefined
        ? {}
        : { expiresAt: row.actionGrantExpiresAt }),
      ...(row.actionGrantRevokedAt === undefined
        ? {}
        : { revokedAt: row.actionGrantRevokedAt }),
    },
    confirmationReviewSummary: {
      policyOutcome: row.confirmationReview.policyOutcome,
      confirmationRequired: row.confirmationReview.confirmationRequired,
      approvalDoesNotExecute: row.confirmationReview.approvalDoesNotExecute,
      approveIntentOnly: row.confirmationReview.approveIntentOnly,
      denyIntentOnly: row.confirmationReview.denyIntentOnly,
      revokeIntentOnly: row.confirmationReview.revokeIntentOnly,
      pauseIntentOnly: row.confirmationReview.pauseIntentOnly,
      ...(row.receiptPreview === undefined
        ? {}
        : { receiptPreview: row.receiptPreview }),
    },
    safetyBoundary: row.safetyBoundary,
    rawSensitiveContentIncluded: row.rawSensitiveContentIncluded,
    performedEffectCount: row.performedEffectCount,
    auditCount: row.auditCount,
    sourceSummary: "synthetic_fixtures_only",
    originalSummary: row,
  };
}

function labelForScenario(scenario: SyntheticE2eScenarioName): string {
  const labels: Readonly<Record<SyntheticE2eScenarioName, string>> = {
    allowed: "Allowed",
    requires_confirmation: "Requires confirmation",
    blocked: "Blocked",
    revoked: "Revoked grant",
    expired: "Expired grant",
    "unknown/unclassified": "Unknown/unclassified",
  };

  return labels[scenario];
}
