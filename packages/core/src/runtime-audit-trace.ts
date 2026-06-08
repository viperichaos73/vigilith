import {
  dataBoundaries,
  permissionLifecycleStates,
  permissionRetentions,
  policyOutcomes,
  riskLevels,
} from "@vigilith/permissions";
import type {
  DataBoundary,
  PermissionLifecycleState,
  PermissionRetention,
  PolicyOutcome,
  RiskLevel,
} from "@vigilith/permissions";
import type { Identifier, IsoTimestamp } from "./primitives.js";

export type RuntimeAuditTraceStorage = "in_memory_only";

export type RuntimeAuditStage =
  | "planner"
  | "task"
  | "action"
  | "ui_intent"
  | "policy"
  | "permission"
  | "runtime";

export type RuntimeAuditEventType =
  | "planner_decision"
  | "task_candidate"
  | "action_proposal"
  | "action_dry_run"
  | "policy_evaluation"
  | "ui_intent"
  | "permission_lifecycle"
  | "runtime_state";

export type RuntimeAuditUiCategory =
  | "consent"
  | "context"
  | "event"
  | "policy"
  | "action"
  | "system";

export type RuntimeAuditUiOutcome =
  | "info"
  | "allowed"
  | "asked"
  | "denied"
  | "dry_run";

export type RuntimeAuditUiIntentType =
  | "approve"
  | "deny"
  | "revoke"
  | "pause"
  | "resume"
  | "select_scenario"
  | "review_permissions"
  | "review_audit"
  | "permission_response";

export type TraceDryRunStatus =
  | "not_applicable"
  | "local_only"
  | "dry_run"
  | "requires_confirmation"
  | "blocked";

export interface TracePolicySnapshot {
  readonly policyDecisionId: Identifier;
  readonly evaluatedAt: IsoTimestamp;
  readonly outcome: PolicyOutcome;
  readonly risk: RiskLevel;
  readonly summary: string;
  readonly matchedRuleId?: Identifier;
  readonly confirmationRequestId?: Identifier;
  readonly confirmationReceiptId?: Identifier;
  readonly sensitiveDetailsRedacted: true;
}

export interface TracePermissionReference {
  readonly grantId: Identifier;
  readonly state: PermissionLifecycleState;
  readonly scopeSummary: string;
  readonly purposeSummary: string;
  readonly active: boolean;
  readonly revocable: boolean;
}

export interface TraceRetentionSummary {
  readonly retention: PermissionRetention;
  readonly dataBoundary: DataBoundary;
  readonly expiresAt?: IsoTimestamp;
  readonly traceStorage: RuntimeAuditTraceStorage;
  readonly storesRawSensitiveContent: false;
  readonly externalTransmission: false;
}

export interface TraceDryRunSummary {
  readonly status: TraceDryRunStatus;
  readonly recordedAt: IsoTimestamp;
  readonly summary: string;
  readonly executed: false;
  readonly performedEffects: readonly [];
  readonly sensitiveDetailsRedacted: true;
}

export interface RuntimeAuditEvent {
  readonly id: Identifier;
  readonly sequence: number;
  readonly occurredAt: IsoTimestamp;
  readonly stage: RuntimeAuditStage;
  readonly eventType: RuntimeAuditEventType;
  readonly category: RuntimeAuditUiCategory;
  readonly summary: string;
  readonly relatedIds: readonly [Identifier, ...Identifier[]];
  readonly parentEventIds: readonly Identifier[];
  readonly policy?: TracePolicySnapshot;
  readonly permissionReferences: readonly TracePermissionReference[];
  readonly retention: TraceRetentionSummary;
  readonly dryRun: TraceDryRunSummary;
  readonly uiIntentType?: RuntimeAuditUiIntentType;
  readonly approvalDoesNotExecute?: true;
  readonly wouldExecuteAction?: false;
  readonly createsConfirmationReceipt?: false;
  readonly adapterCalled?: false;
  readonly sensitiveDetailsRedacted: true;
  readonly rawSensitiveContentIncluded: false;
  readonly executed: false;
}

export interface RuntimeAuditTrace {
  readonly id: Identifier;
  readonly createdAt: IsoTimestamp;
  readonly purpose: string;
  readonly rootIds: readonly Identifier[];
  readonly eventIds: readonly Identifier[];
  readonly events: readonly RuntimeAuditEvent[];
  readonly storage: RuntimeAuditTraceStorage;
  readonly sensitiveDetailsRedacted: true;
  readonly rawSensitiveContentIncluded: false;
  readonly actionsExecuted: false;
  readonly externalTransmission: false;
  readonly latestAt?: IsoTimestamp;
}

