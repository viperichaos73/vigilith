export const riskLevels = ["low", "medium", "high", "critical"] as const;

export type RiskLevel = (typeof riskLevels)[number];

export const dataSensitivities = [
  "public",
  "personal",
  "sensitive",
  "highly_sensitive",
] as const;

export type DataSensitivity = (typeof dataSensitivities)[number];

export const dataBoundaries = [
  "local_ephemeral",
  "local_persistent",
  "external",
] as const;

export type DataBoundary = (typeof dataBoundaries)[number];

export const permissionRetentions = [
  "do_not_store",
  "session",
  "expires_at",
] as const;

export type PermissionRetention = (typeof permissionRetentions)[number];

export const policyOutcomes = [
  "blocked",
  "requires_confirmation",
  "allowed",
] as const;

export type PolicyOutcome = (typeof policyOutcomes)[number];

export const permissionScopes = [
  "mock_context:read",
  "suggestion:create",
  "local_draft:create",
  "mock_memory:update",
  "memory:write",
  "analysis:read_only",
  "filesystem:delete",
  "shell:execute",
  "network:send",
  "payment:make",
  "api_token:read",
  "api_token:use",
  "camera:access",
  "microphone:access",
  "screen:record",
  "system_settings:modify",
  "browser_form:auto_submit",
  "chat_message:auto_send",
  "dependency:install",
  "permissions:modify",
] as const;

export type PermissionScope = (typeof permissionScopes)[number];

export const actionKinds = [
  "read_authorized_mock_context",
  "generate_suggestion",
  "create_local_draft",
  "update_internal_mock_memory",
  "persist_local_memory",
  "run_read_only_analysis",
  "delete_file",
  "execute_shell_command",
  "send_over_network",
  "make_payment",
  "read_api_token",
  "use_api_token",
  "access_camera",
  "access_microphone",
  "record_screen",
  "modify_system_settings",
  "auto_submit_browser_form",
  "auto_send_chat_message",
  "install_dependency",
  "modify_permission_configuration",
] as const;

export type ActionKind = (typeof actionKinds)[number];

export type ConfirmationPolicy = PolicyOutcome;

export const actionImpacts = [
  "financial",
  "external_communication",
  "destructive",
  "privacy_sensitive",
] as const;

export type ActionImpact = (typeof actionImpacts)[number];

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
  readonly sensitivity?: DataSensitivity;
  readonly dataBoundary?: DataBoundary;
  readonly retention?: PermissionRetention;
}

export interface ActionPermissionPolicy {
  readonly risk: RiskLevel;
  readonly scope: PermissionScope;
  readonly confirmation: ConfirmationPolicy;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly dangerousReasons: readonly DangerousActionReason[];
}

export interface PermissionPolicy {
  readonly actions: Readonly<
    Partial<Record<ActionKind, ActionPermissionPolicy>>
  >;
}

export const permissionLifecycleStates = [
  "requested",
  "granted",
  "denied",
  "revoked",
  "expired",
] as const;

export type PermissionLifecycleState =
  (typeof permissionLifecycleStates)[number];

export interface PermissionRequest {
  readonly state: "requested";
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly expiresAt?: string;
}

export interface PermissionGrant {
  readonly state: "granted";
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly grantedAt: string;
  readonly expiresAt?: string;
  readonly revokedAt?: string;
}

export interface PermissionDenied {
  readonly state: "denied";
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly expiresAt?: string;
  readonly deniedAt: string;
  readonly reason?: string;
}

export interface PermissionRevoked {
  readonly state: "revoked";
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly grantedAt: string;
  readonly expiresAt?: string;
  readonly revokedAt: string;
}

export interface PermissionExpired {
  readonly state: "expired";
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly grantedAt: string;
  readonly expiresAt: string;
  readonly revokedAt?: string;
}

export type PermissionGrantRecord =
  | PermissionGrant
  | PermissionRevoked
  | PermissionExpired;

