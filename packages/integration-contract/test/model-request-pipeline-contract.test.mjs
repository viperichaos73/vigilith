import assert from "node:assert/strict";
import test from "node:test";

import { ContextAssembler } from "@vigilith/context-engine";
import { createModelRequestFromPipeline } from "@vigilith/model-provider";
import { DefaultPolicyEngine } from "@vigilith/policy-engine";

const createdAt = "2026-06-08T00:00:00.000Z";
const evaluatedAt = "2026-06-08T00:00:01.000Z";
const purpose = "Prepare a redacted local suggestion for review.";
const grant = {
  state: "granted",
  id: "grant-model-pipeline-contract",
  scope: "suggestion:create",
  purpose,
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  grantedAt: "2026-06-07T23:30:00.000Z",
  expiresAt: "2026-06-08T01:00:00.000Z",
};
const rules = {
  generate_suggestion: {
    risk: "low",
    scope: "suggestion:create",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
  },
};

async function buildLocalPipelineInput() {
  const contextEngine = new ContextAssembler();
  const snapshot = await contextEngine.assemble({
    snapshotId: "snapshot-model-pipeline-contract",
    createdAt,
    purpose,
    eventCandidateId: "event-model-pipeline-contract",
    window: {
      startsAt: "2026-06-07T23:45:00.000Z",
      endsAt: "2026-06-08T00:00:00.000Z",
      maxItems: 2,
      maxSensitivity: "personal",
      grants: [
        {
          permissionGrantId: grant.id,
          scope: ["suggestion:create"],
          purpose,
          maxSensitivity: "personal",
          expiresAt: "2026-06-08T01:00:00.000Z",
        },
      ],
      allowedKinds: ["suggestion:create"],
    },
    items: [
      {
        id: "context-item-model-pipeline",
        summary: "Redacted local task summary.",
        metadata: {
          kind: "suggestion:create",
          observedAt: "2026-06-07T23:59:00.000Z",
          sourceId: "synthetic-context-fixture",
          permissionGrantId: grant.id,
          purpose,
          sensitivity: "personal",
          relevance: 0.9,
          expiresAt: "2026-06-08T00:30:00.000Z",
        },
      },
    ],
  });
  const policy = new DefaultPolicyEngine(rules, () => evaluatedAt);
  const policyDecision = await policy.evaluate({
    id: "model-request-pipeline-contract",
    kind: "generate_suggestion",
    scope: "suggestion:create",
    purpose,
    requestedAt: createdAt,
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    permissionGrants: [grant],
  });

  return {
    id: "model-request-pipeline-contract",
    requestedAt: createdAt,
    purpose,
    scope: "suggestion:create",
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    minimizedInput: {
      kind: "minimized_context_summary",
      fieldCount: 4,
      itemCount: snapshot.items.length,
      byteCount: snapshot.items.reduce(
        (total, item) => total + item.summary.length,
        0,
      ),
      redacted: true,
      containsRawSensitiveInput: false,
      sensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
    },
    permissionGrants: [grant],
    policyDecision,
  };
}

test("minimized context to policy to ModelRequest contract creates request only", async () => {
  let providerCalls = 0;
  let actionExecutions = 0;
  let networkCalls = 0;
  const provider = {
    providerId: "counting-provider-that-must-not-be-called",
    mode: "mock",
    async generate() {
      providerCalls += 1;
      throw new Error("provider must not be invoked by the request pipeline");
    },
  };

  const result = createModelRequestFromPipeline(
    await buildLocalPipelineInput(),
  );

  assert.equal(result.ok, true);
  assert.ok(result.request);
  assert.equal(result.request.policyEvaluationRequired, true);
  assert.equal(result.request.policy.outcome, "allowed");
  assert.equal(result.request.redaction.redacted, true);
  assert.equal(result.request.inputSummary.redacted, true);
  assert.equal(result.request.inputSummary.containsRawSensitiveInput, false);
  assert.deepEqual(result.request.permissionReferences, [
    {
      permissionGrantId: grant.id,
      scope: "suggestion:create",
      purpose,
    },
  ]);
  assert.equal(result.modelInvocationPerformed, false);
  assert.equal(result.providerInvoked, false);
  assert.equal(result.externalIo, false);
  assert.equal(result.networkCalled, false);
  assert.equal(result.persisted, false);
  assert.equal(result.actionExecuted, false);
  assert.deepEqual(result.performedEffects, []);
  assert.equal(providerCalls, 0);
  assert.equal(actionExecutions, 0);
  assert.equal(networkCalls, 0);
  assert.equal(provider.providerId, "counting-provider-that-must-not-be-called");
});

test("pipeline does not convert protected model boundaries into silent allowed requests", async () => {
  const base = await buildLocalPipelineInput();

  for (const [label, overrides] of [
    [
      "external",
      {
        dataBoundary: "external",
        minimizedInput: {
          ...base.minimizedInput,
          dataBoundary: "external",
        },
        permissionGrants: [
          {
            ...grant,
            dataBoundary: "external",
          },
        ],
      },
    ],
    [
      "high sensitivity",
      {
        sensitivity: "highly_sensitive",
        minimizedInput: {
          ...base.minimizedInput,
          sensitivity: "highly_sensitive",
        },
        permissionGrants: [
          {
            ...grant,
            maxSensitivity: "highly_sensitive",
          },
        ],
      },
    ],
    [
      "retained",
      {
        dataBoundary: "local_persistent",
        retention: "expires_at",
        minimizedInput: {
          ...base.minimizedInput,
          dataBoundary: "local_persistent",
          retention: "expires_at",
        },
        permissionGrants: [
          {
            ...grant,
            dataBoundary: "local_persistent",
            retention: "expires_at",
          },
        ],
      },
    ],
    [
      "cross-boundary",
      {
        minimizedInput: {
          ...base.minimizedInput,
          dataBoundary: "local_persistent",
        },
      },
    ],
  ]) {
    const result = createModelRequestFromPipeline({
      ...base,
      ...overrides,
    });

    assert.equal(result.ok, false, label);
    assert.equal(result.status, "requires_confirmation", label);
    assert.equal(
      result.reason,
      "protected_boundary_requires_confirmation_or_blocked",
      label,
    );
    assert.equal(result.request, null, label);
    assert.equal(result.modelInvocationPerformed, false, label);
    assert.equal(result.providerInvoked, false, label);
    assert.equal(result.networkCalled, false, label);
    assert.equal(result.actionExecuted, false, label);
  }
});