export interface RuntimeAuditTraceInput {
  readonly id: Identifier;
  readonly createdAt: IsoTimestamp;
  readonly purpose: string;
  readonly rootIds?: readonly Identifier[];
  readonly events?: readonly unknown[];
}

export interface RuntimeAuditTraceTimelineItem {
  readonly id: Identifier;
  readonly occurredAt: IsoTimestamp;
  readonly category: RuntimeAuditUiCategory;
  readonly title: string;
  readonly summary: string;
  readonly outcome: RuntimeAuditUiOutcome;
  readonly risk: RiskLevel;
  readonly relatedIds: readonly [Identifier, ...Identifier[]];
  readonly sensitiveDetailsRedacted: true;
}

export interface RuntimeAuditTraceSummary {
  readonly traceId: Identifier;
  readonly createdAt: IsoTimestamp;
  readonly purpose: string;
  readonly eventCount: number;
  readonly eventIds: readonly Identifier[];
  readonly relatedIds: readonly Identifier[];
  readonly policyOutcomes: readonly PolicyOutcome[];
  readonly permissionGrantIds: readonly Identifier[];
  readonly revokedPermissionGrantIds: readonly Identifier[];
  readonly dryRunStatuses: readonly TraceDryRunStatus[];
  readonly uiIntentTypes: readonly RuntimeAuditUiIntentType[];
  readonly approvalIntentCount: number;
  readonly pauseIntentCount: number;
  readonly revokeIntentCount: number;
  readonly actionDryRunCount: number;
  readonly timeline: readonly RuntimeAuditTraceTimelineItem[];
  readonly storage: RuntimeAuditTraceStorage;
  readonly sensitiveDetailsRedacted: true;
  readonly rawSensitiveContentIncluded: false;
  readonly actionsExecuted: false;
  readonly externalTransmission: false;
  readonly performedEffects: readonly [];
  readonly latestAt?: IsoTimestamp;
}

export type RuntimeAuditTraceErrorCode =
  | "invalid_trace"
  | "invalid_event"
  | "raw_sensitive_content_not_allowed"
  | "unredacted_summary"
  | "ui_audit_label_not_policy_outcome"
  | "execution_not_allowed";

export class RuntimeAuditTraceError extends Error {
  public readonly code: RuntimeAuditTraceErrorCode;

  public constructor(code: RuntimeAuditTraceErrorCode, message: string) {
    super(message);
    this.name = "RuntimeAuditTraceError";
    this.code = code;
  }
}

const maxSummaryLength = 640;
const maxIdentifierLength = 256;
const maxPurposeLength = 320;

const runtimeAuditStages: readonly RuntimeAuditStage[] = [
  "planner",
  "task",
  "action",
  "ui_intent",
  "policy",
  "permission",
  "runtime",
];

const runtimeAuditEventTypes: readonly RuntimeAuditEventType[] = [
  "planner_decision",
  "task_candidate",
  "action_proposal",
  "action_dry_run",
  "policy_evaluation",
  "ui_intent",
  "permission_lifecycle",
  "runtime_state",
];

const runtimeAuditCategories: readonly RuntimeAuditUiCategory[] = [
  "consent",
  "context",
  "event",
  "policy",
  "action",
  "system",
];

const runtimeAuditUiIntentTypes: readonly RuntimeAuditUiIntentType[] = [
  "approve",
  "deny",
  "revoke",
  "pause",
  "resume",
  "select_scenario",
  "review_permissions",
  "review_audit",
  "permission_response",
];

const traceDryRunStatuses: readonly TraceDryRunStatus[] = [
  "not_applicable",
  "local_only",
  "dry_run",
  "requires_confirmation",
  "blocked",
];

const uiAuditOutcomeLabels = ["info", "asked", "denied", "dry_run"] as const;
const actionDryRunStatuses: readonly TraceDryRunStatus[] = [
  "dry_run",
  "requires_confirmation",
  "blocked",
];

