import assert from "node:assert/strict";
import test from "node:test";

import { mockUiState } from "./mock-state.ts";
import { renderSyntheticDevUiHtml } from "./static-html.ts";
import {
  policyOutcomeToAuditOutcome,
  policyOutcomeToUiState,
} from "./view-models.ts";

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
  ]) {
    assert.match(html, new RegExp(section, "i"));
  }

  for (const requiredText of [
    "synthetic fixtures only",
    "no real sensing",
    "no real action execution",
    "approval does not execute",
    "Deny intent only",
    "Revoke intent only",
    "Pause intent only",
    "Receipt preview",
    "requires confirmation",
  ]) {
    assert.match(html, new RegExp(requiredText, "i"));
  }

  assert.match(html, /Would execute<\/dt><dd>false<\/dd>/i);
  assert.match(html, /Performed effects<\/dt><dd>0<\/dd>/i);
  assert.match(html, /disabled synthetic controls/i);
  assert.doesNotMatch(html, /<script/i);
});
