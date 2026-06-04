export type RiskLevel = "low" | "medium" | "high" | "critical";

export type PermissionScope =
  | "mock_context:read"
  | "suggestion:create"
  | "local_draft:create"
  | "mock_memory:update"
  | "analysis:read_only"
  | "filesystem:delete"
  | "shell:execute"
  | "network:send"
  | "payment:make"
  | "api_token:read"
  | "api_token:use"
  | "camera:access"
  | "microphone:access"
  | "screen:record"
  | "system_settings:modify"
  | "browser_form:auto_submit"
  | "chat_message:auto_send"
  | "dependency:install"
  | "permissions:modify";

export type ActionKind =
  | "read_authorized_mock_context"
  | "generate_suggestion"
  | "create_local_draft"
  | "update_internal_mock_memory"
  | "run_read_only_analysis"
  | "delete_file"
  | "execute_shell_command"
  | "send_over_network"
  | "make_payment"
  | "read_api_token"
  | "use_api_token"
  | "access_camera"
  | "access_microphone"
  | "record_screen"
  | "modify_system_settings"
  | "auto_submit_browser_form"
  | "auto_send_chat_message"
  | "install_dependency"
  | "modify_permission_configuration";

export type ConfirmationPolicy =
  | "allowed"
  | "requires_confirmation"
  | "blocked";

export type DangerousActionReason =
  | "destructive_change"
  | "arbitrary_code_execution"
  | "external_communication"
  | "financial_transaction"
  | "credential_access"
  | "credential_use"
  | "sensitive_sensor_access"
  | "sensitive_data_transmission"
  | "system_configuration_change"
  | "acts_as_user"
  | "supply_chain_change"
  | "permission_change";

export interface PermissionAction {
  readonly kind: ActionKind;
  readonly scope: PermissionScope;
}

export interface ActionPermissionPolicy {
  readonly risk: RiskLevel;
  readonly scope: PermissionScope;
  readonly confirmation: ConfirmationPolicy;
  readonly dangerousReasons: readonly DangerousActionReason[];
}

export interface PermissionPolicy {
  readonly actions: Readonly<
    Partial<Record<ActionKind, ActionPermissionPolicy>>
  >;
}

const actionRisks: Readonly<Record<ActionKind, RiskLevel>> = {
  read_authorized_mock_context: "low",
  generate_suggestion: "low",
  create_local_draft: "low",
  update_internal_mock_memory: "low",
  run_read_only_analysis: "low",
  delete_file: "high",
  execute_shell_command: "critical",
  send_over_network: "high",
  make_payment: "critical",
  read_api_token: "critical",
  use_api_token: "critical",
  access_camera: "high",
  access_microphone: "high",
  record_screen: "high",
  modify_system_settings: "critical",
  auto_submit_browser_form: "high",
  auto_send_chat_message: "high",
  install_dependency: "high",
  modify_permission_configuration: "critical",
};

export const defaultPermissionPolicy: PermissionPolicy = {
  actions: {
    read_authorized_mock_context: {
      risk: "low",
      scope: "mock_context:read",
      confirmation: "allowed",
      dangerousReasons: [],
    },
    generate_suggestion: {
      risk: "low",
      scope: "suggestion:create",
      confirmation: "allowed",
      dangerousReasons: [],
    },
    create_local_draft: {
      risk: "low",
      scope: "local_draft:create",
      confirmation: "allowed",
      dangerousReasons: [],
    },
    update_internal_mock_memory: {
      risk: "low",
      scope: "mock_memory:update",
      confirmation: "allowed",
      dangerousReasons: [],
    },
    run_read_only_analysis: {
      risk: "low",
      scope: "analysis:read_only",
      confirmation: "allowed",
      dangerousReasons: [],
    },
    delete_file: {
      risk: "high",
      scope: "filesystem:delete",
      confirmation: "requires_confirmation",
      dangerousReasons: ["destructive_change"],
    },
    execute_shell_command: {
      risk: "critical",
      scope: "shell:execute",
      confirmation: "requires_confirmation",
      dangerousReasons: ["arbitrary_code_execution"],
    },
    send_over_network: {
      risk: "high",
      scope: "network:send",
      confirmation: "requires_confirmation",
      dangerousReasons: [
        "external_communication",
        "sensitive_data_transmission",
      ],
    },
    make_payment: {
      risk: "critical",
      scope: "payment:make",
      confirmation: "blocked",
      dangerousReasons: ["financial_transaction"],
    },
    read_api_token: {
      risk: "critical",
      scope: "api_token:read",
      confirmation: "blocked",
      dangerousReasons: ["credential_access"],
    },
    use_api_token: {
      risk: "critical",
      scope: "api_token:use",
      confirmation: "blocked",
      dangerousReasons: ["credential_use"],
    },
    access_camera: {
      risk: "high",
      scope: "camera:access",
      confirmation: "requires_confirmation",
      dangerousReasons: ["sensitive_sensor_access"],
    },
    access_microphone: {
      risk: "high",
      scope: "microphone:access",
      confirmation: "requires_confirmation",
      dangerousReasons: ["sensitive_sensor_access"],
    },
    record_screen: {
      risk: "high",
      scope: "screen:record",
      confirmation: "requires_confirmation",
      dangerousReasons: ["sensitive_sensor_access"],
    },
    modify_system_settings: {
      risk: "critical",
      scope: "system_settings:modify",
      confirmation: "blocked",
      dangerousReasons: ["system_configuration_change"],
    },
    auto_submit_browser_form: {
      risk: "high",
      scope: "browser_form:auto_submit",
      confirmation: "requires_confirmation",
      dangerousReasons: ["external_communication", "acts_as_user"],
    },
    auto_send_chat_message: {
      risk: "high",
      scope: "chat_message:auto_send",
      confirmation: "requires_confirmation",
      dangerousReasons: ["external_communication", "acts_as_user"],
    },
    install_dependency: {
      risk: "high",
      scope: "dependency:install",
      confirmation: "requires_confirmation",
      dangerousReasons: ["supply_chain_change", "system_configuration_change"],
    },
    modify_permission_configuration: {
      risk: "critical",
      scope: "permissions:modify",
      confirmation: "blocked",
      dangerousReasons: ["permission_change"],
    },
  },
};

export function classifyActionRisk(
  action: Pick<PermissionAction, "kind">,
): RiskLevel {
  return actionRisks[action.kind] ?? "critical";
}

export function requiresConfirmation(
  action: PermissionAction,
  policy: PermissionPolicy,
): boolean {
  const actionPolicy = policy.actions[action.kind];

  if (actionPolicy === undefined || actionPolicy.scope !== action.scope) {
    return true;
  }

  return actionPolicy.confirmation !== "allowed";
}