const eventInputKeys = new Set([
  "id",
  "sequence",
  "occurredAt",
  "stage",
  "eventType",
  "category",
  "summary",
  "relatedIds",
  "parentEventIds",
  "policy",
  "permissionReferences",
  "retention",
  "dryRun",
  "uiIntentType",
  "approvalDoesNotExecute",
  "wouldExecuteAction",
  "createsConfirmationReceipt",
  "adapterCalled",
  "sensitiveDetailsRedacted",
  "rawSensitiveContentIncluded",
  "executed",
]);

const policyInputKeys = new Set([
  "policyDecisionId",
  "evaluatedAt",
  "outcome",
  "risk",
  "summary",
  "matchedRuleId",
  "confirmationRequestId",
  "confirmationReceiptId",
  "sensitiveDetailsRedacted",
]);

const permissionInputKeys = new Set([
  "grantId",
  "state",
  "scopeSummary",
  "purposeSummary",
  "active",
  "revocable",
]);

const retentionInputKeys = new Set([
  "retention",
  "dataBoundary",
  "expiresAt",
  "traceStorage",
  "storesRawSensitiveContent",
  "externalTransmission",
]);

const dryRunInputKeys = new Set([
  "status",
  "recordedAt",
  "summary",
  "executed",
  "performedEffects",
  "sensitiveDetailsRedacted",
]);

const rawSensitiveFieldNames = new Set([
  "rawscreen",
  "rawscreencontent",
  "screencontent",
  "rawmessage",
  "rawmessagecontent",
  "messagecontent",
  "rawaudio",
  "rawaudiocontent",
  "audiocontent",
  "rawvideo",
  "rawvideocontent",
  "videocontent",
  "credential",
  "credentials",
  "secret",
  "secrets",
  "password",
  "passwords",
  "token",
  "tokens",
  "accesstoken",
  "apitoken",
  "tokenbalance",
  "devicestate",
  "fullprompt",
  "prompttext",
  "promptbody",
  "rawprompt",
  "input",
  "payload",
  "context",
  "transcript",
]);

const rawSensitiveFlagNames = new Set([
  "containsrawsensitiveinput",
  "rawsensitivecontentincluded",
  "rawscreenincluded",
  "rawmessageincluded",
  "rawaudioincluded",
  "rawvideoincluded",
  "credentialincluded",
  "tokenincluded",
  "fullpromptincluded",
]);

const blockedContentClassifications = new Set([
  "raw_screen",
  "raw_message",
  "raw_audio",
  "raw_video",
  "credential",
  "token",
  "full_prompt",
]);

const sensitivePayloadPatterns: readonly RegExp[] = [
  /\b(?:password|credential|token|api[_-]?key|secret)\s*[:=]/i,
  /\bauthorization\s*:\s*bearer\s+\S+/i,
  /\b(?:sk|xox[baprs])-[A-Za-z0-9_-]{16,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/i,
  /\bfull prompt\s*[:=]/i,
  /\braw (?:screen|message|audio|video)\s*(?:content|payload)?\s*[:=]/i,
  /\b(?:screen|message|audio|video)\s*(?:content|payload)\s*[:=]/i,
];

export function createRuntimeAuditTrace(
  input: RuntimeAuditTraceInput,
): RuntimeAuditTrace {
  if (!isRecord(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_trace",
      "Runtime audit trace input must be an object.",
    );
  }

  const id = readIdentifier(input.id, "trace id");
  const createdAt = readTimestamp(input.createdAt, "trace createdAt");
  const purpose = readSafeText(input.purpose, "trace purpose", maxPurposeLength);
  const rootIds =
    input.rootIds === undefined
      ? []
      : readIdentifierArray(input.rootIds, "trace rootIds", false);

  const traceWithoutEvents = createTraceModel({
    id,
    createdAt,
    purpose,
    rootIds,
    events: [],
  });

  let trace = traceWithoutEvents;

  for (const event of input.events ?? []) {
    trace = appendRuntimeAuditEvent(trace, event);
  }

  return trace;
}

export function appendRuntimeAuditEvent(
  trace: RuntimeAuditTrace,
  event: unknown,
): RuntimeAuditTrace {
  assertTraceShape(trace);

  const normalized = normalizeRuntimeAuditEvent(
    event,
    trace.events.length + 1,
  );

  if (trace.eventIds.includes(normalized.id)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Runtime audit event identifiers must be unique within a trace.",
    );
  }

  return createTraceModel({
    id: trace.id,
    createdAt: trace.createdAt,
    purpose: trace.purpose,
    rootIds: trace.rootIds,
    events: sortEvents([...trace.events, normalized]),
  });
}

