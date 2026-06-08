import type { Identifier } from "./primitives.js";

export const runtimeReadinessCapabilities = [
  "real_sensing",
  "model_invocation",
  "adapter_io",
  "persistent_memory",
  "action_execution",
] as const;

export type RuntimeReadinessCapability =
  (typeof runtimeReadinessCapabilities)[number];

export type RuntimeReadinessStatus =
  | "unavailable"
  | "blocked"
  | "paused"
  | "revoked"
  | "ready";

export type RuntimeReadinessBlockReason =
  | "capability_unavailable"
  | "requirements_missing"
  | "policy_blocked"
  | "runtime_paused"
  | "permission_revoked";

export type RuntimeReadinessStopReason = "pause" | "revoke" | "blocked";

export type RuntimeReadinessRequirementStage =
  | "implementation"
  | "permission"
  | "policy"
  | "audit"
  | "retention"
  | "visible_control"
  | "test"
  | "documentation";

export interface RuntimeReadinessMissingRequirement {
  readonly id: Identifier;
  readonly stage: RuntimeReadinessRequirementStage;
  readonly summary: string;
}

export interface RuntimeReadinessVisibleControlRequirement {
  readonly id: Identifier;
  readonly summary: string;
}

export interface RuntimeReadinessPolicyRequirement {
  readonly id: Identifier;
  readonly summary: string;
}

export interface RuntimeReadinessAuditRequirement {
  readonly id: Identifier;
  readonly summary: string;
}

export interface RuntimeReadinessRetentionRequirement {
  readonly id: Identifier;
  readonly summary: string;
}

export interface RuntimeReadinessGateCatalogEntry {
  readonly label: string;
  readonly missingRequirements: readonly RuntimeReadinessMissingRequirement[];
  readonly visibleControlsRequired: readonly RuntimeReadinessVisibleControlRequirement[];
  readonly policyRequirements: readonly RuntimeReadinessPolicyRequirement[];
  readonly auditRequirements: readonly RuntimeReadinessAuditRequirement[];
  readonly retentionRequirements: readonly RuntimeReadinessRetentionRequirement[];
}

export type RuntimeReadinessGateCatalog = Readonly<
  Record<RuntimeReadinessCapability, RuntimeReadinessGateCatalogEntry>
>;

export interface RuntimeReadinessGateInput {
  readonly readinessStatus?: RuntimeReadinessStatus;
  readonly missingRequirements?: readonly RuntimeReadinessMissingRequirement[];
  readonly visibleControlsRequired?: readonly RuntimeReadinessVisibleControlRequirement[];
  readonly policyRequirements?: readonly RuntimeReadinessPolicyRequirement[];
  readonly auditRequirements?: readonly RuntimeReadinessAuditRequirement[];
  readonly retentionRequirements?: readonly RuntimeReadinessRetentionRequirement[];
  readonly extraBlockReasons?: readonly RuntimeReadinessBlockReason[];
}

export type RuntimeReadinessGateInputMap = Partial<
  Record<RuntimeReadinessCapability, RuntimeReadinessGateInput>
>;

export interface RuntimeReadinessGatesInput {
  readonly readinessStatus?: RuntimeReadinessStatus;
  readonly gateInputs?: RuntimeReadinessGateInputMap;
}

export interface RuntimeReadinessNoRuntimeApiBoundary {
  readonly desktopFrameworkApiConnected: false;
  readonly osApiConnected: false;
  readonly sensorApiConnected: false;
  readonly actionExecutorConnected: false;
}

export interface RuntimeReadinessGate {
  readonly kind: "runtime_readiness_gate";
  readonly capability: RuntimeReadinessCapability;
  readonly label: string;
  readonly readinessStatus: RuntimeReadinessStatus;
  readonly canAcceptFutureWork: boolean;
  readonly blockReasons: readonly RuntimeReadinessBlockReason[];
  readonly missingRequirements: readonly RuntimeReadinessMissingRequirement[];
  readonly visibleControlsRequired: readonly RuntimeReadinessVisibleControlRequirement[];
  readonly policyRequirements: readonly RuntimeReadinessPolicyRequirement[];
  readonly auditRequirements: readonly RuntimeReadinessAuditRequirement[];
  readonly retentionRequirements: readonly RuntimeReadinessRetentionRequirement[];
  readonly runtimeApiBoundary: RuntimeReadinessNoRuntimeApiBoundary;
  readonly summary: string;
}

