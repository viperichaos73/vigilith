import assert from "node:assert/strict";
import test from "node:test";

import {
  DefaultPolicyEngine,
  isAllowedPolicyDecision,
} from "./index.ts";

const now = "2026-06-04T08:00:00.000Z";
const activeGrant = {
  id: "grant-1",
  scope: "suggestion:create",
  purpose: "assist_user",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  grantedAt: "2026-06-04T07:00:00.000Z",
  expiresAt: "2026-06-04T09:00:00.000Z",
};

const rules = {
  generate_suggestion: {
    risk: "low",
    scope: "suggestion:create",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
  },
  persist_local_memory: {
    risk: "medium",
    scope: "memory:write",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_persistent",
    impacts: ["privacy_sensitive"],
  },
  delete_file: {
    risk: "high",
    scope: "filesystem:delete",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: ["destructive"],
  },
  send_over_network: {
    risk: "medium",
    scope: "network:send",
    confirmation: "allowed",
    maxSensitivity: "sensitive",
    dataBoundary: "external",
    impacts: ["external_communication"],
  },
  make_payment: {
    risk: "critical",
    scope: "payment:make",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "external",
    impacts: ["financial"],
  },
};

function request(overrides = {}) {
  return {
    id: "action-1",
    kind: "generate_suggestion",
    scope: "suggestion:create",
    purpose: "assist_user",
    requestedAt: now,
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: [],
    permissionGrants: [activeGrant],
    ...overrides,
  };
}

function grantFor(overrides) {
  return { ...activeGrant, ...overrides };
}

function receiptFor(action, risk, overrides = {}) {
  return {
    id: "receipt-1",
    confirmationRequestId: `${action.id}:confirmation:${now}`,
    confirmationRequestedAt: now,
    actionId: action.id,
    actionKind: action.kind,
    scope: action.scope,
    purpose: action.purpose,
    risk,
    sensitivity: action.sensitivity,
    dataBoundary: action.dataBoundary,
    impacts: action.impacts,
    confirmedAt: now,
    expiresAt: "2026-06-04T08:05:00.000Z",
    revocable: true,
    ...overrides,
  };
}

test("uses only blocked, requires_confirmation, and allowed outcomes", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const allowed = await engine.evaluate(request());

  assert.equal(allowed.outcome, "allowed");
  assert.equal(isAllowedPolicyDecision(allowed), true);
  assert.deepEqual(allowed.constraints, [
    "scope_purpose_and_data_boundary_limited",
    "evaluate_again_immediately_before_execution",
  ]);
});

test("rejects expired, revoked, mismatched, and future grants", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const invalidGrants = [
    grantFor({ expiresAt: now }),
    grantFor({ revokedAt: "2026-06-04T07:30:00.000Z" }),
    grantFor({ scope: "memory:write" }),
    grantFor({ purpose: "different_purpose" }),
    grantFor({ grantedAt: "2026-06-04T09:00:00.000Z" }),
    grantFor({ maxSensitivity: "public" }),
    grantFor({ dataBoundary: "external" }),
  ];

  for (const grant of invalidGrants) {
    const decision = await engine.evaluate(
      request({ permissionGrants: [grant] }),
    );
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.reason, "no_active_matching_permission_grant");
  }
});

test("returns an exact revocable confirmation request for protected actions", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "delete_file",
    scope: "filesystem:delete",
    impacts: ["destructive"],
    permissionGrants: [grantFor({ scope: "filesystem:delete" })],
  });
  const decision = await engine.evaluate(action);

  assert.deepEqual(decision.confirmationRequest, {
    id: "action-1:confirmation:2026-06-04T08:00:00.000Z",
    actionId: "action-1",
    actionKind: "delete_file",
    scope: "filesystem:delete",
    purpose: "assist_user",
    risk: "high",
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    impacts: ["destructive"],
    requestedAt: now,
    expiresAt: "2026-06-04T08:05:00.000Z",
    revocable: true,
  });
  assert.equal(decision.outcome, "requires_confirmation");
});