export function summarizeRuntimeAuditTrace(
  trace: RuntimeAuditTrace,
): RuntimeAuditTraceSummary {
  assertTraceShape(trace);

  const events = sortEvents([...trace.events]);
  const latestAt = events.at(-1)?.occurredAt;
  const policyOutcomes = events.flatMap((event) =>
    event.policy === undefined ? [] : [event.policy.outcome],
  );
  const permissionGrantIds = uniqueStrings(
    events.flatMap((event) =>
      event.permissionReferences.map((reference) => reference.grantId),
    ),
  );
  const revokedPermissionGrantIds = uniqueStrings(
    events.flatMap((event) =>
      event.permissionReferences
        .filter((reference) => reference.state === "revoked")
        .map((reference) => reference.grantId),
    ),
  );
  const uiIntentTypes = events.flatMap((event) =>
    event.uiIntentType === undefined ? [] : [event.uiIntentType],
  );

  const base = {
    traceId: trace.id,
    createdAt: trace.createdAt,
    purpose: trace.purpose,
    eventCount: events.length,
    eventIds: events.map((event) => event.id),
    relatedIds: uniqueStrings(events.flatMap((event) => event.relatedIds)),
    policyOutcomes,
    permissionGrantIds,
    revokedPermissionGrantIds,
    dryRunStatuses: events.map((event) => event.dryRun.status),
    uiIntentTypes,
    approvalIntentCount: uiIntentTypes.filter((type) => type === "approve")
      .length,
    pauseIntentCount: uiIntentTypes.filter((type) => type === "pause").length,
    revokeIntentCount: uiIntentTypes.filter((type) => type === "revoke")
      .length,
    actionDryRunCount: events.filter(
      (event) => event.stage === "action" && event.dryRun.status === "dry_run",
    ).length,
    timeline: events.map(toTimelineItem),
    storage: "in_memory_only",
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    actionsExecuted: false,
    externalTransmission: false,
    performedEffects: [],
  } as const satisfies Omit<RuntimeAuditTraceSummary, "latestAt">;

  return latestAt === undefined ? base : { ...base, latestAt };
}

