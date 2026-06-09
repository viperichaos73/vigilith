import {
  createRuntimeReadinessGates,
  runtimeReadinessCapabilities,
  stopRuntimeReadinessGates,
  type RuntimeReadinessBlockReason,
  type RuntimeReadinessCapability,
  type RuntimeReadinessGatesModel,
  type RuntimeReadinessNoRuntimeApiBoundary,
  type RuntimeReadinessStatus,
} from "@vigilith/core";
import {
  mockAgentKernelInspectorModel,
  type AgentKernelInspectorModel,
  type ConfirmationReviewIntentType,
} from "@vigilith/ui";
import {
  createDesktopAppShell,
  type DesktopAppShellModel,
  type DesktopControlIntent,
  type DesktopExperienceState,
  type DesktopPreviewSurface,
} from "./app-shell.ts";
import type {
  DesktopRuntimeBoundaryModel,
  DesktopRuntimeBoundaryStatus,
} from "./runtime-boundary.ts";

export type DesktopKernelPreviewShellState =
  | "active"
  | "preview"
  | "paused"
  | "revoked"
  | "blocked";

export interface DesktopKernelPreviewShellOptions {
  readonly state?: DesktopKernelPreviewShellState;
  readonly currentPreviewSurface?: DesktopPreviewSurface;
  readonly agentKernelInspector?: AgentKernelInspectorModel;
}

export interface DesktopKernelPreviewCapabilityReadinessSummary {
  readonly capability: RuntimeReadinessCapability;
  readonly readinessStatus: RuntimeReadinessStatus;
  readonly canAcceptFutureWork: boolean;
  readonly blockReasons: readonly RuntimeReadinessBlockReason[];
  readonly missingRequirementCount: number;
  readonly visibleControlRequirementCount: number;
  readonly policyRequirementCount: number;
  readonly auditRequirementCount: number;
  readonly retentionRequirementCount: number;
}

export interface DesktopKernelReadinessSummaryModel {
  readonly kind: "desktop_kernel_readiness_summary";
  readonly gates: RuntimeReadinessGatesModel;
  readonly capabilities: readonly DesktopKernelPreviewCapabilityReadinessSummary[];
  readonly canAcceptFutureWork: boolean;
  readonly runtimeApiBoundary: RuntimeReadinessNoRuntimeApiBoundary;
  readonly summary: string;
}

export interface DesktopKernelPreviewWorkAcceptanceModel {
  readonly desktopRuntimeCanAcceptFutureWork: boolean;
  readonly readinessGatesCanAcceptFutureWork: boolean;
  readonly canAcceptFutureWork: boolean;
  readonly failClosed: boolean;
}

export type DesktopKernelPreviewControlIntent =
  | DesktopControlIntent
  | ConfirmationReviewIntentType
  | "review_audit_requested";

export interface DesktopKernelPreviewControlModel {
  readonly id: string;
  readonly source: "desktop_shell" | "agent_kernel_inspector";
  readonly label: string;
  readonly behavior: "emit_intent_only";
  readonly intent: DesktopKernelPreviewControlIntent;
  readonly visible: true;
  readonly enabled: boolean;
  readonly approvalDoesNotExecute: true;
  readonly wouldExecuteAction: false;
}

export interface DesktopKernelPreviewShellContract {
  readonly kind: "desktop_kernel_preview_shell_contract";
  readonly state: DesktopKernelPreviewShellState;
  readonly currentPreviewSurface: DesktopPreviewSurface;
  readonly appShell: DesktopAppShellModel<AgentKernelInspectorModel>;
  readonly agentKernelInspector: AgentKernelInspectorModel;
  readonly readinessSummary: DesktopKernelReadinessSummaryModel;
  readonly runtimeBoundary: DesktopRuntimeBoundaryModel;
  readonly workAcceptance: DesktopKernelPreviewWorkAcceptanceModel;
  readonly controls: readonly DesktopKernelPreviewControlModel[];
  readonly canExecuteActions: false;
  readonly canAcceptFutureWork: boolean;
}

export function createDesktopKernelPreviewShell(
  options: DesktopKernelPreviewShellOptions = {},
): DesktopKernelPreviewShellContract {
  const state = options.state ?? "preview";
  const agentKernelInspector =
    options.agentKernelInspector ?? mockAgentKernelInspectorModel;
  const appShell = createDesktopAppShell(agentKernelInspector, {
    ...appShellOptionsForKernelPreviewState(state),
    currentPreviewSurface:
      options.currentPreviewSurface ?? previewSurfaceForKernelPreviewState(state),
  });
  const readinessSummary = createDesktopKernelReadinessSummary(
    readinessGatesForKernelPreviewState(state),
  );
  const desktopRuntimeCanAcceptFutureWork =
    appShell.runtimeBoundary.workGate.canAcceptFutureWork;
  const readinessGatesCanAcceptFutureWork =
    readinessSummary.canAcceptFutureWork;
  const canAcceptFutureWork =
    desktopRuntimeCanAcceptFutureWork && readinessGatesCanAcceptFutureWork;
  const workAcceptance = {
    desktopRuntimeCanAcceptFutureWork,
    readinessGatesCanAcceptFutureWork,
    canAcceptFutureWork,
    failClosed: !canAcceptFutureWork,
  } satisfies DesktopKernelPreviewWorkAcceptanceModel;

  return {
    kind: "desktop_kernel_preview_shell_contract",
    state,
    currentPreviewSurface: appShell.currentPreviewSurface,
    appShell,
    agentKernelInspector,
    readinessSummary,
    runtimeBoundary: appShell.runtimeBoundary,
    workAcceptance,
    controls: createKernelPreviewControls(appShell, agentKernelInspector),
    canExecuteActions: false,
    canAcceptFutureWork,
  };
}

