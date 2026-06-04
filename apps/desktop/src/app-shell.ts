export type DesktopExperienceState =
  | "paused"
  | "active"
  | "review_required"
  | "blocked";

export type DesktopControlIntent =
  | "pause_requested"
  | "resume_requested"
  | "review_permissions_requested"
  | "review_audit_requested";

export interface DesktopControlModel {
  readonly id: "pause" | "review_permissions" | "review_audit_log";
  readonly label: string;
  readonly behavior: "emit_intent_only";
  readonly intent: DesktopControlIntent;
  readonly visibility: "always";
}

export interface DesktopSafetyDisclosureModel {
  readonly title: "Synthetic placeholder only";
  readonly summary: string;
  readonly realSensingAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly usesSyntheticStateOnly: true;
}

export interface DesktopAppShellModel<TUiState = unknown> {
  readonly appName: "Vigilith";
  readonly mode: "placeholder";
  readonly experienceState: DesktopExperienceState;
  readonly banner: string;
  readonly safetyDisclosure: DesktopSafetyDisclosureModel;
  readonly uiState: TUiState;
  readonly controls: readonly DesktopControlModel[];
  readonly canExecuteActions: false;
}

export function createDesktopAppShell<TUiState>(
  uiState: TUiState,
  experienceState: DesktopExperienceState = "active",
): DesktopAppShellModel<TUiState> {
  return {
    appName: "Vigilith",
    mode: "placeholder",
    experienceState,
    banner: createBanner(experienceState),
    safetyDisclosure: {
      title: "Synthetic placeholder only",
      summary:
        "No real sensing, persistence, transmission, or action execution is connected.",
      realSensingAvailable: false,
      realActionExecutionAvailable: false,
      usesSyntheticStateOnly: true,
    },
    uiState,
    controls: [
      {
        id: "pause",
        label: experienceState === "paused" ? "Resume synthetic demo" : "Pause",
        behavior: "emit_intent_only",
        intent:
          experienceState === "paused" ? "resume_requested" : "pause_requested",
        visibility: "always",
      },
      {
        id: "review_permissions",
        label: "Review permissions",
        behavior: "emit_intent_only",
        intent: "review_permissions_requested",
        visibility: "always",
      },
      {
        id: "review_audit_log",
        label: "Review audit log",
        behavior: "emit_intent_only",
        intent: "review_audit_requested",
        visibility: "always",
      },
    ],
    canExecuteActions: false,
  };
}

function createBanner(experienceState: DesktopExperienceState): string {
  const stateSummary: Readonly<Record<DesktopExperienceState, string>> = {
    paused: "Synthetic ambient processing is paused.",
    active: "Synthetic ambient flow is active.",
    review_required: "A synthetic suggestion requires review.",
    blocked: "A synthetic proposal is blocked.",
  };

  return `${stateSummary[experienceState]} No sensing or actions are available.`;
}