function normalizeRuntimeAuditEvent(
  input: unknown,
  sequence: number,
): RuntimeAuditEvent {
  assertNoRawSensitiveMarkers(input);

  if (!isRecord(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Runtime audit event must be an object.",
    );
  }

  assertOnlyKeys(input, eventInputKeys, "runtime audit event");

  if (input.sensitiveDetailsRedacted !== true) {
    throw new RuntimeAuditTraceError(
      "unredacted_summary",
      "Runtime audit events must carry redacted summaries only.",
    );
  }

  if (input.rawSensitiveContentIncluded !== false) {
    throw new RuntimeAuditTraceError(
      "raw_sensitive_content_not_allowed",
      "Runtime audit events must not include raw sensitive content.",
    );
  }

  if (input.executed !== false) {
    throw new RuntimeAuditTraceError(
      "execution_not_allowed",
      "Runtime audit events may only record executed: false.",
    );
  }

  const stage = readKnownValue(
    input.stage,
    runtimeAuditStages,
    "runtime audit stage",
  );
  const eventType = readKnownValue(
    input.eventType,
    runtimeAuditEventTypes,
    "runtime audit event type",
  );
  const category = readKnownValue(
    input.category,
    runtimeAuditCategories,
    "runtime audit category",
  );

  if (!stageAllowsCategory(stage, category)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Runtime audit event category must match the event stage boundary.",
    );
  }

  const policy =
    input.policy === undefined ? undefined : normalizePolicy(input.policy);
  const permissionReferences =
    input.permissionReferences === undefined
      ? []
      : normalizePermissionReferences(input.permissionReferences);
  const retention = normalizeRetention(input.retention);
  const dryRun = normalizeDryRun(input.dryRun);
  const uiIntentType =
    input.uiIntentType === undefined
      ? undefined
      : readKnownValue(
          input.uiIntentType,
          runtimeAuditUiIntentTypes,
          "UI intent type",
        );

  if (stage === "action" && policy === undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Action audit events must reference a canonical policy snapshot.",
    );
  }

  if (stage === "action" && !actionDryRunStatuses.includes(dryRun.status)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Action audit events must record dry-run, confirmation, or blocked status.",
    );
  }

  if (stage === "ui_intent" && uiIntentType === undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "UI intent audit events must include a UI intent type.",
    );
  }

  if (stage !== "ui_intent" && uiIntentType !== undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Only UI intent audit events may include a UI intent type.",
    );
  }

  if (uiIntentType !== undefined) {
    if (
      input.wouldExecuteAction !== false ||
      input.createsConfirmationReceipt !== false ||
      input.adapterCalled !== false
    ) {
      throw new RuntimeAuditTraceError(
        "execution_not_allowed",
        "UI intent trace events must not execute actions, create receipts, or call adapters.",
      );
    }

    if (
      uiIntentType === "approve" &&
      input.approvalDoesNotExecute !== true
    ) {
      throw new RuntimeAuditTraceError(
        "execution_not_allowed",
        "Approval UI intents must explicitly state approvalDoesNotExecute: true.",
      );
    }

    if (
      uiIntentType === "approve" &&
      dryRun.status !== "local_only" &&
      dryRun.status !== "blocked"
    ) {
      throw new RuntimeAuditTraceError(
        "execution_not_allowed",
        "Approval UI intents can only be recorded as local-only or blocked trace events.",
      );
    }
  }

  if (eventType === "policy_evaluation" && policy === undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Policy evaluation audit events must include a policy snapshot.",
    );
  }

  const base = {
    id: readIdentifier(input.id, "event id"),
    sequence,
    occurredAt: readTimestamp(input.occurredAt, "event occurredAt"),
    stage,
    eventType,
    category,
    summary: readSafeText(input.summary, "event summary", maxSummaryLength),
    relatedIds: readIdentifierArray(input.relatedIds, "event relatedIds", true),
    parentEventIds:
      input.parentEventIds === undefined
        ? []
        : readIdentifierArray(
            input.parentEventIds,
            "event parentEventIds",
            false,
          ),
    permissionReferences,
    retention,
    dryRun,
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
  } as const;

  return {
    ...base,
    ...(policy === undefined ? {} : { policy }),
    ...(uiIntentType === undefined ? {} : { uiIntentType }),
    ...(input.approvalDoesNotExecute === true
      ? { approvalDoesNotExecute: true as const }
      : {}),
    ...(input.wouldExecuteAction === false
      ? { wouldExecuteAction: false as const }
      : {}),
    ...(input.createsConfirmationReceipt === false
      ? { createsConfirmationReceipt: false as const }
      : {}),
    ...(input.adapterCalled === false ? { adapterCalled: false as const } : {}),
  };
}

function normalizePolicy(input: unknown): TracePolicySnapshot {
  if (!isRecord(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Policy snapshot must be an object.",
    );
  }

  assertOnlyKeys(input, policyInputKeys, "policy snapshot");

  if (input.sensitiveDetailsRedacted !== true) {
    throw new RuntimeAuditTraceError(
      "unredacted_summary",
      "Policy snapshots must carry redacted summaries only.",
    );
  }

  if (
    typeof input.outcome === "string" &&
    uiAuditOutcomeLabels.includes(
      input.outcome as (typeof uiAuditOutcomeLabels)[number],
    )
  ) {
    throw new RuntimeAuditTraceError(
      "ui_audit_label_not_policy_outcome",
      "UI audit labels such as asked or denied are not authorization outcomes.",
    );
  }

  const outcome = readKnownValue(
    input.outcome,
    policyOutcomes,
    "policy outcome",
  );
  const risk = readKnownValue(input.risk, riskLevels, "policy risk");
  const matchedRuleId =
    input.matchedRuleId === undefined
      ? undefined
      : readIdentifier(input.matchedRuleId, "matched rule id");
  const confirmationRequestId =
    input.confirmationRequestId === undefined
      ? undefined
      : readIdentifier(input.confirmationRequestId, "confirmation request id");
  const confirmationReceiptId =
    input.confirmationReceiptId === undefined
      ? undefined
      : readIdentifier(input.confirmationReceiptId, "confirmation receipt id");

  return {
    policyDecisionId: readIdentifier(
      input.policyDecisionId,
      "policy decision id",
    ),
    evaluatedAt: readTimestamp(input.evaluatedAt, "policy evaluatedAt"),
    outcome,
    risk,
    summary: readSafeText(input.summary, "policy summary", maxSummaryLength),
    ...(matchedRuleId === undefined ? {} : { matchedRuleId }),
    ...(confirmationRequestId === undefined ? {} : { confirmationRequestId }),
    ...(confirmationReceiptId === undefined ? {} : { confirmationReceiptId }),
    sensitiveDetailsRedacted: true,
  };
}

