import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";

import {
  createUiIntentLog,
  createUiIntentLogItem,
  recordUiIntent,
  relatedIdsForUiIntent,
} from "./intent-log.ts";
import {
  evaluateUiIntentRuntimeBoundary,
} from "./runtime-intent-boundary.ts";
import { renderAgentKernelInspectorHtml } from "./agent-kernel-inspector-html.ts";
import { renderInteractiveDevUiShellHtml } from "./interactive-shell.ts";
import { mockAgentKernelInspectorModel } from "./mock-agent-kernel-inspector.ts";
import { mockUiState } from "./mock-state.ts";
import { renderSyntheticDevUiHtml } from "./static-html.ts";
import {
  applyDevUiIntent,
  createDevUiStateMachineState,
  defaultDevUiScenarios,
} from "./dev-ui-state-machine.ts";
import {
  createRuntimeReadinessDashboardViewModel,
  renderRuntimeReadinessDashboardHtml,
} from "./runtime-readiness-dashboard.ts";
import {
  policyOutcomeToAuditOutcome,
  policyOutcomeToUiState,
} from "./view-models.ts";
import {
  createRuntimeReadinessGates,
  runtimeReadinessCapabilities,
  runtimeReadinessMilestoneCatalog,
} from "../../core/src/index.ts";