export function createDesktopKernelReadinessSummary(
  gates: RuntimeReadinessGatesModel = createRuntimeReadinessGates(),
): DesktopKernelReadinessSummaryModel {
  return {
    kind: "desktop_kernel_readiness_summary",
    gates,
    capabilities: runtimeReadinessCapabilities.map((capability) =>
      summarizeReadinessCapability(capability, gates),
    ),
    canAcceptFutureWork: gates.canAcceptFutureWork,
    runtimeApiBoundary: gates.runtimeApiBoundary,
    summary: gates.summary,
  };
}

function appShellOptionsForKernelPreviewState(
  state: DesktopKernelPreviewShellState,
): {
  readonly experienceState: DesktopExperienceState;
  readonly runtimeBoundaryStatus: DesktopRuntimeBoundaryStatus;
  readonly permissionRevoked: boolean;
} {
  const optionsByState: Readonly<
    Record<
      DesktopKernelPreviewShellState,
      {
        readonly experienceState: DesktopExperienceState;
        readonly runtimeBoundaryStatus: DesktopRuntimeBoundaryStatus;
        readonly permissionRevoked: boolean;
      }
    >
  > = {
    active: {
      experienceState: "active",
      runtimeBoundaryStatus: "synthetic",
      permissionRevoked: false,
    },
    preview: {
      experienceState: "review_required",
      runtimeBoundaryStatus: "preview",
      permissionRevoked: false,
    },
    paused: {
      experienceState: "paused",
      runtimeBoundaryStatus: "paused",
      permissionRevoked: false,
    },
    revoked: {
      experienceState: "revoked",
      runtimeBoundaryStatus: "synthetic",
      permissionRevoked: true,
    },
    blocked: {
      experienceState: "blocked",
      runtimeBoundaryStatus: "blocked",
      permissionRevoked: false,
    },
  };

  return optionsByState[state];
}

function previewSurfaceForKernelPreviewState(
  state: DesktopKernelPreviewShellState,
): DesktopPreviewSurface {
  if (state === "active") {
    return "interactive";
  }

  if (state === "preview") {
    return "agent_kernel";
  }

  return "synthetic";
}

function readinessGatesForKernelPreviewState(
  state: DesktopKernelPreviewShellState,
): RuntimeReadinessGatesModel {
  const gates = createRuntimeReadinessGates();

  if (state === "paused") {
    return stopRuntimeReadinessGates(gates, "pause");
  }

  if (state === "revoked") {
    return stopRuntimeReadinessGates(gates, "revoke");
  }

  if (state === "blocked") {
    return stopRuntimeReadinessGates(gates, "blocked");
  }

  return gates;
}

function summarizeReadinessCapability(
  capability: RuntimeReadinessCapability,
  gates: RuntimeReadinessGatesModel,
): DesktopKernelPreviewCapabilityReadinessSummary {
  const gate = gates.gates[capability];

  return {
    capability,
    readinessStatus: gate.readinessStatus,
    canAcceptFutureWork: gate.canAcceptFutureWork,
    blockReasons: gate.blockReasons,
    missingRequirementCount: gate.missingRequirements.length,
    visibleControlRequirementCount: gate.visibleControlsRequired.length,
    policyRequirementCount: gate.policyRequirements.length,
    auditRequirementCount: gate.auditRequirements.length,
    retentionRequirementCount: gate.retentionRequirements.length,
  };
}

function createKernelPreviewControls(
  appShell: DesktopAppShellModel<AgentKernelInspectorModel>,
  agentKernelInspector: AgentKernelInspectorModel,
): readonly DesktopKernelPreviewControlModel[] {
  const appControls = appShell.controls.map((control) => ({
    id: control.id,
    source: "desktop_shell" as const,
    label: control.label,
    behavior: control.behavior,
    intent: control.intent,
    visible: true as const,
    enabled: true,
    approvalDoesNotExecute: true as const,
    wouldExecuteAction: false as const,
  }));
  const reviewControls = Object.entries(agentKernelInspector.reviewControls).map(
    ([id, control]) => ({
      id,
      source: "agent_kernel_inspector" as const,
      label: control.label,
      behavior: control.behavior,
      intent: control.intentType,
      visible: control.visible,
      enabled: control.enabled,
      approvalDoesNotExecute: control.approvalDoesNotExecute,
      wouldExecuteAction: control.wouldExecuteAction,
    }),
  );

  return [...appControls, ...reviewControls];
}
