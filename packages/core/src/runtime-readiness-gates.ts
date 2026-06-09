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
  | "milestone_incomplete"
  | "policy_blocked"
  | "runtime_paused"
  | "permission_revoked";

export type RuntimeReadinessStopReason = "pause" | "revoke" | "blocked";

export const runtimeReadinessMilestoneStages = [
  "unavailable",
  "contract_ready",
  "ui_ready",
  "policy_ready",
  "audit_ready",
  "integration_ready",
] as const;

export type RuntimeReadinessMilestoneStage =
  (typeof runtimeReadinessMilestoneStages)[number];

export type RuntimeReadinessMilestoneConditionCategory =
  | "contract"
  | "documentation"
  | "visible_control"
  | "permission"
  | "policy"
  | "audit"
  | "retention"
  | "test"
  | "integration_boundary";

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

export interface RuntimeReadinessMilestoneCondition {
  readonly id: Identifier;
  readonly category: RuntimeReadinessMilestoneConditionCategory;
  readonly summary: string;
  readonly critical: true;
}

export interface RuntimeReadinessMilestone {
  readonly stage: RuntimeReadinessMilestoneStage;
  readonly label: string;
  readonly entrySummary: string;
  readonly conditions: readonly RuntimeReadinessMilestoneCondition[];
}

export type RuntimeReadinessMilestoneCatalog = Readonly<
  Record<RuntimeReadinessCapability, readonly RuntimeReadinessMilestone[]>
>;

export interface RuntimeReadinessMilestoneInput {
  readonly satisfiedConditionIds?: readonly Identifier[];
}

export type RuntimeReadinessMilestoneInputMap = Partial<
  Record<RuntimeReadinessCapability, RuntimeReadinessMilestoneInput>
>;

export interface RuntimeReadinessMilestoneConditionStatus
  extends RuntimeReadinessMilestoneCondition {
  readonly satisfied: boolean;
}

export interface RuntimeReadinessMilestoneStatus {
  readonly stage: RuntimeReadinessMilestoneStage;
  readonly label: string;
  readonly entrySummary: string;
  readonly complete: boolean;
  readonly criticalConditionCount: number;
  readonly satisfiedCriticalConditionCount: number;
  readonly missingCriticalConditionCount: number;
  readonly conditions: readonly RuntimeReadinessMilestoneConditionStatus[];
  readonly missingCriticalConditions: readonly RuntimeReadinessMilestoneConditionStatus[];
}

export interface RuntimeReadinessMilestoneSummary {
  readonly kind: "runtime_readiness_milestone_summary";
  readonly capability: RuntimeReadinessCapability;
  readonly currentStage: RuntimeReadinessMilestoneStage;
  readonly nextStage: RuntimeReadinessMilestoneStage | null;
  readonly integrationReady: boolean;
  readonly allCriticalConditionsSatisfied: boolean;
  readonly missingCriticalConditionCount: number;
  readonly nextMissingCriticalConditions: readonly RuntimeReadinessMilestoneConditionStatus[];
  readonly stages: readonly RuntimeReadinessMilestoneStatus[];
  readonly summary: string;
}

export type RuntimeReadinessMilestoneSummaryMap = Readonly<
  Record<RuntimeReadinessCapability, RuntimeReadinessMilestoneSummary>
>;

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
  readonly satisfiedMilestoneConditionIds?: readonly Identifier[];
  readonly extraBlockReasons?: readonly RuntimeReadinessBlockReason[];
}

export type RuntimeReadinessGateInputMap = Partial<
  Record<RuntimeReadinessCapability, RuntimeReadinessGateInput>
>;

export interface RuntimeReadinessGatesInput {
  readonly readinessStatus?: RuntimeReadinessStatus;
  readonly gateInputs?: RuntimeReadinessGateInputMap;
  readonly milestoneInputs?: RuntimeReadinessMilestoneInputMap;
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
  readonly milestoneSummary: RuntimeReadinessMilestoneSummary;
  readonly runtimeApiBoundary: RuntimeReadinessNoRuntimeApiBoundary;
  readonly summary: string;
}

export type RuntimeReadinessGateMap = Readonly<
  Record<RuntimeReadinessCapability, RuntimeReadinessGate>
>;

