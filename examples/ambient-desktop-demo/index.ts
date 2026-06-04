import { createSyntheticAmbientDesktopDemo } from "../../apps/desktop/src/index.js";

export const ambientDesktopDemo = createSyntheticAmbientDesktopDemo();

export const ambientDesktopDemoSummary = {
  source: ambientDesktopDemo.flow.dataSource,
  shellState: ambientDesktopDemo.shell.experienceState,
  realSensingAvailable:
    ambientDesktopDemo.flow.uiState.safetyBoundary.realSensingAvailable,
  realActionExecutionAvailable:
    ambientDesktopDemo.flow.uiState.safetyBoundary
      .realActionExecutionAvailable,
  grantCount: ambientDesktopDemo.flow.uiState.permissionPanel.grants.length,
  omittedContextCount:
    ambientDesktopDemo.flow.contextSnapshot.omittedContext.length,
  rawSensitiveContentIncluded:
    ambientDesktopDemo.flow.contextSnapshot.rawSensitiveContentIncluded,
  eventReason: ambientDesktopDemo.flow.eventCandidate.reason,
  policyOutcome: ambientDesktopDemo.flow.policyDecision.outcome,
  dryRunStatus: ambientDesktopDemo.flow.dryRunAction.status,
  performedEffectCount: ambientDesktopDemo.flow.performedEffects.length,
  auditItemCount: ambientDesktopDemo.flow.auditTimeline.items.length,
} as const;
