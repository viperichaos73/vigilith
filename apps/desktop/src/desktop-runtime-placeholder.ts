import {
  createDesktopRuntimeBoundary,
  type DesktopRuntimeBoundaryInput,
  type DesktopRuntimeBoundaryModel,
  type DesktopRuntimeBoundaryStatus,
  type DesktopRuntimeCapabilityFlags,
} from "./runtime-boundary.ts";

export type BlockedDesktopCapability =
  | "screen_capture"
  | "camera_access"
  | "microphone_access"
  | "message_access"
  | "audio_capture"
  | "video_capture"
  | "device_state_access"
  | "credential_access"
  | "token_balance_access"
  | "real_adapter_io"
  | "automatic_clicking"
  | "action_execution"
  | "external_messaging"
  | "payments"
  | "file_deletion"
  | "system_settings"
  | "network_transmission";

export interface DesktopRuntimePlaceholder {
  readonly kind: "desktop_runtime_placeholder";
  readonly framework: "unselected";
  readonly implementationStatus: "not_implemented";
  readonly status: DesktopRuntimeBoundaryStatus;
  readonly runtimeBoundary: DesktopRuntimeBoundaryModel;
  readonly blockedCapabilities: readonly BlockedDesktopCapability[];
  readonly capabilityFlags: DesktopRuntimeCapabilityFlags;
  readonly usesSyntheticStateOnly: true;
  readonly persistsData: false;
  readonly transmitsData: false;
  readonly canExecuteActions: false;
  readonly realSensingAvailable: false;
  readonly realAdapterIoAvailable: false;
  readonly realActionExecutionAvailable: false;
  readonly canAcceptFutureWork: boolean;
}

export function createDesktopRuntimePlaceholder(
  boundaryInput: DesktopRuntimeBoundaryInput = "real_unavailable",
): DesktopRuntimePlaceholder {
  const runtimeBoundary = createDesktopRuntimeBoundary(boundaryInput);

  return {
    kind: "desktop_runtime_placeholder",
    framework: "unselected",
    implementationStatus: "not_implemented",
    status: runtimeBoundary.status,
    runtimeBoundary,
    blockedCapabilities: [
      "screen_capture",
      "camera_access",
      "microphone_access",
      "message_access",
      "audio_capture",
      "video_capture",
      "device_state_access",
      "credential_access",
      "token_balance_access",
      "real_adapter_io",
      "automatic_clicking",
      "action_execution",
      "external_messaging",
      "payments",
      "file_deletion",
      "system_settings",
      "network_transmission",
    ],
    capabilityFlags: runtimeBoundary.capabilities,
    usesSyntheticStateOnly: true,
    persistsData: false,
    transmitsData: false,
    canExecuteActions: false,
    realSensingAvailable: runtimeBoundary.capabilities.realSensingAvailable,
    realAdapterIoAvailable: runtimeBoundary.capabilities.realAdapterIoAvailable,
    realActionExecutionAvailable:
      runtimeBoundary.capabilities.realActionExecutionAvailable,
    canAcceptFutureWork: runtimeBoundary.workGate.canAcceptFutureWork,
  };
}