export interface RuntimeReadinessGatesModel {
  readonly kind: "runtime_readiness_gates";
  readonly gates: RuntimeReadinessGateMap;
  readonly milestoneSummaries: RuntimeReadinessMilestoneSummaryMap;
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

export const runtimeReadinessMilestoneCatalog = {
  real_sensing: [
    milestone(
      "unavailable",
      "Real sensing remains unavailable; only synthetic observations, mocks, or provider-neutral contracts may be used.",
      [],
    ),
    milestone(
      "contract_ready",
      "Real sensing may be designed only after source-neutral contracts define inputs, outputs, non-goals, and no-runtime boundaries.",
      [
        condition(
          "real_sensing",
          "contract_ready",
          "contract",
          "source_contract",
          "Define provider-neutral source contracts for screen, messages, audio, video, application state, device state, credentials, and token-balance observation without connecting sensor APIs.",
        ),
        condition(
          "real_sensing",
          "contract_ready",
          "documentation",
          "source_boundary_docs",
          "Document sensing trust boundaries, raw-payload non-goals, local-only defaults, and the fact that current packages are synthetic/mock-only.",
        ),
      ],
    ),
    milestone(
      "ui_ready",
      "Real sensing may appear in product planning only after visible status, pause, deny, review, and revoke controls are specified.",
      [
        condition(
          "real_sensing",
          "ui_ready",
          "visible_control",
          "source_status_surface",
          "Expose source, purpose, destination, raw-retention status, OS permission state, Vigilith grant state, pause, deny, and revoke controls.",
        ),
        condition(
          "real_sensing",
          "ui_ready",
          "test",
          "control_state_tests",
          "Test unavailable, active, paused, blocked, revoked, expired, and over-scoped sensing status without collecting real data.",
        ),
      ],
    ),
    milestone(
      "policy_ready",
      "Real sensing may be queued for implementation only after every capture interval or callback has a current grant and fail-closed policy gate.",
      [
        condition(
          "real_sensing",
          "policy_ready",
          "permission",
          "source_scoped_grants",
          "Require source-specific grants covering purpose, scope, sensitivity ceiling, data boundary, retention, expiry, and revocation.",
        ),
        condition(
          "real_sensing",
          "policy_ready",
          "policy",
          "pre_capture_policy",
          "Check grant state, pause state, revocation state, expiry, sensitivity, destination, and confirmation requirements before each collection interval or subscription callback.",
        ),
      ],
    ),
    milestone(
      "audit_ready",
      "Real sensing may be reviewed for integration only after minimized audit and retention behavior is complete and failure paths are tested.",
      [
        condition(
          "real_sensing",
          "audit_ready",
          "audit",
          "redacted_source_audit",
          "Audit grant, denial, start, stop, pause, revoke, policy, failure, and cleanup events using source ids and summaries without raw payloads.",
        ),
        condition(
          "real_sensing",
          "audit_ready",
          "retention",
          "local_ephemeral_default",
          "Keep raw sensing inputs local and ephemeral by default; require separate grant and policy paths for raw retention, transmission, or cross-source correlation.",
        ),
        condition(
          "real_sensing",
          "audit_ready",
          "test",
          "collect_nothing_failures",
          "Prove denied, paused, revoked, expired, over-scoped, over-sensitive, and failed sensors collect nothing and emit redacted status and audit records.",
        ),
      ],
    ),
    milestone(
      "integration_ready",
      "Real sensing may be connected only by an application or service owner after all prior milestones, permission docs, tests, and revocation controls are complete.",
      [
        condition(
          "real_sensing",
          "integration_ready",
          "integration_boundary",
          "service_owned_sensor_boundary",
          "Keep concrete sensor integration out of provider-neutral core; connect it only through a documented application or service boundary with visible revocation.",
        ),
        condition(
          "real_sensing",
          "integration_ready",
          "documentation",
          "permission_retention_update",
          "Update permission, data-flow, retention, status, revocation, and security-readiness documentation before enabling any real source.",
        ),
      ],
    ),
  ],
  model_invocation: [
    milestone(
      "unavailable",
      "Real model invocation remains unavailable; only noop/mock providers and metadata contracts may be used.",
      [],
    ),
    milestone(
      "contract_ready",
      "Model invocation may be designed only after provider-neutral request, response, redaction, and no-invocation contracts are complete.",
      [
        condition(
          "model_invocation",
          "contract_ready",
          "contract",
          "request_response_contract",
          "Define provider-neutral request and response metadata contracts for purpose, scope, sensitivity, data boundary, retention, policy metadata, and redaction status.",
        ),
        condition(
          "model_invocation",
          "contract_ready",
          "documentation",
          "provider_boundary_docs",
          "Document that provider-specific endpoints, SDKs, credentials, rate limits, prompt formats, and invocation code belong only in adapters or services.",
        ),
      ],
    ),
    milestone(
      "ui_ready",
      "Model invocation may appear in product planning only after users can see destination, data categories, retention, pending confirmations, pause, and revoke state.",
      [
        condition(
          "model_invocation",
          "ui_ready",
          "visible_control",
          "destination_status_surface",
          "Expose model destination, provider id, data categories, prompt/output retention, active grants, pending confirmations, pause, deny, and revoke controls.",
        ),
        condition(
          "model_invocation",
          "ui_ready",
          "test",
          "invocation_status_tests",
          "Test unavailable, mock-only, awaiting policy, awaiting confirmation, invoking, blocked, paused, revoked, and provider-error states without invoking a model.",
        ),
      ],
    ),
    milestone(
      "policy_ready",
      "Model invocation may be queued for implementation only after prompt assembly and transmission are guarded by current grants and fail-closed policy checks.",
      [
        condition(
          "model_invocation",
          "policy_ready",
          "permission",
          "prompt_data_grants",
          "Require grants for purpose, input sensitivity, destination, data boundary, prompt/output retention, provider retention, expiry, and revocation.",
        ),
        condition(
          "model_invocation",
          "policy_ready",
          "policy",
          "pre_invocation_policy",
          "Evaluate policy immediately before invocation using current grant, pause, revocation, expiry, sensitivity, data boundary, retention, and confirmation receipt state.",
        ),
        condition(
          "model_invocation",
          "policy_ready",
          "policy",
          "raw_prompt_rejection",
          "Reject raw prompts, full context, screen content, messages, audio, video, credentials, tokens, token balances, secrets, and unredacted sensitive input before provider handoff.",
        ),
      ],
    ),
    milestone(
      "audit_ready",
      "Model invocation may be reviewed for integration only after redacted audit, provider-retention documentation, and failure cleanup tests are complete.",
      [
        condition(
          "model_invocation",
          "audit_ready",
          "audit",
          "redacted_invocation_audit",
          "Audit request id, provider id, purpose, grant ids, policy outcome, confirmation receipt id, sensitivity, retention, redaction status, invocation status, failure category, retry state, and cleanup without raw prompts or outputs.",
        ),
        condition(
          "model_invocation",
          "audit_ready",
          "retention",
          "prompt_output_cleanup",
          "Document and enforce prompt, output, provider-retention, retry, cache, and log cleanup without retaining full prompts or sensitive model output by default.",
        ),
        condition(
          "model_invocation",
          "audit_ready",
          "test",
          "model_failure_paths",
          "Test missing grants, bypass attempts, unredacted input, stale confirmation, provider errors, timeouts, malformed output, output redaction, log redaction, and proof noop/mock providers do not invoke.",
        ),
      ],
    ),
    milestone(
      "integration_ready",
      "Real model invocation may be connected only through an adapter or service after all prior milestones, provider retention docs, tests, and policy controls are complete.",
      [
        condition(
          "model_invocation",
          "integration_ready",
          "integration_boundary",
          "adapter_or_service_provider_boundary",
          "Keep real model endpoints, credentials, SDKs, prompt templates, and provider-specific behavior out of core and behind a documented adapter or service boundary.",
        ),
        condition(
          "model_invocation",
          "integration_ready",
          "documentation",
          "model_permission_update",
          "Update permission, data-flow, provider retention, trust-boundary, confirmation, and security-readiness documentation before enabling real invocation.",
        ),
      ],
    ),
  ],
  adapter_io: [
    milestone(
      "unavailable",
      "Real adapter I/O remains unavailable; only mock manifests, compatibility contracts, and dry-run proposals may be used.",
      [],
    ),
    milestone(
      "contract_ready",
      "Adapter I/O may be designed only after provider-neutral operation, event, credential, and no-direct-execution contracts are complete.",
      [
        condition(
          "adapter_io",
          "contract_ready",
          "contract",
          "adapter_operation_contract",
          "Define provider-neutral contracts for outbound operations, inbound events, account references, credential references, destinations, response categories, and failure categories without network clients.",
        ),
        condition(
          "adapter_io",
          "contract_ready",
          "documentation",
          "adapter_readme_contract",
          "Document adapter capabilities, permissions, authentication, destinations, retention, rate limits, failure modes, trust boundary, license status, and non-goals.",
        ),
      ],
    ),
    milestone(
      "ui_ready",
      "Adapter I/O may appear in product planning only after account, destination, operation, pause, disconnect, deny, review, and revoke controls are specified.",
      [
        condition(
          "adapter_io",
          "ui_ready",
          "visible_control",
          "account_destination_surface",
          "Expose account connection, destination, operation type, data boundary, active grant, pause, disconnect, deny, review, and revoke controls.",
        ),
        condition(
          "adapter_io",
          "ui_ready",
          "test",
          "adapter_status_tests",
          "Test unavailable, disconnected, connected, awaiting policy, awaiting confirmation, blocked, paused, revoked, retrying, failed, and teardown states without external I/O.",
        ),
      ],
    ),
    milestone(
      "policy_ready",
      "Adapter I/O may be queued for implementation only after outbound transmission, inbound events, credential use, and provider-side state changes are policy-gated.",
      [
        condition(
          "adapter_io",
          "policy_ready",
          "permission",
          "destination_account_grants",
          "Require grants covering destination, account scope, operation type, sensitivity, data boundary, retention, expiry, allowed destinations, and revocation.",
        ),
        condition(
          "adapter_io",
          "policy_ready",
          "policy",
          "pre_io_policy",
          "Check outbound data minimization, destination boundaries, credential use, privacy-sensitive transmission, provider mutations, pause, revocation, and confirmation before I/O.",
        ),
        condition(
          "adapter_io",
          "policy_ready",
          "policy",
          "inbound_no_direct_execution",
          "Ensure inbound adapter events can only produce observations, context, suggestions, or action proposals that later pass through policy; they cannot execute directly.",
        ),
      ],
    ),
    milestone(
      "audit_ready",
      "Adapter I/O may be reviewed for integration only after redacted operation audit, retry cleanup, teardown, and external-failure tests are complete.",
      [
        condition(
          "adapter_io",
          "audit_ready",
          "audit",
          "redacted_adapter_audit",
          "Audit adapter id, destination, operation type, grant id, policy outcome, confirmation receipt id, response category, failure category, retry state, teardown, and cleanup without raw secrets or full payloads.",
        ),
        condition(
          "adapter_io",
          "audit_ready",
          "retention",
          "request_response_cleanup",
          "Document and enforce retention cleanup for requests, responses, retries, caches, account state, provider events, and logs.",
        ),
        condition(
          "adapter_io",
          "audit_ready",
          "test",
          "external_failure_paths",
          "Test authentication failure, revoked account, denied destination, external-boundary block, stale confirmation, timeout, malformed response, provider error, redaction, retry, and teardown after pause or revoke.",
        ),
      ],
    ),
    milestone(
      "integration_ready",
      "Real adapter I/O may be connected only through an adapter or service after all prior milestones, license review, docs, and tests are complete.",
      [
        condition(
          "adapter_io",
          "integration_ready",
          "integration_boundary",
          "adapter_service_boundary",
          "Keep provider-specific code, protocol clients, webhooks, credentials, and network behavior inside adapters or services with documented policy and teardown hooks.",
        ),
        condition(
          "adapter_io",
          "integration_ready",
          "documentation",
          "adapter_license_permission_update",
          "Update license audit, third-party notices, permission, data-flow, retention, trust-boundary, confirmation, and security-readiness documentation before enabling I/O.",
        ),
      ],
    ),
  ],
  persistent_memory: [
    milestone(
      "unavailable",
      "Persistent memory remains unavailable; only in-memory mocks and contract-only write-boundary evaluators may be used.",
      [],
    ),
    milestone(
      "contract_ready",
      "Persistent memory may be designed only after provider-neutral durable write, read, encryption, key, cleanup, and no-storage contracts are complete.",
      [
        condition(
          "persistent_memory",
          "contract_ready",
          "contract",
          "durable_memory_contract",
          "Define provider-neutral contracts for memory scopes, minimized records, key state, lock state, encryption requirement, retention cleanup, revocation cleanup, export, deletion, and failure status without storage I/O.",
        ),
        condition(
          "persistent_memory",
          "contract_ready",
          "documentation",
          "memory_boundary_docs",
          "Document that current memory is mock-only or contract-only and does not implement databases, file I/O, encrypted storage, embeddings, backups, or persistent audit storage.",
        ),
      ],
    ),
    milestone(
      "ui_ready",
      "Persistent memory may appear in product planning only after active scopes, retention deadlines, cleanup state, review, delete, export, pause, and revoke controls are specified.",
      [
        condition(
          "persistent_memory",
          "ui_ready",
          "visible_control",
          "memory_scope_surface",
          "Expose active memory scopes, purpose, data boundary, sensitivity ceiling, retention deadline, cleanup status, pause state, revoke state, review, delete, export, and deny-write controls.",
        ),
        condition(
          "persistent_memory",
          "ui_ready",
          "test",
          "memory_status_tests",
          "Test unavailable, ready, locked, paused, denied, cleanup pending, cleanup failed, revoked, expired, and export/delete states without durable storage.",
        ),
      ],
    ),
    milestone(
      "policy_ready",
      "Persistent memory may be queued for implementation only after reads and writes are guarded by current grants, key state, cleanup state, retention, and policy checks.",
      [
        condition(
          "persistent_memory",
          "policy_ready",
          "permission",
          "memory_scope_grants",
          "Require grants covering memory scope, purpose, sensitivity ceiling, data boundary, retention period, deletion behavior, export behavior, expiry, and revocation behavior.",
        ),
        condition(
          "persistent_memory",
          "policy_ready",
          "policy",
          "read_write_policy",
          "Evaluate policy before reads and writes using scope, purpose, sensitivity, data boundary, retention, key state, lock state, pause, revocation, expiry, cleanup status, and confirmation receipt state.",
        ),
        condition(
          "persistent_memory",
          "policy_ready",
          "policy",
          "raw_payload_rejection",
          "Reject raw screen, message, audio, video, credential, token, full-prompt, and external payload data before any persistent write boundary.",
        ),
      ],
    ),
    milestone(
      "audit_ready",
      "Persistent memory may be reviewed for integration only after redacted memory audit, full cleanup semantics, revocation cleanup, and storage-failure tests are complete.",
      [
        condition(
          "persistent_memory",
          "audit_ready",
          "audit",
          "redacted_memory_audit",
          "Audit memory scope, operation type, grant id, policy outcome, confirmation receipt id, retention deadline, deletion/export state, cleanup result, revocation cleanup, key state, and redaction status.",
        ),
        condition(
          "persistent_memory",
          "audit_ready",
          "retention",
          "storage_index_backup_cleanup",
          "Delete or render inaccessible expired and revoked records across primary storage, indexes, embeddings, caches, exports, backups, and logs before affected writes resume.",
        ),
        condition(
          "persistent_memory",
          "audit_ready",
          "test",
          "memory_failure_paths",
          "Test encryption required, missing key, key rotation, locked store, denied read/write, pause, revoke, expiry, stale confirmation, crash cleanup, backup cleanup, redacted audit, and refusal to persist raw payloads.",
        ),
      ],
    ),
    milestone(
      "integration_ready",
      "Persistent memory may be connected only by a storage owner after all prior milestones, encryption/key management docs, retention controls, and tests are complete.",
      [
        condition(
          "persistent_memory",
          "integration_ready",
          "integration_boundary",
          "storage_owner_boundary",
          "Keep concrete storage engines, encryption libraries, key management, backups, migrations, embeddings, filesystem/database access, and persistent audit storage behind documented storage-owner boundaries.",
        ),
        condition(
          "persistent_memory",
          "integration_ready",
          "documentation",
          "memory_permission_retention_update",
          "Update permission, memory README, data-flow, retention, encryption, key lifecycle, export/delete, revocation cleanup, and security-readiness documentation before enabling persistence.",
        ),
      ],
    ),
  ],
  action_execution: [
    milestone(
      "unavailable",
      "Real action execution remains unavailable; only proposals, policy metadata, and dry-run action results may be used.",
      [],
    ),
    milestone(
      "contract_ready",
      "Action execution may be designed only after provider-neutral proposal, dry-run preview, executor, result, rollback, and no-effects contracts are complete.",
      [
        condition(
          "action_execution",
          "contract_ready",
          "contract",
          "executor_contract",
          "Define provider-neutral action proposal, executor identity, risk, impacts, inputs, outputs, expected effects, dry-run preview, result, failure, rollback/no-rollback, and performed-effects contracts without executors.",
        ),
        condition(
          "action_execution",
          "contract_ready",
          "documentation",
          "execution_boundary_docs",
          "Document that current action packages are dry-run only, preserve executed false, and do not perform filesystem, shell, message, calendar, payment, setting, credential, device, or third-party agent effects.",
        ),
      ],
    ),
    milestone(
      "ui_ready",
      "Action execution may appear in product planning only after dry-run previews, queue status, confirmation, deny, pause, review, and revoke controls are specified.",
      [
        condition(
          "action_execution",
          "ui_ready",
          "visible_control",
          "action_queue_surface",
          "Expose action type, risk, impacts, data boundary, dry-run preview, pending, confirming, executing, completed, failed, blocked, paused, revoked, deny, confirm, pause, review, and revoke states.",
        ),
        condition(
          "action_execution",
          "ui_ready",
          "test",
          "action_status_tests",
          "Test queue, preview, confirmation, blocked, paused, revoked, failed, partial-failure, retry-limit, rollback/no-rollback disclosure, and completed display states without real effects.",
        ),
      ],
    ),
    milestone(
      "policy_ready",
      "Action execution may be queued for implementation only after every proposed action is classified and evaluated immediately before execution with fresh confirmation when required.",
      [
        condition(
          "action_execution",
          "policy_ready",
          "permission",
          "action_grants",
          "Require grants covering action type, purpose, scope, executor identity, risk, impacts, sensitivity, data boundary, retention, expiry, and revocation.",
        ),
        condition(
          "action_execution",
          "policy_ready",
          "policy",
          "pre_execution_policy",
          "Evaluate policy immediately before execution using current grant, pause, revocation, expiry, risk, data boundary, retention, impact classification, and confirmation receipt state.",
        ),
        condition(
          "action_execution",
          "policy_ready",
          "policy",
          "mandatory_confirmation",
          "Require fresh confirmation or block high-impact, destructive, financial, external-communication, privacy-sensitive, credential, shell, system-setting, permission-changing, and physical-device actions; keep critical actions blocked by default.",
        ),
      ],
    ),
    milestone(
      "audit_ready",
      "Action execution may be reviewed for integration only after complete effect audit, retention behavior, rollback disclosure, and failure-path tests are complete.",
      [
        condition(
          "action_execution",
          "audit_ready",
          "audit",
          "effect_trace_audit",
          "Audit proposal id, executor id, grant id, policy outcome, confirmation receipt id, dry-run preview id, start/end timestamps, result category, performed effects, rollback or no-rollback state, retry state, failure category, and cleanup.",
        ),
        condition(
          "action_execution",
          "audit_ready",
          "retention",
          "action_record_cleanup",
          "Document and enforce retention for action inputs, outputs, previews, confirmations, logs, result summaries, rollback records, retries, failed attempts, and cleanup records.",
        ),
        condition(
          "action_execution",
          "audit_ready",
          "test",
          "execution_failure_paths",
          "Test blocked execution, required confirmation, stale confirmation, revoked grant, pause during queue, executor failure, partial failure, rollback/no-rollback disclosure, retry limits, audit completeness, and no real effects in dry-run paths.",
        ),
      ],
    ),
    milestone(
      "integration_ready",
      "Real action execution may be connected only by an application or adapter owner after all prior milestones, policy owner approval, docs, and tests are complete.",
      [
        condition(
          "action_execution",
          "integration_ready",
          "integration_boundary",
          "executor_owner_boundary",
          "Keep filesystem, shell, network mutation, message, payment, credential, permission, device, system-setting, and third-party agent executors behind documented application, adapter, or service boundaries with policy and revocation hooks.",
        ),
        condition(
          "action_execution",
          "integration_ready",
          "documentation",
          "execution_permission_update",
          "Update permission, action README, dry-run preview, confirmation, retention, rollback/no-rollback, security-readiness, and owner-approval documentation before enabling execution.",
        ),
      ],
    ),
  ],
} as const satisfies RuntimeReadinessMilestoneCatalog;

export function createRuntimeReadinessGate(
  capability: RuntimeReadinessCapability,
  input: RuntimeReadinessGateInput = {},
): RuntimeReadinessGate {
  const catalogEntry = runtimeReadinessGateCatalog[capability];
  const readinessStatus = input.readinessStatus ?? "unavailable";
  const missingRequirements =
    input.missingRequirements ?? catalogEntry.missingRequirements;
  const milestoneSummary = createRuntimeReadinessMilestoneSummary(capability, {
    satisfiedConditionIds: input.satisfiedMilestoneConditionIds ?? [],
  });
  const blockReasons = resolveBlockReasons({
    readinessStatus,
    missingRequirements,
    milestoneSummary,
    extraBlockReasons: input.extraBlockReasons ?? [],
  });
  const canAcceptFutureWork =
    readinessStatus === "ready" &&
    missingRequirements.length === 0 &&
    milestoneSummary.integrationReady &&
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
    milestoneSummary,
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
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.real_sensing,
        input.milestoneInputs?.real_sensing,
      ),
    ),
    model_invocation: createRuntimeReadinessGate(
      "model_invocation",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.model_invocation,
        input.milestoneInputs?.model_invocation,
      ),
    ),
    adapter_io: createRuntimeReadinessGate(
      "adapter_io",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.adapter_io,
        input.milestoneInputs?.adapter_io,
      ),
    ),
    persistent_memory: createRuntimeReadinessGate(
      "persistent_memory",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.persistent_memory,
        input.milestoneInputs?.persistent_memory,
      ),
    ),
    action_execution: createRuntimeReadinessGate(
      "action_execution",
      createGateInput(
        input.readinessStatus,
        input.gateInputs?.action_execution,
        input.milestoneInputs?.action_execution,
      ),
    ),
  } satisfies RuntimeReadinessGateMap;
  const milestoneSummaries = {
    real_sensing: gates.real_sensing.milestoneSummary,
    model_invocation: gates.model_invocation.milestoneSummary,
    adapter_io: gates.adapter_io.milestoneSummary,
    persistent_memory: gates.persistent_memory.milestoneSummary,
    action_execution: gates.action_execution.milestoneSummary,
  } satisfies RuntimeReadinessMilestoneSummaryMap;
  const canAcceptFutureWork = Object.values(gates).every(
    (gate) => gate.canAcceptFutureWork,
  );

  return {
    kind: "runtime_readiness_gates",
    gates,
    milestoneSummaries,
    canAcceptFutureWork,
    runtimeApiBoundary: runtimeReadinessNoRuntimeApiBoundary,
    summary: canAcceptFutureWork
      ? "All runtime readiness gates can accept future work."
      : "Runtime readiness gates fail closed until missing requirements, visible controls, policy, audit, retention obligations, and readiness milestones are satisfied.",
  };
}

