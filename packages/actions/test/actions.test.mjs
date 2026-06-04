import assert from "node:assert/strict";
import test from "node:test";

import {
  ConfirmationRequiredError,
  DangerousActionBlockedError,
  DryRunActionExecutor,
  createActionExecutionPlan,
  createActionIntent,
  createActionProposal,
  createInputSummary,
  createMockOnlyAdapterManifest,
  normalizeActionInputSummary,
  resolveSafeDisposition,
} from "../src/index.ts";

const createdAt = "2026-06-04T11:59:00.000Z";
const plannedAt = "2026-06-04T12:00:00.000Z";
const recordedAt = "2026-06-04T12:00:01.000Z";

function proposal(
  risk,
  riskFactors = [],
  overrides = {},
) {
  return createActionProposal({
    actionId: `action-${risk}`,
    kind: "draft.create",
    type: "local.draft",
    scope: "local_draft:create",
    risk,
    riskFactors,
    purpose: "Prepare a local draft for user review.",
    createdAt,
    inputSummary: createInputSummary({
      fieldCount: 3,
      itemCount: 1,
      byteCount: 42,
    }),
    ...overrides,
  });
}

function plan(risk, riskFactors = [], disposition = "allowed") {
  return createActionExecutionPlan(
    createActionIntent(proposal(risk, riskFactors)),
    disposition,
    ["mock-only", "no-execution"],
    plannedAt,
  );
}

test("DryRunActionExecutor returns dry_run for an allowed low-risk plan", async () => {
  const executor = new DryRunActionExecutor(() => recordedAt);
  const result = await executor.execute(plan("low"));

  assert.equal(result.status, "dry_run");
  assert.equal(result.executed, false);
  assert.equal(result.actionId, "action-low");
  assert.equal(result.policyEvaluationRequired, true);
});

test("the safety floor requires confirmation for high and sensitive action classes", () => {
  for (const [risk, factors] of [
    ["high", []],
    ["low", ["external_communication"]],
    ["low", ["destructive"]],
    ["low", ["financial"]],
    ["low", ["credential_access"]],
    ["low", ["privacy_sensitive"]],
    ["low", ["arbitrary_code_execution"]],
    ["low", ["system_configuration_change"]],
    ["low", ["physical_device_control"]],
    ["low", ["sensitive_sensor_access"]],
  ]) {
    assert.equal(
      resolveSafeDisposition(proposal(risk, factors), "allowed"),
      "requires_confirmation",
    );
  }
});

test("the safety floor blocks critical, unknown, and unclassified actions", () => {
  for (const candidate of [
    proposal("critical"),
    proposal("low", ["unknown"]),
    proposal("low", ["unclassified"]),
    proposal("low", [], { kind: "" }),
  ]) {
    assert.equal(resolveSafeDisposition(candidate, "allowed"), "blocked");
  }
});

test("unknown and unclassified are not normal action risk levels", () => {
  for (const risk of ["unknown", "unclassified"]) {
    assert.throws(
      () =>
        createActionProposal({
          actionId: `action-${risk}`,
          kind: "draft.create",
          type: "local.draft",
          scope: "local_draft:create",
          risk,
          purpose: "Prepare a local draft for user review.",
          createdAt,
          inputSummary: createInputSummary({ fieldCount: 1 }),
        }),
      TypeError,
    );
  }
});

test("action proposals reject unknown risk factor names", () => {
  assert.throws(
    () =>
      createActionProposal({
        actionId: "action-bad-factor",
        kind: "draft.create",
        type: "local.draft",
        scope: "local_draft:create",
        risk: "low",
        riskFactors: ["not_a_known_factor"],
        purpose: "Prepare a local draft for user review.",
        createdAt,
        inputSummary: createInputSummary({ fieldCount: 1 }),
      }),
    TypeError,
  );
});

test("input summaries cannot retain raw secret, message, or token values", () => {
  const rawSecret = "secret-value-should-not-appear";
  const rawMessage = "private-message-should-not-appear";
  const rawToken = "token-value-should-not-appear";
  const summary = createInputSummary({
    fieldCount: 3,
    itemCount: 1,
    byteCount: rawSecret.length + rawMessage.length + rawToken.length,
  });
  const serialized = JSON.stringify(summary);

  assert.doesNotMatch(serialized, new RegExp(rawSecret));
  assert.doesNotMatch(serialized, new RegExp(rawMessage));
  assert.doesNotMatch(serialized, new RegExp(rawToken));
  assert.equal(summary.redacted, true);
  assert.equal(summary.containsRawSensitiveInput, false);
});

test("action proposals require redacted input summaries", () => {
  const action = proposal("low");

  assert.equal(action.policyEvaluationRequired, true);
  assert.equal(action.inputSummary.containsRawSensitiveInput, false);
  assert.throws(
    () =>
      createActionProposal({
        actionId: "action-raw",
        kind: "draft.create",
        type: "local.draft",
        scope: "local_draft:create",
        risk: "low",
        purpose: "Prepare a local draft for user review.",
        createdAt,
        inputSummary: {
          fieldCount: 1,
          redacted: true,
          containsRawSensitiveInput: true,
        },
      }),
    TypeError,
  );
});

test("input summary normalization rejects unredacted or sensitive payloads", () => {
  const summary = normalizeActionInputSummary({
    fieldCount: 1,
    byteCount: 0,
    redacted: true,
    containsRawSensitiveInput: false,
  });

  assert.deepEqual(summary, {
    fieldCount: 1,
    byteCount: 0,
    redacted: true,
    containsRawSensitiveInput: false,
  });
  assert.throws(
    () =>
      normalizeActionInputSummary({
        fieldCount: 1,
        redacted: false,
        containsRawSensitiveInput: false,
      }),
    TypeError,
  );
  assert.throws(
    () =>
      normalizeActionInputSummary({
        fieldCount: 1,
        redacted: true,
        containsRawSensitiveInput: true,
      }),
    TypeError,
  );
});

test("input summary counts reject invalid values", () => {
  assert.throws(() => createInputSummary({ fieldCount: -1 }), RangeError);
  assert.throws(() => createInputSummary({ fieldCount: 1.5 }), RangeError);
});

test("mock-only adapter manifests forbid execution, I/O, retention, and policy bypass", () => {
  const manifest = createMockOnlyAdapterManifest({
    adapterId: "test-adapter",
    supportedActionKinds: ["test.action"],
    riskFloor: "high",
  });

  assert.equal(manifest.execution.mode, "dry_run_only");
  assert.equal(manifest.execution.realExecutionAvailable, false);
  assert.equal(manifest.requiresConfirmation, true);
  assert.equal(manifest.dataBoundary.mode, "mock_only");
  assert.equal(manifest.dataBoundary.externalIo, false);
  assert.equal(manifest.dataBoundary.retainsInput, false);
  assert.equal(manifest.dataBoundary.acceptsRawSensitiveInput, false);
  assert.equal(manifest.policy.evaluationRequired, true);
  assert.equal(manifest.policy.bypassAllowed, false);
});

test("action safety errors expose stable names and codes", () => {
  const blocked = new DangerousActionBlockedError("action-critical");
  const confirmation = new ConfirmationRequiredError("action-high");

  assert.equal(blocked.name, "DangerousActionBlockedError");
  assert.equal(blocked.code, "dangerous_action_blocked");
  assert.equal(confirmation.name, "ConfirmationRequiredError");
  assert.equal(confirmation.code, "confirmation_required");
});
