import assert from "node:assert/strict";
import test from "node:test";

import { MockActionRouter } from "@vigilith/action-router";
import { createInputSummary } from "@vigilith/actions";
import { createInMemoryCapabilityRegistry } from "@vigilith/capability-registry";
import {
  createPlanDraft,
} from "@vigilith/decision-engine";
import {
  createTaskCapabilityContract,
  createTaskGraphDryRunRuntime,
  createTaskGraphPlan,
  createTaskNodePolicyMetadata,
} from "../src/index.ts";

const createdAt = "2026-06-04T11:59:00.000Z";
const routedAt = "2026-06-04T12:00:01.000Z";
const runStartedAt = "2026-06-04T12:00:02.000Z";
const runCompletedAt = "2026-06-04T12:00:03.000Z";

const grant = {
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

const localDraftManifest = {
  capabilityId: "local-draft",
  actionKind: "create_local_draft",
  permission: {
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
  },
  riskFloor: "low",
  dataBoundary: {
    sensitivity: "personal",
    mode: "local_ephemeral",
    retention: "session",
  },
  impacts: [],
  policy: {
    policyRequired: true,
    bypassAllowed: false,
    requiresConfirmation: false,
  },
};

const networkManifest = {
  capabilityId: "network-send",
  actionKind: "send_over_network",
  permission: {
    scope: "network:send",
    purpose: "Send user-approved data to an external destination.",
  },
  riskFloor: "high",
  dataBoundary: {
    sensitivity: "sensitive",
    mode: "external",
    retention: "session",
  },
  impacts: ["external_communication", "privacy_sensitive"],
  policy: {
    policyRequired: true,
    bypassAllowed: false,
    requiresConfirmation: true,
  },
};

function action(actionId, overrides = {}) {
  return {
    actionId,
    kind: "create_local_draft",
    type: "local.draft",
    scope: "local_draft:create",
    risk: "low",
    riskFactors: [],
    purpose: "Prepare a local draft for user review.",
    createdAt,
    inputSummary: createInputSummary({ fieldCount: 2, itemCount: 1 }),
    ...overrides,
  };
}

function policyRequirement(overrides = {}) {
  return createTaskNodePolicyMetadata({
    id: "step-local-draft:policy",
    stepId: "step-local-draft",
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
    risk: "low",
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    dangerousReasons: [],
    requiredOutcome: "allowed",
    policyEvaluationRequired: true,
    ...overrides,
  });
}

function node(id, overrides = {}) {
  return {
    id,
    label: `Node ${id}`,
    capabilityId: "local-draft",
    action: action(`action-${id}`),
    policy: policyRequirement(),
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    permissionGrants: [grant],
    ...overrides,
  };
}

function plan(nodes, edges = []) {
  return createTaskGraphPlan({
    id: "graph-test",
    createdAt,
    plannerDecisionId: "decision-test",
    nodes,
    edges,
  });
}

function gate(outcome) {
  return {
    async evaluate() {
      return {
        outcome,
        reason: `Policy returned ${outcome}.`,
        evaluatedAt: routedAt,
        constraints: ["policy-gate-test"],
      };
    },
  };
}

function runtime({
  outcome = "allowed",
  capabilities = [createTaskCapabilityContract(localDraftManifest)],
  capabilityRegistry,
  nowValues = [runStartedAt, routedAt, routedAt, runCompletedAt],
} = {}) {
  let index = 0;
  return createTaskGraphDryRunRuntime({
    router: new MockActionRouter(gate(outcome), undefined, () => routedAt),
    capabilities,
    capabilityRegistry,
    now: () => nowValues[index++] ?? runCompletedAt,
  });
}

test("runs sequential nodes through the dry-run action router", async () => {
  const graph = plan(
    [node("first"), node("second")],
    [{ id: "edge-first-second", from: "first", to: "second" }],
  );

  const result = await runtime().dryRun(graph);

  assert.equal(result.status, "dry_run");
  assert.equal(result.executed, false);
  assert.equal(result.performedEffects, 0);
  assert.deepEqual(
    result.nodeResults.map((nodeResult) => nodeResult.nodeId),
    ["first", "second"],
  );
  assert.equal(
    graph.nodes.every((graphNode) => graphNode.executed === false),
    true,
  );

  for (const nodeResult of result.nodeResults) {
    assert.equal(nodeResult.status, "dry_run");
    assert.equal(nodeResult.executed, false);
    assert.equal(nodeResult.performedEffects, 0);
    assert.equal(nodeResult.routeResult.executed, false);
    assert.equal(nodeResult.routeResult.executionPlan.executed, false);
  }
});

test("supports capability lookup through the registry instead of a separate task contract", async () => {
  const graph = plan([node("first")]);
  const registry = createInMemoryCapabilityRegistry([localDraftManifest]);

  const result = await runtime({
    capabilities: [],
    capabilityRegistry: registry,
  }).dryRun(graph);

  assert.equal(result.status, "dry_run");
  assert.equal(result.nodeResults[0].status, "dry_run");
});

test("blocks a dependent node when a dependency cannot dry-run", async () => {
  const graph = plan(
    [
      node("first", { capabilityId: "unknown-capability" }),
      node("second"),
    ],
    [{ id: "edge-first-second", from: "first", to: "second" }],
  );

  const result = await runtime().dryRun(graph);

  assert.equal(result.status, "blocked");
  assert.deepEqual(result.blockedNodeIds, ["first", "second"]);
  assert.equal(result.nodeResults[0].reason, "unknown_capability");
  assert.equal(result.nodeResults[1].reason, "dependency_not_dry_run");
  assert.deepEqual(result.nodeResults[1].blockedByNodeIds, ["first"]);
});

test("blocked policy outcomes stop downstream nodes", async () => {
  const graph = plan(
    [node("first"), node("second")],
    [{ id: "edge-first-second", from: "first", to: "second" }],
  );

  const result = await runtime({ outcome: "blocked" }).dryRun(graph);

  assert.equal(result.status, "blocked");
  assert.equal(result.nodeResults[0].status, "blocked");
  assert.equal(result.nodeResults[0].reason, "Policy returned blocked.");
  assert.equal(result.nodeResults[1].status, "blocked");
  assert.equal(result.nodeResults[1].reason, "dependency_not_dry_run");
});

test("high-risk nodes stop in review_required and remain unexecuted", async () => {
  const graph = plan([
    node("first", {
      capabilityId: "network-send",
      action: action("action-first", {
        kind: "send_over_network",
        type: "network.send",
        scope: "network:send",
        risk: "high",
        riskFactors: ["external_communication", "privacy_sensitive"],
        purpose: "Send user-approved data to an external destination.",
      }),
      policy: policyRequirement({
        id: "step-network:policy",
        stepId: "step-network",
        scope: "network:send",
        purpose: "Send user-approved data to an external destination.",
        risk: "high",
        sensitivity: "sensitive",
        dataBoundary: "external",
        retention: "session",
        impacts: ["external_communication", "privacy_sensitive"],
        requiredOutcome: "requires_confirmation",
      }),
      sensitivity: "sensitive",
      dataBoundary: "external",
      impacts: ["external_communication", "privacy_sensitive"],
      permissionGrants: [
        {
          ...grant,
          id: "grant-network",
          scope: "network:send",
          purpose: "Send user-approved data to an external destination.",
          maxSensitivity: "sensitive",
          dataBoundary: "external",
        },
      ],
    }),
  ]);

  const result = await runtime({
    capabilities: [createTaskCapabilityContract(networkManifest)],
  }).dryRun(graph);
  const nodeResult = result.nodeResults[0];

  assert.equal(result.status, "review_required");
  assert.equal(nodeResult.status, "review_required");
  assert.equal(nodeResult.policyDecision.outcome, "requires_confirmation");
  assert.equal(nodeResult.routeResult.status, "requires_confirmation");
  assert.equal(nodeResult.executed, false);
  assert.equal(nodeResult.performedEffects, 0);
});

test("missing policy context fails closed before routing", async () => {
  const graph = plan([node("first")]);
  const graphWithMissingContext = {
    ...graph,
    nodes: graph.nodes.map((candidate) => {
      const { retention, ...withoutRetention } = candidate;
      return withoutRetention;
    }),
  };

  const result = await runtime().dryRun(graphWithMissingContext);

  assert.equal(result.status, "blocked");
  assert.equal(result.nodeResults[0].status, "blocked");
  assert.equal(result.nodeResults[0].reason, "policy_context_required");
  assert.equal(result.nodeResults[0].executed, false);
  assert.equal(result.nodeResults[0].performedEffects, 0);
});

test("planner policy requirements map naturally into task node metadata", async () => {
  const draft = createPlanDraft({
    id: "plan-local-draft",
    createdAt,
    intent: {
      id: "intent-local-draft",
      mode: "propose-action",
      purpose: "Prepare a local draft for user review.",
      scope: "local_draft:create",
      summary: "Draft a local note from minimized context.",
    },
    explanation: "Planner can draft locally without executing anything.",
    steps: [
      {
        id: "step-local-draft",
        sequence: 0,
        purpose: "Prepare a local draft for user review.",
        scope: "local_draft:create",
        risk: "low",
        sensitivity: "personal",
        dataBoundary: "local_ephemeral",
        retention: "session",
        impacts: [],
        policyEvaluationRequired: true,
      },
    ],
  });

  const metadata = createTaskNodePolicyMetadata(draft.policyRequirements[0]);

  assert.equal(metadata.stepId, "step-local-draft");
  assert.equal(metadata.scope, "local_draft:create");
  assert.equal(metadata.requiredOutcome, "allowed");
  assert.equal(metadata.policyEvaluationRequired, true);
});

test("all graph and node results are dry-run records with no performed effects", async () => {
  const graph = plan([
    node("allowed"),
    node("review", {
      capabilityId: "network-send",
      action: action("action-review", {
        kind: "send_over_network",
        type: "network.send",
        scope: "network:send",
        risk: "high",
        riskFactors: ["external_communication", "privacy_sensitive"],
        purpose: "Send user-approved data to an external destination.",
      }),
      policy: policyRequirement({
        id: "step-review:policy",
        stepId: "step-review",
        scope: "network:send",
        purpose: "Send user-approved data to an external destination.",
        risk: "high",
        sensitivity: "sensitive",
        dataBoundary: "external",
        retention: "session",
        impacts: ["external_communication", "privacy_sensitive"],
        requiredOutcome: "requires_confirmation",
      }),
      sensitivity: "sensitive",
      dataBoundary: "external",
      impacts: ["external_communication", "privacy_sensitive"],
      permissionGrants: [
        {
          ...grant,
          id: "grant-network-2",
          scope: "network:send",
          purpose: "Send user-approved data to an external destination.",
          maxSensitivity: "sensitive",
          dataBoundary: "external",
        },
      ],
    }),
    node("blocked", { capabilityId: "unknown-capability" }),
  ]);

  const result = await runtime({
    capabilities: [
      createTaskCapabilityContract(localDraftManifest),
      createTaskCapabilityContract(networkManifest),
    ],
  }).dryRun(graph);

  assert.equal(result.executed, false);
  assert.equal(result.performedEffects, 0);
  assert.equal(
    result.nodeResults.every(
      (nodeResult) =>
        nodeResult.executed === false && nodeResult.performedEffects === 0,
    ),
    true,
  );
  assert.deepEqual(
    result.nodeResults.map((nodeResult) => nodeResult.status),
    ["dry_run", "review_required", "blocked"],
  );
});