export function createRuntimeReadinessMilestoneSummary(
  capability: RuntimeReadinessCapability,
  input: RuntimeReadinessMilestoneInput = {},
): RuntimeReadinessMilestoneSummary {
  const satisfiedConditionIds = new Set(input.satisfiedConditionIds ?? []);
  const stages = runtimeReadinessMilestoneCatalog[capability].map((milestone) =>
    createRuntimeReadinessMilestoneStatus(milestone, satisfiedConditionIds),
  );
  const currentStage = resolveCurrentMilestoneStage(stages);
  const nextStage = stages.find((stage) => !stage.complete)?.stage ?? null;
  const missingCriticalConditionCount = stages.reduce(
    (count, stage) => count + stage.missingCriticalConditionCount,
    0,
  );
  const integrationReady =
    stages.at(-1)?.stage === "integration_ready" &&
    stages.at(-1)?.complete === true &&
    missingCriticalConditionCount === 0;
  const nextMissingCriticalConditions =
    stages.find((stage) => !stage.complete)?.missingCriticalConditions ?? [];

  return {
    kind: "runtime_readiness_milestone_summary",
    capability,
    currentStage,
    nextStage,
    integrationReady,
    allCriticalConditionsSatisfied: missingCriticalConditionCount === 0,
    missingCriticalConditionCount,
    nextMissingCriticalConditions,
    stages,
    summary: createRuntimeReadinessMilestoneSummaryText(
      capability,
      currentStage,
      nextStage,
      missingCriticalConditionCount,
    ),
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
    satisfiedMilestoneConditionIds:
      satisfiedMilestoneConditionIdsFromSummary(gate.milestoneSummary),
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
    milestoneSummaries: {
      real_sensing: gates.real_sensing.milestoneSummary,
      model_invocation: gates.model_invocation.milestoneSummary,
      adapter_io: gates.adapter_io.milestoneSummary,
      persistent_memory: gates.persistent_memory.milestoneSummary,
      action_execution: gates.action_execution.milestoneSummary,
    },
    canAcceptFutureWork: false,
    runtimeApiBoundary: runtimeReadinessNoRuntimeApiBoundary,
    summary: createStoppedGatesSummary(reason),
  };
}

