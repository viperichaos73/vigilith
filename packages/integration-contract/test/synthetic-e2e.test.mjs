import assert from "node:assert/strict";
import test from "node:test";

import { MockActionRouter, PolicyEngineGate } from "@vigilith/action-router";
import { createActionProposal, createInputSummary } from "@vigilith/actions";
import {
  ContextAssembler,
  runSyntheticFixtureFlow,
} from "@vigilith/context-engine";
import { MockEventDetector } from "@vigilith/event-detector";
import { MockPerceptionProvider } from "@vigilith/perception";
import { DefaultPolicyEngine } from "@vigilith/policy-engine";

import { createSyntheticE2eUiState } from "../src/synthetic-e2e-ui.ts";

const at = "2026-06-04T12:00:00.000Z";
const before = "2026-06-04T11:55:00.000Z";
const after = "2026-06-04T12:30:00.000Z";
const purpose = "synthetic-assist";

const policyRules = {
  create_local_draft: {
    risk: "low",
    scope: "local_draft:create",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: [],
  },
  persist_local_memory: {
    risk: "medium",
    scope: "memory:write",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_persistent",
    impacts: ["privacy_sensitive"],
  },
  send_over_network: {
    risk: "high",
    scope: "network:send",
    confirmation: "requires_confirmation",
    maxSensitivity: "sensitive",
    dataBoundary: "external",
    impacts: ["external_communication", "privacy_sensitive"],
  },
  delete_file: {
    risk: "high",
    scope: "filesystem:delete",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: ["destructive"],
  },
  make_payment: {
    risk: "critical",
    scope: "payment:make",
    confirmation: "blocked",
    maxSensitivity: "personal",
    dataBoundary: "external",
    impacts: ["financial"],
  },
  read_api_token: {
    risk: "critical",
    scope: "api_token:read",
    confirmation: "blocked",
    maxSensitivity: "highly_sensitive",
    dataBoundary: "local_ephemeral",
    impacts: ["privacy_sensitive"],
  },
};

function permissionGrant(overrides) {
  return {
    id: `grant-${overrides.scope}`,
    scope: overrides.scope,
    purpose,
    maxSensitivity: overrides.maxSensitivity ?? "personal",
    dataBoundary: overrides.dataBoundary ?? "local_ephemeral",
    grantedAt: before,
    expiresAt: after,
    ...overrides,
  };
}

function proposal(input) {
  return createActionProposal({
    actionId: `action-${input.kind}`,
    type: input.type ?? "synthetic.action",
    purpose,
    createdAt: at,
    inputSummary: createInputSummary({
      fieldCount: 3,
      itemCount: 1,
      byteCount: 96,
    }),
    ...input,
  });
}

function router() {
  return new MockActionRouter(
    new PolicyEngineGate(
      new DefaultPolicyEngine(policyRules, () => at),
      () => at,
    ),
    undefined,
    () => at,
  );
}

