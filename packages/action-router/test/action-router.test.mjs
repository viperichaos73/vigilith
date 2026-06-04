import assert from "node:assert/strict";
import test from "node:test";

import { createActionProposal, createInputSummary } from "@vigilith/actions";
import { DefaultPolicyEngine } from "@vigilith/policy-engine";
import {
  ConservativeMockPolicyGate,
  MockActionRouter,
  PolicyGateAdapter,
  PolicyEngineGate,
  mapPolicyOutcome,
  mapProposalToPolicyGateRequest,
} from "../src/index.ts";

const createdAt = "2026-06-04T11:59:00.000Z";
const evaluatedAt = "2026-06-04T12:00:00.000Z";
const routedAt = "2026-06-04T12:00:01.000Z";

function proposal(risk, riskFactors = [], overrides = {}) {
  return createActionProposal({
    actionId: `action-${risk}`,
    kind: "draft.create",
    type: "local.draft",
    scope: "local_draft:create",
    risk,
    riskFactors,
    purpose: "Prepare a local draft for user review.",
    createdAt,
    inputSummary: createInputSummary({ fieldCount: 2, itemCount: 1 }),
    ...overrides,
  });
}

function gate(outcome) {
  return {
    async evaluate() {
      return {
        outcome,
        reason: `Policy returned ${outcome}.`,
        evaluatedAt,
        constraints: ["mock-only"],
      };
    },
  };
}

test("low allowed proposal routes to dry_run and never executes", async () => {
  const router = new MockActionRouter(gate("allowed"), undefined, () => routedAt);
  const result = await router.route(proposal("low"));

  assert.equal(result.policyDecision.outcome, "allowed");
  assert.equal(result.status, "dry_run");
  assert.equal(result.executionPlan.executionMode, "dry_run");
  assert.equal(result.policyEvaluationRequired, true);
  assert.equal(result.executionPlan.policyEvaluationRequired, true);
  assert.equal(result.executed, false);
  assert.equal(result.executionPlan.executed, false);
});

test("high and external communication proposals require confirmation", async () => {
  const router = new MockActionRouter(gate("allowed"), undefined, () => routedAt);

  for (const candidate of [
    proposal("high"),
    proposal("low", ["external_communication"]),
    proposal("low", ["destructive"]),
    proposal("low", ["financial"]),
    proposal("low", ["credential_access"]),
    proposal("low", ["privacy_sensitive"]),
    proposal("low", ["arbitrary_code_execution"]),
    proposal("low", ["system_configuration_change"]),
    proposal("low", ["physical_device_control"]),
    proposal("low", ["sensitive_sensor_access"]),
  ]) {
    const result = await router.route(candidate);

    assert.equal(result.policyDecision.outcome, "requires_confirmation");
    assert.equal(result.status, "requires_confirmation");
    assert.equal(result.executed, false);
  }
});

test("critical, unknown, and unclassified proposals are blocked", async () => {
  const router = new MockActionRouter(gate("allowed"), undefined, () => routedAt);

  for (const candidate of [
    proposal("critical"),
    proposal("low", ["unknown"]),
    proposal("low", ["unclassified"]),
    proposal("low", [], { type: "" }),
  ]) {
    const result = await router.route(candidate);

    assert.equal(result.policyDecision.outcome, "blocked");
    assert.equal(result.status, "blocked");
    assert.equal(result.executed, false);
  }
});

test("router preserves stricter policy decisions", async () => {
  const router = new MockActionRouter(gate("blocked"), undefined, () => routedAt);
  const result = await router.route(proposal("low"));

  assert.equal(result.policyDecision.outcome, "blocked");
  assert.equal(result.status, "blocked");
});

test("router preserves policy confirmation requirements for low-risk proposals", async () => {
  const router = new MockActionRouter(
    gate("requires_confirmation"),
    undefined,
    () => routedAt,
  );
  const result = await router.route(proposal("low"));

  assert.equal(result.policyDecision.outcome, "requires_confirmation");
  assert.equal(result.status, "requires_confirmation");
});

