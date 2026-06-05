import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";

import {
  renderInteractiveDevUiShellHtml,
  renderSyntheticDevUiHtml,
} from "@vigilith/ui";

import {
  createSyntheticScenarioBrowserModel,
  createSyntheticE2eActionEvaluation,
  createSyntheticE2eActionProposal,
  createSyntheticE2eActionRouter,
  runSyntheticE2eDemo,
  runSyntheticE2eDemoResult,
  runSyntheticE2eScenarioMatrix,
  syntheticE2eInternalPayloadRef,
  syntheticScenarioBrowserOrder,
} from "../src/index.ts";

test("synthetic consent-first e2e flow stays minimized and dry-run only", async () => {
  const result = await runSyntheticE2eDemoResult();
  const flow = result.fixtureFlow;
  const uiState = result.uiState;

  assert.equal(flow.observations.length, 1);
  assert.equal("payloadRef" in flow.observations[0], false);
  assert.equal(flow.interruptionSuggestions[0].shouldInterrupt, true);
  assert.match(flow.interruptionSuggestions[0].explanation, /does not authorize action/i);
  assert.equal(flow.snapshot.items.length, 1);
  assert.equal("payloadRef" in flow.snapshot.items[0], false);
  assert.equal(
    JSON.stringify(flow.snapshot).includes(syntheticE2eInternalPayloadRef),
    false,
  );
  assert.equal(result.actionProposal.policyEvaluationRequired, true);
  assert.equal(result.actionResult.policyDecision.outcome, "allowed");
  assert.equal(result.actionResult.status, "dry_run");
  assert.equal(result.actionResult.executed, false);
  assert.equal(result.actionResult.executionPlan.executionMode, "dry_run");
  assert.equal(result.actionResult.executionPlan.executed, false);
  assert.equal(uiState.safetyBoundary.realSensingAvailable, false);
  assert.equal(uiState.safetyBoundary.realActionExecutionAvailable, false);
  assert.equal(uiState.contextSnapshot.rawSensitiveContentIncluded, false);
  assert.equal(uiState.dryRunAction.wouldExecute, false);
  assert.deepEqual(uiState.dryRunAction.performedEffects, []);
  assert.equal(uiState.permissionPrompts[0].canDeny, true);
  assert.equal(uiState.permissionPrompts[0].canRevokeAfterGrant, true);
  assert.equal(uiState.permissionPrompts[0].approvalDoesNotExecute, true);
  assert.equal(uiState.permissionPanel.revokeIntent, "revoke_permission_requested");
  assert.ok(
    uiState.permissionPanel.grants.some((grant) => grant.state === "revoked"),
  );
  assert.deepEqual(
    uiState.auditTimeline.items.map((item) => item.category),
    ["consent", "context", "event", "policy", "action"],
  );
  assert.ok(
    uiState.auditTimeline.items.every(
      (item) => item.sensitiveDetailsRedacted === true,
    ),
  );
});

test("runner can return a typed UiStateModel directly", async () => {
  const uiState = await runSyntheticE2eDemo();

  assert.equal(uiState.safetyBoundary.dataSource, "synthetic_fixtures_only");
  assert.equal(uiState.contextSnapshot.synthetic, true);
  assert.equal(uiState.dryRunAction.wouldExecute, false);
});

test("checked-in dev UI HTML artifacts match current synthetic renderers", async () => {
  const uiState = await runSyntheticE2eDemo();
  const syntheticFixture = await readFile(
    new URL(
      "../../../examples/local-synthetic-dev-ui/index.html",
      import.meta.url,
    ),
    "utf8",
  );
  const interactiveFixture = await readFile(
    new URL(
      "../../../examples/local-interactive-dev-ui-shell/index.html",
      import.meta.url,
    ),
    "utf8",
  );

  assertHtmlArtifactMatches(
    "local synthetic dev UI",
    syntheticFixture,
    renderSyntheticDevUiHtml(uiState),
  );
  assertHtmlArtifactMatches(
    "local interactive dev UI shell",
    interactiveFixture,
    renderInteractiveDevUiShellHtml(uiState),
  );
});

test("protected action classes do not auto execute", async () => {
  const protectedCases = [
    {
      label: "privacy",
      kind: "persist_local_memory",
    },
    {
      label: "external",
      kind: "send_over_network",
    },
    {
      label: "destructive",
      kind: "delete_file",
    },
    {
      label: "financial",
      kind: "make_payment",
    },
    {
      label: "credential",
      kind: "read_api_token",
    },
  ];

  for (const item of protectedCases) {
    const result = await runSyntheticE2eDemo({
      actionKind: item.kind,
      output: "demo_result",
    });

    assert.notEqual(result.actionResult.policyDecision.outcome, "allowed", item.label);
    assert.notEqual(result.actionResult.status, "dry_run", item.label);
    assert.equal(result.actionResult.executed, false, item.label);
    assert.equal(result.actionResult.executionPlan.executed, false, item.label);
    assert.equal(result.actionResult.policyEvaluationRequired, true, item.label);
  }
});