export type RuntimeReadinessGateMap = Readonly<
  Record<RuntimeReadinessCapability, RuntimeReadinessGate>
>;

export interface RuntimeReadinessGatesModel {
  readonly kind: "runtime_readiness_gates";
  readonly gates: RuntimeReadinessGateMap;
  readonly canAcceptFutureWork: boolean;
  readonly runtimeApiBoundary: RuntimeReadinessNoRuntimeApiBoundary;
  readonly summary: string;
}

export const runtimeReadinessNoRuntimeApiBoundary = {
  desktopFrameworkApiConnected: false,
  osApiConnected: false,
  sensorApiConnected: false,
  actionExecutorConnected: false,
} as const satisfies RuntimeReadinessNoRuntimeApiBoundary;

export const runtimeReadinessGateCatalog = {
  real_sensing: {
    label: "Real sensing",
    missingRequirements: [
      {
        id: "real_sensing:implementation:no_real_sensor_contract",
        stage: "implementation",
        summary:
          "No real sensor source contract is connected for screen, message, audio, video, device state, credentials, or token balances.",
      },
      {
        id: "real_sensing:permission:source_scoped_grants",
        stage: "permission",
        summary:
          "Each sensor needs an explicit grant with purpose, scope, sensitivity ceiling, data boundary, retention, expiry, and revocation semantics.",
      },
      {
        id: "real_sensing:policy:pre_capture_gate",
        stage: "policy",
        summary:
          "Capture loops must pass through the policy engine or a documented fail-closed gate before each interval or callback.",
      },
      {
        id: "real_sensing:visible_control:live_status",
        stage: "visible_control",
        summary:
          "The user-facing surface must show active sources, purpose, destination, pause, deny, and revoke controls before real sensing is available.",
      },
      {
        id: "real_sensing:test:failure_paths",
        stage: "test",
        summary:
          "Tests must prove denied, paused, revoked, expired, over-scoped, over-sensitive, and failed sensors collect nothing.",
      },
    ],
    visibleControlsRequired: [
      {
        id: "real_sensing:control:source_status",
        summary:
          "Show which sources are unavailable, available, active, paused, blocked, or revoked.",
      },
      {
        id: "real_sensing:control:pause_revoke",
        summary:
          "Expose immediate pause, deny, review, and revoke controls for every source.",
      },
      {
        id: "real_sensing:control:data_destination",
        summary:
          "Show purpose, data boundary, raw-retention status, and allowed destinations.",
      },
    ],
    policyRequirements: [
      {
        id: "real_sensing:policy:current_grant",
        summary:
          "Require a current source-specific grant and policy decision before collection.",
      },
      {
        id: "real_sensing:policy:minimize_before_context",
        summary:
          "Minimize, classify, and sensitivity-label observations before context, model, adapter, or memory use.",
      },
    ],
    auditRequirements: [
      {
        id: "real_sensing:audit:start_stop",
        summary:
          "Audit source id, purpose, grant id, policy outcome, start, stop, pause, revoke, and failure events without raw payloads.",
      },
    ],
    retentionRequirements: [
      {
        id: "real_sensing:retention:local_ephemeral_default",
        summary:
          "Keep raw inputs local and ephemeral by default; raw retention or external transmission requires a separate grant and policy path.",
      },
    ],
  },
  model_invocation: {
    label: "Model invocation",
    missingRequirements: [
      {
        id: "model_invocation:implementation:no_invoker_contract",
        stage: "implementation",
        summary:
          "Only noop/mock model contracts are connected; no real provider adapter or invocation path is available.",
      },
      {
        id: "model_invocation:permission:prompt_data_scope",
        stage: "permission",
        summary:
          "Model calls need explicit grants for purpose, input sensitivity, destination, data boundary, prompt retention, and revocation.",
      },
      {
        id: "model_invocation:policy:pre_call_gate",
        stage: "policy",
        summary:
          "Every model invocation must pass through policy before prompt assembly or transmission.",
      },
      {
        id: "model_invocation:visible_control:call_review",
        stage: "visible_control",
        summary:
          "Users must see model destination, data categories, prompt retention, pause, deny, and revoke controls.",
      },
      {
        id: "model_invocation:test:redaction_failures",
        stage: "test",
        summary:
          "Tests must cover revoked grants, external-boundary denial, full-prompt redaction, provider errors, retries, and retention cleanup.",
      },
    ],
    visibleControlsRequired: [
      {
        id: "model_invocation:control:destination",
        summary:
          "Show model/provider destination, purpose, data categories, and whether prompts or outputs are retained.",
      },
      {
        id: "model_invocation:control:pause_revoke",
        summary:
          "Expose pause, deny, review, and revoke controls before another model call can be accepted.",
      },
    ],
    policyRequirements: [
      {
        id: "model_invocation:policy:data_boundary",
        summary:
          "Check destination, data boundary, sensitivity, retention, pause, revocation, and confirmation requirements immediately before invocation.",
      },
      {
        id: "model_invocation:policy:provider_is_adapter",
        summary:
          "Keep provider-specific invocation code in adapters or services; core may expose only provider-neutral contracts.",
      },
    ],
    auditRequirements: [
      {
        id: "model_invocation:audit:redacted_prompt_refs",
        summary:
          "Audit invocation id, destination, grant id, policy outcome, confirmation receipt id when applicable, and redacted prompt/output references.",
      },
    ],
    retentionRequirements: [
      {
        id: "model_invocation:retention:no_full_prompt_default",
        summary:
          "Do not retain full prompts, raw sensitive inputs, credentials, or tokens; document prompt/output cleanup and provider-side retention.",
      },
    ],
  },
  adapter_io: {
    label: "Adapter I/O",
    missingRequirements: [
      {
        id: "adapter_io:implementation:no_real_adapter",
        stage: "implementation",
        summary:
          "No real external adapter, account connection, network client, protocol client, or webhook is connected.",
      },
      {
        id: "adapter_io:documentation:adapter_readme",
        stage: "documentation",
        summary:
          "Each adapter README must document capabilities, permissions, authentication, destinations, retention, rate limits, failures, trust boundary, license status, and non-goals.",
      },
      {
        id: "adapter_io:permission:destination_grants",
        stage: "permission",
        summary:
          "Outbound and inbound I/O need explicit grants covering destination, account scope, sensitivity, data boundary, retention, and revocation.",
      },
      {
        id: "adapter_io:policy:pre_io_gate",
        stage: "policy",
        summary:
          "External transmission, credential use, provider-side mutations, and inbound-triggered proposals must pass through policy before use.",
      },
      {
        id: "adapter_io:test:external_failures",
        stage: "test",
        summary:
          "Tests must cover auth failure, revoked account, denied destination, timeout, malformed response, provider error, raw-payload redaction, and teardown after pause or revoke.",
      },
    ],
    visibleControlsRequired: [
      {
        id: "adapter_io:control:account_destination",
        summary:
          "Show account connection, destination, operation type, data boundary, and active grant status.",
      },
      {
        id: "adapter_io:control:pause_revoke",
        summary:
          "Expose pause, disconnect, deny, review, and revoke controls for the adapter.",
      },
    ],
    policyRequirements: [
      {
        id: "adapter_io:policy:no_direct_execution",
        summary:
          "Inbound adapter events may produce observations, context, suggestions, or proposals only; they cannot execute actions directly.",
      },
      {
        id: "adapter_io:policy:confirm_sensitive_io",
        summary:
          "External communication, privacy-sensitive transmission, credential use, financial operations, destructive operations, and provider-side state changes require confirmation or are blocked.",
      },
    ],
    auditRequirements: [
      {
        id: "adapter_io:audit:operation_summary",
        summary:
          "Audit adapter id, destination, operation type, grant id, policy outcome, confirmation receipt id when applicable, response category, failure category, and teardown.",
      },
    ],
    retentionRequirements: [
      {
        id: "adapter_io:retention:minimized_payloads",
        summary:
          "Do not retain raw secrets or full external payloads; document cleanup for requests, responses, retries, caches, and logs.",
      },
    ],
  },
  persistent_memory: {
    label: "Persistent memory",
    missingRequirements: [
      {
        id: "persistent_memory:implementation:no_encrypted_store",
        stage: "implementation",
        summary:
          "No encrypted durable memory store, key lifecycle, index, embedding store, backup, or migration path is connected.",
      },
      {
        id: "persistent_memory:permission:memory_scopes",
        stage: "permission",
        summary:
          "Memory needs explicit grants for scope, purpose, sensitivity ceiling, data boundary, retention, deletion, export, and revocation behavior.",
      },
      {
        id: "persistent_memory:policy:read_write_gate",
        stage: "policy",
        summary:
          "Memory reads and writes must pass through policy checks for scope, purpose, sensitivity, data boundary, expiry, pause, and revocation.",
      },
      {
        id: "persistent_memory:visible_control:scope_review",
        stage: "visible_control",
        summary:
          "Users must see active memory scopes, deny new writes, pause memory use, review summaries, revoke scopes, and trigger cleanup.",
      },
      {
        id: "persistent_memory:test:cleanup_and_encryption",
        stage: "test",
        summary:
          "Tests must cover encryption required before persistence, missing key, locked store, rotation, denied read/write, pause, revoke, expiry, crash cleanup, backup cleanup, and redacted audit logs.",
      },
    ],
    visibleControlsRequired: [
      {
        id: "persistent_memory:control:scope_status",
        summary:
          "Show active scopes, retention deadlines, data boundary, pause state, revoke state, and cleanup status.",
      },
      {
        id: "persistent_memory:control:review_delete_export",
        summary:
          "Expose review, deny writes, pause, revoke, delete, cleanup, and export controls.",
      },
    ],
    policyRequirements: [
      {
        id: "persistent_memory:policy:confirmation_for_sensitive_writes",
        summary:
          "Sensitive, highly sensitive, cross-boundary, or unusually long-lived memory writes require confirmation unless blocked.",
      },
      {
        id: "persistent_memory:policy:minimized_records",
        summary:
          "Store minimized summaries, source references, retention metadata, and deletion state rather than raw sensitive payloads.",
      },
    ],
    auditRequirements: [
      {
        id: "persistent_memory:audit:memory_operation",
        summary:
          "Audit memory scope, operation type, grant id, policy outcome, confirmation receipt id when applicable, retention deadline, cleanup result, and redaction status.",
      },
    ],
    retentionRequirements: [
      {
        id: "persistent_memory:retention:full_cleanup",
        summary:
          "Retention cleanup must delete or render inaccessible expired and revoked records across primary storage, indexes, embeddings, caches, exports, and backups.",
      },
    ],
  },
  action_execution: {
    label: "Action execution",
    missingRequirements: [
      {
        id: "action_execution:implementation:no_executor",
        stage: "implementation",
        summary:
          "No real executor for filesystem writes, shell commands, messages, calendar changes, purchases, settings, credentials, devices, or third-party agents is connected.",
      },
      {
        id: "action_execution:policy:pre_execution_gate",
        stage: "policy",
        summary:
          "Every proposed action must pass through policy immediately before execution using current grant, pause, revocation, expiry, risk, data boundary, and confirmation state.",
      },
      {
        id: "action_execution:visible_control:dry_run_preview",
        stage: "visible_control",
        summary:
          "Users must see a dry-run preview, pending/confirming/executing/completed/failed/blocked status, and deny, pause, and revoke controls.",
      },
      {
        id: "action_execution:audit:effect_trace",
        stage: "audit",
        summary:
          "Action attempts need complete audit records for proposal, executor, grant, policy, confirmation, dry-run, start/end, result, rollback, and cleanup.",
      },
      {
        id: "action_execution:test:no_real_effects_without_gate",
        stage: "test",
        summary:
          "Tests must cover blocked execution, required confirmation, stale confirmation, revoked grant, pause during queue, executor failure, partial failure, retry limits, audit completeness, and absence of real effects in dry-run paths.",
      },
    ],
    visibleControlsRequired: [
      {
        id: "action_execution:control:queue_status",
        summary:
          "Show pending, confirming, executing, completed, failed, blocked, paused, and revoked states for queues and executors.",
      },
      {
        id: "action_execution:control:confirm_deny_pause_revoke",
        summary:
          "Expose dry-run preview, explicit confirmation, deny, pause, review, and revoke controls before execution.",
      },
    ],
    policyRequirements: [
      {
        id: "action_execution:policy:mandatory_confirmation",
        summary:
          "High-impact, destructive, financial, external-communication, privacy-sensitive, credential, shell, system-setting, permission-changing, and physical-device actions require fresh confirmation or are blocked.",
      },
      {
        id: "action_execution:policy:critical_block_default",
        summary:
          "Critical actions remain blocked by default until the project owner approves a narrower execution policy and accepts related obligations.",
      },
    ],
    auditRequirements: [
      {
        id: "action_execution:audit:result_and_effects",
        summary:
          "Audit proposal id, executor id, grant id, policy outcome, confirmation receipt id, dry-run preview id, start/end timestamps, result category, performed effects, rollback or no-rollback state, and cleanup.",
      },
    ],
    retentionRequirements: [
      {
        id: "action_execution:retention:inputs_outputs_results",
        summary:
          "Document and enforce retention for action inputs, outputs, previews, receipts, logs, result summaries, rollback records, and failed attempts.",
      },
    ],
  },
} as const satisfies RuntimeReadinessGateCatalog;

