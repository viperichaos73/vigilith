import { runSyntheticE2eDemo } from "../../packages/integration-contract/src/index.js";
import { renderSyntheticDevUiHtml } from "../../packages/ui/src/index.js";
import type { UiStateModel } from "../../packages/ui/src/index.js";

export const localSyntheticDevUiState: Promise<UiStateModel> =
  runSyntheticE2eDemo();

export const localSyntheticDevUiHtml = localSyntheticDevUiState.then((state) =>
  renderSyntheticDevUiHtml(state),
);

export const localSyntheticDevUiSummary = localSyntheticDevUiState.then(
  (state) =>
    ({
      dataSource: state.safetyBoundary.dataSource,
      realSensingAvailable: state.safetyBoundary.realSensingAvailable,
      realActionExecutionAvailable:
        state.safetyBoundary.realActionExecutionAvailable,
      approvalDoesNotExecute: state.permissionPrompts.every(
        (prompt) => prompt.approvalDoesNotExecute,
      ),
      wouldExecute: state.dryRunAction.wouldExecute,
      performedEffectCount: state.dryRunAction.performedEffects.length,
      sectionCount: 8,
    }) as const,
);
