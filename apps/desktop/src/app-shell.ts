import {
  createDesktopRuntimeBoundary,
  type DesktopRuntimeBoundaryModel,
  type DesktopRuntimeBoundaryStatus,
} from "./runtime-boundary.ts";

export type DesktopExperienceState =
  | "paused"
  | "active"
  | "review_required"
  | "real_unavailable"
  | "revoked"
  | "blocked";

export type DesktopPreviewSurface =
  | "interactive"
  | "agent_kernel"
  | "synthetic";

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
  readonly realAdapterIoAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly usesSyntheticStateOnly: true;
}

export interface DesktopAppShellOptions {
  readonly experienceState?: DesktopExperienceState;
  readonly runtimeBoundaryStatus?: DesktopRuntimeBoundaryStatus;
  readonly permissionRevoked?: boolean;
  readonly currentPreviewSurface?: DesktopPreviewSurface;
}

export interface DesktopAppShellModel<TUiState = unknown> {
  readonly appName: "Vigilith";
  readonly mode: "placeholder";
  readonly experienceState: DesktopExperienceState;
  readonly currentPreviewSurface: DesktopPreviewSurface;
  readonly runtimeBoundary: DesktopRuntimeBoundaryModel;
  readonly banner: string;
  readonly safetyDisclosure: DesktopSafetyDisclosureModel;
  readonly uiState: TUiState;
  readonly controls: readonly DesktopControlModel[];
  readonly canExecuteActions: false;
  readonly canAcceptFutureWork: boolean;
}

export function createDesktopAppShell<TUiState>(
  uiState: TUiState,
  experienceStateOrOptions: DesktopExperienceState | DesktopAppShellOptions =
    "active",
): DesktopAppShellModel<TUiState> {
  const options = normalizeAppShellOptions(experienceStateOrOptions);
  const runtimeBoundary = createDesktopRuntimeBoundary({
    status: options.runtimeBoundaryStatus,
    permissionRevoked: options.permissionRevoked,
  });

  return {
    appName: "Vigilith",
    mode: "placeholder",
    experienceState: options.experienceState,
    currentPreviewSurface: options.currentPreviewSurface,
    runtimeBoundary,
    banner: createBanner(options.experienceState, runtimeBoundary),
    safetyDisclosure: {
      title: "Synthetic placeholder only",
      summary:
        "No real sensing, adapter I/O, persistence, transmission, or action execution is connected.",
      realSensingAvailable: false,
      realAdapterIoAvailable: false,
      realActionExecutionAvailable: false,
      usesSyntheticStateOnly: true,
    },
    uiState,
    controls: [
      {
        id: "pause",
        label:
          options.experienceState === "paused"
            ? "Resume synthetic demo"
            : "Pause",
        behavior: "emit_intent_only",
        intent:
          options.experienceState === "paused"
            ? "resume_requested"
            : "pause_requested",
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
    canAcceptFutureWork: runtimeBoundary.workGate.canAcceptFutureWork,
  };
}

function createBanner(
  experienceState: DesktopExperienceState,
  runtimeBoundary: DesktopRuntimeBoundaryModel,
): string {
  const stateSummary: Readonly<Record<DesktopExperienceState, string>> = {
    paused: "Synthetic ambient processing is paused.",
    active: "Synthetic ambient flow is active.",
    review_required: "A synthetic suggestion requires review.",
    real_unavailable: "Real desktop runtime is unavailable.",
    revoked: "Synthetic runtime permission was revoked.",
    blocked: "A synthetic proposal is blocked.",
  };

  return `${stateSummary[experienceState]} ${runtimeBoundary.workGate.summary}`;
}

function normalizeAppShellOptions(
  input: DesktopExperienceState | DesktopAppShellOptions,
): Required<DesktopAppShellOptions> {
  if (typeof input === "string") {
    return {
      experienceState: input,
      runtimeBoundaryStatus: runtimeBoundaryStatusForExperienceState(input),
      permissionRevoked: input === "revoked",
      currentPreviewSurface: previewSurfaceForExperienceState(input),
    };
  }

  const runtimeBoundaryStatus =
    input.runtimeBoundaryStatus ??
    runtimeBoundaryStatusForExperienceState(input.experienceState ?? "active");
  const permissionRevoked =
    input.permissionRevoked ?? input.experienceState === "revoked";
  const experienceState =
    input.experienceState ??
    experienceStateForRuntimeBoundaryStatus(
      runtimeBoundaryStatus,
      permissionRevoked,
    );

  return {
    experienceState,
    runtimeBoundaryStatus,
    permissionRevoked,
    currentPreviewSurface:
      input.currentPreviewSurface ?? previewSurfaceForExperienceState(experienceState),
  };
}

function runtimeBoundaryStatusForExperienceState(
  experienceState: DesktopExperienceState,
): DesktopRuntimeBoundaryStatus {
  const statusByExperienceState: Readonly<
    Record<DesktopExperienceState, DesktopRuntimeBoundaryStatus>
  > = {
    paused: "paused",
    active: "synthetic",
    review_required: "preview",
    real_unavailable: "real_unavailable",
    revoked: "synthetic",
    blocked: "blocked",
  };

  return statusByExperienceState[experienceState];
}

function experienceStateForRuntimeBoundaryStatus(
  runtimeBoundaryStatus: DesktopRuntimeBoundaryStatus,
  permissionRevoked: boolean,
): DesktopExperienceState {
  if (permissionRevoked) {
    return "revoked";
  }

  const experienceStateByStatus: Readonly<
    Record<DesktopRuntimeBoundaryStatus, DesktopExperienceState>
  > = {
    synthetic: "active",
    preview: "review_required",
    real_unavailable: "real_unavailable",
    paused: "paused",
    blocked: "blocked",
  };

  return experienceStateByStatus[runtimeBoundaryStatus];
}

function previewSurfaceForExperienceState(
  experienceState: DesktopExperienceState,
): DesktopPreviewSurface {
  if (experienceState === "active") {
    return "interactive";
  }

  if (experienceState === "review_required") {
    return "agent_kernel";
  }

  return "synthetic";
}
