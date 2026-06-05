import type {
  ApprovalUiIntentLogItem,
  UiIntent,
  UiIntentLogEvent,
  UiIntentLogIntentType,
  UiIntentLogItem,
  UiIntentLogModel,
} from "./view-models.js";

export interface CreateUiIntentLogOptions {
  readonly title?: string;
  readonly explanationSummary?: string;
}

const defaultIntentLogTitle = "UI intent log";
const defaultIntentLogExplanation =
  "UI intents are inert presentation records; they create no confirmation receipts, execute no actions, and call no adapters.";

export function createUiIntentLog(
  events: readonly UiIntentLogEvent[],
  options: CreateUiIntentLogOptions = {},
): UiIntentLogModel {
  const items = events
    .map((event, index) => createUiIntentLogItem(event, index))
    .sort(compareIntentLogItems);

  return createUiIntentLogModel(items, options);
}

export function recordUiIntent(
  log: UiIntentLogModel,
  event: UiIntentLogEvent,
): UiIntentLogModel {
  return createUiIntentLogModel(
    [...log.items, createUiIntentLogItem(event, log.items.length)].sort(
      compareIntentLogItems,
    ),
    {
      title: log.title,
      explanationSummary: log.explanationSummary,
    },
  );
}

export function createUiIntentLogItem(
  event: UiIntentLogEvent,
  fallbackIndex = 0,
): UiIntentLogItem {
  const relatedIds = relatedIdsForUiIntent(event.intent);
  const base = {
    id:
      event.id ??
      [
        "ui-intent",
        sanitizeIdPart(event.occurredAt),
        sanitizeIdPart(event.intent.type),
        String(fallbackIndex),
      ].join("-"),
    occurredAt: event.occurredAt,
    sourceIntentType: event.intent.type,
    relatedIds,
    summary: summarizeUiIntent(event.intent),
    sensitiveDetailsRedacted: true,
    createsConfirmationReceipt: false,
    wouldExecuteAction: false,
    actionExecuted: false,
    adapterCalled: false,
    performedEffects: [],
  } as const;

  if (event.intent.type === "approve_confirmation_requested") {
    return {
      ...base,
      intentType: "approve",
      approvalDoesNotExecute: true,
    } satisfies ApprovalUiIntentLogItem;
  }

  return {
    ...base,
    intentType: nonApprovalIntentLogTypeForUiIntent(event.intent),
  } satisfies Exclude<UiIntentLogItem, ApprovalUiIntentLogItem>;
}

export function relatedIdsForUiIntent(
  intent: UiIntent,
): readonly [string, ...string[]] {
  if (intent.type === "approve_confirmation_requested") {
    return [intent.reviewId, intent.receiptPreviewId];
  }

  if (intent.type === "deny_confirmation_requested") {
    return [intent.reviewId];
  }

  if (intent.type === "revoke_confirmation_requested") {
    return intent.receiptPreviewId === undefined
      ? [intent.reviewId]
      : [intent.reviewId, intent.receiptPreviewId];
  }

  if (intent.type === "revoke_permission_requested") {
    return [intent.grantId];
  }

  if (intent.type === "permission_response_submitted") {
    return [intent.promptId];
  }

  if (intent.type === "select_scenario_requested") {
    return [intent.scenarioId];
  }

  if (intent.type === "pause_requested" || intent.type === "resume_requested") {
    return ["ambient-status"];
  }

  if (intent.type === "review_permissions_requested") {
    return ["permission-panel"];
  }

  if (intent.type === "review_audit_requested") {
    return ["audit-timeline"];
  }

  return ["permission-prompt"];
}

