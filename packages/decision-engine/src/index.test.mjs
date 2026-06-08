import assert from "node:assert/strict";
import test from "node:test";

import {
  createPlanDraft,
  evaluatePlanDraft,
  isAllowedPlanDecision,
  planBoundary,
  resolvePlanOutcome,
} from "./index.ts";

const createdAt = "2026-06-04T12:00:00.000Z";
const evaluatedAt = "2026-06-04T12:00:01.000Z";

function basePlan(overrides = {}) {
  return {
    id: "plan-local-draft",
    createdAt,
    intent: {
      id: "intent-local-draft",
      mode: "propose-action",
      purpose: "Prepare a local draft for user review.",
      scope: "local_draft:create",
      summary: "Draft a local note from minimized context.",
    },
    explanation:
      "The planner can propose a local review draft without calling a model, adapter, or executor.",
    steps: [step()],
    ...overrides,
  };
}

function step(overrides = {}) {
  return {
    id: "step-local-draft",
    sequence: 0,
    purpose: "Prepare a local draft for user review.",
    scope: "local_draft:create",
    risk: "low",
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    dangerousReasons: [],
    requiredCapabilities: [
      {
        id: "cap-local-draft",
        purpose: "Prepare a local draft for user review.",
        scope: "local_draft:create",
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        policyEvaluationRequired: true,
      },
    ],
    policyEvaluationRequired: true,
    ...overrides,
  };
}

test("creates a provider-neutral plan draft with explicit step policy metadata", () => {
  const draft = createPlanDraft(basePlan());

  assert.equal(draft.boundary, planBoundary);
  assert.equal(draft.boundary.planOnly, true);
  assert.equal(draft.boundary.modelInvocationAllowed, false);
  assert.equal(draft.boundary.adapterInvocationAllowed, false);
  assert.equal(draft.boundary.actionExecutionAllowed, false);
  assert.equal(draft.boundary.remoteTransmissionAllowed, false);
  assert.equal(draft.boundary.sensitivePersistenceAllowed, false);

  assert.equal(draft.steps[0].purpose, "Prepare a local draft for user review.");
  assert.equal(draft.steps[0].scope, "local_draft:create");
  assert.equal(draft.steps[0].sensitivity, "personal");
  assert.equal(draft.steps[0].dataBoundary, "local_ephemeral");
  assert.equal(draft.steps[0].retention, "session");
  assert.deepEqual(draft.steps[0].impacts, []);
  assert.equal(draft.steps[0].policyEvaluationRequired, true);
  assert.equal(draft.requiredCapabilities[0].policyEvaluationRequired, true);
  assert.equal(draft.policyRequirements[0].requiredOutcome, "allowed");
});

test("allowed low-risk local plans still require policy routing before action routing", () => {
  const decision = evaluatePlanDraft(basePlan(), () => evaluatedAt);

  assert.equal(decision.outcome, "allowed");
  assert.equal(decision.reason, "plan_allowed_for_policy_routing");
  assert.equal(isAllowedPlanDecision(decision), true);
  assert.equal(decision.boundary.actionExecutionAllowed, false);
  assert.equal(decision.policyRequirements[0].policyEvaluationRequired, true);
  assert.deepEqual(decision.constraints, [
    "plan-only",
    "policy-engine-required-before-action-routing",
    "no-model-invocation",
    "no-adapter-invocation",
    "no-action-execution",
    "no-sensitive-persistence",
    "evaluate-again-immediately-before-execution",
  ]);
});

test("medium retained-state plans require confirmation", () => {
  const decision = evaluatePlanDraft(
    basePlan({
      id: "plan-memory",
      intent: {
        id: "intent-memory",
        mode: "propose-action",
        purpose: "Retain a redacted preference summary.",
        scope: "memory:write",
        summary: "Persist a minimized local memory summary.",
      },
      steps: [
        step({
          id: "step-memory",
          purpose: "Retain a redacted preference summary.",
          scope: "memory:write",
          risk: "medium",
          dataBoundary: "local_persistent",
          retention: "expires_at",
          impacts: ["privacy_sensitive"],
        }),
      ],
    }),
    () => evaluatedAt,
  );

  assert.equal(decision.outcome, "requires_confirmation");
  assert.equal(
    decision.reason,
    "fresh_confirmation_required_before_execution",
  );
  assert.equal(
    decision.policyRequirements[0].requiredOutcome,
    "requires_confirmation",
  );
});

