import assert from "node:assert/strict";
import test from "node:test";

import {
  RuntimeAuditTraceError,
  appendRuntimeAuditEvent,
  createRuntimeAuditTrace,
  summarizeRuntimeAuditTrace,
} from "../src/runtime-audit-trace.ts";

const createdAt = "2026-06-06T10:00:00.000Z";
const plannerAt = "2026-06-06T10:00:01.000Z";
const taskAt = "2026-06-06T10:00:02.000Z";
const actionAt = "2026-06-06T10:00:03.000Z";
const uiAt = "2026-06-06T10:00:04.000Z";

const retention = {
  retention: "session",
  dataBoundary: "local_ephemeral",
  traceStorage: "in_memory_only",
  storesRawSensitiveContent: false,
  externalTransmission: false,
};

function dryRun(overrides = {}) {
  return {
    status: "not_applicable",
    recordedAt: createdAt,
    summary: "No action was executed.",
    executed: false,
    performedEffects: [],
    sensitiveDetailsRedacted: true,
    ...overrides,
  };
}

function policy(overrides = {}) {
  return {
    policyDecisionId: "policy-1",
    evaluatedAt: actionAt,
    outcome: "allowed",
    risk: "low",
    summary: "Policy allowed a dry-run-only local draft path.",
    matchedRuleId: "rule-local-draft",
    sensitiveDetailsRedacted: true,
    ...overrides,
  };
}

function permissionReference(overrides = {}) {
  return {
    grantId: "grant-1",
    state: "granted",
    scopeSummary: "Local mock context only.",
    purposeSummary: "Prepare a redacted suggestion summary.",
    active: true,
    revocable: true,
    ...overrides,
  };
}

function event(overrides = {}) {
  return {
    id: "event-1",
    occurredAt: plannerAt,
    stage: "planner",
    eventType: "planner_decision",
    category: "event",
    summary: "Planner recorded a redacted decision summary.",
    relatedIds: ["planner-1"],
    parentEventIds: [],
    permissionReferences: [],
    retention,
    dryRun: dryRun({ recordedAt: plannerAt }),
    sensitiveDetailsRedacted: true,
    rawSensitiveContentIncluded: false,
    executed: false,
    ...overrides,
  };
}

async function assertTraceError(operation, code) {
  await assert.rejects(
    Promise.resolve().then(operation),
    (error) => error instanceof RuntimeAuditTraceError && error.code === code,
  );
}

test("orders runtime audit events and keeps UI outcome labels derived", () => {
  const trace = createRuntimeAuditTrace({
    id: "trace-1",
    createdAt,
    purpose: "Audit a redacted planner-to-action runtime path.",
    rootIds: ["planner-1", "task-1"],
    events: [
      event({
        id: "action-event",
        occurredAt: actionAt,
        stage: "action",
        eventType: "action_dry_run",
        category: "action",
        summary: "Action router recorded a redacted dry-run result.",
        relatedIds: ["action-1", "policy-1"],
        parentEventIds: ["task-event"],
        policy: policy(),
        permissionReferences: [permissionReference()],
        dryRun: dryRun({
          status: "dry_run",
          recordedAt: actionAt,
          summary: "Dry run produced zero performed effects.",
        }),
      }),
      event({
        id: "planner-event",
        occurredAt: plannerAt,
        relatedIds: ["planner-1"],
      }),
      event({
        id: "task-event",
        occurredAt: taskAt,
        stage: "task",
        eventType: "task_candidate",
        summary: "Task candidate recorded with redacted context references.",
        relatedIds: ["task-1", "planner-1"],
        parentEventIds: ["planner-event"],
        dryRun: dryRun({ recordedAt: taskAt }),
      }),
    ],
  });

  const summary = summarizeRuntimeAuditTrace(trace);

  assert.deepEqual(summary.eventIds, [
    "planner-event",
    "task-event",
    "action-event",
  ]);
  assert.deepEqual(summary.policyOutcomes, ["allowed"]);
  assert.equal(summary.timeline.at(-1).outcome, "dry_run");
  assert.equal(summary.timeline.at(-1).risk, "low");
  assert.equal(summary.actionsExecuted, false);
  assert.deepEqual(summary.performedEffects, []);
});

test("rejects unredacted, raw sensitive, and UI-label-as-policy events", async () => {
  const trace = createRuntimeAuditTrace({
    id: "trace-raw-reject",
    createdAt,
    purpose: "Audit redaction rejection behavior.",
  });

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          sensitiveDetailsRedacted: false,
        }),
      ),
    "unredacted_summary",
  );

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          rawSensitiveContentIncluded: true,
        }),
      ),
    "raw_sensitive_content_not_allowed",
  );

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        {
          ...event(),
          rawMessage: "screen content: full raw message payload",
        },
      ),
    "raw_sensitive_content_not_allowed",
  );

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          id: "policy-label-event",
          stage: "policy",
          eventType: "policy_evaluation",
          category: "policy",
          policy: policy({ outcome: "asked" }),
        }),
      ),
    "ui_audit_label_not_policy_outcome",
  );
});