export type PermissionLifecycleRecord =
  | PermissionRequest
  | PermissionDenied
  | PermissionGrantRecord;

export interface PermissionRequestInput {
  readonly id: string;
  readonly scope: string;
  readonly purpose: string;
  readonly requestedAt: string;
  readonly maxSensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly expiresAt?: string;
}

export interface PermissionGrantInput {
  readonly id: string;
  readonly grantedAt: string;
  readonly expiresAt?: string;
}

export type PermissionGrantStatus =
  | "active"
  | "expired"
  | "revoked"
  | "pending"
  | "invalid";

export type PermissionGrantEvaluationReason =
  | "grant_active"
  | "grant_expired"
  | "grant_revoked"
  | "grant_not_yet_active"
  | "invalid_grant"
  | "invalid_request"
  | "purpose_mismatch"
  | "scope_mismatch"
  | "sensitivity_mismatch"
  | "data_boundary_mismatch"
  | "retention_mismatch";

export interface PermissionGrantEvaluation {
  readonly active: boolean;
  readonly status: PermissionGrantStatus;
  readonly reason: PermissionGrantEvaluationReason;
}

const actionRisks: Readonly<Record<ActionKind, RiskLevel>> = {
  read_authorized_mock_context: "low",
  generate_suggestion: "low",
  create_local_draft: "low",
  update_internal_mock_memory: "low",
  persist_local_memory: "medium",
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

export const dataSensitivityRank: Readonly<Record<DataSensitivity, number>> = {
  public: 0,
  personal: 1,
  sensitive: 2,
  highly_sensitive: 3,
};

export const permissionRetentionRank: Readonly<
  Record<PermissionRetention, number>
> = {
  do_not_store: 0,
  session: 1,
  expires_at: 2,
};

export const mandatoryConfirmationImpacts: readonly ActionImpact[] =
  actionImpacts;

export const defaultPermissionPolicy: PermissionPolicy = {
  actions: {
    read_authorized_mock_context: {
      risk: "low",
      scope: "mock_context:read",
      confirmation: "allowed",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: [],
    },
    generate_suggestion: {
      risk: "low",
      scope: "suggestion:create",
      confirmation: "allowed",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: [],
    },
    create_local_draft: {
      risk: "low",
      scope: "local_draft:create",
      confirmation: "allowed",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: [],
    },
    update_internal_mock_memory: {
      risk: "low",
      scope: "mock_memory:update",
      confirmation: "allowed",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: [],
    },
    persist_local_memory: {
      risk: "medium",
      scope: "memory:write",
      confirmation: "requires_confirmation",
      maxSensitivity: "personal",
      dataBoundary: "local_persistent",
      retention: "expires_at",
      impacts: ["privacy_sensitive"],
      dangerousReasons: [],
    },
    run_read_only_analysis: {
      risk: "low",
      scope: "analysis:read_only",
      confirmation: "allowed",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: [],
    },
    delete_file: {
      risk: "high",
      scope: "filesystem:delete",
      confirmation: "requires_confirmation",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: ["destructive"],
      dangerousReasons: ["destructive_change"],
    },
    execute_shell_command: {
      risk: "critical",
      scope: "shell:execute",
      confirmation: "blocked",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: ["arbitrary_code_execution"],
    },
    send_over_network: {
      risk: "high",
      scope: "network:send",
      confirmation: "requires_confirmation",
      maxSensitivity: "sensitive",
      dataBoundary: "external",
      retention: "session",
      impacts: ["external_communication", "privacy_sensitive"],
      dangerousReasons: [
        "external_communication",
        "sensitive_data_transmission",
      ],
    },
    make_payment: {
      risk: "critical",
      scope: "payment:make",
      confirmation: "blocked",
      maxSensitivity: "personal",
      dataBoundary: "external",
      retention: "session",
      impacts: ["financial"],
      dangerousReasons: ["financial_transaction"],
    },
    read_api_token: {
      risk: "critical",
      scope: "api_token:read",
      confirmation: "blocked",
      maxSensitivity: "highly_sensitive",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: ["privacy_sensitive"],
      dangerousReasons: ["credential_access"],
    },
    use_api_token: {
      risk: "critical",
      scope: "api_token:use",
      confirmation: "blocked",
      maxSensitivity: "highly_sensitive",
      dataBoundary: "external",
      retention: "session",
      impacts: ["privacy_sensitive"],
      dangerousReasons: ["credential_use"],
    },
    access_camera: {
      risk: "high",
      scope: "camera:access",
      confirmation: "requires_confirmation",
      maxSensitivity: "sensitive",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: ["privacy_sensitive"],
      dangerousReasons: ["sensitive_sensor_access"],
    },
    access_microphone: {
      risk: "high",
      scope: "microphone:access",
      confirmation: "requires_confirmation",
      maxSensitivity: "sensitive",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: ["privacy_sensitive"],
      dangerousReasons: ["sensitive_sensor_access"],
    },
    record_screen: {
      risk: "high",
      scope: "screen:record",
      confirmation: "requires_confirmation",
      maxSensitivity: "sensitive",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: ["privacy_sensitive"],
      dangerousReasons: ["sensitive_sensor_access"],
    },
    modify_system_settings: {
      risk: "critical",
      scope: "system_settings:modify",
      confirmation: "blocked",
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
      dangerousReasons: ["system_configuration_change"],
    },
    auto_submit_browser_form: {
      risk: "high",
      scope: "browser_form:auto_submit",
      confirmation: "requires_confirmation",
      maxSensitivity: "personal",
      dataBoundary: "external",
      retention: "session",
      impacts: ["external_communication"],
      dangerousReasons: ["external_communication", "acts_as_user"],
    },
    auto_send_chat_message: {
      risk: "high",
      scope: "chat_message:auto_send",
      confirmation: "requires_confirmation",
      maxSensitivity: "personal",
      dataBoundary: "external",
      retention: "session",
      impacts: ["external_communication"],
      dangerousReasons: ["external_communication", "acts_as_user"],
    },
    install_dependency: {
      risk: "high",
      scope: "dependency:install",
      confirmation: "requires_confirmation",
      maxSensitivity: "personal",
      dataBoundary: "external",
      retention: "session",
      impacts: [],
      dangerousReasons: ["supply_chain_change", "system_configuration_change"],
    },
    modify_permission_configuration: {
      risk: "critical",
      scope: "permissions:modify",
      confirmation: "blocked",
      maxSensitivity: "highly_sensitive",
      dataBoundary: "local_persistent",
      retention: "expires_at",
      impacts: ["privacy_sensitive"],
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
  policy: PermissionPolicy = defaultPermissionPolicy,
): boolean {
  const actionPolicy = policy.actions[action.kind];

  if (actionPolicy === undefined || actionPolicy.scope !== action.scope) {
    return true;
  }

  if (
    action.sensitivity !== undefined &&
    !isWithinSensitivityCeiling(
      action.sensitivity,
      actionPolicy.maxSensitivity,
    )
  ) {
    return true;
  }

  if (
    action.dataBoundary !== undefined &&
    action.dataBoundary !== actionPolicy.dataBoundary
  ) {
    return true;
  }

  if (
    action.retention !== undefined &&
    !isWithinRetentionBoundary(action.retention, actionPolicy.retention)
  ) {
    return true;
  }

  return (
    actionPolicy.confirmation !== "allowed" ||
    requiresMandatoryConfirmation(actionPolicy)
  );
}

export function isWithinSensitivityCeiling(
  sensitivity: DataSensitivity,
  maxSensitivity: DataSensitivity,
): boolean {
  return dataSensitivityRank[sensitivity] <= dataSensitivityRank[maxSensitivity];
}

export function isWithinRetentionBoundary(
  retention: PermissionRetention,
  maxRetention: PermissionRetention,
): boolean {
  return permissionRetentionRank[retention] <= permissionRetentionRank[maxRetention];
}

export function createPermissionRequest(
  input: PermissionRequestInput,
): PermissionRequest {
  const request: PermissionRequest = {
    state: "requested",
    id: input.id,
    scope: input.scope,
    purpose: input.purpose,
    requestedAt: input.requestedAt,
    maxSensitivity: input.maxSensitivity,
    dataBoundary: input.dataBoundary,
    retention: input.retention,
  };

  return input.expiresAt === undefined
    ? request
    : { ...request, expiresAt: input.expiresAt };
}

export function grantPermissionRequest(
  request: PermissionRequest,
  input: PermissionGrantInput,
): PermissionGrant {
  const grant: PermissionGrant = {
    state: "granted",
    id: input.id,
    scope: request.scope,
    purpose: request.purpose,
    maxSensitivity: request.maxSensitivity,
    dataBoundary: request.dataBoundary,
    retention: request.retention,
    grantedAt: input.grantedAt,
  };
  const expiresAt = input.expiresAt ?? request.expiresAt;

  return expiresAt === undefined ? grant : { ...grant, expiresAt };
}

export function denyPermissionRequest(
  request: PermissionRequest,
  deniedAt: string,
  reason?: string,
): PermissionDenied {
  const denied: PermissionDenied = { ...request, state: "denied", deniedAt };

  return reason === undefined ? denied : { ...denied, reason };
}

export function revokePermissionGrant(
  grant: PermissionGrant,
  revokedAt: string,
): PermissionRevoked {
  return { ...grant, state: "revoked", revokedAt };
}

export function expirePermissionGrant(
  grant: PermissionGrant,
  expiresAt: string,
): PermissionExpired {
  return { ...grant, state: "expired", expiresAt };
}

export function getPermissionGrantStatus(
  grant: unknown,
  evaluatedAt: string,
): PermissionGrantStatus {
  const evaluatedAtMilliseconds = parseTimestamp(evaluatedAt);

  if (evaluatedAtMilliseconds === undefined || !isValidPermissionGrant(grant)) {
    return "invalid";
  }

  if (grant.revokedAt !== undefined) {
    return "revoked";
  }

  if (grant.state === "revoked") {
    return "revoked";
  }

  if (grant.state === "expired") {
    return "expired";
  }

  const grantedAt = parseTimestamp(grant.grantedAt);
  if (grantedAt === undefined || grantedAt > evaluatedAtMilliseconds) {
    return "pending";
  }

  if (grant.expiresAt === undefined) {
    return "active";
  }

  const expiresAt = parseTimestamp(grant.expiresAt);
  if (expiresAt === undefined) {
    return "invalid";
  }

  return expiresAt > evaluatedAtMilliseconds ? "active" : "expired";
}

export function evaluatePermissionGrantForRequest(
  grant: unknown,
  request: unknown,
  evaluatedAt: string,
): PermissionGrantEvaluation {
  if (
    parseTimestamp(evaluatedAt) === undefined ||
    !isValidPermissionRequest(request)
  ) {
    return {
      active: false,
      status: "invalid",
      reason: "invalid_request",
    };
  }

  if (!isValidPermissionGrant(grant)) {
    return {
      active: false,
      status: "invalid",
      reason: "invalid_grant",
    };
  }

  const status = getPermissionGrantStatus(grant, evaluatedAt);

  if (status === "invalid") {
    return {
      active: false,
      status,
      reason: "invalid_grant",
    };
  }

  if (status === "revoked") {
    return {
      active: false,
      status,
      reason: "grant_revoked",
    };
  }

  if (status === "expired") {
    return {
      active: false,
      status,
      reason: "grant_expired",
    };
  }

  if (status === "pending") {
    return {
      active: false,
      status,
      reason: "grant_not_yet_active",
    };
  }

  if (grant.scope !== request.scope) {
    return {
      active: false,
      status,
      reason: "scope_mismatch",
    };
  }

  if (grant.purpose !== request.purpose) {
    return {
      active: false,
      status,
      reason: "purpose_mismatch",
    };
  }

  if (!isWithinSensitivityCeiling(request.maxSensitivity, grant.maxSensitivity)) {
    return {
      active: false,
      status,
      reason: "sensitivity_mismatch",
    };
  }

  if (grant.dataBoundary !== request.dataBoundary) {
    return {
      active: false,
      status,
      reason: "data_boundary_mismatch",
    };
  }

  if (!isWithinRetentionBoundary(request.retention, grant.retention)) {
    return {
      active: false,
      status,
      reason: "retention_mismatch",
    };
  }

  return {
    active: true,
    status,
    reason: "grant_active",
  };
}

export function isPermissionGrantActiveForRequest(
  grant: unknown,
  request: unknown,
  evaluatedAt: string,
): boolean {
  return evaluatePermissionGrantForRequest(grant, request, evaluatedAt).active;
}

export function requiresMandatoryConfirmation(
  action: Pick<ActionPermissionPolicy, "risk" | "impacts">,
): boolean {
  return (
    action.risk === "high" ||
    action.risk === "critical" ||
    action.impacts.some((impact) =>
      mandatoryConfirmationImpacts.includes(impact),
    )
  );
}

function parseTimestamp(timestamp: unknown): number | undefined {
  if (typeof timestamp !== "string") {
    return undefined;
  }

  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isDataSensitivity(value: unknown): value is DataSensitivity {
  return dataSensitivities.includes(value as DataSensitivity);
}

function isDataBoundary(value: unknown): value is DataBoundary {
  return dataBoundaries.includes(value as DataBoundary);
}

function isPermissionRetention(value: unknown): value is PermissionRetention {
  return permissionRetentions.includes(value as PermissionRetention);
}

function hasValidOptionalTimestamp(timestamp: string | undefined): boolean {
  return timestamp === undefined || parseTimestamp(timestamp) !== undefined;
}

function isValidPermissionRequest(
  request: unknown,
): request is PermissionRequest {
  if (request === null || typeof request !== "object") {
    return false;
  }

  const candidate = request as Partial<PermissionRequest>;

  return (
    candidate.state === "requested" &&
    isNonEmptyString(candidate.id) &&
    isNonEmptyString(candidate.scope) &&
    isNonEmptyString(candidate.purpose) &&
    parseTimestamp(candidate.requestedAt) !== undefined &&
    isDataSensitivity(candidate.maxSensitivity) &&
    isDataBoundary(candidate.dataBoundary) &&
    isPermissionRetention(candidate.retention) &&
    hasValidOptionalTimestamp(candidate.expiresAt)
  );
}

function isValidPermissionGrant(
  grant: unknown,
): grant is PermissionGrantRecord {
  if (grant === null || typeof grant !== "object") {
    return false;
  }

  const candidate = grant as Partial<PermissionGrantRecord>;
  const revokedAt = parseTimestamp(candidate.revokedAt);
  const expiresAt = parseTimestamp(candidate.expiresAt);

  return (
    (candidate.state === "granted" ||
      candidate.state === "revoked" ||
      candidate.state === "expired") &&
    isNonEmptyString(candidate.id) &&
    isNonEmptyString(candidate.scope) &&
    isNonEmptyString(candidate.purpose) &&
    parseTimestamp(candidate.grantedAt) !== undefined &&
    isDataSensitivity(candidate.maxSensitivity) &&
    isDataBoundary(candidate.dataBoundary) &&
    isPermissionRetention(candidate.retention) &&
    (candidate.expiresAt === undefined || expiresAt !== undefined) &&
    (candidate.revokedAt === undefined || revokedAt !== undefined) &&
    (candidate.state !== "revoked" || revokedAt !== undefined) &&
    (candidate.state !== "expired" || expiresAt !== undefined)
  );
}