const stateMachineNow = "2026-06-04T00:00:00.000Z";
const stateMachineLater = "2026-06-04T00:01:00.000Z";
const requiredDevUiSafetyCopy = [
  "no real sensing",
  "no real adapter I/O",
  "no real action execution",
  "approval does not execute",
];
const requiredAgentKernelInspectorSafetyCopy = [
  "synthetic/dry-run data only",
  "synthetic fixtures only",
  "approval does not execute",
  "no sensing",
  "no adapter",
  "no model",
  "no execution",
  "credential boundary opaque-reference-only",
  "no API key read",
  "no process.env",
  "no network",
  "no SDK",
  "policy required before invoke",
  "no model invocation",
];
const requiredReadinessDashboardSafetyCopy = [
  "provider-neutral",
  "static renderer",
  "future work blocked",
  "no real capability connected",
  "roadmap contract only",
  "Readiness milestone map",
  "pause fail closed",
  "revoke fail closed",
  "blocked fail closed",
];
const forbiddenInteractiveShellApis = [
  ["fetch", /\bfetch\b/i],
  ["WebSocket", /\bWebSocket\b/i],
  ["localStorage", /\blocalStorage\b/i],
  ["sessionStorage", /\bsessionStorage\b/i],
  ["document.cookie", /document\s*\.\s*cookie/i],
  ["navigator.clipboard", /navigator\s*\.\s*clipboard/i],
  ["navigator.mediaDevices", /navigator\s*\.\s*mediaDevices/i],
  ["navigator.storage", /navigator\s*\.\s*storage/i],
  ["getUserMedia", /\bgetUserMedia\b/i],
  ["getDisplayMedia", /\bgetDisplayMedia\b/i],
  ["XMLHttpRequest", /\bXMLHttpRequest\b/i],
  ["sendBeacon", /\bsendBeacon\b/i],
  ["indexedDB", /\bindexedDB\b/i],
  ["serviceWorker", /\bserviceWorker\b/i],
];
const forbiddenStaticHtmlApis = [
  ["fetch", /\bfetch\b/i],
  ["WebSocket", /\bWebSocket\b/i],
  ["localStorage", /\blocalStorage\b/i],
  ["sessionStorage", /\bsessionStorage\b/i],
  ["document.cookie", /document\s*\.\s*cookie/i],
  ["navigator.clipboard", /navigator\s*\.\s*clipboard/i],
  ["navigator.mediaDevices", /navigator\s*\.\s*mediaDevices/i],
  ["navigator.storage", /navigator\s*\.\s*storage/i],
  ["getUserMedia", /\bgetUserMedia\b/i],
  ["getDisplayMedia", /\bgetDisplayMedia\b/i],
  ["XMLHttpRequest", /\bXMLHttpRequest\b/i],
  ["sendBeacon", /\bsendBeacon\b/i],
  ["indexedDB", /\bindexedDB\b/i],
  ["serviceWorker", /\bserviceWorker\b/i],
];
const forbiddenModelApiCapabilityStrings = [
  [
    "provider env key",
    /\b[A-Z0-9_]*(?:OPENAI|ANTHROPIC|GEMINI|MISTRAL|COHERE|GROQ|DEEPSEEK)[A-Z0-9_]*KEY\b/,
  ],
  ["generic model env key", /\bMODEL_API_KEY\b/],
  [
    "env read",
    /\bprocess\s*\.\s*env\s*(?:[.[?]|\?\.)|\bimport\.meta\s*\.\s*env\s*(?:[.[?]|\?\.)|\bgetenv\s*\(/i,
  ],
  ["authorization header", /\bAuthorization\b|\bBearer\s+[A-Za-z0-9._-]+/i],
  [
    "model SDK package",
    /@(?:openai|anthropic|google\/generative-ai)\b|\b(?:openai|anthropic|gemini|mistral|cohere)\b/i,
  ],
  [
    "model SDK call",
    /\b(?:chat\.completions|responses)\.create\b|\b(?:invokeModel|generateContent|createCompletion|createChatCompletion)\b/i,
  ],
  [
    "model SDK client",
    /\bnew\s+(?:OpenAI|Anthropic|GoogleGenerativeAI)\b/i,
  ],
];

test("mock UI state keeps real sensors unrequested", () => {
  const sensitiveCapabilities = ["screen-capture", "microphone", "camera"];

  for (const capabilityId of sensitiveCapabilities) {
    const consent = mockUiState.consentStatuses.find(
      (item) => item.capabilityId === capabilityId,
    );

    assert.ok(consent);
    assert.equal(consent.state, "not_requested");
    assert.deepEqual(consent.dataDestinations, []);
  }
});

test("mock permission prompt is explicit and local-only", () => {
  const [prompt] = mockUiState.permissionPrompts;

  assert.ok(prompt);
  assert.equal(prompt.state, "pending");
  assert.deepEqual(prompt.dataDestinations, ["local-memory-only"]);
  assert.equal(prompt.canDeny, true);
  assert.equal(prompt.canRevokeAfterGrant, true);
  assert.equal(prompt.approvalDoesNotExecute, true);
  assert.match(prompt.explanation, /does not execute, create a file, or send data/i);
});

test("mock vertical state explains grants, omissions, and intervention reasons", () => {
  assert.equal(mockUiState.safetyBoundary.realSensingAvailable, false);
  assert.equal(mockUiState.safetyBoundary.realActionExecutionAvailable, false);
  assert.equal(mockUiState.safetyBoundary.persistsSensitiveData, false);
  assert.equal(mockUiState.safetyBoundary.transmitsSensitiveData, false);
  assert.equal(mockUiState.contextSnapshot.maxSensitivity, "public");
  assert.equal(mockUiState.contextSnapshot.rawSensitiveContentIncluded, false);
  assert.equal(mockUiState.permissionPanel.alwaysVisible, true);
  assert.deepEqual(
    mockUiState.contextSnapshot.usedGrantIds,
    mockUiState.interventionSuggestion.usedGrantIds,
  );
  assert.ok(mockUiState.contextSnapshot.omittedContext.length > 0);
  assert.match(mockUiState.interventionSuggestion.whyIntervene, /local preview/i);
});

test("mock policy and dry run explain why no action executes", () => {
  assert.equal(mockUiState.policyDecision.outcome, "requires_confirmation");
  assert.equal(
    policyOutcomeToAuditOutcome(mockUiState.policyDecision.outcome),
    "asked",
  );
  assert.equal(mockUiState.policyDecision.requiresConfirmation, true);
  assert.equal(mockUiState.dryRunAction.wouldExecute, false);
  assert.deepEqual(mockUiState.dryRunAction.performedEffects, []);
  assert.match(mockUiState.dryRunAction.executionPreventedReason, /dry run/i);
});

test("mock confirmation reviews expose every policy outcome UI state", () => {
  assert.deepEqual(
    mockUiState.confirmationReviews.map((review) => review.policyOutcome),
    ["allowed", "requires_confirmation", "blocked"],
  );
  assert.deepEqual(
    mockUiState.confirmationReviews.map((review) => review.policyOutcomeUiState),
    [
      "allowed_without_confirmation",
      "requires_confirmation",
      "blocked_by_policy",
    ],
  );
  assert.equal(
    mockUiState.confirmationReviews.every(
      (review) => review.approvalDoesNotExecute === true,
    ),
    true,
  );

  for (const review of mockUiState.confirmationReviews) {
    assert.equal(review.policyOutcomeUiState, policyOutcomeToUiState(review.policyOutcome));
    assert.equal(review.approvalDoesNotExecute, true);
    assert.equal(review.denialPathVisible, true);
    assert.equal(review.revokeControlVisible, true);
    assert.equal(review.pauseControlVisible, true);
    assert.equal(review.controls.deny.visible, true);
    assert.equal(review.controls.revoke.visible, true);
    assert.equal(review.controls.pause.visible, true);
    assert.equal(review.controls.approve.behavior, "emit_intent_only");
    assert.equal(review.controls.deny.behavior, "emit_intent_only");
    assert.equal(review.controls.revoke.behavior, "emit_intent_only");
    assert.equal(review.controls.pause.behavior, "emit_intent_only");
    assert.equal(review.controls.approve.wouldExecuteAction, false);
    assert.equal(review.controls.deny.wouldExecuteAction, false);
    assert.equal(review.controls.revoke.wouldExecuteAction, false);
    assert.equal(review.controls.pause.wouldExecuteAction, false);
  }
});

test("mock UI state keeps approvals, receipts, and dry runs non-executing", () => {
  assert.ok(mockUiState.confirmationReviews.length > 0);
  assert.deepEqual(mockUiState.dryRunAction.performedEffects, []);

  let receiptPreviewCount = 0;

  for (const review of mockUiState.confirmationReviews) {
    assert.equal(review.approvalDoesNotExecute, true, review.id);

    for (const [controlId, control] of Object.entries(review.controls)) {
      assert.equal(
        control.behavior,
        "emit_intent_only",
        `${review.id}:${controlId}`,
      );
      assert.equal(
        control.wouldExecuteAction,
        false,
        `${review.id}:${controlId}`,
      );
    }

    if (review.receiptPreview === undefined) {
      continue;
    }

    receiptPreviewCount += 1;
    assert.equal(review.receiptPreview.previewOnly, true, review.id);
    assert.equal(review.receiptPreview.wouldExecute, false, review.id);
    assert.deepEqual(review.receiptPreview.performedEffects, [], review.id);
  }

  assert.ok(receiptPreviewCount > 0);
});

test("mock high-risk confirmation review previews a receipt without execution", () => {
  const highRiskReview = mockUiState.confirmationReviews.find(
    (review) => review.action.risk === "high",
  );

  assert.ok(highRiskReview);
  assert.equal(highRiskReview.policyOutcome, "requires_confirmation");
  assert.equal(highRiskReview.confirmationRequired, true);
  assert.equal(highRiskReview.controls.approve.enabled, true);
  assert.equal(highRiskReview.controls.deny.enabled, true);
  assert.equal(highRiskReview.controls.revoke.enabled, true);
  assert.equal(highRiskReview.action.dataBoundary, "external");
  assert.ok(highRiskReview.action.impacts.includes("external_communication"));
  assert.ok(highRiskReview.receiptPreview);
  assert.equal(highRiskReview.receiptPreview.previewOnly, true);
  assert.equal(highRiskReview.receiptPreview.approvalDoesNotExecute, true);
  assert.equal(highRiskReview.receiptPreview.wouldExecute, false);
  assert.deepEqual(highRiskReview.receiptPreview.performedEffects, []);
  assert.equal(
    highRiskReview.receiptPreview.executionRequiresSeparatePolicyEvaluation,
    true,
  );
});

test("policy outcomes map to audit presentation outcomes", () => {
  assert.equal(policyOutcomeToAuditOutcome("allowed"), "allowed");
  assert.equal(policyOutcomeToAuditOutcome("requires_confirmation"), "asked");
  assert.equal(policyOutcomeToAuditOutcome("blocked"), "denied");
});

test("policy outcomes map to confirmation UI states", () => {
  assert.equal(policyOutcomeToUiState("allowed"), "allowed_without_confirmation");
  assert.equal(policyOutcomeToUiState("requires_confirmation"), "requires_confirmation");
  assert.equal(policyOutcomeToUiState("blocked"), "blocked_by_policy");
});

test("mock audit timeline explains every synthetic flow step", () => {
  assert.equal(mockUiState.auditTimeline.alwaysVisible, true);
  assert.deepEqual(
    mockUiState.auditTimeline.items.map((item) => item.category),
    ["consent", "context", "event", "policy", "action"],
  );
  assert.ok(
    mockUiState.auditTimeline.items.some(
      (item) =>
        item.category === "context" &&
        /omitted/i.test(`${item.summary} ${item.explanation}`),
    ),
  );

  for (const item of mockUiState.auditTimeline.items) {
    assert.ok(item.explanation.length > 0);
    assert.equal(item.sensitiveDetailsRedacted, true);
  }
});

test("mock agent kernel inspector keeps the full chain synthetic and dry-run only", () => {
  const model = mockAgentKernelInspectorModel;

  assert.equal(model.synthetic, true);
  assert.equal(model.source, "local_synthetic_fixture");
  assert.equal(model.safetyBoundary.dataSource, "synthetic_fixtures_only");
  assert.equal(model.safetyBoundary.realSensingAvailable, false);
  assert.equal(model.safetyBoundary.realActionExecutionAvailable, false);
  assert.equal(model.boundary.synthetic, true);
  assert.equal(model.boundary.dryRunOnly, true);
  assert.equal(model.boundary.realRunnerConnected, false);
  assert.equal(model.boundary.realSensingAvailable, false);
  assert.equal(model.boundary.modelInvocationAllowed, false);
  assert.equal(model.boundary.adapterInvocationAllowed, false);
  assert.equal(model.boundary.actionExecutionAllowed, false);
  assert.equal(model.boundary.remoteTransmissionAllowed, false);
  assert.equal(model.boundary.sensitivePersistenceAllowed, false);
  assert.equal(model.boundary.approvalDoesNotExecute, true);
  assert.equal(model.boundary.confirmationReceiptCreated, false);
  assert.equal(model.invocationSummary.modelInvocationCount, 0);
  assert.equal(model.invocationSummary.adapterInvocationCount, 0);
  assert.equal(model.invocationSummary.externalRuntimeInvocationCount, 0);
  assert.equal(model.invocationSummary.executorInvocationCount, 0);
  assert.equal(
    model.modelInvocationPreviews.every(
      (preview) => preview.modelInvocationPerformed === false,
    ),
    true,
  );

  assert.equal(model.plannerDraft.boundary.planOnly, true);
  assert.equal(model.plannerDraft.boundary.modelInvocationAllowed, false);
  assert.equal(model.plannerDraft.boundary.adapterInvocationAllowed, false);
  assert.equal(model.plannerDraft.boundary.actionExecutionAllowed, false);
  assert.equal(model.plannerDraft.riskSummary.policyEvaluationRequired, true);
  assert.equal(
    model.plannerDraft.steps.every(
      (step) => step.policyEvaluationRequired === true,
    ),
    true,
  );
  assert.equal(
    model.plannerDraft.policyRequirements.every(
      (requirement) => requirement.policyEvaluationRequired === true,
    ),
    true,
  );

  for (const lookup of model.capabilityLookups) {
    assert.equal(lookup.providerNeutral, true);
    assert.equal(lookup.executionMode, "dry_run_only");
    assert.equal(lookup.realExecutionAvailable, false);
    assert.equal(lookup.policyEvaluationRequired, true);
    assert.equal(lookup.policy.policyRequired, true);
    assert.equal(lookup.policy.bypassAllowed, false);
    assert.ok(lookup.constraints.includes("no-execution"));
  }

  assert.equal(model.taskGraph.executionMode, "dry_run");
  assert.equal(model.taskGraph.policyEvaluationRequired, true);
  assert.equal(model.taskGraph.executed, false);
  assert.equal(model.taskGraph.performedEffects, 0);

  for (const node of model.taskGraph.nodes) {
    assert.equal(node.policyEvaluationRequired, true);
    assert.equal(node.executed, false);
    assert.equal(node.performedEffects, 0);
    assert.equal(node.resultStatus, "dry_run");
    assert.ok(node.constraints.includes("no-execution"));
  }
});

test("mock model invocation previews cover audit states without invoking models", () => {
  const previews = mockAgentKernelInspectorModel.modelInvocationPreviews;

  assert.deepEqual(
    previews.map((preview) => preview.status),
    ["disabled", "unavailable", "mock-only", "awaiting_policy", "blocked"],
  );

  for (const preview of previews) {
    assert.ok(preview.providerId.length > 0, preview.id);
    assert.ok(preview.summary.length > 0, preview.id);
    assert.ok(preview.relatedIds.length > 0, preview.id);
    assert.ok(
      ["disabled", "unavailable"].includes(preview.apiBoundary.adapterStatus),
      preview.id,
    );
    assert.equal(preview.apiBoundary.readinessStatus, preview.status, preview.id);
    assert.equal(
      preview.apiBoundary.credentialBoundary,
      "opaque-reference-only",
      preview.id,
    );
    assert.equal(preview.apiBoundary.apiKeyRead, false, preview.id);
    assert.equal(preview.apiBoundary.processEnvRead, false, preview.id);
    assert.equal(preview.apiBoundary.networkAvailable, false, preview.id);
    assert.equal(preview.apiBoundary.networkCalled, false, preview.id);
    assert.equal(preview.apiBoundary.sdkAvailable, false, preview.id);
    assert.equal(preview.apiBoundary.sdkLoaded, false, preview.id);
    assert.equal(preview.apiBoundary.sdkInvoked, false, preview.id);
    assert.equal(
      preview.apiBoundary.modelInvocationAvailable,
      false,
      preview.id,
    );
    assert.equal(
      preview.apiBoundary.policyRequiredBeforeInvoke,
      true,
      preview.id,
    );
    assert.equal(preview.apiBoundary.realAdapterAvailable, false, preview.id);
    assert.equal(
      preview.approvalBoundary.approvalDoesNotInvokeModel,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.approvalDoesNotExecuteAction,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.modelInvocationRequiresSeparatePolicyEvaluation,
      true,
      preview.id,
    );
    assert.equal(
      preview.approvalBoundary.actionExecutionRequiresSeparatePolicyEvaluation,
      true,
      preview.id,
    );
    assert.equal(preview.redactionStatus, "redacted_metadata_only", preview.id);
    assert.equal(preview.rawPromptIncluded, false, preview.id);
    assert.equal(preview.fullContextIncluded, false, preview.id);
    assert.equal(preview.rawSensitiveInputIncluded, false, preview.id);
    assert.equal(preview.rawSensitiveOutputIncluded, false, preview.id);
    assert.equal(preview.modelInvocationPerformed, false, preview.id);
    assert.equal(preview.externalIo, false, preview.id);
    assert.equal(preview.sensitiveDetailsRedacted, true, preview.id);
    assert.equal(preview.confirmationReceiptCreated, false, preview.id);
    assert.equal(preview.actionExecuted, false, preview.id);
    assert.equal(preview.adapterCalled, false, preview.id);
    assert.equal(preview.executorCalled, false, preview.id);
    assert.deepEqual(preview.performedEffects, [], preview.id);
  }

  assert.equal(
    mockAgentKernelInspectorModel.invocationSummary.modelInvocationCount,
    0,
  );
});

test("mock agent kernel policy dry run and trace summary cannot imply execution", () => {
  const result = mockAgentKernelInspectorModel.policyDryRun;
  const trace = mockAgentKernelInspectorModel.runtimeAuditTrace;

  assert.equal(result.policyOutcome, "allowed");
  assert.equal(
    result.policyOutcomeUiState,
    policyOutcomeToUiState(result.policyOutcome),
  );
  assert.equal(result.executionMode, "dry_run");
  assert.equal(result.policyEvaluationRequired, true);
  assert.equal(result.approvalDoesNotExecute, true);
  assert.equal(result.wouldExecute, false);
  assert.equal(result.actionExecuted, false);
  assert.equal(result.adapterCalled, false);
  assert.equal(result.executorCalled, false);
  assert.equal(result.confirmationReceiptCreated, false);
  assert.deepEqual(result.performedEffects, []);

  assert.equal(trace.storage, "in_memory_only");
  assert.equal(trace.sensitiveDetailsRedacted, true);
  assert.equal(trace.rawSensitiveContentIncluded, false);
  assert.equal(trace.actionsExecuted, false);
  assert.equal(trace.externalTransmission, false);
  assert.deepEqual(trace.performedEffects, []);
  assert.equal(trace.actionDryRunCount, 1);
  assert.ok(trace.dryRunStatuses.includes("dry_run"));
  assert.equal(
    trace.timeline.every(
      (item) =>
        item.sensitiveDetailsRedacted === true &&
        item.relatedIds.length > 0,
    ),
    true,
  );

  for (const control of Object.values(
    mockAgentKernelInspectorModel.reviewControls,
  )) {
    assert.equal(control.behavior, "emit_intent_only");
    assert.equal(control.visible, true);
    assert.equal(control.enabled, false);
    assert.equal(control.approvalDoesNotExecute, true);
    assert.equal(control.wouldExecuteAction, false);
  }
});

test("intent log helper orders records by occurrence time", () => {
  const log = createUiIntentLog([
    {
      id: "later",
      occurredAt: "2026-06-04T00:02:00.000Z",
      intent: {
        type: "resume_requested",
      },
    },
    {
      id: "earlier",
      occurredAt: "2026-06-04T00:01:00.000Z",
      intent: {
        type: "pause_requested",
        wouldExecuteAction: false,
      },
    },
    {
      id: "middle",
      occurredAt: "2026-06-04T00:01:30.000Z",
      intent: {
        type: "select_scenario_requested",
        scenarioId: "scenario-synthetic-focus-window",
      },
    },
  ]);

  assert.deepEqual(
    log.items.map((item) => item.id),
    ["earlier", "middle", "later"],
  );
  assert.equal(log.latestAt, "2026-06-04T00:02:00.000Z");
});

test("intent log records required redacted audit fields for UI intents", () => {
  assert.ok(mockUiState.intentLog);
  assert.equal(mockUiState.intentLog.alwaysVisible, true);
  assert.equal(mockUiState.intentLog.sensitiveDetailsRedacted, true);
  assert.equal(mockUiState.intentLog.createsConfirmationReceipts, false);
  assert.equal(mockUiState.intentLog.actionsExecuted, false);
  assert.equal(mockUiState.intentLog.adaptersCalled, false);
  assert.equal(mockUiState.intentLog.revokeIntentsVisible, true);
  assert.equal(mockUiState.intentLog.pauseIntentsVisible, true);
  assert.deepEqual(
    mockUiState.intentLog.items.map((item) => item.intentType),
    ["select_scenario", "pause", "resume", "deny", "approve", "revoke", "revoke"],
  );

  for (const item of mockUiState.intentLog.items) {
    assert.match(item.occurredAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.ok(item.intentType.length > 0);
    assert.ok(item.relatedIds.length > 0);
    assert.ok(item.summary.length > 0);
    assert.equal(item.sensitiveDetailsRedacted, true);
    assert.equal(item.createsConfirmationReceipt, false);
    assert.equal(item.wouldExecuteAction, false);
    assert.equal(item.actionExecuted, false);
    assert.equal(item.adapterCalled, false);
    assert.deepEqual(item.performedEffects, []);
  }
});

test("approve intent log cannot be mistaken for receipt creation or execution", () => {
  const item = createUiIntentLogItem({
    id: "approve-check",
    occurredAt: "2026-06-04T00:03:00.000Z",
    intent: {
      type: "approve_confirmation_requested",
      reviewId: "confirmation-review-high-risk-external",
      receiptPreviewId: "receipt-preview-send-synthetic-summary",
      wouldExecuteAction: false,
    },
  });

  assert.equal(item.intentType, "approve");
  assert.equal(item.sourceIntentType, "approve_confirmation_requested");
  assert.deepEqual(item.relatedIds, [
    "confirmation-review-high-risk-external",
    "receipt-preview-send-synthetic-summary",
  ]);
  assert.equal(item.approvalDoesNotExecute, true);
  assert.equal(item.wouldExecuteAction, false);
  assert.equal(item.createsConfirmationReceipt, false);
  assert.equal(item.actionExecuted, false);
  assert.equal(item.adapterCalled, false);
  assert.match(item.summary, /does not execute/i);
  assert.match(item.summary, /create a confirmation receipt/i);
});

test("recording a later intent preserves inert log flags and ordering", () => {
  const log = createUiIntentLog([
    {
      id: "approve-first",
      occurredAt: "2026-06-04T00:03:00.000Z",
      intent: {
        type: "approve_confirmation_requested",
        reviewId: "confirmation-review-high-risk-external",
        receiptPreviewId: "receipt-preview-send-synthetic-summary",
        wouldExecuteAction: false,
      },
    },
  ]);

  const updated = recordUiIntent(log, {
    id: "deny-earlier",
    occurredAt: "2026-06-04T00:02:00.000Z",
    intent: {
      type: "deny_confirmation_requested",
      reviewId: "confirmation-review-high-risk-external",
      wouldExecuteAction: false,
    },
  });

  assert.deepEqual(
    updated.items.map((item) => item.id),
    ["deny-earlier", "approve-first"],
  );
  assert.equal(updated.latestAt, "2026-06-04T00:03:00.000Z");
  assert.equal(updated.createsConfirmationReceipts, false);
  assert.equal(updated.actionsExecuted, false);
  assert.equal(updated.adaptersCalled, false);
});

test("revoke and pause intents stay visible and related", () => {
  assert.deepEqual(
    relatedIdsForUiIntent({
      type: "pause_requested",
      wouldExecuteAction: false,
    }),
    ["ambient-status"],
  );
  assert.deepEqual(
    relatedIdsForUiIntent({
      type: "resume_requested",
    }),
    ["ambient-status"],
  );
  assert.deepEqual(
    relatedIdsForUiIntent({
      type: "revoke_permission_requested",
      grantId: "grant-synthetic-calendar-summary",
    }),
    ["grant-synthetic-calendar-summary"],
  );

  assert.ok(mockUiState.intentLog);
  assert.ok(
    mockUiState.intentLog.items.some((item) => item.intentType === "pause"),
  );
  assert.ok(
    mockUiState.intentLog.items.some((item) => item.intentType === "resume"),
  );
  assert.ok(
    mockUiState.intentLog.items.some((item) => item.intentType === "revoke"),
  );
});

test("runtime intent boundary returns only local, blocked, or dry-run results", () => {
  const cases = [
    {
      intent: {
        type: "approve_confirmation_requested",
        reviewId: "confirmation-review-high-risk-external",
        receiptPreviewId: "receipt-preview-send-synthetic-summary",
        wouldExecuteAction: false,
      },
      disposition: "dry_run",
      reason: "requires_runtime_policy_evaluation",
      intentType: "approve",
      requiresRuntimePolicyEvaluation: true,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "deny_confirmation_requested",
        reviewId: "confirmation-review-high-risk-external",
        wouldExecuteAction: false,
      },
      disposition: "local_only",
      reason: "local_intent_recorded",
      intentType: "deny",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: false,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "revoke_confirmation_requested",
        reviewId: "confirmation-review-high-risk-external",
        receiptPreviewId: "receipt-preview-send-synthetic-summary",
        wouldExecuteAction: false,
      },
      disposition: "blocked",
      reason: "requires_runtime_permission_revocation",
      intentType: "revoke",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "revoke_permission_requested",
        grantId: "grant-synthetic-calendar-summary",
      },
      disposition: "blocked",
      reason: "requires_runtime_permission_revocation",
      intentType: "revoke",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "pause_requested",
        wouldExecuteAction: false,
      },
      disposition: "blocked",
      reason: "requires_runtime_pause",
      intentType: "pause",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "resume_requested",
      },
      disposition: "blocked",
      reason: "requires_runtime_resume",
      intentType: "resume",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "select_scenario_requested",
        scenarioId: "scenario-synthetic-focus-window",
      },
      disposition: "local_only",
      reason: "local_scenario_selected",
      intentType: "select_scenario",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: false,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "review_permissions_requested",
      },
      disposition: "local_only",
      reason: "requires_runtime_permission_review",
      intentType: "review_permissions",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "review_audit_requested",
      },
      disposition: "local_only",
      reason: "requires_runtime_audit_review",
      intentType: "review_audit",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "permission_response_submitted",
        promptId: "permission-prompt-local-memory",
        response: "approve_once",
      },
      disposition: "dry_run",
      reason: "requires_runtime_policy_evaluation",
      intentType: "permission_response",
      requiresRuntimePolicyEvaluation: true,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
    {
      intent: {
        type: "permission_response_submitted",
        promptId: "permission-prompt-local-memory",
        response: "deny",
      },
      disposition: "local_only",
      reason: "requires_runtime_permission_response",
      intentType: "permission_response",
      requiresRuntimePolicyEvaluation: false,
      futureRuntimeMustHandle: true,
      localIntentRecorded: true,
    },
  ];

  for (const expected of cases) {
    const result = evaluateUiIntentRuntimeBoundary(expected.intent, {
      occurredAt: stateMachineLater,
    });

    assert.equal(result.disposition, expected.disposition, expected.intent.type);
    assert.equal(result.reason, expected.reason, expected.intent.type);
    assert.ok(result.reasons.includes(result.reason), expected.intent.type);
    assert.equal(result.intentType, expected.intentType, expected.intent.type);
    assert.equal(result.sourceIntentType, expected.intent.type);
    assert.equal(
      result.requiresRuntimePolicyEvaluation,
      expected.requiresRuntimePolicyEvaluation,
      expected.intent.type,
    );
    assert.equal(
      result.futureRuntimeMustHandle,
      expected.futureRuntimeMustHandle,
      expected.intent.type,
    );
    assert.equal(
      result.localIntentRecorded,
      expected.localIntentRecorded,
      expected.intent.type,
    );
    assert.ok(
      ["local_only", "blocked", "dry_run"].includes(result.disposition),
      expected.intent.type,
    );
    assert.ok(result.relatedIds.length > 0, expected.intent.type);
    assertNoRuntimeBoundaryExecution(result);
  }
});