test("accepts only a fresh exact confirmation receipt", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "persist_local_memory",
    scope: "memory:write",
    dataBoundary: "local_persistent",
    impacts: ["privacy_sensitive"],
    permissionGrants: [
      grantFor({
        scope: "memory:write",
        dataBoundary: "local_persistent",
      }),
    ],
  });
  const validReceipt = receiptFor(action, "medium");
  const allowed = await engine.evaluate({
    ...action,
    confirmationReceipts: [validReceipt],
  });

  assert.equal(allowed.outcome, "allowed");
  assert.equal(allowed.confirmationReceiptId, "receipt-1");

  for (const invalidReceipt of [
    receiptFor(action, "medium", { actionId: "different-action" }),
    receiptFor(action, "medium", {
      confirmationRequestedAt: "2026-06-04T09:00:00.000Z",
    }),
    receiptFor(action, "medium", { scope: "different:scope" }),
    receiptFor(action, "medium", { purpose: "different_purpose" }),
    receiptFor(action, "high"),
    receiptFor(action, "medium", { sensitivity: "public" }),
    receiptFor(action, "medium", { dataBoundary: "external" }),
    receiptFor(action, "medium", { impacts: [] }),
    receiptFor(action, "medium", { id: "" }),
    receiptFor(action, "medium", { confirmedAt: "2026-06-04T09:00:00.000Z" }),
    receiptFor(action, "medium", { expiresAt: now }),
    receiptFor(action, "medium", { revocable: false }),
    receiptFor(action, "medium", { revokedAt: now }),
  ]) {
    const decision = await engine.evaluate({
      ...action,
      confirmationReceipts: [invalidReceipt],
    });
    assert.equal(decision.outcome, "requires_confirmation");
  }
});

test("requires confirmation for external communication even below high risk", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const decision = await engine.evaluate(
    request({
      kind: "send_over_network",
      scope: "network:send",
      dataBoundary: "external",
      impacts: ["external_communication"],
      permissionGrants: [
        grantFor({ scope: "network:send", dataBoundary: "external" }),
      ],
    }),
  );

  assert.equal(decision.outcome, "requires_confirmation");
});

test("blocks critical actions even when a confirmation receipt exists", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "make_payment",
    scope: "payment:make",
    impacts: ["financial"],
    permissionGrants: [grantFor({ scope: "payment:make" })],
  });
  const decision = await engine.evaluate({
    ...action,
    confirmationReceipts: [receiptFor(action, "critical")],
  });

  assert.equal(decision.outcome, "blocked");
  assert.equal(decision.reason, "critical_action_blocked_by_default");
});

test("blocks malformed requests, unknown actions, and invalid rules", async () => {
  const engine = new DefaultPolicyEngine(
    {
      ...rules,
      unclassified: {
        risk: "low",
        scope: "suggestion:create",
        confirmation: "unknown_confirmation",
        maxSensitivity: "personal",
        dataBoundary: "local_ephemeral",
      },
    },
    () => now,
  );

  assert.equal(
    (await engine.evaluate(request({ requestedAt: "not-a-timestamp" })))
      .reason,
    "invalid_action_request",
  );
  assert.equal(
    (await engine.evaluate(request({ impacts: undefined }))).reason,
    "invalid_action_request",
  );
  const unknownAction = await engine.evaluate(
    request({ kind: "unknown_action" }),
  );
  assert.equal(unknownAction.outcome, "blocked");
  assert.equal(unknownAction.reason, "unknown_action_or_scope");
  assert.equal(unknownAction.risk, "critical");
  assert.equal(
    (await engine.evaluate(request({ kind: "unclassified" }))).reason,
    "invalid_policy_rule",
  );
});

test("blocks missing grants, future requests, and malformed request objects", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);

  assert.equal(
    (await engine.evaluate(request({ permissionGrants: [] }))).reason,
    "no_active_matching_permission_grant",
  );
  assert.equal(
    (
      await engine.evaluate(
        request({ requestedAt: "2026-06-04T08:00:00.001Z" }),
      )
    ).reason,
    "invalid_action_request",
  );
  assert.equal((await engine.evaluate(null)).reason, "invalid_action_request");
});

test("blocks rule boundary and sensitivity mismatches before confirmation", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);

  assert.equal(
    (
      await engine.evaluate(
        request({
          dataBoundary: "local_persistent",
          permissionGrants: [
            grantFor({ dataBoundary: "local_persistent" }),
          ],
        }),
      )
    ).reason,
    "policy_rule_boundary_mismatch",
  );
  assert.equal(
    (
      await engine.evaluate(
        request({
          sensitivity: "sensitive",
          permissionGrants: [
            grantFor({ maxSensitivity: "sensitive" }),
          ],
        }),
      )
    ).reason,
    "policy_rule_boundary_mismatch",
  );
});

test("rejects malformed grants and confirmation receipts without throwing", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "persist_local_memory",
    scope: "memory:write",
    dataBoundary: "local_persistent",
    impacts: ["privacy_sensitive"],
    permissionGrants: [
      grantFor({
        scope: "memory:write",
        dataBoundary: "local_persistent",
      }),
    ],
  });

  assert.equal(
    (
      await engine.evaluate(
        request({ permissionGrants: [null] }),
      )
    ).reason,
    "no_active_matching_permission_grant",
  );
  assert.equal(
    (
      await engine.evaluate({
        ...action,
        confirmationReceipts: [
          receiptFor(action, "medium", { confirmedAt: "not-a-time" }),
        ],
      })
    ).outcome,
    "requires_confirmation",
  );
});