function createGateInput(
  readinessStatus: RuntimeReadinessStatus | undefined,
  gateInput: RuntimeReadinessGateInput | undefined,
  milestoneInput: RuntimeReadinessMilestoneInput | undefined,
): RuntimeReadinessGateInput {
  const input =
    readinessStatus === undefined
      ? { ...gateInput }
      : { readinessStatus, ...gateInput };

  if (
    input.satisfiedMilestoneConditionIds !== undefined ||
    milestoneInput?.satisfiedConditionIds === undefined
  ) {
    return input;
  }

  return {
    ...input,
    satisfiedMilestoneConditionIds: milestoneInput.satisfiedConditionIds,
  };
}

function resolveBlockReasons(input: {
  readonly readinessStatus: RuntimeReadinessStatus;
  readonly missingRequirements: readonly RuntimeReadinessMissingRequirement[];
  readonly milestoneSummary: RuntimeReadinessMilestoneSummary;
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
  if (!input.milestoneSummary.allCriticalConditionsSatisfied) {
    reasons.push("milestone_incomplete");
  }
  reasons.push(...input.extraBlockReasons);

  return [...new Set(reasons)];
}

function createRuntimeReadinessMilestoneStatus(
  milestone: RuntimeReadinessMilestone,
  satisfiedConditionIds: ReadonlySet<Identifier>,
): RuntimeReadinessMilestoneStatus {
  const conditions = milestone.conditions.map((condition) => ({
    ...condition,
    satisfied: satisfiedConditionIds.has(condition.id),
  }));
  const missingCriticalConditions = conditions.filter(
    (condition) => condition.critical && !condition.satisfied,
  );
  const criticalConditionCount = conditions.filter(
    (condition) => condition.critical,
  ).length;

  return {
    stage: milestone.stage,
    label: milestone.label,
    entrySummary: milestone.entrySummary,
    complete: missingCriticalConditions.length === 0,
    criticalConditionCount,
    satisfiedCriticalConditionCount:
      criticalConditionCount - missingCriticalConditions.length,
    missingCriticalConditionCount: missingCriticalConditions.length,
    conditions,
    missingCriticalConditions,
  };
}

function resolveCurrentMilestoneStage(
  stages: readonly RuntimeReadinessMilestoneStatus[],
): RuntimeReadinessMilestoneStage {
  let currentStage: RuntimeReadinessMilestoneStage = "unavailable";

  for (const stage of stages) {
    if (!stage.complete) {
      return currentStage;
    }
    currentStage = stage.stage;
  }

  return currentStage;
}

function createRuntimeReadinessMilestoneSummaryText(
  capability: RuntimeReadinessCapability,
  currentStage: RuntimeReadinessMilestoneStage,
  nextStage: RuntimeReadinessMilestoneStage | null,
  missingCriticalConditionCount: number,
): string {
  if (nextStage === null) {
    return `${capability} milestone map has satisfied every critical condition through integration_ready; the runtime gate still needs an explicit ready status and no missing gate requirements before real work can be accepted.`;
  }

  return `${capability} milestone map is at ${currentStage}; ${missingCriticalConditionCount} critical condition(s) remain before ${nextStage} and later stages can be treated as complete.`;
}

function satisfiedMilestoneConditionIdsFromSummary(
  milestoneSummary: RuntimeReadinessMilestoneSummary,
): readonly Identifier[] {
  return milestoneSummary.stages.flatMap((stage) =>
    stage.conditions
      .filter((condition) => condition.satisfied)
      .map((condition) => condition.id),
  );
}

function milestone(
  stage: RuntimeReadinessMilestoneStage,
  entrySummary: string,
  conditions: readonly RuntimeReadinessMilestoneCondition[],
): RuntimeReadinessMilestone {
  return {
    stage,
    label: stageLabel(stage),
    entrySummary,
    conditions,
  };
}

function condition(
  capability: RuntimeReadinessCapability,
  stage: RuntimeReadinessMilestoneStage,
  category: RuntimeReadinessMilestoneConditionCategory,
  slug: string,
  summary: string,
): RuntimeReadinessMilestoneCondition {
  return {
    id: `${capability}:${stage}:${slug}`,
    category,
    summary,
    critical: true,
  };
}

function stageLabel(stage: RuntimeReadinessMilestoneStage): string {
  if (stage === "contract_ready") {
    return "Contract ready";
  }
  if (stage === "ui_ready") {
    return "UI ready";
  }
  if (stage === "policy_ready") {
    return "Policy ready";
  }
  if (stage === "audit_ready") {
    return "Audit ready";
  }
  if (stage === "integration_ready") {
    return "Integration ready";
  }
  return "Unavailable";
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
