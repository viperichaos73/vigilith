import { runSyntheticE2eDemo } from "../../packages/integration-contract/src/index.js";
import {
  renderInteractiveDevUiShellHtml,
  type UiStateModel,
} from "../../packages/ui/src/index.js";

export const localInteractiveDevUiShellState: Promise<UiStateModel> =
  runSyntheticE2eDemo();

export const localInteractiveDevUiShellHtml =
  localInteractiveDevUiShellState.then((state) =>
    renderInteractiveDevUiShellHtml(state),
  );

export const localInteractiveDevUiShellSummary =
  localInteractiveDevUiShellState.then(
    (state) =>
      ({
        dataSource: state.safetyBoundary.dataSource,
        realSensingAvailable: state.safetyBoundary.realSensingAvailable,
        realActionExecutionAvailable:
          state.safetyBoundary.realActionExecutionAvailable,
        persistsSensitiveData: state.safetyBoundary.persistsSensitiveData,
        transmitsSensitiveData: state.safetyBoundary.transmitsSensitiveData,
        approvalDoesNotExecute: state.permissionPrompts.every(
          (prompt) => prompt.approvalDoesNotExecute,
        ),
        confirmationControlsEmitIntentOnly: state.confirmationReviews.every(
          (review) =>
            review.controls.approve.behavior === "emit_intent_only" &&
            review.controls.deny.behavior === "emit_intent_only" &&
            review.controls.revoke.behavior === "emit_intent_only" &&
            review.controls.pause.behavior === "emit_intent_only",
        ),
        wouldExecute: state.dryRunAction.wouldExecute,
        performedEffectCount: state.dryRunAction.performedEffects.length,
      }) as const,
  );
