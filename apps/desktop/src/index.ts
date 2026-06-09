export {
  createDesktopAppShell,
  type DesktopControlIntent,
  type DesktopAppShellOptions,
  type DesktopAppShellModel,
  type DesktopControlModel,
  type DesktopExperienceState,
  type DesktopPreviewSurface,
  type DesktopSafetyDisclosureModel,
} from "./app-shell.js";
export {
  createDesktopRuntimePlaceholder,
  type BlockedDesktopCapability,
  type DesktopRuntimePlaceholder,
} from "./desktop-runtime-placeholder.js";
export {
  canDesktopRuntimeAcceptFutureWork,
  createDesktopRuntimeBoundary,
  desktopRuntimeNoRealCapabilityFlags,
  stopDesktopRuntimeBoundary,
  type DesktopRuntimeAcceptedWorkKind,
  type DesktopRuntimeBoundaryInput,
  type DesktopRuntimeBoundaryModel,
  type DesktopRuntimeBoundaryOptions,
  type DesktopRuntimeBoundaryStatus,
  type DesktopRuntimeCapabilityFlags,
  type DesktopRuntimeControlContractModel,
  type DesktopRuntimeStopReason,
  type DesktopRuntimeWorkBlockReason,
  type DesktopRuntimeWorkGateModel,
} from "./runtime-boundary.ts";
export {
  createDesktopKernelPreviewShell,
  createDesktopKernelReadinessSummary,
  type DesktopKernelPreviewCapabilityReadinessSummary,
  type DesktopKernelPreviewControlIntent,
  type DesktopKernelPreviewControlModel,
  type DesktopKernelPreviewShellContract,
  type DesktopKernelPreviewShellOptions,
  type DesktopKernelPreviewShellState,
  type DesktopKernelPreviewWorkAcceptanceModel,
  type DesktopKernelReadinessSummaryModel,
} from "./kernel-preview-shell.js";
export {
  desktopSecurityNotes,
  type DesktopSecurityNote,
} from "./security-notes.js";
export {
  createSyntheticAmbientFlow,
  type SyntheticAmbientFlow,
  type SyntheticEventCandidate,
} from "./synthetic-ambient-flow.js";
export { createSyntheticAmbientDesktopDemo } from "./synthetic-ambient-desktop-demo.js";

export const desktopAppStatus = {
  implemented: false,
  runtime: "placeholder",
  framework: "unselected",
  realCapabilitiesEnabled: false,
  runtimeBoundaryStatuses: [
    "synthetic",
    "preview",
    "real_unavailable",
    "paused",
    "blocked",
  ],
} as const;