export function createRuntimeReadinessGate(
  capability: RuntimeReadinessCapability,
  input: RuntimeReadinessGateInput = {},
): RuntimeReadinessGate {
  const catalogEntry = runtimeReadinessGateCatalog[capability];
  const readinessStatus = input.readinessStatus ?? "unavailable";
  const missingRequirements =
    input.missingRequirements ?? catalogEntry.missingRequirements;
  const blockReasons = resolveBlockReasons({
    readinessStatus,
    missingRequirements,
    extraBlockReasons: input.extraBlockReasons ?? [],
  });
  const canAcceptFutureWork =
    readinessStatus === "ready" &&
    missingRequirements.length === 0 &&
    blockReasons.length === 0;

  return {
    kind: "runtime_readiness_gate",
    capability,
    label: catalogEntry.label,
    readinessStatus,
    canAcceptFutureWork,
    blockReasons,
    missingRequirements,
    visibleControlsRequired:
      input.visibleControlsRequired ?? catalogEntry.visibleControlsRequired,
    policyRequirements:
      input.policyRequirements ?? catalogEntry.policyRequirements,
    auditRequirements: input.auditRequirements ?? catalogEntry.auditRequirements,
    retentionRequirements:
      input.retentionRequirements ?? catalogEntry.retentionRequirements,
    runtimeApiBoundary: runtimeReadinessNoRuntimeApiBoundary,
    summary: createRuntimeReadinessGateSummary(
      catalogEntry.label,
      readinessStatus,
      canAcceptFutureWork,
    ),
  };
}

