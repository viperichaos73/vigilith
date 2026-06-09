import { createRuntimeReadinessGates } from "../../packages/core/src/index.js";
import {
  createRuntimeReadinessDashboardViewModel,
  renderRuntimeReadinessDashboardHtml,
  type RuntimeReadinessDashboardViewModel,
} from "../../packages/ui/src/index.js";

export const localReadinessDashboardModel: RuntimeReadinessDashboardViewModel =
  createRuntimeReadinessDashboardViewModel(createRuntimeReadinessGates());

export const localReadinessDashboardHtml =
  renderRuntimeReadinessDashboardHtml(localReadinessDashboardModel);

export const localReadinessDashboardSummary = {
  providerNeutral: localReadinessDashboardModel.providerNeutral,
  staticRendererOnly: localReadinessDashboardModel.staticRendererOnly,
  localOnly: localReadinessDashboardModel.localOnly,
  canAcceptFutureWork: localReadinessDashboardModel.canAcceptFutureWork,
  gateCount: localReadinessDashboardModel.gateCount,
  unavailableGateCount:
    localReadinessDashboardModel.unavailableGateCount,
  milestoneSummary: localReadinessDashboardModel.milestoneSummary,
  milestoneStageCounts: localReadinessDashboardModel.milestoneStageCounts,
  everyMilestoneMapStartsUnavailable:
    localReadinessDashboardModel.milestoneSummaries.every(
      (summary) =>
        summary.currentStage === "unavailable" &&
        summary.nextStage === "contract_ready" &&
        summary.integrationReady === false,
    ),
  everyMilestoneMapHasMissingConditions:
    localReadinessDashboardModel.milestoneSummaries.every(
      (summary) => summary.nextMissingCriticalConditions.length > 0,
    ),
  everyGateHasMissingRequirements:
    localReadinessDashboardModel.gates.every(
      (gate) => gate.missingRequirements.length > 0,
    ),
  everyGateHasVisibleControls:
    localReadinessDashboardModel.gates.every(
      (gate) => gate.visibleControls.length > 0,
    ),
  everyGateHasPolicyAuditRetention:
    localReadinessDashboardModel.gates.every(
      (gate) =>
        gate.policyRequirements.length > 0 &&
        gate.auditRequirements.length > 0 &&
        gate.retentionRequirements.length > 0,
    ),
  failClosedReasons: localReadinessDashboardModel.failClosedStates.map(
    (state) => state.reason,
  ),
} as const;