test("PolicyGateAdapter maps policy outcomes without policy logic", async () => {
  let mappedRequest;
  const source = {
    async evaluate(request) {
      mappedRequest = request;
      return {
        outcome: "ask",
        reason: "Confirmation required by policy source.",
        evaluatedAt,
        constraints: ["current-grant-required"],
      };
    },
  };
  const adapter = new PolicyGateAdapter(source, mapProposalToPolicyGateRequest);
  const decision = await adapter.evaluate(proposal("low"));

  assert.equal(decision.outcome, "requires_confirmation");
  assert.equal(mappedRequest.actionId, "action-low");
  assert.equal("input" in mappedRequest, false);
  assert.equal(
    mappedRequest.policyMemoryMappingStatus,
    "draft_mapping_not_default_policy_engine_request",
  );
  assert.equal(mappedRequest.sensitivity.level, "redacted_summary_only");
  assert.equal(mappedRequest.sensitivity.rawSensitiveInputIncluded, false);
  assert.equal(mappedRequest.dataBoundary.mode, "redacted_summary_only");
  assert.equal(mappedRequest.dataBoundary.rawInputIncluded, false);
  assert.equal(mappedRequest.dataBoundary.externalTransmission, false);
  assert.equal(mappedRequest.dataBoundary.persistence, "none");
  assert.deepEqual(mappedRequest.permissionGrants.grantIds, []);
  assert.deepEqual(mappedRequest.confirmationReceipts.receiptIds, []);
  assert.deepEqual(
    ["deny", "ask", "allow", "surprise"].map(mapPolicyOutcome),
    ["blocked", "requires_confirmation", "allowed", "blocked"],
  );
});

test("mapProposalToPolicyGateRequest prepares policy-memory mapping slots", () => {
  const request = mapProposalToPolicyGateRequest(
    proposal("low", ["credential_access", "unknown"]),
  );

  assert.equal(request.risk, "low");
  assert.deepEqual(request.riskFactors, ["credential_access", "unknown"]);
  assert.equal(request.sensitivity.level, "unknown_or_unclassified");
  assert.equal(request.sensitivity.rawSensitiveInputIncluded, false);
  assert.equal(request.dataBoundary.rawInputIncluded, false);
  assert.equal(request.dataBoundary.externalTransmission, false);
  assert.deepEqual(request.impacts, [
    {
      factor: "credential_access",
      dispositionFloor: "requires_confirmation",
      mappedFrom: "risk_factor",
    },
    {
      factor: "unknown",
      dispositionFloor: "blocked",
      mappedFrom: "risk_factor",
    },
  ]);
  assert.equal("input" in request, false);
});

test("PolicyGateAdapter fails closed for unknown policy-source outcomes", async () => {
  const source = {
    async evaluate() {
      return {
        outcome: "surprise",
        reason: "Unexpected outcome from a future policy source.",
        evaluatedAt,
        constraints: ["mock-only"],
      };
    },
  };
  const adapter = new PolicyGateAdapter(source, mapProposalToPolicyGateRequest);
  const decision = await adapter.evaluate(proposal("low"));

  assert.equal(decision.outcome, "blocked");
  assert.match(decision.reason, /unknown outcome/);
  assert.deepEqual(decision.constraints, [
    "mock-only",
    "unknown-policy-outcome",
    "fail-closed",
  ]);
});

test("ConservativeMockPolicyGate applies the shared safety floor", async () => {
  const mockGate = new ConservativeMockPolicyGate(() => evaluatedAt);

  assert.equal((await mockGate.evaluate(proposal("low"))).outcome, "allowed");
  assert.equal(
    (await mockGate.evaluate(proposal("high"))).outcome,
    "requires_confirmation",
  );
  assert.equal(
    (await mockGate.evaluate(proposal("critical"))).outcome,
    "blocked",
  );
});

test("PolicyEngineGate fails closed without explicit evaluation context", async () => {
  const router = new MockActionRouter(
    new PolicyEngineGate(new DefaultPolicyEngine({}, () => evaluatedAt), () => evaluatedAt),
    undefined,
    () => routedAt,
  );
  const result = await router.route(proposal("low"));

  assert.equal(result.policyDecision.outcome, "blocked");
  assert.equal(result.policyDecision.reason, "policy_engine_evaluation_context_required");
  assert.equal(result.status, "blocked");
  assert.equal(result.executed, false);
});

test("PolicyEngineGate routes through policy-memory decisions", async () => {
  const router = new MockActionRouter(
    new PolicyEngineGate(
      new DefaultPolicyEngine(
        {
          create_local_draft: {
            risk: "low",
            scope: "local_draft:create",
            confirmation: "allowed",
            maxSensitivity: "personal",
            dataBoundary: "local_ephemeral",
            impacts: [],
          },
        },
        () => evaluatedAt,
      ),
      () => evaluatedAt,
    ),
    undefined,
    () => routedAt,
  );
  const grant = {
    id: "grant-local-draft",
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    grantedAt: "2026-06-04T11:00:00.000Z",
    expiresAt: "2026-06-04T13:00:00.000Z",
  };
  const result = await router.route(
    proposal("low", [], {
      actionId: "action-local-draft",
      kind: "create_local_draft",
    }),
    {
      sensitivity: "personal",
      dataBoundary: "local_ephemeral",
      impacts: [],
      permissionGrants: [grant],
    },
  );

  assert.equal(result.gateDecision.outcome, "allowed");
  assert.equal(result.policyDecision.outcome, "allowed");
  assert.equal(result.status, "dry_run");
  assert.equal(result.executed, false);
  assert.deepEqual(result.executionPlan.permissionGrantIds, undefined);
});
