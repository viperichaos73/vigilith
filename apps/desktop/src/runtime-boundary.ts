export type DesktopRuntimeBoundaryStatus =
  | "synthetic"
  | "preview"
  | "real_unavailable"
  | "paused"
  | "blocked";

export type DesktopRuntimeAcceptedWorkKind =
  | "synthetic_fixture"
  | "preview_only";

export type DesktopRuntimeWorkBlockReason =
  | "real_runtime_unavailable"
  | "runtime_paused"
  | "permission_revoked"
  | "policy_blocked";

export type DesktopRuntimeStopReason = "pause" | "revoke" | "blocked";

export interface DesktopRuntimeCapabilityFlags {
  readonly realSensingAvailable: false;
  readonly realAdapterIoAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly screenCaptureAvailable: false;
  readonly messageAccessAvailable: false;
  readonly audioCaptureAvailable: false;
  readonly videoCaptureAvailable: false;
  readonly deviceStateAccessAvailable: false;
  readonly credentialAccessAvailable: false;
  readonly tokenBalanceAccessAvailable: false;
  readonly sensitiveDataPersistenceAvailable: false;
  readonly networkTransmissionAvailable: false;
}

export interface DesktopRuntimeWorkGateModel {
  readonly canAcceptFutureWork: boolean;
  readonly acceptedWorkKinds: readonly DesktopRuntimeAcceptedWorkKind[];
  readonly blockReasons: readonly DesktopRuntimeWorkBlockReason[];
  readonly policyRequiredBeforeExecution: true;
  readonly summary: string;
}

export interface DesktopRuntimeControlContractModel {
  readonly controlsEmitIntentOnly: true;
  readonly confirmationCannotExecuteAction: true;
  readonly policyRequiredBeforeExecution: true;
}

export interface DesktopRuntimeBoundaryModel {
  readonly kind: "desktop_runtime_boundary";
  readonly status: DesktopRuntimeBoundaryStatus;
  readonly summary: string;
  readonly permissionRevoked: boolean;
  readonly capabilities: DesktopRuntimeCapabilityFlags;
  readonly workGate: DesktopRuntimeWorkGateModel;
  readonly controlContract: DesktopRuntimeControlContractModel;
}

export interface DesktopRuntimeBoundaryOptions {
  readonly status?: DesktopRuntimeBoundaryStatus;
  readonly permissionRevoked?: boolean;
}

export type DesktopRuntimeBoundaryInput =
  | DesktopRuntimeBoundaryStatus
  | DesktopRuntimeBoundaryOptions;

export const desktopRuntimeNoRealCapabilityFlags = {
  realSensingAvailable: false,
  realAdapterIoAvailable: false,
  realActionExecutionAvailable: false,
  screenCaptureAvailable: false,
  messageAccessAvailable: false,
  audioCaptureAvailable: false,
  videoCaptureAvailable: false,
  deviceStateAccessAvailable: false,
  credentialAccessAvailable: false,
  tokenBalanceAccessAvailable: false,
  sensitiveDataPersistenceAvailable: false,
  networkTransmissionAvailable: false,
} as const satisfies DesktopRuntimeCapabilityFlags;

export function createDesktopRuntimeBoundary(
  input: DesktopRuntimeBoundaryInput = "real_unavailable",
): DesktopRuntimeBoundaryModel {
  const options = normalizeRuntimeBoundaryInput(input);

  return {
    kind: "desktop_runtime_boundary",
    status: options.status,
    summary: createRuntimeBoundarySummary(options.status),
    permissionRevoked: options.permissionRevoked,
    capabilities: desktopRuntimeNoRealCapabilityFlags,
    workGate: createRuntimeWorkGate(options.status, options.permissionRevoked),
    controlContract: {
      controlsEmitIntentOnly: true,
      confirmationCannotExecuteAction: true,
      policyRequiredBeforeExecution: true,
    },
  };
}

export function canDesktopRuntimeAcceptFutureWork(
  boundary: DesktopRuntimeBoundaryModel,
): boolean {
  return boundary.workGate.canAcceptFutureWork;
}

