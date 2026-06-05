import {
  createSyntheticScenarioBrowserModel,
  syntheticScenarioBrowserOrder,
} from "../../packages/integration-contract/src/index.js";
import type {
  SyntheticScenarioBrowserModel,
  SyntheticScenarioBrowserScenarioSummary,
} from "../../packages/integration-contract/src/index.js";

export const syntheticScenarioBrowserModel: Promise<SyntheticScenarioBrowserModel> =
  createSyntheticScenarioBrowserModel();

export const syntheticScenarioBrowserScenarioOrder =
  syntheticScenarioBrowserOrder;

export const syntheticScenarioBrowserRows: Promise<
  readonly SyntheticScenarioBrowserScenarioSummary[]
> = syntheticScenarioBrowserModel.then((model) => model.scenarios);

export const syntheticScenarioBrowserCards = syntheticScenarioBrowserRows.then(
  (rows) =>
    rows.map((row) => ({
      id: row.id,
      label: row.label,
      policyOutcome: row.policyOutcome,
      dryRunStatus: row.dryRunStatus,
      executed: row.executed,
      retention: row.retention,
      grantState: row.grantState,
      confirmationRequired:
        row.confirmationReviewSummary.confirmationRequired,
      approvalDoesNotExecute:
        row.confirmationReviewSummary.approvalDoesNotExecute,
      safetyBoundary: row.safetyBoundary,
    })),
);