export function intentLogTypeForUiIntent(
  intent: UiIntent,
): UiIntentLogIntentType {
  if (intent.type === "approve_confirmation_requested") {
    return "approve";
  }

  if (intent.type === "deny_confirmation_requested") {
    return "deny";
  }

  if (
    intent.type === "revoke_confirmation_requested" ||
    intent.type === "revoke_permission_requested"
  ) {
    return "revoke";
  }

  if (intent.type === "pause_requested") {
    return "pause";
  }

  if (intent.type === "resume_requested") {
    return "resume";
  }

  if (intent.type === "select_scenario_requested") {
    return "select_scenario";
  }

  if (intent.type === "review_permissions_requested") {
    return "review_permissions";
  }

  if (intent.type === "review_audit_requested") {
    return "review_audit";
  }

  return "permission_response";
}

function nonApprovalIntentLogTypeForUiIntent(
  intent: Exclude<UiIntent, { readonly type: "approve_confirmation_requested" }>,
): Exclude<UiIntentLogIntentType, "approve"> {
  if (intent.type === "deny_confirmation_requested") {
    return "deny";
  }

  if (
    intent.type === "revoke_confirmation_requested" ||
    intent.type === "revoke_permission_requested"
  ) {
    return "revoke";
  }

  if (intent.type === "pause_requested") {
    return "pause";
  }

  if (intent.type === "resume_requested") {
    return "resume";
  }

  if (intent.type === "select_scenario_requested") {
    return "select_scenario";
  }

  if (intent.type === "review_permissions_requested") {
    return "review_permissions";
  }

  if (intent.type === "review_audit_requested") {
    return "review_audit";
  }

  return "permission_response";
}

function createUiIntentLogModel(
  items: readonly UiIntentLogItem[],
  options: CreateUiIntentLogOptions,
): UiIntentLogModel {
  const base = {
    title: options.title ?? defaultIntentLogTitle,
    explanationSummary:
      options.explanationSummary ?? defaultIntentLogExplanation,
    items,
    alwaysVisible: true,
    sensitiveDetailsRedacted: true,
    createsConfirmationReceipts: false,
    actionsExecuted: false,
    adaptersCalled: false,
    revokeIntentsVisible: true,
    pauseIntentsVisible: true,
  } satisfies Omit<UiIntentLogModel, "latestAt">;

  const latestAt = items.at(-1)?.occurredAt;

  return latestAt === undefined ? base : { ...base, latestAt };
}

function summarizeUiIntent(intent: UiIntent): string {
  if (intent.type === "approve_confirmation_requested") {
    return "Approval intent recorded for a confirmation review; approval does not execute, create a confirmation receipt, or call an adapter.";
  }

  if (intent.type === "deny_confirmation_requested") {
    return "Denial intent recorded for a confirmation review; no action was executed.";
  }

  if (intent.type === "revoke_confirmation_requested") {
    return "Revocation intent recorded for a confirmation review; authority changes still require the owning permission system.";
  }

  if (intent.type === "pause_requested") {
    return "Pause intent recorded from the UI; runtime pause state must be confirmed by the owning runtime.";
  }

  if (intent.type === "resume_requested") {
    return "Resume intent recorded from the UI; runtime resume state must be confirmed by the owning runtime.";
  }

  if (intent.type === "select_scenario_requested") {
    return "Scenario selection intent recorded for the development UI; no sensing, persistence, or action execution changed.";
  }

  if (intent.type === "review_permissions_requested") {
    return "Permission review intent recorded; it grants no new authority.";
  }

  if (intent.type === "revoke_permission_requested") {
    return "Permission revocation intent recorded; revocation remains pending until the permission system confirms it.";
  }

  if (intent.type === "review_audit_requested") {
    return "Audit review intent recorded; it reads presentation records only.";
  }

  return `Permission ${intent.response} intent recorded; approval does not execute an action.`;
}

function compareIntentLogItems(
  left: UiIntentLogItem,
  right: UiIntentLogItem,
): number {
  const timeOrder = left.occurredAt.localeCompare(right.occurredAt);

  if (timeOrder !== 0) {
    return timeOrder;
  }

  return left.id.localeCompare(right.id);
}

function sanitizeIdPart(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/(^-|-$)/g, "");
}