test("blocked risk plans fail closed by default", () => {
  const decision = evaluatePlanDraft(
    basePlan({
      id: "plan-token",
      intent: {
        id: "intent-token",
        mode: "propose-action",
        purpose: "Use an API token.",
        scope: "api_token:use",
        summary: "Attempt credential use.",
      },
      steps: [
        step({
          id: "step-token",
          purpose: "Use an API token.",
          scope: "api_token:use",
          risk: "critical",
          sensitivity: "highly_sensitive",
          dataBoundary: "external",
          impacts: ["privacy_sensitive"],
          dangerousReasons: ["credential_use"],
        }),
      ],
    }),
    () => evaluatedAt,
  );

  assert.equal(decision.outcome, "blocked");
  assert.equal(decision.reason, "critical_plan_blocked_by_default");
  assert.equal(decision.risk, "critical");
  assert.ok(decision.constraints.includes("fail-closed"));
});

test("high-risk, external, destructive, credential, and privacy plans cannot auto-execute", () => {
  const confirmationCases = [
    {
      name: "high",
      step: step({ risk: "high" }),
    },
    {
      name: "external",
      step: step({
        dataBoundary: "external",
        impacts: ["external_communication"],
      }),
    },
    {
      name: "destructive",
      step: step({
        risk: "high",
        impacts: ["destructive"],
        dangerousReasons: ["destructive_change"],
      }),
    },
    {
      name: "privacy",
      step: step({ impacts: ["privacy_sensitive"] }),
    },
  ];
  const blockedCredential = evaluatePlanDraft(
    basePlan({
      id: "plan-credential",
      steps: [
        step({
          risk: "critical",
          scope: "api_token:read",
          sensitivity: "highly_sensitive",
          impacts: ["privacy_sensitive"],
          dangerousReasons: ["credential_access"],
        }),
      ],
    }),
    () => evaluatedAt,
  );

  for (const item of confirmationCases) {
    const decision = evaluatePlanDraft(
      basePlan({ id: `plan-${item.name}`, steps: [item.step] }),
      () => evaluatedAt,
    );

    assert.equal(decision.outcome, "requires_confirmation", item.name);
    assert.equal(decision.boundary.actionExecutionAllowed, false, item.name);
    assert.equal(
      decision.constraints.includes(
        "fresh-user-confirmation-required-before-execution",
      ),
      true,
      item.name,
    );
  }

  assert.equal(blockedCredential.outcome, "blocked");
  assert.equal(blockedCredential.boundary.actionExecutionAllowed, false);
});

test("unknown and unclassified plan classifications fail closed", () => {
  for (const risk of ["unknown", "unclassified"]) {
    const decision = evaluatePlanDraft(
      basePlan({
        id: `plan-${risk}`,
        steps: [step({ risk })],
      }),
      () => evaluatedAt,
    );

    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.reason, "unknown_or_unclassified_plan");
    assert.equal(decision.risk, "critical");
  }
});

test("malformed plans fail closed without throwing", () => {
  const malformedPlans = [
    null,
    basePlan({ createdAt: "not-a-time" }),
    basePlan({ steps: [] }),
    basePlan({ steps: [step({ policyEvaluationRequired: false })] }),
    basePlan({ steps: [step({ sensitivity: "unknown" })] }),
    basePlan({ steps: [step({ impacts: undefined })] }),
  ];

  for (const candidate of malformedPlans) {
    const decision = evaluatePlanDraft(candidate, () => evaluatedAt);

    assert.equal(decision.outcome, "blocked");
    assert.ok(
      decision.reason === "malformed_plan" ||
        decision.reason === "unknown_or_unclassified_plan",
    );
    assert.equal(decision.boundary.actionExecutionAllowed, false);
  }
});

test("invalid planner clocks fail closed", () => {
  const decision = evaluatePlanDraft(basePlan(), () => "not-a-time");

  assert.equal(decision.outcome, "blocked");
  assert.equal(decision.reason, "invalid_planner_clock");
});

test("risk summary resolution is reusable without authorizing execution", () => {
  const draft = createPlanDraft(
    basePlan({
      steps: [
        step(),
        step({
          id: "step-network",
          sequence: 1,
          scope: "network:send",
          risk: "high",
          sensitivity: "sensitive",
          dataBoundary: "external",
          impacts: ["external_communication", "privacy_sensitive"],
        }),
      ],
    }),
  );

  assert.equal(resolvePlanOutcome(draft.riskSummary), "requires_confirmation");
  assert.equal(draft.riskSummary.stepCount, 2);
  assert.deepEqual(draft.riskSummary.dataBoundaries, [
    "local_ephemeral",
    "external",
  ]);
});