export function createRuntimeReadinessGates(
  input: RuntimeReadinessGatesInput = {},
): RuntimeReadinessGatesModel {
  const gates = {
    real_sensing: createRuntimeReadinessGate(
      "real_sensing",
      createGateInput(input.readinessStatus, input.gateInputs?.real_sensing),
    ),
    model_invocation: createRuntimeReadinessGate(
      "model_invocation",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.model_invocation,
      ),
    ),
    adapter_io: createRuntimeReadinessGate(
      "adapter_io",
      createGateInput(input.readinessStatus, input.gateInputs?.adapter_io),
    ),
    persistent_memory: createRuntimeReadinessGate(
      "persistent_memory",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.persistent_memory,
      ),
    ),
    action_execution: createRuntimeReadinessGate(
      "action_execution",
      createGateInput(input.readinessStatus, input.gateInputs?.action_execution),
    ),
  } satisfies RuntimeReadinessGateMap;
  const canAcceptFutureWork = Object.values(gates).every(
    (gate) => gate.canAcceptFutureWork,
  );

  return {
    kind: "runtime_readiness_gates",
    gates,
    canAcceptFutureWork,
    runtimeApiBoundary: runtimeReadinessNoRuntimeApiBoundary,
    summary: canAcceptFutureWork
      ? "All runtime readiness gates can accept future work."
      : "Runtime readiness gates fail closed until missing requirements, visible controls, policy, audit, and retention obligations are satisfied.",
  };
}

