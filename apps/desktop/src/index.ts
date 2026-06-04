export {
  createDesktopAppShell,
  type DesktopControlIntent,
  type DesktopAppShellModel,
  type DesktopControlModel,
  type DesktopExperienceState,
  type DesktopSafetyDisclosureModel,
} from "./app-shell.js";
export {
  createDesktopRuntimePlaceholder,
  type BlockedDesktopCapability,
  type DesktopRuntimePlaceholder,
} from "./desktop-runtime-placeholder.js";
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
} as const;