function normalizePermissionReferences(
  input: unknown,
): readonly TracePermissionReference[] {
  if (!Array.isArray(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Permission references must be an array.",
    );
  }

  return input.map((reference) => {
    if (!isRecord(reference)) {
      throw new RuntimeAuditTraceError(
        "invalid_event",
        "Permission reference must be an object.",
      );
    }

    assertOnlyKeys(reference, permissionInputKeys, "permission reference");

    const state = readKnownValue(
      reference.state,
      permissionLifecycleStates,
      "permission reference state",
    );
    const active = readBoolean(reference.active, "permission active");

    if (state !== "granted" && active) {
      throw new RuntimeAuditTraceError(
        "invalid_event",
        "Only granted permission references may be active.",
      );
    }

    return {
      grantId: readIdentifier(reference.grantId, "permission grant id"),
      state,
      scopeSummary: readSafeText(
        reference.scopeSummary,
        "permission scope summary",
        maxSummaryLength,
      ),
      purposeSummary: readSafeText(
        reference.purposeSummary,
        "permission purpose summary",
        maxSummaryLength,
      ),
      active,
      revocable: readBoolean(reference.revocable, "permission revocable"),
    };
  });
}

function normalizeRetention(input: unknown): TraceRetentionSummary {
  if (!isRecord(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Retention summary must be an object.",
    );
  }

  assertOnlyKeys(input, retentionInputKeys, "retention summary");

  if (input.traceStorage !== "in_memory_only") {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Runtime audit traces are in-memory only.",
    );
  }

  if (input.storesRawSensitiveContent !== false) {
    throw new RuntimeAuditTraceError(
      "raw_sensitive_content_not_allowed",
      "Runtime audit traces cannot retain raw sensitive content.",
    );
  }

  if (input.externalTransmission !== false) {
    throw new RuntimeAuditTraceError(
      "raw_sensitive_content_not_allowed",
      "Runtime audit traces cannot transmit sensitive details externally.",
    );
  }

  const retention = readKnownValue(
    input.retention,
    permissionRetentions,
    "permission retention",
  );
  const dataBoundary = readKnownValue(
    input.dataBoundary,
    dataBoundaries,
    "data boundary",
  );
  const expiresAt =
    input.expiresAt === undefined
      ? undefined
      : readTimestamp(input.expiresAt, "retention expiresAt");

  if (retention === "expires_at" && expiresAt === undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "expires_at retention requires expiresAt.",
    );
  }

  if (retention !== "expires_at" && expiresAt !== undefined) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Only expires_at retention may include expiresAt.",
    );
  }

  return {
    retention,
    dataBoundary,
    ...(expiresAt === undefined ? {} : { expiresAt }),
    traceStorage: "in_memory_only",
    storesRawSensitiveContent: false,
    externalTransmission: false,
  };
}

function normalizeDryRun(input: unknown): TraceDryRunSummary {
  if (!isRecord(input)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      "Dry-run summary must be an object.",
    );
  }

  assertOnlyKeys(input, dryRunInputKeys, "dry-run summary");

  if (input.sensitiveDetailsRedacted !== true) {
    throw new RuntimeAuditTraceError(
      "unredacted_summary",
      "Dry-run summaries must be redacted.",
    );
  }

  if (input.executed !== false) {
    throw new RuntimeAuditTraceError(
      "execution_not_allowed",
      "Runtime audit dry-run summaries may only record executed: false.",
    );
  }

  if (
    !Array.isArray(input.performedEffects) ||
    input.performedEffects.length > 0
  ) {
    throw new RuntimeAuditTraceError(
      "execution_not_allowed",
      "Runtime audit traces must record zero performed effects.",
    );
  }

  return {
    status: readKnownValue(
      input.status,
      traceDryRunStatuses,
      "dry-run status",
    ),
    recordedAt: readTimestamp(input.recordedAt, "dry-run recordedAt"),
    summary: readSafeText(input.summary, "dry-run summary", maxSummaryLength),
    executed: false,
    performedEffects: [],
    sensitiveDetailsRedacted: true,
  };
}