export function canRuntimeReadinessGateAcceptFutureWork(
  gate: RuntimeReadinessGate,
): boolean {
  return gate.canAcceptFutureWork;
}

export function stopRuntimeReadinessGate(
  gate: RuntimeReadinessGate,
  reason: RuntimeReadinessStopReason,
): RuntimeReadinessGate {
  return createRuntimeReadinessGate(gate.capability, {
    readinessStatus: stopReasonToReadinessStatus(reason),
    missingRequirements: gate.missingRequirements,
    visibleControlsRequired: gate.visibleControlsRequired,
    policyRequirements: gate.policyRequirements,
    auditRequirements: gate.auditRequirements,
    retentionRequirements: gate.retentionRequirements,
  });
}

export function stopRuntimeReadinessGates(
  gatesModel: RuntimeReadinessGatesModel,
  reason: RuntimeReadinessStopReason,
): RuntimeReadinessGatesModel {
  const gates = {
    real_sensing: stopRuntimeReadinessGate(
      gatesModel.gates.real_sensing,
      reason,
    ),
    model_invocation: stopRuntimeReadinessGate(
      gatesModel.gates.model_invocation,
      reason,
    ),
    adapter_io: stopRuntimeReadinessGate(gatesModel.gates.adapter_io, reason),
    persistent_memory: stopRuntimeReadinessGate(
      gatesModel.gates.persistent_memory,
      reason,
    ),
    action_execution: stopRuntimeReadinessGate(
      gatesModel.gates.action_execution,
      reason,
    ),
  } satisfies RuntimeReadinessGateMap;

  return {
    kind: "runtime_readiness_gates",
    gates,
    canAcceptFutureWork: false,
    runtimeApiBoundary: runtimeReadinessNoRuntimeApiBoundary,
    summary: createStoppedGatesSummary(reason),
  };
}