test("high-risk e2e UI review requires confirmation without execution", async () => {
  const result = await runSyntheticE2eDemo({
    actionKind: "send_over_network",
    output: "demo_result",
  });
  const [review] = result.uiState.confirmationReviews;

  assert.ok(review);
  assert.equal(result.actionResult.policyDecision.outcome, "requires_confirmation");
  assert.equal(review.policyOutcome, "requires_confirmation");
  assert.equal(review.policyOutcomeUiState, "requires_confirmation");
  assert.equal(review.confirmationRequired, true);
  assert.equal(review.action.risk, "high");
  assert.equal(review.action.dataBoundary, "external");
  assert.equal(review.controls.approve.wouldExecuteAction, false);
  assert.equal(review.controls.deny.visible, true);
  assert.equal(review.controls.revoke.visible, true);
  assert.equal(review.controls.pause.visible, true);
  assert.ok(review.receiptPreview);
  assert.equal(review.receiptPreview.previewOnly, true);
  assert.equal(review.receiptPreview.approvalDoesNotExecute, true);
  assert.equal(review.receiptPreview.wouldExecute, false);
  assert.deepEqual(review.receiptPreview.performedEffects, []);
  assert.equal(result.actionResult.executed, false);
});

test("runner UI state cannot turn approval or receipt preview into execution", async () => {
  const result = await runSyntheticE2eDemo({
    actionKind: "send_over_network",
    output: "demo_result",
  });

  assert.ok(result.uiState.confirmationReviews.length > 0);
  assert.deepEqual(result.uiState.dryRunAction.performedEffects, []);

  for (const review of result.uiState.confirmationReviews) {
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

    assert.equal(review.receiptPreview.previewOnly, true, review.id);
    assert.equal(review.receiptPreview.wouldExecute, false, review.id);
    assert.deepEqual(review.receiptPreview.performedEffects, [], review.id);
  }
});

test("unknown and unclassified proposals fail closed", async () => {
  for (const riskFactors of [["unknown"], ["unclassified"]]) {
    const result = await createSyntheticE2eActionRouter().route(
      createSyntheticE2eActionProposal({
        kind: "create_local_draft",
        riskFactors,
      }),
      createSyntheticE2eActionEvaluation({ kind: "create_local_draft" }),
    );

    assert.equal(result.policyDecision.outcome, "blocked");
    assert.equal(result.status, "blocked");
    assert.equal(result.executed, false);
  }
});

test("synthetic scenario matrix summarizes policy outcomes without execution", async () => {
  const rows = await runSyntheticE2eScenarioMatrix();

  assert.deepEqual(
    rows.map((row) => row.scenario),
    [
      "allowed",
      "requires_confirmation",
      "blocked",
      "revoked",
      "expired",
      "unknown/unclassified",
    ],
  );
  assert.deepEqual(
    rows.map((row) => [
      row.scenario,
      row.policyOutcome,
      row.dryRunStatus,
      row.actionGrantState,
    ]),
    [
      ["allowed", "allowed", "dry_run", "active"],
      [
        "requires_confirmation",
        "requires_confirmation",
        "requires_confirmation",
        "active",
      ],
      ["blocked", "blocked", "blocked", "active"],
      ["revoked", "blocked", "blocked", "revoked"],
      ["expired", "blocked", "blocked", "expired"],
      ["unknown/unclassified", "blocked", "blocked", "active"],
    ],
  );

  assert.equal(rows.every((row) => row.executed === false), true);
  assert.equal(rows.every((row) => row.planExecuted === false), true);

  for (const row of rows) {
    assert.equal(row.actionGrantId.length > 0, true, row.scenario);
    assert.equal(row.actionGrantPurpose, "synthetic-assist", row.scenario);
    assert.equal(row.actionGrantRetention, row.retention, row.scenario);
    assert.equal(row.confirmationReview.policyOutcome, row.policyOutcome);
    assert.equal(row.confirmationReview.approvalDoesNotExecute, true);
    assert.equal(row.confirmationReview.approveIntentOnly, true);
    assert.equal(row.confirmationReview.denyIntentOnly, true);
    assert.equal(row.confirmationReview.revokeIntentOnly, true);
    assert.equal(row.confirmationReview.pauseIntentOnly, true);
    assert.equal(row.executed, false, row.scenario);
    assert.equal(row.planExecuted, false, row.scenario);
    assert.equal(row.executionMode, "dry_run", row.scenario);
    assert.equal(row.auditCount, 5, row.scenario);
    assert.equal(row.performedEffectCount, 0, row.scenario);
    assert.equal(row.rawSensitiveContentIncluded, false, row.scenario);
    assert.equal(row.safetyBoundary.dataSource, "synthetic_fixtures_only");
    assert.equal(row.safetyBoundary.realSensingAvailable, false);
    assert.equal(row.safetyBoundary.realActionExecutionAvailable, false);
    assert.equal(row.safetyBoundary.persistsSensitiveData, false);
    assert.equal(row.safetyBoundary.transmitsSensitiveData, false);
  }

  for (const row of rows.filter((item) => item.receiptPreview !== undefined)) {
    assert.equal(row.receiptPreview.previewOnly, true, row.scenario);
    assert.equal(row.receiptPreview.wouldExecute, false, row.scenario);
    assert.equal(row.receiptPreview.performedEffectCount, 0, row.scenario);
  }

  const requiresConfirmation = rows.find(
    (row) => row.scenario === "requires_confirmation",
  );
  assert.ok(requiresConfirmation?.receiptPreview);
  assert.equal(requiresConfirmation.receiptPreview.previewOnly, true);
  assert.equal(
    requiresConfirmation.receiptPreview.approvalDoesNotExecute,
    true,
  );
  assert.equal(requiresConfirmation.receiptPreview.wouldExecute, false);
  assert.equal(requiresConfirmation.receiptPreview.performedEffectCount, 0);
  assert.equal(
    requiresConfirmation.receiptPreview
      .executionRequiresSeparatePolicyEvaluation,
    true,
  );
});