function createTraceModel(input: {
  readonly id: Identifier;
  readonly createdAt: IsoTimestamp;
  readonly purpose: string;
  readonly rootIds: readonly Identifier[];
  readonly events: readonly RuntimeAuditEvent[];
}): RuntimeAuditTrace {
  const events = sortEvents([...input.events]);
  const latestAt = events.at(-1)?.occurredAt;
  const eventIds = events.map((event) => event.id);

  const base = {
    id: input.id,
    createdAt: input.createdAt,
    purpose: input.purpose,
    rootIds: [...input.rootIds],
    eventIds,
    events,
    storage: "in_memory_only",
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    actionsExecuted: false,
    externalTransmission: false,
  } as const satisfies Omit<RuntimeAuditTrace, "latestAt">;

  return latestAt === undefined ? base : { ...base, latestAt };
}

function toTimelineItem(event: RuntimeAuditEvent): RuntimeAuditTraceTimelineItem {
  return {
    id: event.id,
    occurredAt: event.occurredAt,
    category: event.category,
    title: titleForEvent(event),
    summary: event.summary,
    outcome: uiOutcomeForEvent(event),
    risk: event.policy?.risk ?? "low",
    relatedIds: event.relatedIds,
    sensitiveDetailsRedacted: true,
  };
}

function uiOutcomeForEvent(event: RuntimeAuditEvent): RuntimeAuditUiOutcome {
  if (event.dryRun.status === "dry_run") {
    return "dry_run";
  }

  if (event.policy === undefined) {
    return event.dryRun.status === "blocked" ? "denied" : "info";
  }

  if (event.policy.outcome === "allowed") {
    return "allowed";
  }

  if (event.policy.outcome === "requires_confirmation") {
    return "asked";
  }

  return "denied";
}

function titleForEvent(event: RuntimeAuditEvent): string {
  const label = event.eventType.replaceAll("_", " ");
  return `${event.stage}: ${label}`;
}

function assertTraceShape(trace: RuntimeAuditTrace): void {
  if (!isRecord(trace)) {
    throw new RuntimeAuditTraceError(
      "invalid_trace",
      "Runtime audit trace must be an object.",
    );
  }

  if (
    !isBoundedIdentifier(trace.id) ||
    parseTimestamp(trace.createdAt) === undefined ||
    typeof trace.purpose !== "string" ||
    trace.purpose.trim().length === 0 ||
    !Array.isArray(trace.rootIds) ||
    !Array.isArray(trace.eventIds) ||
    !Array.isArray(trace.events) ||
    trace.storage !== "in_memory_only" ||
    trace.sensitiveDetailsRedacted !== true ||
    trace.rawSensitiveContentIncluded !== false ||
    trace.actionsExecuted !== false ||
    trace.externalTransmission !== false
  ) {
    throw new RuntimeAuditTraceError(
      "invalid_trace",
      "Runtime audit trace metadata is malformed.",
    );
  }

  if (new Set(trace.eventIds).size !== trace.eventIds.length) {
    throw new RuntimeAuditTraceError(
      "invalid_trace",
      "Runtime audit trace event identifiers must be unique.",
    );
  }
}

function stageAllowsCategory(
  stage: RuntimeAuditStage,
  category: RuntimeAuditUiCategory,
): boolean {
  if (stage === "action") {
    return category === "action";
  }

  if (stage === "policy") {
    return category === "policy";
  }

  if (stage === "permission") {
    return category === "consent";
  }

  if (stage === "runtime") {
    return category === "system";
  }

  if (stage === "ui_intent") {
    return category === "event" || category === "consent" || category === "system";
  }

  return category === "event" || category === "context";
}

function sortEvents(
  events: readonly RuntimeAuditEvent[],
): readonly RuntimeAuditEvent[] {
  return [...events].sort((left, right) => {
    const timeOrder = left.occurredAt.localeCompare(right.occurredAt);

    if (timeOrder !== 0) {
      return timeOrder;
    }

    const sequenceOrder = left.sequence - right.sequence;

    if (sequenceOrder !== 0) {
      return sequenceOrder;
    }

    return left.id.localeCompare(right.id);
  });
}

function uniqueStrings(values: readonly Identifier[]): readonly Identifier[] {
  return [...new Set(values)];
}