export function stopDesktopRuntimeBoundary(
  boundary: DesktopRuntimeBoundaryModel,
  reason: DesktopRuntimeStopReason,
): DesktopRuntimeBoundaryModel {
  if (reason === "pause") {
    return createDesktopRuntimeBoundary({
      status: "paused",
      permissionRevoked: boundary.permissionRevoked,
    });
  }

  if (reason === "revoke") {
    return createDesktopRuntimeBoundary({
      status: boundary.status,
      permissionRevoked: true,
    });
  }

  return createDesktopRuntimeBoundary({
    status: "blocked",
    permissionRevoked: boundary.permissionRevoked,
  });
}

function normalizeRuntimeBoundaryInput(
  input: DesktopRuntimeBoundaryInput,
): Required<DesktopRuntimeBoundaryOptions> {
  if (typeof input === "string") {
    return {
      status: input,
      permissionRevoked: false,
    };
  }

  return {
    status: input.status ?? "real_unavailable",
    permissionRevoked: input.permissionRevoked ?? false,
  };
}

function createRuntimeWorkGate(
  status: DesktopRuntimeBoundaryStatus,
  permissionRevoked: boolean,
): DesktopRuntimeWorkGateModel {
  const statusBlockReasons = createStatusBlockReasons(status);
  const blockReasons = permissionRevoked
    ? [...statusBlockReasons, "permission_revoked" as const]
    : statusBlockReasons;

  return {
    canAcceptFutureWork: blockReasons.length === 0,
    acceptedWorkKinds:
      blockReasons.length === 0 ? createAcceptedWorkKinds(status) : [],
    blockReasons,
    policyRequiredBeforeExecution: true,
    summary: createWorkGateSummary(status, blockReasons),
  };
}

function createAcceptedWorkKinds(
  status: DesktopRuntimeBoundaryStatus,
): readonly DesktopRuntimeAcceptedWorkKind[] {
  if (status === "synthetic") {
    return ["synthetic_fixture"];
  }

  if (status === "preview") {
    return ["preview_only"];
  }

  return [];
}

function createStatusBlockReasons(
  status: DesktopRuntimeBoundaryStatus,
): readonly DesktopRuntimeWorkBlockReason[] {
  if (status === "real_unavailable") {
    return ["real_runtime_unavailable"];
  }

  if (status === "paused") {
    return ["runtime_paused"];
  }

  if (status === "blocked") {
    return ["policy_blocked"];
  }

  return [];
}

function createRuntimeBoundarySummary(
  status: DesktopRuntimeBoundaryStatus,
): string {
  const statusSummary: Readonly<Record<DesktopRuntimeBoundaryStatus, string>> = {
    synthetic:
      "Synthetic fixture runtime only; no real sensing, adapter I/O, or action execution is connected.",
    preview:
      "Preview-only runtime boundary; approval can produce intents but cannot execute actions.",
    real_unavailable:
      "Real desktop runtime is unavailable; only placeholder contracts are exposed.",
    paused:
      "Runtime is paused and must not accept future work until an owner explicitly resumes it.",
    blocked:
      "Runtime is blocked and must not accept future work without a new policy-approved path.",
  };

  return statusSummary[status];
}

function createWorkGateSummary(
  status: DesktopRuntimeBoundaryStatus,
  blockReasons: readonly DesktopRuntimeWorkBlockReason[],
): string {
  if (blockReasons.includes("permission_revoked")) {
    return "Future runtime work is blocked because permission was revoked.";
  }

  if (status === "real_unavailable") {
    return "Future real runtime work is blocked because no real desktop runtime is connected.";
  }

  if (status === "paused") {
    return "Future runtime work is blocked while the runtime is paused.";
  }

  if (status === "blocked") {
    return "Future runtime work is blocked by policy or safety state.";
  }

  if (status === "preview") {
    return "Only local preview work may be accepted; execution still requires policy and a real runtime.";
  }

  return "Only synthetic fixture work may be accepted; execution still requires policy and a real runtime.";
}