test("synthetic scenario browser model exposes dev UI states without capability changes", async () => {
  const browser = await createSyntheticScenarioBrowserModel();

  assert.equal(browser.id, "synthetic-scenario-browser");
  assert.equal(browser.dataSource, "synthetic_fixtures_only");
  assert.deepEqual(browser.scenarioOrder, syntheticScenarioBrowserOrder);
  assert.deepEqual(
    browser.scenarios.map((scenario) => scenario.id),
    [
      "allowed",
      "requires_confirmation",
      "blocked",
      "revoked",
      "expired",
      "unknown/unclassified",
    ],
  );
  assert.deepEqual(
    browser.groups.map((group) => [group.id, group.scenarioIds]),
    [
      ["allowed", ["allowed"]],
      ["requires_confirmation", ["requires_confirmation"]],
      ["blocked", ["blocked"]],
      ["revoked", ["revoked"]],
      ["expired", ["expired"]],
      ["unknown/unclassified", ["unknown/unclassified"]],
    ],
  );

  for (const scenario of browser.scenarios) {
    assert.equal(scenario.policyOutcome, scenario.originalSummary.policyOutcome);
    assert.equal(scenario.dryRunStatus, scenario.originalSummary.dryRunStatus);
    assert.equal(scenario.executed, false, scenario.id);
    assert.equal(scenario.retention, scenario.originalSummary.retention);
    assert.equal(scenario.grantState, scenario.originalSummary.actionGrantState);
    assert.equal(scenario.grant.id, scenario.originalSummary.actionGrantId);
    assert.equal(scenario.grant.scope, scenario.originalSummary.actionGrantScope);
    assert.equal(
      scenario.confirmationReviewSummary.policyOutcome,
      scenario.policyOutcome,
      scenario.id,
    );
    assert.equal(
      scenario.confirmationReviewSummary.approvalDoesNotExecute,
      true,
      scenario.id,
    );
    assert.equal(
      scenario.confirmationReviewSummary.approveIntentOnly,
      true,
      scenario.id,
    );
    assert.equal(
      scenario.confirmationReviewSummary.denyIntentOnly,
      true,
      scenario.id,
    );
    assert.equal(
      scenario.confirmationReviewSummary.revokeIntentOnly,
      true,
      scenario.id,
    );
    assert.equal(
      scenario.confirmationReviewSummary.pauseIntentOnly,
      true,
      scenario.id,
    );
    assert.equal(scenario.performedEffectCount, 0, scenario.id);
    assert.equal(scenario.rawSensitiveContentIncluded, false, scenario.id);
    assert.equal(scenario.safetyBoundary.dataSource, "synthetic_fixtures_only");
    assert.equal(scenario.safetyBoundary.realSensingAvailable, false);
    assert.equal(scenario.safetyBoundary.realActionExecutionAvailable, false);
    assert.equal(scenario.safetyBoundary.persistsSensitiveData, false);
    assert.equal(scenario.safetyBoundary.transmitsSensitiveData, false);
  }

  assert.equal(browser.realSensingAvailable, false);
  assert.equal(browser.realActionExecutionAvailable, false);
  assert.equal(browser.persistsSensitiveData, false);
  assert.equal(browser.transmitsSensitiveData, false);
});

function assertHtmlArtifactMatches(name, actual, expected) {
  if (actual === expected) {
    return;
  }

  const firstDiffIndex = firstDifferentIndex(actual, expected);
  const contextStart = Math.max(0, firstDiffIndex - 80);
  const contextEnd = firstDiffIndex + 160;
  assert.fail(
    `${name} artifact drifted from current renderer at character ${firstDiffIndex}.\n` +
      `actual: ${JSON.stringify(actual.slice(contextStart, contextEnd))}\n` +
      `expected: ${JSON.stringify(expected.slice(contextStart, contextEnd))}`,
  );
}

function firstDifferentIndex(left, right) {
  const maxIndex = Math.min(left.length, right.length);

  for (let index = 0; index < maxIndex; index += 1) {
    if (left[index] !== right[index]) {
      return index;
    }
  }

  return maxIndex;
}
