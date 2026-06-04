import assert from "node:assert/strict";
import test from "node:test";

import {
  createSyntheticAmbientFlow,
} from "../src/synthetic-ambient-flow.ts";

test("synthetic ambient flow links consent, context, event, policy, and dry run", () => {
  const flow = createSyntheticAmbientFlow();

  assert.equal(flow.dataSource, "synthetic_fixtures_only");
  assert.deepEqual(flow.performedEffects, []);
  assert.equal(flow.uiState.safetyBoundary.dataSource, "synthetic_fixtures_only");
  assert.equal(flow.uiState.safetyBoundary.realSensingAvailable, false);
  assert.equal(flow.uiState.safetyBoundary.realActionExecutionAvailable, false);
  assert.equal(flow.contextSnapshot.maxSensitivity, "public");
  assert.equal(flow.contextSnapshot.rawSensitiveContentIncluded, false);
  assert.deepEqual(flow.contextSnapshot.usedGrantIds, [
    flow.permissionGrant.grantId,
  ]);
  assert.equal(
    flow.eventCandidate.contextSnapshotId,
    flow.contextSnapshot.id,
  );
  assert.equal(flow.policyDecision.outcome, "requires_confirmation");
  assert.equal(flow.dryRunAction.status, "review_required");
  assert.equal(flow.dryRunAction.wouldExecute, false);
  assert.equal(flow.auditTimeline.items.length, 5);
});

test("synthetic ambient flow explains omissions and why execution is prevented", () => {
  const flow = createSyntheticAmbientFlow();

  assert.ok(flow.contextSnapshot.omittedContext.length > 0);
  assert.ok(flow.policyDecision.blockers.length > 0);
  assert.match(flow.eventCandidate.reason, /minimized mock context/i);
  assert.match(flow.dryRunAction.executionPreventedReason, /dry-run-only/i);
  assert.ok(
    flow.auditTimeline.items.some(
      (item) =>
        item.category === "context" &&
        /omitted/i.test(`${item.summary} ${item.explanation}`),
    ),
  );
});

test("synthetic ambient flow keeps permission prompt explicit, deniable, and revocable", () => {
  const flow = createSyntheticAmbientFlow();
  const [prompt] = flow.uiState.permissionPrompts;

  assert.ok(prompt);
  assert.equal(prompt.state, "pending");
  assert.equal(prompt.canDeny, true);
  assert.equal(prompt.canRevokeAfterGrant, true);
  assert.equal(prompt.approvalDoesNotExecute, true);
  assert.deepEqual(prompt.dataDestinations, ["local-memory-only"]);
  assert.match(prompt.explanation, /cannot authorize execution/i);
});