test("synthetic consent-first e2e flow stays minimized and dry-run only", async () => {
  const rawSensitiveFixtureMarker = "RAW_SYNTHETIC_SECRET_MARKER";
  const perceptionGrant = {
    permissionGrantId: "grant-synthetic-observation",
    scope: ["application"],
    purpose,
    maxSensitivity: "personal",
    expiresAt: after,
  };
  const source = {
    id: "synthetic-application-fixture",
    kind: "application",
    description: "Synthetic fixture only; no real sensing API is connected.",
  };
  const observation = {
    id: "observation-synthetic-task",
    kind: "application",
    summary: "A synthetic task summary is ready for local review.",
    metadata: {
      observedAt: at,
      sourceId: source.id,
      permissionGrantId: perceptionGrant.permissionGrantId,
      purpose,
      sensitivity: "personal",
      expiresAt: after,
    },
    payloadRef: `fixture://${rawSensitiveFixtureMarker}`,
  };
  const eventCandidate = {
    id: "event-synthetic-task-ready",
    type: "synthetic-task-ready",
    detectedAt: at,
    purpose,
    confidence: 0.98,
    importance: "high",
    summary: "Synthetic task looks ready for a local draft suggestion.",
    relatedObservationIds: [observation.id],
    permissionGrantIds: [perceptionGrant.permissionGrantId],
  };
  const flow = await runSyntheticFixtureFlow({
    perception: new MockPerceptionProvider(source, [observation]),
    perceptionContract: {
      purpose,
      evaluatedAt: at,
      grants: [perceptionGrant],
      allowedKinds: ["application"],
      maxSensitivity: "personal",
      maxObservations: 1,
      maxSummaryLength: 120,
    },
    eventDetector: new MockEventDetector(
      "synthetic-detector",
      [[eventCandidate]],
      "high",
    ),
    contextEngine: new ContextAssembler(),
    eventCandidateId: eventCandidate.id,
    snapshotId: "snapshot-synthetic-task",
    createdAt: at,
    purpose,
    window: {
      startsAt: before,
      endsAt: after,
      maxItems: 3,
      maxSensitivity: "personal",
      grants: [perceptionGrant],
      allowedKinds: ["application"],
    },
  });

  const actionGrant = permissionGrant({ scope: "local_draft:create" });
  const actionProposal = proposal({
    kind: "create_local_draft",
    type: "local.draft.preview",
    scope: "local_draft:create",
    risk: "low",
    riskFactors: [],
  });
  const actionResult = await router().route(actionProposal, {
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: [],
    permissionGrants: [actionGrant],
  });
  const uiState = createSyntheticE2eUiState({
    occurredAt: at,
    perceptionGrantId: perceptionGrant.permissionGrantId,
    actionGrantId: actionGrant.id,
    eventCandidateId: eventCandidate.id,
    eventSummary: eventCandidate.summary,
    snapshot: flow.snapshot,
    actionResult,
  });

  assert.equal(flow.observations.length, 1);
  assert.equal("payloadRef" in flow.observations[0], false);
  assert.equal(flow.interruptionSuggestions[0].shouldInterrupt, true);
  assert.match(flow.interruptionSuggestions[0].explanation, /does not authorize action/i);
  assert.equal(flow.snapshot.items.length, 1);
  assert.equal("payloadRef" in flow.snapshot.items[0], false);
  assert.equal(JSON.stringify(flow.snapshot).includes(rawSensitiveFixtureMarker), false);
  assert.equal(actionProposal.policyEvaluationRequired, true);
  assert.equal(actionResult.policyDecision.outcome, "allowed");
  assert.equal(actionResult.status, "dry_run");
  assert.equal(actionResult.executed, false);
  assert.equal(actionResult.executionPlan.executionMode, "dry_run");
  assert.equal(actionResult.executionPlan.executed, false);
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

test("protected action classes do not auto execute", async () => {
  const protectedCases = [
    {
      label: "privacy",
      proposal: proposal({
        kind: "persist_local_memory",
        type: "memory.persist",
        scope: "memory:write",
        risk: "medium",
        riskFactors: ["privacy_sensitive"],
      }),
      evaluation: {
        sensitivity: "personal",
        dataBoundary: "local_persistent",
        impacts: ["privacy_sensitive"],
        permissionGrants: [
          permissionGrant({
            scope: "memory:write",
            dataBoundary: "local_persistent",
          }),
        ],
      },
    },
    {
      label: "external",
      proposal: proposal({
        kind: "send_over_network",
        type: "network.send",
        scope: "network:send",
        risk: "high",
        riskFactors: ["external_communication", "privacy_sensitive"],
      }),
      evaluation: {
        sensitivity: "sensitive",
        dataBoundary: "external",
        impacts: ["external_communication", "privacy_sensitive"],
        permissionGrants: [
          permissionGrant({
            scope: "network:send",
            maxSensitivity: "sensitive",
            dataBoundary: "external",
          }),
        ],
      },
    },
    {
      label: "destructive",
      proposal: proposal({
        kind: "delete_file",
        type: "filesystem.delete",
        scope: "filesystem:delete",
        risk: "high",
        riskFactors: ["destructive"],
      }),
      evaluation: {
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        impacts: ["destructive"],
        permissionGrants: [permissionGrant({ scope: "filesystem:delete" })],
      },
    },
    {
      label: "financial",
      proposal: proposal({
        kind: "make_payment",
        type: "payment.make",
        scope: "payment:make",
        risk: "critical",
        riskFactors: ["financial"],
      }),
      evaluation: {
        sensitivity: "personal",
        dataBoundary: "external",
        impacts: ["financial"],
        permissionGrants: [
          permissionGrant({
            scope: "payment:make",
            dataBoundary: "external",
          }),
        ],
      },
    },
    {
      label: "credential",
      proposal: proposal({
        kind: "read_api_token",
        type: "credential.read",
        scope: "api_token:read",
        risk: "critical",
        riskFactors: ["credential_access", "privacy_sensitive"],
      }),
      evaluation: {
        sensitivity: "highly_sensitive",
        dataBoundary: "local_ephemeral",
        impacts: ["privacy_sensitive"],
        permissionGrants: [
          permissionGrant({
            scope: "api_token:read",
            maxSensitivity: "highly_sensitive",
          }),
        ],
      },
    },
  ];

  for (const item of protectedCases) {
    const result = await router().route(item.proposal, item.evaluation);

    assert.notEqual(result.policyDecision.outcome, "allowed", item.label);
    assert.notEqual(result.status, "dry_run", item.label);
    assert.equal(result.executed, false, item.label);
    assert.equal(result.executionPlan.executed, false, item.label);
    assert.equal(result.policyEvaluationRequired, true, item.label);
  }
});

test("unknown and unclassified proposals fail closed", async () => {
  for (const riskFactors of [["unknown"], ["unclassified"]]) {
    const result = await router().route(
      proposal({
        kind: "create_local_draft",
        type: "local.draft.preview",
        scope: "local_draft:create",
        risk: "low",
        riskFactors,
      }),
      {
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        impacts: [],
        permissionGrants: [permissionGrant({ scope: "local_draft:create" })],
      },
    );

    assert.equal(result.policyDecision.outcome, "blocked");
    assert.equal(result.status, "blocked");
    assert.equal(result.executed, false);
  }
});
