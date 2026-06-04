export type BlockedDesktopCapability =
  | "screen_capture"
  | "camera_access"
  | "microphone_access"
  | "automatic_clicking"
  | "external_messaging"
  | "payments"
  | "file_deletion"
  | "system_settings"
  | "network_transmission";

export interface DesktopRuntimePlaceholder {
  readonly kind: "desktop_runtime_placeholder";
  readonly framework: "unselected";
  readonly status: "not_implemented";
  readonly blockedCapabilities: readonly BlockedDesktopCapability[];
  readonly usesSyntheticStateOnly: true;
  readonly persistsData: false;
  readonly transmitsData: false;
  readonly canExecuteActions: false;
}

export function createDesktopRuntimePlaceholder(): DesktopRuntimePlaceholder {
  return {
    kind: "desktop_runtime_placeholder",
    framework: "unselected",
    status: "not_implemented",
    blockedCapabilities: [
      "screen_capture",
      "camera_access",
      "microphone_access",
      "automatic_clicking",
      "external_messaging",
      "payments",
      "file_deletion",
      "system_settings",
      "network_transmission",
    ],
    usesSyntheticStateOnly: true,
    persistsData: false,
    transmitsData: false,
    canExecuteActions: false,
  };
}