function createGateInput(
  readinessStatus: RuntimeReadinessStatus | undefined,
  gateInput: RuntimeReadinessGateInput | undefined,
): RuntimeReadinessGateInput {
  return readinessStatus === undefined
    ? { ...gateInput }
    : { readinessStatus, ...gateInput };
}

function resolveBlockReasons(input: {
  readonly readinessStatus: RuntimeReadinessStatus;
  readonly missingRequirements: readonly RuntimeReadinessMissingRequirement[];
  readonly extraBlockReasons: readonly RuntimeReadinessBlockReason[];
}): readonly RuntimeReadinessBlockReason[] {
  const reasons: RuntimeReadinessBlockReason[] = [];

  if (input.readinessStatus === "unavailable") {
    reasons.push("capability_unavailable");
  }
  if (input.readinessStatus === "blocked") {
    reasons.push("policy_blocked");
  }
  if (input.readinessStatus === "paused") {
    reasons.push("runtime_paused");
  }
  if (input.readinessStatus === "revoked") {
    reasons.push("permission_revoked");
  }
  if (input.missingRequirements.length > 0) {
    reasons.push("requirements_missing");
  }
  reasons.push(...input.extraBlockReasons);

  return [...new Set(reasons)];
}

function stopReasonToReadinessStatus(
  reason: RuntimeReadinessStopReason,
): RuntimeReadinessStatus {
  if (reason === "pause") {
    return "paused";
  }
  if (reason === "revoke") {
    return "revoked";
  }
  return "blocked";
}

function createRuntimeReadinessGateSummary(
  label: string,
  readinessStatus: RuntimeReadinessStatus,
  canAcceptFutureWork: boolean,
): string {
  if (canAcceptFutureWork) {
    return `${label} readiness gate can accept future work within its documented policy, audit, and retention controls.`;
  }
  if (readinessStatus === "paused") {
    return `${label} readiness gate is paused and cannot accept future work.`;
  }
  if (readinessStatus === "revoked") {
    return `${label} readiness gate is revoked and cannot accept future work.`;
  }
  if (readinessStatus === "blocked") {
    return `${label} readiness gate is blocked by policy or safety state.`;
  }
  return `${label} readiness gate is unavailable and blocked by default.`;
}

function createStoppedGatesSummary(reason: RuntimeReadinessStopReason): string {
  if (reason === "pause") {
    return "All runtime readiness gates are paused and cannot accept future work.";
  }
  if (reason === "revoke") {
    return "All runtime readiness gates are revoked and cannot accept future work.";
  }
  return "All runtime readiness gates are blocked and cannot accept future work.";
}
