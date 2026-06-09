import assert from "node:assert/strict";
import test from "node:test";

import { createActionProposal, createInputSummary } from "@vigilith/actions";
import {
  DefaultConfirmationReceiptIssuer,
  DefaultPolicyEngine,
} from "@vigilith/policy-engine";
import {
  ConservativeMockPolicyGate,
  MockActionRouter,
  PolicyGateAdapter,
  PolicyEngineGate,
  attachReceiptToEvaluationContext,
  mapPolicyOutcome,
  mapProposalToPolicyGateRequest,
} from "../src/index.ts";

const createdAt = "2026-06-04T11:59:00.000Z";
const evaluatedAt = "2026-06-04T12:00:00.000Z";
const routedAt = "2026-06-04T12:00:01.000Z";
const activeGrant = {
  state: "granted",
  id: "grant-local-draft",
  scope: "local_draft:create",
  purpose: "Prepare a local draft for user review.",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  grantedAt: "2026-06-04T11:00:00.000Z",
  expiresAt: "2026-06-04T13:00:00.000Z",
};
const localDraftRules = {
  create_local_draft: {
    risk: "low",
    scope: "local_draft:create",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
  },
};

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

function policyEngineRouter(rules = localDraftRules) {
  return new MockActionRouter(
    new PolicyEngineGate(
      new DefaultPolicyEngine(rules, () => evaluatedAt),
      () => evaluatedAt,
    ),
    undefined,
    () => routedAt,
  );
}

function localDraftProposal(overrides = {}) {
  return proposal("low", [], {
    actionId: "action-local-draft",
    kind: "create_local_draft",
    ...overrides,
  });
}

function grantFor(overrides = {}) {
  return { ...activeGrant, ...overrides };
}

function evaluation(overrides = {}) {
  return {
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    permissionGrants: [grantFor()],
    ...overrides,
  };
}