test("runtime intent boundary approval creates no receipt", () => {
  const result = evaluateUiIntentRuntimeBoundary(
    {
      type: "approve_confirmation_requested",
      reviewId: "confirmation-review-high-risk-external",
      receiptPreviewId: "receipt-preview-send-synthetic-summary",
      wouldExecuteAction: false,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(result.disposition, "dry_run");
  assert.equal(result.reason, "requires_runtime_policy_evaluation");
  assert.deepEqual(result.reasons, [
    "requires_runtime_policy_evaluation",
    "local_intent_recorded",
  ]);
  assert.equal(result.localIntentRecorded, true);
  assert.equal(result.confirmationReceiptCreated, false);
  assert.equal(result.confirmationReceiptId, null);
  assert.match(result.summary, /no confirmation receipt was created/i);
  assert.match(result.summary, /runtime policy evaluation/i);
  assertNoRuntimeBoundaryExecution(result);
});

test("runtime intent boundary fails closed for malformed and unknown intents", () => {
  const malformedInputs = [
    null,
    "pause_requested",
    {
      type: "pause_requested",
      wouldExecuteAction: true,
    },
    {
      type: "approve_confirmation_requested",
      reviewId: "confirmation-review-high-risk-external",
      receiptPreviewId: "receipt-preview-send-synthetic-summary",
      wouldExecuteAction: true,
    },
  ];

  for (const intent of malformedInputs) {
    const result = evaluateUiIntentRuntimeBoundary(intent, {
      occurredAt: stateMachineLater,
    });

    assert.equal(result.disposition, "blocked");
    assert.equal(result.reason, "malformed_intent");
    assert.deepEqual(result.reasons, ["malformed_intent"]);
    assert.equal(result.sourceIntentType, "unknown");
    assert.equal(result.intentType, "unknown");
    assert.equal(result.localIntentRecorded, false);
    assertNoRuntimeBoundaryExecution(result);
  }

  assert.equal(
    evaluateUiIntentRuntimeBoundary(
      {
        type: "execute_action_now",
        actionId: "action-dangerous",
      },
      { occurredAt: stateMachineLater },
    ).reason,
    "unknown_intent",
  );
});

test("synthetic dev UI renderer keeps safety boundaries visible", () => {
  const html = renderSyntheticDevUiHtml(mockUiState);

  for (const section of [
    "Safety boundary",
    "Consent/permission panel",
    "Context snapshot",
    "Intervention suggestion",
    "Policy decision",
    "Confirmation review",
    "Dry-run action",
    "Audit timeline",
    "UI intent log",
  ]) {
    assert.match(html, new RegExp(section, "i"));
  }

  for (const requiredText of [
    "synthetic fixtures only",
    "Deny intent only",
    "Revoke intent only",
    "Pause intent only",
    "Receipt preview",
    "requires confirmation",
    "intent only",
    "no adapter calls",
    "Creates confirmation receipts</dt><dd>false</dd>",
    "Creates confirmation receipt: false",
    "Action executed: false",
    "Adapter called: false",
  ]) {
    assert.match(html, new RegExp(requiredText, "i"));
  }

  assertDevUiSafetyCopy(html);
  assert.match(html, /Would execute<\/dt><dd>false<\/dd>/i);
  assert.match(html, /Performed effects<\/dt><dd>0<\/dd>/i);
  assert.match(html, /disabled synthetic controls/i);
  assertNoScript(html);
  assertNoStaticHtmlApiBoundary(html);
});

test("agent kernel inspector renderer shows only synthetic dry-run chain", () => {
  const html = renderAgentKernelInspectorHtml(mockAgentKernelInspectorModel);

  for (const section of [
    "Inspector boundary",
    "Planner draft",
    "Capability lookup",
    "Model invocation preview",
    "Task graph nodes",
    "Policy/dry-run result",
    "Runtime audit trace summary",
    "Inspector review controls",
  ]) {
    assert.match(html, new RegExp(section, "i"));
  }

  for (const requiredText of [
    "synthetic/dry-run data only",
    "synthetic fixtures only",
    "dry-run only",
    "approval does not execute",
    "no sensing",
    "no adapter",
    "no model",
    "no execution",
    "model API disabled/unavailable/awaiting policy/blocked/mock-only",
    "API adapter unavailable/disabled",
    "credential boundary opaque-reference-only",
    "no API key read",
    "no process.env",
    "no network",
    "no SDK",
    "policy required before invoke",
    "no model invocation",
    "redacted metadata only",
    "networkCalled: false",
    "modelInvocationAvailable: false",
    "approvalDoesNotInvokeModel: true",
    "approvalDoesNotExecuteAction: true",
    "rawPromptIncluded: false",
    "fullContextIncluded: false",
    "modelInvocationPerformed: false",
    "Model invocation allowed</dt><dd>false</dd>",
    "Adapter invocation allowed</dt><dd>false</dd>",
    "Action execution allowed</dt><dd>false</dd>",
    "Confirmation receipt created</dt><dd>false</dd>",
    "Would execute</dt><dd>false</dd>",
    "Action executed</dt><dd>false</dd>",
    "Adapter called</dt><dd>false</dd>",
    "Executor called</dt><dd>false</dd>",
    "Performed effects</dt><dd>0</dd>",
    "Model invocation count</dt><dd>0</dd>",
    "Adapter invocation count</dt><dd>0</dd>",
    "Runtime invocation count</dt><dd>0</dd>",
    "Executor invocation count</dt><dd>0</dd>",
    "Raw sensitive content included</dt><dd>false</dd>",
  ]) {
    assert.match(html, new RegExp(requiredText, "i"));
  }

  for (const status of [
    "disabled",
    "unavailable",
    "mock-only",
    "awaiting policy",
    "blocked",
  ]) {
    assert.match(html, new RegExp(status, "i"));
  }

  assertAgentKernelInspectorSafetyCopy(html);
  assertNoScript(html);
  assertNoStaticHtmlApiBoundary(html);
  assertNoModelApiCapabilityStrings(html);
});

test("runtime readiness dashboard view model defaults every gate closed", () => {
  const model = createRuntimeReadinessDashboardViewModel(
    createRuntimeReadinessGates(),
  );

  assert.equal(model.kind, "runtime_readiness_dashboard");
  assert.equal(model.sourceModelKind, "runtime_readiness_gates");
  assert.equal(model.providerNeutral, true);
  assert.equal(model.staticRendererOnly, true);
  assert.equal(model.localOnly, true);
  assert.equal(model.canAcceptFutureWork, false);
  assert.equal(model.gateCount, 5);
  assert.equal(model.unavailableGateCount, 5);
  assert.equal(model.milestoneSummaries.length, 5);
  assert.equal(model.milestoneStageCounts.unavailable, 5);
  assert.match(model.milestoneSummary, /critical condition/i);
  assert.deepEqual(
    model.gates.map((gate) => gate.capability),
    [...runtimeReadinessCapabilities],
  );

  for (const gate of model.gates) {
    assert.equal(gate.kind, "runtime_readiness_dashboard_gate");
    assert.equal(gate.readinessStatus, "unavailable", gate.capability);
    assert.equal(gate.canAcceptFutureWork, false, gate.capability);
    assert.ok(
      gate.blockReasons.includes("capability_unavailable"),
      gate.capability,
    );
    assert.ok(
      gate.blockReasons.includes("requirements_missing"),
      gate.capability,
    );
    assert.ok(
      gate.blockReasons.includes("milestone_incomplete"),
      gate.capability,
    );
    assert.ok(gate.missingRequirements.length > 0, gate.capability);
    assert.ok(gate.visibleControls.length > 0, gate.capability);
    assert.ok(gate.policyRequirements.length > 0, gate.capability);
    assert.ok(gate.auditRequirements.length > 0, gate.capability);
    assert.ok(gate.retentionRequirements.length > 0, gate.capability);
    assert.equal(
      gate.milestoneSummary.kind,
      "runtime_readiness_dashboard_milestone_summary",
      gate.capability,
    );
    assert.equal(gate.milestoneSummary.currentStage, "unavailable");
    assert.equal(gate.milestoneSummary.nextStage, "contract_ready");
    assert.equal(gate.milestoneSummary.integrationReady, false);
    assert.ok(
      gate.milestoneSummary.nextMissingCriticalConditions.length > 0,
      gate.capability,
    );
  }
});

test("runtime readiness dashboard models pause revoke and blocked as fail closed", () => {
  const readyModel = createRuntimeReadinessDashboardViewModel(
    createRuntimeReadinessGates({
      readinessStatus: "ready",
      gateInputs: {
        real_sensing: { missingRequirements: [] },
        model_invocation: { missingRequirements: [] },
        adapter_io: { missingRequirements: [] },
        persistent_memory: { missingRequirements: [] },
        action_execution: { missingRequirements: [] },
      },
      milestoneInputs: allMilestoneInputs(),
    }),
  );

  assert.equal(readyModel.canAcceptFutureWork, true);
  assert.deepEqual(
    readyModel.failClosedStates.map((state) => [
      state.reason,
      state.readinessStatus,
      state.canAcceptFutureWork,
    ]),
    [
      ["pause", "paused", false],
      ["revoke", "revoked", false],
      ["blocked", "blocked", false],
    ],
  );

  for (const state of readyModel.failClosedStates) {
    assert.equal(state.gateStates.length, 5, state.reason);
    for (const gateState of state.gateStates) {
      assert.equal(gateState.canAcceptFutureWork, false, state.reason);
      assert.equal(gateState.readinessStatus, state.readinessStatus);
    }
  }
});

test("runtime readiness dashboard renderer is static and complete", () => {
  const model = createRuntimeReadinessDashboardViewModel(
    createRuntimeReadinessGates(),
  );
  const html = renderRuntimeReadinessDashboardHtml(model);

  for (const section of [
    "Provider-neutral runtime boundary",
    "Readiness milestone map",
    "Pause, revoke, and blocked fail closed",
    "Readiness gates",
  ]) {
    assert.match(html, new RegExp(section, "i"));
  }

  for (const capability of runtimeReadinessCapabilities) {
    assert.match(html, new RegExp(capability, "i"));
  }

  for (const requiredText of [
    "readinessStatus",
    "canAcceptFutureWork</dt><dd>false</dd>",
    "missing requirements",
    "visible controls",
    "policy requirements",
    "audit requirements",
    "retention requirements",
    "milestone stages",
    "next missing milestone conditions",
    "contract_ready",
    "integration_ready",
    "Future work remains unavailable",
  ]) {
    assert.match(html, new RegExp(requiredText, "i"));
  }

  assertReadinessDashboardSafetyCopy(html);
  assertNoScript(html);
  assertNoStaticHtmlApiBoundary(html);
});

test("checked-in local synthetic HTML stays inert and explicit", async () => {
  const html = await readFile(
    new URL("../../../examples/local-synthetic-dev-ui/index.html", import.meta.url),
    "utf8",
  );

  assertNoScript(html);
  assertDevUiSafetyCopy(html);
  assertNoStaticHtmlApiBoundary(html);
});

test("checked-in local agent kernel inspector HTML stays inert and explicit", async () => {
  const html = await readFile(
    new URL(
      "../../../examples/local-agent-kernel-inspector/index.html",
      import.meta.url,
    ),
    "utf8",
  );

  assertNoScript(html);
  assertAgentKernelInspectorSafetyCopy(html);
  assertNoStaticHtmlApiBoundary(html);
  assertNoModelApiCapabilityStrings(html);
});

test("checked-in local readiness dashboard HTML stays inert and explicit", async () => {
  const html = await readFile(
    new URL(
      "../../../examples/local-readiness-dashboard/index.html",
      import.meta.url,
    ),
    "utf8",
  );

  assertNoScript(html);
  assertReadinessDashboardSafetyCopy(html);
  assertNoStaticHtmlApiBoundary(html);
});

test("checked-in local interactive HTML keeps script local-only", async () => {
  const html = await readFile(
    new URL(
      "../../../examples/local-interactive-dev-ui-shell/index.html",
      import.meta.url,
    ),
    "utf8",
  );

  assertDevUiSafetyCopy(html);
  assertInteractiveShellApiBoundary(html);
});

test("dev UI state machine exposes every permission lifecycle scenario", () => {
  assert.deepEqual(
    defaultDevUiScenarios.map((scenario) => scenario.permission.state),
    [
      "requested",
      "granted",
      "granted",
      "granted",
      "denied",
      "revoked",
      "expired",
    ],
  );

  for (const lifecycleState of [
    "requested",
    "granted",
    "denied",
    "revoked",
    "expired",
  ]) {
    assert.ok(
      defaultDevUiScenarios.some(
        (scenario) => scenario.permission.state === lifecycleState,
      ),
      lifecycleState,
    );
  }

  for (const scenario of defaultDevUiScenarios) {
    assert.equal(scenario.permission.approvalDoesNotExecute, true);
    assert.equal(
      scenario.confirmationReview.uiState,
      policyOutcomeToUiState(scenario.confirmationReview.state),
    );
    assert.equal(scenario.confirmationReview.approvalDoesNotExecute, true);
    assert.equal(scenario.confirmationReview.wouldExecute, false);
    assert.deepEqual(scenario.confirmationReview.performedEffects, []);
    assert.equal(scenario.confirmationReview.confirmationReceiptIssued, false);
    assert.equal(scenario.confirmationReview.receiptId, null);
  }
});

test("dev UI permission approve intent grants locally without execution", () => {
  const initial = createDevUiStateMachineState({ now: stateMachineNow });
  const next = applyDevUiIntent(
    initial,
    {
      type: "approve",
      target: "permission",
      permissionId: initial.permission.id,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(next.permission.state, "granted");
  assert.equal(next.permission.grantedAt, stateMachineLater);
  assert.equal(next.audit.at(-1)?.intentType, "approve");
  assert.equal(next.audit.at(-1)?.outcome, "local_state_updated");
  assertNoDevUiExecution(next);
});

test("dev UI permission deny intent blocks locally without execution", () => {
  const initial = createDevUiStateMachineState({ now: stateMachineNow });
  const next = applyDevUiIntent(
    initial,
    {
      type: "deny",
      target: "permission",
      permissionId: initial.permission.id,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(next.permission.state, "denied");
  assert.equal(next.permission.deniedAt, stateMachineLater);
  assert.equal(next.localMode, "blocked");
  assert.equal(next.confirmationReview.state, "blocked");
  assert.equal(next.confirmationReview.blockedReason, "permission_denied");
  assert.equal(next.audit.at(-1)?.intentType, "deny");
  assertNoDevUiExecution(next);
});

test("dev UI permission revoke intent revokes a granted scenario locally", () => {
  const initial = createDevUiStateMachineState({
    now: stateMachineNow,
    selectedScenarioId: "allowed",
  });
  const next = applyDevUiIntent(
    initial,
    {
      type: "revoke",
      target: "permission",
      permissionId: initial.permission.id,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(initial.permission.state, "granted");
  assert.equal(next.permission.state, "revoked");
  assert.equal(next.permission.revokedAt, stateMachineLater);
  assert.equal(next.localMode, "blocked");
  assert.equal(next.confirmationReview.state, "blocked");
  assert.equal(next.confirmationReview.blockedReason, "permission_revoked");
  assert.equal(next.audit.at(-1)?.intentType, "revoke");
  assertNoDevUiExecution(next);
});

test("dev UI confirmation approve intent records no receipt and no action", () => {
  const initial = createDevUiStateMachineState({
    now: stateMachineNow,
    selectedScenarioId: "requires-confirmation",
  });
  const next = applyDevUiIntent(
    initial,
    {
      type: "approve",
      target: "confirmation",
      reviewId: initial.confirmationReview.id,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(next.confirmationReview.state, "requires_confirmation");
  assert.equal(
    next.confirmationReview.localDecision,
    "approved_intent_recorded",
  );
  assert.equal(next.confirmationReview.lastIntentAt, stateMachineLater);
  assert.equal(next.audit.at(-1)?.intentType, "approve");
  assertNoDevUiExecution(next);
});

test("dev UI confirmation deny and revoke intents block locally", () => {
  const initial = createDevUiStateMachineState({
    now: stateMachineNow,
    selectedScenarioId: "requires-confirmation",
  });
  const denied = applyDevUiIntent(
    initial,
    {
      type: "deny",
      target: "confirmation",
      reviewId: initial.confirmationReview.id,
    },
    { occurredAt: stateMachineLater },
  );
  const revoked = applyDevUiIntent(
    initial,
    {
      type: "revoke",
      target: "confirmation",
      reviewId: initial.confirmationReview.id,
    },
    { occurredAt: stateMachineLater },
  );

  assert.equal(denied.localMode, "blocked");
  assert.equal(denied.confirmationReview.state, "blocked");
  assert.equal(
    denied.confirmationReview.localDecision,
    "denied_intent_recorded",
  );
  assert.equal(denied.confirmationReview.blockedReason, "confirmation_denied");
  assert.equal(denied.audit.at(-1)?.intentType, "deny");
  assertNoDevUiExecution(denied);

  assert.equal(revoked.localMode, "blocked");
  assert.equal(revoked.confirmationReview.state, "blocked");
  assert.equal(
    revoked.confirmationReview.localDecision,
    "revoked_intent_recorded",
  );
  assert.equal(
    revoked.confirmationReview.blockedReason,
    "confirmation_revoked",
  );
  assert.equal(revoked.audit.at(-1)?.intentType, "revoke");
  assertNoDevUiExecution(revoked);
});

test("dev UI pause and resume intents update only local mode", () => {
  const initial = createDevUiStateMachineState({
    now: stateMachineNow,
    selectedScenarioId: "allowed",
  });
  const paused = applyDevUiIntent(
    initial,
    { type: "pause", reason: "test_pause" },
    { occurredAt: stateMachineLater },
  );
  const resumed = applyDevUiIntent(
    paused,
    { type: "resume" },
    { occurredAt: "2026-06-04T00:02:00.000Z" },
  );

  assert.equal(paused.localMode, "paused");
  assert.equal(paused.audit.at(-1)?.intentType, "pause");
  assert.equal(paused.audit.at(-1)?.reason, "test_pause");
  assertNoDevUiExecution(paused);

  assert.equal(resumed.localMode, "active");
  assert.equal(resumed.audit.at(-1)?.intentType, "resume");
  assertNoDevUiExecution(resumed);
});

test("dev UI select scenario intent switches lifecycle and review states", () => {
  const initial = createDevUiStateMachineState({ now: stateMachineNow });
  const selected = applyDevUiIntent(
    initial,
    { type: "select_scenario", scenarioId: "permission-expired" },
    { occurredAt: stateMachineLater },
  );

  assert.equal(selected.selectedScenarioId, "permission-expired");
  assert.equal(selected.permission.state, "expired");
  assert.equal(selected.confirmationReview.state, "blocked");
  assert.equal(selected.confirmationReview.uiState, "blocked_by_policy");
  assert.equal(selected.localMode, "blocked");
  assert.equal(selected.audit.at(-1)?.intentType, "select_scenario");
  assertNoDevUiExecution(selected);
});

test("dev UI state machine fails closed on blocked and malformed intents", () => {
  const blocked = createDevUiStateMachineState({
    now: stateMachineNow,
    selectedScenarioId: "blocked",
  });
  const attemptedApproval = applyDevUiIntent(
    blocked,
    {
      type: "approve",
      target: "confirmation",
      reviewId: blocked.confirmationReview.id,
    },
    { occurredAt: stateMachineLater },
  );
  const malformed = applyDevUiIntent(
    blocked,
    { type: "approve", reviewId: blocked.confirmationReview.id },
    { occurredAt: stateMachineLater },
  );
  const wrongScenario = applyDevUiIntent(
    blocked,
    { type: "select_scenario", scenarioId: "does-not-exist" },
    { occurredAt: stateMachineLater },
  );
  const revokedAgain = applyDevUiIntent(
    createDevUiStateMachineState({
      now: stateMachineNow,
      selectedScenarioId: "permission-revoked",
    }),
    {
      type: "revoke",
      target: "permission",
      permissionId: blocked.permission.id,
    },
    { occurredAt: stateMachineLater },
  );

  for (const state of [
    attemptedApproval,
    malformed,
    wrongScenario,
    revokedAgain,
  ]) {
    assert.equal(state.localMode, "blocked");
    assert.equal(state.confirmationReview.state, "blocked");
    assert.equal(state.audit.at(-1)?.outcome, "blocked");
    assertNoDevUiExecution(state);
  }

  assert.equal(
    attemptedApproval.confirmationReview.blockedReason,
    "synthetic_policy_blocked",
  );
  assert.equal(malformed.audit.at(-1)?.intentType, "invalid_intent");
  assert.equal(wrongScenario.audit.at(-1)?.reason, "scenario_id_mismatch");
  assert.equal(
    revokedAgain.audit.at(-1)?.reason,
    "permission_not_granted:revoked",
  );
});

function assertNoDevUiExecution(state) {
  assert.equal(state.approvalDoesNotExecute, true);
  assert.equal(state.wouldExecute, false);
  assert.deepEqual(state.performedEffects, []);
  assert.equal(state.confirmationReceiptIssued, false);
  assert.equal(state.receiptId, null);
  assert.equal(state.confirmationReview.approvalDoesNotExecute, true);
  assert.equal(state.confirmationReview.wouldExecute, false);
  assert.deepEqual(state.confirmationReview.performedEffects, []);
  assert.equal(state.confirmationReview.confirmationReceiptIssued, false);
  assert.equal(state.confirmationReview.receiptId, null);
  for (const auditItem of state.audit) {
    assert.equal(auditItem.approvalDoesNotExecute, true);
    assert.equal(auditItem.wouldExecute, false);
    assert.equal(auditItem.sensitiveDetailsRedacted, true);
  }
}

function assertNoRuntimeBoundaryExecution(result) {
  assert.equal(result.confirmationReceiptCreated, false);
  assert.equal(result.confirmationReceiptId, null);
  assert.equal(result.modelInvocationPerformed, false);
  assert.equal(result.providerInvoked, false);
  assert.equal(result.externalIo, false);
  assert.equal(result.networkCalled, false);
  assert.equal(result.actionExecuted, false);
  assert.equal(result.adapterCalled, false);
  assert.equal(result.executorCalled, false);
  assert.equal(result.wouldExecuteAction, false);
  assert.deepEqual(result.performedEffects, []);
  assert.equal(result.persistsSensitiveData, false);
  assert.equal(result.transmitsSensitiveData, false);
  assert.equal(result.sensitiveDetailsRedacted, true);
}

test("interactive dev UI shell exposes local-only controls", () => {
  const html = renderInteractiveDevUiShellHtml(mockUiState);

  for (const section of [
    "Safety boundary",
    "Permission lifecycle",
    "Confirmation reviews",
    "Policy decision",
    "Dry-run action",
    "Audit timeline",
  ]) {
    assert.match(html, new RegExp(section, "i"));
  }

  for (const requiredText of [
    "local-only intent records",
    "permission_response_submitted",
    "approve_confirmation_requested",
    "revoke_permission_requested",
    "Would execute</dt><dd>false</dd>",
    "Performed effects</dt><dd data-dry-run-effects>0</dd>",
  ]) {
    assert.match(html, new RegExp(requiredText, "i"));
  }

  assertDevUiSafetyCopy(html);
  assertInteractiveShellApiBoundary(html);
});

function assertDevUiSafetyCopy(html) {
  for (const requiredText of requiredDevUiSafetyCopy) {
    assert.match(html, new RegExp(requiredText, "i"));
  }
}

function assertAgentKernelInspectorSafetyCopy(html) {
  for (const requiredText of requiredAgentKernelInspectorSafetyCopy) {
    assert.match(html, new RegExp(requiredText, "i"));
  }
}

function assertReadinessDashboardSafetyCopy(html) {
  for (const requiredText of requiredReadinessDashboardSafetyCopy) {
    assert.match(html, new RegExp(requiredText, "i"));
  }
}

function assertNoScript(html) {
  assert.doesNotMatch(html, /<script\b/i);
}

function assertNoStaticHtmlApiBoundary(html) {
  for (const [apiName, pattern] of forbiddenStaticHtmlApis) {
    assert.doesNotMatch(html, pattern, apiName);
  }
}

function assertNoModelApiCapabilityStrings(html) {
  for (const [label, pattern] of forbiddenModelApiCapabilityStrings) {
    assert.doesNotMatch(html, pattern, label);
  }
}

function assertInteractiveShellApiBoundary(html) {
  assert.match(html, /<script\b/i);

  for (const [apiName, pattern] of forbiddenInteractiveShellApis) {
    assert.doesNotMatch(html, pattern, apiName);
  }
}

function allMilestoneConditionIds(capability) {
  return runtimeReadinessMilestoneCatalog[capability].flatMap((milestone) =>
    milestone.conditions.map((condition) => condition.id),
  );
}

function allMilestoneInputs() {
  return Object.fromEntries(
    runtimeReadinessCapabilities.map((capability) => [
      capability,
      { satisfiedConditionIds: allMilestoneConditionIds(capability) },
    ]),
  );
}
