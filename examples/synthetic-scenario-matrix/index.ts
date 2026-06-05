import {
  runSyntheticE2eScenarioMatrix,
  syntheticE2eScenarioMatrix,
} from "../../packages/integration-contract/src/index.js";
import type {
  SyntheticE2eScenarioSummary,
} from "../../packages/integration-contract/src/index.js";

export const syntheticScenarioDefinitions = syntheticE2eScenarioMatrix;

export const syntheticScenarioMatrixSummary: Promise<
  readonly SyntheticE2eScenarioSummary[]
> = runSyntheticE2eScenarioMatrix();

export const syntheticScenarioPolicyOutcomes =
  syntheticScenarioMatrixSummary.then((rows) =>
    rows.map((row) => ({
      scenario: row.scenario,
      policyOutcome: row.policyOutcome,
      dryRunStatus: row.dryRunStatus,
      executed: row.executed,
      retention: row.retention,
      actionGrantState: row.actionGrantState,
      approvalDoesNotExecute:
        row.confirmationReview.approvalDoesNotExecute,
      receiptPreviewWouldExecute:
        row.receiptPreview?.wouldExecute ?? false,
      auditCount: row.auditCount,
      safetyBoundary: row.safetyBoundary,
    })),
  );