function approvedIntentFor(confirmationRequest) {
  return {
    type: "approve_confirmation_requested",
    confirmationRequestId: confirmationRequest.id,
    confirmationRequestedAt: confirmationRequest.requestedAt,
    actionId: confirmationRequest.actionId,
    actionKind: confirmationRequest.actionKind,
    scope: confirmationRequest.scope,
    purpose: confirmationRequest.purpose,
    risk: confirmationRequest.risk,
    sensitivity: confirmationRequest.sensitivity,
    dataBoundary: confirmationRequest.dataBoundary,
    retention: confirmationRequest.retention,
    impacts: confirmationRequest.impacts,
    expiresAt: confirmationRequest.expiresAt,
    approvedAt: evaluatedAt,
    approvalDoesNotExecute: true,
    wouldExecuteAction: false,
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

test("high-impact and sensitive proposals cannot auto execute when the gate allows them", async () => {
  const router = new MockActionRouter(gate("allowed"), undefined, () => routedAt);
  const protectedCases = [
    ["high-impact", proposal("high")],
    ["external", proposal("low", ["external_communication"])],
    ["destructive", proposal("low", ["destructive"])],
    ["financial", proposal("low", ["financial"])],
    ["credential", proposal("low", ["credential_access"])],
    ["privacy-sensitive", proposal("low", ["privacy_sensitive"])],
    ["arbitrary-code", proposal("low", ["arbitrary_code_execution"])],
    ["configuration", proposal("low", ["system_configuration_change"])],
    ["physical-device", proposal("low", ["physical_device_control"])],
    ["sensitive-sensor", proposal("low", ["sensitive_sensor_access"])],
  ];

  for (const [name, candidate] of protectedCases) {
    const result = await router.route(candidate);

    assert.equal(result.gateDecision.outcome, "allowed", name);
    assert.equal(result.policyDecision.outcome, "requires_confirmation", name);
    assert.equal(result.executionPlan.disposition, "requires_confirmation", name);
    assert.equal(result.executionPlan.executionMode, "dry_run", name);
    assert.equal(result.status, "requires_confirmation", name);
    assert.equal(result.executed, false, name);
    assert.equal(result.executionPlan.executed, false, name);
  }
});

test("critical, unknown, and unclassified proposals fail closed", async () => {
  const router = new MockActionRouter(gate("allowed"), undefined, () => routedAt);

  for (const [name, candidate] of [
    ["critical risk", proposal("critical")],
    ["unknown risk factor", proposal("low", ["unknown"])],
    ["unclassified risk factor", proposal("low", ["unclassified"])],
    ["missing classification", proposal("low", [], { type: "" })],
  ]) {
    const result = await router.route(candidate);

    assert.equal(result.gateDecision.outcome, "allowed", name);
    assert.equal(result.policyDecision.outcome, "blocked", name);
    assert.equal(result.executionPlan.disposition, "blocked", name);
    assert.equal(result.status, "blocked", name);
    assert.equal(result.executed, false, name);
    assert.equal(result.executionPlan.executed, false, name);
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

test("PolicyEngineGate fails closed when explicit evaluation context is missing or partial", async () => {
  const router = policyEngineRouter();
  const missingContextCases = [
    ["missing evaluation context", undefined],
    [
      "missing sensitivity",
      {
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
        permissionGrants: [grantFor()],
      },
    ],
    [
      "missing dataBoundary",
      {
        sensitivity: "personal",
        retention: "session",
        impacts: [],
        permissionGrants: [grantFor()],
      },
    ],
    [
      "missing retention",
      {
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        impacts: [],
        permissionGrants: [grantFor()],
      },
    ],
    [
      "missing impacts",
      {
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        permissionGrants: [grantFor()],
      },
    ],
    [
      "missing permissionGrants",
      {
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
      },
    ],
  ];

  for (const [name, candidateEvaluation] of missingContextCases) {
    const result =
      candidateEvaluation === undefined
        ? await router.route(localDraftProposal())
        : await router.route(localDraftProposal(), candidateEvaluation);

    assert.equal(result.policyDecision.outcome, "blocked", name);
    assert.equal(
      result.policyDecision.reason,
      "policy_engine_evaluation_context_required",
      name,
    );
    assert.equal(result.policyDecision.risk, "critical", name);
    assert.equal(result.status, "blocked", name);
    assert.equal(result.executed, false, name);
  }
});

test("PolicyEngineGate blocks grant failure paths before dry-run routing", async () => {
  const router = policyEngineRouter();
  const grantFailureCases = [
    {
      name: "missing grant",
      evaluation: evaluation({ permissionGrants: [] }),
    },
    {
      name: "revoked grant",
      evaluation: evaluation({
        permissionGrants: [
          grantFor({ revokedAt: "2026-06-04T11:30:00.000Z" }),
        ],
      }),
    },
    {
      name: "expired grant",
      evaluation: evaluation({
        permissionGrants: [grantFor({ expiresAt: evaluatedAt })],
      }),
    },
    {
      name: "future grant",
      evaluation: evaluation({
        permissionGrants: [
          grantFor({ grantedAt: "2026-06-04T12:30:00.000Z" }),
        ],
      }),
    },
    {
      name: "purpose mismatch",
      evaluation: evaluation({
        permissionGrants: [
          grantFor({ purpose: "different-purpose" }),
        ],
      }),
    },
    {
      name: "scope mismatch",
      evaluation: evaluation({
        permissionGrants: [grantFor({ scope: "memory:write" })],
      }),
    },
    {
      name: "sensitivity too high",
      evaluation: evaluation({
        permissionGrants: [grantFor({ maxSensitivity: "public" })],
      }),
    },
    {
      name: "dataBoundary mismatch",
      evaluation: evaluation({
        permissionGrants: [grantFor({ dataBoundary: "external" })],
      }),
    },
    {
      name: "retention mismatch",
      evaluation: evaluation({
        permissionGrants: [grantFor({ retention: "do_not_store" })],
      }),
    },
  ];

  for (const { name, evaluation: candidateEvaluation } of grantFailureCases) {
    const result = await router.route(localDraftProposal(), candidateEvaluation);

    assert.equal(result.gateDecision.outcome, "blocked", name);
    assert.equal(
      result.gateDecision.reason,
      "no_active_matching_permission_grant",
      name,
    );
    assert.equal(result.policyDecision.outcome, "blocked", name);
    assert.equal(result.executionPlan.disposition, "blocked", name);
    assert.equal(result.status, "blocked", name);
    assert.equal(result.executed, false, name);
  }
});

test("PolicyEngineGate blocks request boundary mismatches", async () => {
  const router = policyEngineRouter();
  const policyRuleMismatchCases = [
    {
      name: "sensitivity too high",
      evaluation: evaluation({
        sensitivity: "sensitive",
        permissionGrants: [
          grantFor({ maxSensitivity: "sensitive" }),
        ],
      }),
    },
    {
      name: "dataBoundary mismatch",
      evaluation: evaluation({
        dataBoundary: "local_persistent",
        permissionGrants: [
          grantFor({ dataBoundary: "local_persistent" }),
        ],
      }),
    },
    {
      name: "retention mismatch",
      evaluation: evaluation({
        retention: "expires_at",
        permissionGrants: [
          grantFor({ retention: "expires_at" }),
        ],
      }),
    },
  ];

  for (const { name, evaluation: candidateEvaluation } of policyRuleMismatchCases) {
    const result = await router.route(localDraftProposal(), candidateEvaluation);

    assert.equal(result.gateDecision.outcome, "blocked", name);
    assert.equal(
      result.gateDecision.reason,
      "policy_rule_boundary_mismatch",
      name,
    );
    assert.equal(result.policyDecision.outcome, "blocked", name);
    assert.equal(result.status, "blocked", name);
    assert.equal(result.executed, false, name);
  }
});

test("PolicyEngineGate routes through policy-memory decisions", async () => {
  const router = policyEngineRouter();
  const result = await router.route(
    localDraftProposal(),
    evaluation(),
  );

  assert.equal(result.gateDecision.outcome, "allowed");
  assert.equal(result.policyDecision.outcome, "allowed");
  assert.equal(result.status, "dry_run");
  assert.equal(result.executed, false);
  assert.deepEqual(result.executionPlan.permissionGrantIds, undefined);
});

test("confirmation receipt attaches only to policy reevaluation and cannot auto execute", async () => {
  const rules = {
    ...localDraftRules,
    create_local_draft: {
      ...localDraftRules.create_local_draft,
      confirmation: "requires_confirmation",
    },
  };
  const router = policyEngineRouter(rules);
  const candidate = localDraftProposal();
  const initial = await router.route(candidate, evaluation());

  assert.equal(initial.gateDecision.outcome, "requires_confirmation");
  assert.equal(initial.policyDecision.outcome, "requires_confirmation");
  assert.equal(initial.status, "requires_confirmation");
  assert.equal(initial.executed, false);
  assert.equal(initial.executionPlan.executed, false);
  assert.ok(initial.policyDecision.confirmationRequest);

  const issued = new DefaultConfirmationReceiptIssuer(() => evaluatedAt).issue({
    confirmationRequest: initial.policyDecision.confirmationRequest,
    uiIntent: approvedIntentFor(initial.policyDecision.confirmationRequest),
  });

  assert.equal(issued.ok, true);
  assert.equal(issued.approvalDoesNotExecute, true);
  assert.equal(issued.wouldExecuteAction, false);
  assert.deepEqual(issued.performedEffects, []);

  const evaluationWithReceipt = attachReceiptToEvaluationContext(
    evaluation(),
    issued.receipt,
  );
  const reevaluated = await router.route(candidate, evaluationWithReceipt);

  assert.equal(
    reevaluated.gateDecision.reason,
    "confirmation_receipt_requires_policy_reevaluation_only",
  );
  assert.equal(reevaluated.gateDecision.outcome, "requires_confirmation");
  assert.equal(reevaluated.policyDecision.outcome, "requires_confirmation");
  assert.equal(reevaluated.policyDecision.confirmationReceiptId, issued.receipt.id);
  assert.ok(reevaluated.policyDecision.confirmationRequest);
  assert.equal(reevaluated.status, "requires_confirmation");
  assert.equal(reevaluated.executionPlan.executionMode, "dry_run");
  assert.equal(reevaluated.executionPlan.executed, false);
  assert.equal(reevaluated.executed, false);
  assert.equal("confirmationReceipts" in reevaluated.executionPlan, false);
});
