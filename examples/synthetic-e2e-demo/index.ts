import {
  runSyntheticE2eDemo,
  runSyntheticE2eDemoResult,
} from "../../packages/integration-contract/src/index.js";
import type {
  SyntheticE2eDemoResult,
} from "../../packages/integration-contract/src/index.js";
import type { UiStateModel } from "../../packages/ui/src/index.js";

export const syntheticE2eDemoUiState: Promise<UiStateModel> =
  runSyntheticE2eDemo();

export const syntheticE2eDemoResult: Promise<SyntheticE2eDemoResult> =
  runSyntheticE2eDemoResult();

export const syntheticE2eDemoSummary = syntheticE2eDemoResult.then((result) => ({
  source: result.dataSource,
  observationCount: result.fixtureFlow.observations.length,
  eventCount: result.fixtureFlow.eventCandidates.length,
  policyOutcome: result.actionResult.policyDecision.outcome,
  actionStatus: result.actionResult.status,
  executed: result.actionResult.executed,
  executionMode: result.actionResult.executionPlan.executionMode,
  realSensingAvailable: result.safetyBoundary.realSensingAvailable,
  realActionExecutionAvailable:
    result.safetyBoundary.realActionExecutionAvailable,
  persistsSensitiveData: result.safetyBoundary.persistsSensitiveData,
  transmitsSensitiveData: result.safetyBoundary.transmitsSensitiveData,
  rawSensitiveContentIncluded:
    result.uiState.contextSnapshot.rawSensitiveContentIncluded,
  performedEffectCount: result.uiState.dryRunAction.performedEffects.length,
  auditItemCount: result.uiState.auditTimeline.items.length,
}));