function assertNoRawSensitiveMarkers(value: unknown, path = "event"): void {
  if (typeof value === "string") {
    if (sensitivePayloadPatterns.some((pattern) => pattern.test(value))) {
      throw new RuntimeAuditTraceError(
        "raw_sensitive_content_not_allowed",
        `Runtime audit ${path} appears to contain raw sensitive content.`,
      );
    }

    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      assertNoRawSensitiveMarkers(item, `${path}[${index}]`),
    );
    return;
  }

  if (!isRecord(value)) {
    return;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    const normalizedKey = normalizeKey(key);

    if (rawSensitiveFieldNames.has(normalizedKey)) {
      throw new RuntimeAuditTraceError(
        "raw_sensitive_content_not_allowed",
        `Runtime audit ${path}.${key} is not allowed.`,
      );
    }

    if (rawSensitiveFlagNames.has(normalizedKey) && nestedValue !== false) {
      throw new RuntimeAuditTraceError(
        "raw_sensitive_content_not_allowed",
        `Runtime audit ${path}.${key} indicates raw sensitive content.`,
      );
    }

    if (
      key === "contentClassification" &&
      typeof nestedValue === "string" &&
      blockedContentClassifications.has(nestedValue)
    ) {
      throw new RuntimeAuditTraceError(
        "raw_sensitive_content_not_allowed",
        `Runtime audit ${path}.${key} is not allowed.`,
      );
    }

    assertNoRawSensitiveMarkers(nestedValue, `${path}.${key}`);
  }
}

function assertOnlyKeys(
  value: Record<string, unknown>,
  keys: ReadonlySet<string>,
  label: string,
): void {
  for (const key of Object.keys(value)) {
    if (!keys.has(key)) {
      throw new RuntimeAuditTraceError(
        "raw_sensitive_content_not_allowed",
        `${label} contains unsupported field ${key}.`,
      );
    }
  }
}

function readKnownValue<T extends string>(
  value: unknown,
  knownValues: readonly T[],
  label: string,
): T {
  if (typeof value === "string" && knownValues.includes(value as T)) {
    return value as T;
  }

  throw new RuntimeAuditTraceError(
    "invalid_event",
    `Invalid ${label}; expected one of ${knownValues.join(", ")}.`,
  );
}

function readIdentifier(value: unknown, label: string): Identifier {
  if (isBoundedIdentifier(value)) {
    return value;
  }

  throw new RuntimeAuditTraceError(
    "invalid_event",
    `Invalid ${label}; expected a bounded identifier.`,
  );
}

function readIdentifierArray(
  value: unknown,
  label: string,
  requireNonEmpty: true,
): readonly [Identifier, ...Identifier[]];
function readIdentifierArray(
  value: unknown,
  label: string,
  requireNonEmpty: false,
): readonly Identifier[];
function readIdentifierArray(
  value: unknown,
  label: string,
  requireNonEmpty: boolean,
): readonly Identifier[] {
  if (!Array.isArray(value)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      `Invalid ${label}; expected an array of identifiers.`,
    );
  }

  if (requireNonEmpty && value.length === 0) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      `Invalid ${label}; expected at least one identifier.`,
    );
  }

  if (!value.every(isBoundedIdentifier)) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      `Invalid ${label}; expected bounded identifiers.`,
    );
  }

  return requireNonEmpty
    ? ([...value] as [Identifier, ...Identifier[]])
    : [...value];
}

function readTimestamp(value: unknown, label: string): IsoTimestamp {
  if (typeof value === "string" && parseTimestamp(value) !== undefined) {
    return value;
  }

  throw new RuntimeAuditTraceError(
    "invalid_event",
    `Invalid ${label}; expected an ISO 8601 timestamp string.`,
  );
}

function readSafeText(
  value: unknown,
  label: string,
  maxLength: number,
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength
  ) {
    throw new RuntimeAuditTraceError(
      "invalid_event",
      `Invalid ${label}; expected non-empty bounded redacted text.`,
    );
  }

  if (sensitivePayloadPatterns.some((pattern) => pattern.test(value))) {
    throw new RuntimeAuditTraceError(
      "raw_sensitive_content_not_allowed",
      `${label} appears to contain raw sensitive content.`,
    );
  }

  return value;
}

function readBoolean(value: unknown, label: string): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  throw new RuntimeAuditTraceError(
    "invalid_event",
    `Invalid ${label}; expected a boolean.`,
  );
}

function isBoundedIdentifier(value: unknown): value is Identifier {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxIdentifierLength &&
    !sensitivePayloadPatterns.some((pattern) => pattern.test(value))
  );
}

function parseTimestamp(timestamp: unknown): number | undefined {
  if (typeof timestamp !== "string") {
    return undefined;
  }

  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replaceAll(/[^a-z0-9]/g, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