test("records revoke and pause UI intents without executing", () => {
  const trace = createRuntimeAuditTrace({
    id: "trace-controls",
    createdAt,
    purpose: "Audit visible local UI control intents.",
  });

  const withRevoke = appendRuntimeAuditEvent(
    trace,
    event({
      id: "revoke-event",
      occurredAt: uiAt,
      stage: "ui_intent",
      eventType: "ui_intent",
      category: "consent",
      summary: "Permission revocation intent recorded; authority change remains with the permission system.",
      relatedIds: ["grant-1"],
      permissionReferences: [
        permissionReference({
          state: "revoked",
          active: false,
        }),
      ],
      dryRun: dryRun({
        status: "local_only",
        recordedAt: uiAt,
        summary: "Revocation intent was recorded locally with zero performed effects.",
      }),
      uiIntentType: "revoke",
      wouldExecuteAction: false,
      createsConfirmationReceipt: false,
      adapterCalled: false,
    }),
  );
  const withPause = appendRuntimeAuditEvent(
    withRevoke,
    event({
      id: "pause-event",
      occurredAt: "2026-06-06T10:00:05.000Z",
      stage: "ui_intent",
      eventType: "ui_intent",
      category: "system",
      summary: "Runtime pause intent recorded locally; runtime owner must confirm pause state.",
      relatedIds: ["ambient-status"],
      dryRun: dryRun({
        status: "local_only",
        recordedAt: "2026-06-06T10:00:05.000Z",
        summary: "Pause intent was recorded locally with zero performed effects.",
      }),
      uiIntentType: "pause",
      wouldExecuteAction: false,
      createsConfirmationReceipt: false,
      adapterCalled: false,
    }),
  );

  const summary = summarizeRuntimeAuditTrace(withPause);

  assert.deepEqual(summary.revokedPermissionGrantIds, ["grant-1"]);
  assert.equal(summary.revokeIntentCount, 1);
  assert.equal(summary.pauseIntentCount, 1);
  assert.equal(summary.actionsExecuted, false);
  assert.deepEqual(summary.dryRunStatuses, ["local_only", "local_only"]);
});

test("action audit events require policy and dry-run non-execution", async () => {
  const trace = createRuntimeAuditTrace({
    id: "trace-action",
    createdAt,
    purpose: "Audit action dry-run behavior.",
  });

  const withAction = appendRuntimeAuditEvent(
    trace,
    event({
      id: "action-dry-run",
      occurredAt: actionAt,
      stage: "action",
      eventType: "action_dry_run",
      category: "action",
      summary: "Action router recorded a dry run with zero performed effects.",
      relatedIds: ["action-1", "policy-1"],
      policy: policy(),
      permissionReferences: [permissionReference()],
      dryRun: dryRun({
        status: "dry_run",
        recordedAt: actionAt,
        summary: "Dry run only; execution remains false.",
      }),
    }),
  );

  assert.equal(summarizeRuntimeAuditTrace(withAction).actionDryRunCount, 1);

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          id: "action-missing-policy",
          occurredAt: actionAt,
          stage: "action",
          eventType: "action_dry_run",
          category: "action",
          relatedIds: ["action-1"],
          dryRun: dryRun({
            status: "dry_run",
            recordedAt: actionAt,
          }),
        }),
      ),
    "invalid_event",
  );

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          id: "action-executed",
          occurredAt: actionAt,
          stage: "action",
          eventType: "action_dry_run",
          category: "action",
          relatedIds: ["action-1", "policy-1"],
          policy: policy(),
          dryRun: dryRun({
            status: "dry_run",
            recordedAt: actionAt,
            executed: true,
          }),
        }),
      ),
    "execution_not_allowed",
  );
});

test("approval UI intent is local-only and does not execute", async () => {
  const trace = createRuntimeAuditTrace({
    id: "trace-approval",
    createdAt,
    purpose: "Audit confirmation approval intent behavior.",
  });

  const withApproval = appendRuntimeAuditEvent(
    trace,
    event({
      id: "approval-event",
      occurredAt: uiAt,
      stage: "ui_intent",
      eventType: "ui_intent",
      category: "event",
      summary: "Approval intent recorded; it does not execute or create a receipt.",
      relatedIds: ["review-1", "receipt-preview-1"],
      dryRun: dryRun({
        status: "local_only",
        recordedAt: uiAt,
        summary: "Approval was recorded locally with zero performed effects.",
      }),
      uiIntentType: "approve",
      approvalDoesNotExecute: true,
      wouldExecuteAction: false,
      createsConfirmationReceipt: false,
      adapterCalled: false,
    }),
  );

  const approvalEvent = withApproval.events[0];
  assert.equal(approvalEvent.approvalDoesNotExecute, true);
  assert.equal(approvalEvent.wouldExecuteAction, false);
  assert.equal(approvalEvent.createsConfirmationReceipt, false);
  assert.equal(approvalEvent.adapterCalled, false);
  assert.equal(approvalEvent.executed, false);
  assert.equal(summaryFor(withApproval).approvalIntentCount, 1);

  await assertTraceError(
    () =>
      appendRuntimeAuditEvent(
        trace,
        event({
          id: "approval-missing-boundary",
          occurredAt: uiAt,
          stage: "ui_intent",
          eventType: "ui_intent",
          category: "event",
          relatedIds: ["review-1"],
          dryRun: dryRun({
            status: "local_only",
            recordedAt: uiAt,
          }),
          uiIntentType: "approve",
          wouldExecuteAction: false,
          createsConfirmationReceipt: false,
          adapterCalled: false,
        }),
      ),
    "execution_not_allowed",
  );
});

function summaryFor(trace) {
  return summarizeRuntimeAuditTrace(trace);
}
