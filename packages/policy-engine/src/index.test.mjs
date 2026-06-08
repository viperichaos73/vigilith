import assert from "node:assert/strict";
import test from "node:test";

import {
  DefaultConfirmationReceiptIssuer,
  DefaultPolicyEngine,
  isAllowedPolicyDecision,
} from "./index.ts";

const now = "2026-06-04T08:00:00.000Z";
const activeGrant = {
  state: "granted",
  id: "grant-1",
  scope: "suggestion:create",
  purpose: "assist_user",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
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
    retention: "session",
  },
  persist_local_memory: {
    risk: "medium",
    scope: "memory:write",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
  },
  delete_file: {
    risk: "high",
    scope: "filesystem:delete",
    confirmation: "allowed",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: ["destructive"],
  },
  send_over_network: {
    risk: "medium",
    scope: "network:send",
    confirmation: "allowed",
    maxSensitivity: "sensitive",
    dataBoundary: "external",
    retention: "session",
    impacts: ["external_communication"],
  },
  make_payment: {
    risk: "critical",
    scope: "payment:make",
    confirmation: "requires_confirmation",
    maxSensitivity: "personal",
    dataBoundary: "external",
    retention: "session",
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
    retention: "session",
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
    retention: action.retention,
    impacts: action.impacts,
    confirmedAt: now,
    expiresAt: "2026-06-04T08:05:00.000Z",
    revocable: true,
    approvalDoesNotExecute: true,
    authorizesOnlyPolicyReevaluation: true,
    executionRequiresSeparatePolicyEvaluation: true,
    wouldExecuteAction: false,
    performedEffects: [],
    ...overrides,
  };
}

function approvedIntentFor(confirmationRequest, overrides = {}) {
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
    approvedAt: now,
    approvalDoesNotExecute: true,
    wouldExecuteAction: false,
    ...overrides,
  };
}

test("uses only blocked, requires_confirmation, and allowed outcomes", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const allowed = await engine.evaluate(request());

  assert.equal(allowed.outcome, "allowed");
  assert.equal(isAllowedPolicyDecision(allowed), true);
  assert.deepEqual(allowed.constraints, [
    "scope_purpose_data_boundary_and_retention_limited",
    "evaluate_again_immediately_before_execution",
  ]);
});

test("blocks inactive, missing, and mismatched grants in the failure-path matrix", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const grantFailureCases = [
    {
      name: "missing grant",
      permissionGrants: [],
    },
    {
      name: "revoked grant",
      permissionGrants: [
        grantFor({ revokedAt: "2026-06-04T07:30:00.000Z" }),
      ],
    },
    {
      name: "expired grant",
      permissionGrants: [grantFor({ expiresAt: now })],
    },
    {
      name: "future grant",
      permissionGrants: [
        grantFor({ grantedAt: "2026-06-04T09:00:00.000Z" }),
      ],
    },
    {
      name: "purpose mismatch",
      permissionGrants: [grantFor({ purpose: "different_purpose" })],
    },
    {
      name: "scope mismatch",
      permissionGrants: [grantFor({ scope: "memory:write" })],
    },
    {
      name: "sensitivity too high",
      permissionGrants: [grantFor({ maxSensitivity: "public" })],
    },
    {
      name: "dataBoundary mismatch",
      permissionGrants: [grantFor({ dataBoundary: "external" })],
    },
    {
      name: "retention mismatch",
      permissionGrants: [grantFor({ retention: "do_not_store" })],
    },
  ];

  for (const { name, permissionGrants } of grantFailureCases) {
    const decision = await engine.evaluate(
      request({ permissionGrants }),
    );
    assert.equal(decision.outcome, "blocked", name);
    assert.equal(
      decision.reason,
      "no_active_matching_permission_grant",
      name,
    );
    assert.equal(decision.confirmationRequest, undefined, name);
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
    retention: "session",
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
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
    permissionGrants: [
      grantFor({
        scope: "memory:write",
        dataBoundary: "local_persistent",
        retention: "expires_at",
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
    receiptFor(action, "medium", { retention: "session" }),
    receiptFor(action, "medium", { impacts: [] }),
    receiptFor(action, "medium", { id: "" }),
    receiptFor(action, "medium", { confirmedAt: "2026-06-04T09:00:00.000Z" }),
    receiptFor(action, "medium", { expiresAt: now }),
    receiptFor(action, "medium", { revocable: false }),
    receiptFor(action, "medium", { revokedAt: now }),
    receiptFor(action, "medium", { approvalDoesNotExecute: false }),
    receiptFor(action, "medium", {
      authorizesOnlyPolicyReevaluation: false,
    }),
    receiptFor(action, "medium", {
      executionRequiresSeparatePolicyEvaluation: false,
    }),
    receiptFor(action, "medium", { wouldExecuteAction: true }),
    receiptFor(action, "medium", { performedEffects: ["executed"] }),
  ]) {
    const decision = await engine.evaluate({
      ...action,
      confirmationReceipts: [invalidReceipt],
    });
    assert.equal(decision.outcome, "requires_confirmation");
  }
});

test("issues a non-executing confirmation receipt from an exact approve intent", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "persist_local_memory",
    scope: "memory:write",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
    permissionGrants: [
      grantFor({
        scope: "memory:write",
        dataBoundary: "local_persistent",
        retention: "expires_at",
      }),
    ],
  });
  const confirmationDecision = await engine.evaluate(action);

  assert.equal(confirmationDecision.outcome, "requires_confirmation");
  assert.ok(confirmationDecision.confirmationRequest);

  const issuer = new DefaultConfirmationReceiptIssuer(() => now);
  const issued = issuer.issue({
    confirmationRequest: confirmationDecision.confirmationRequest,
    uiIntent: approvedIntentFor(confirmationDecision.confirmationRequest),
  });

  assert.equal(issued.ok, true);
  assert.equal(issued.status, "issued");
  assert.equal(issued.approvalDoesNotExecute, true);
  assert.equal(issued.authorizesOnlyPolicyReevaluation, true);
  assert.equal(issued.executionRequiresSeparatePolicyEvaluation, true);
  assert.equal(issued.wouldExecuteAction, false);
  assert.equal(issued.actionExecuted, false);
  assert.equal(issued.adapterCalled, false);
  assert.equal(issued.executorCalled, false);
  assert.deepEqual(issued.performedEffects, []);
  assert.deepEqual(issued.receipt, {
    id: "action-1:confirmation:2026-06-04T08:00:00.000Z:receipt:2026-06-04T08:00:00.000Z",
    confirmationRequestId: "action-1:confirmation:2026-06-04T08:00:00.000Z",
    confirmationRequestedAt: now,
    actionId: "action-1",
    actionKind: "persist_local_memory",
    scope: "memory:write",
    purpose: "assist_user",
    risk: "medium",
    sensitivity: "personal",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
    confirmedAt: now,
    expiresAt: "2026-06-04T08:05:00.000Z",
    revocable: true,
    approvalDoesNotExecute: true,
    authorizesOnlyPolicyReevaluation: true,
    executionRequiresSeparatePolicyEvaluation: true,
    wouldExecuteAction: false,
    performedEffects: [],
  });

  const reevaluated = await engine.evaluate({
    ...action,
    confirmationReceipts: [issued.receipt],
  });

  assert.equal(reevaluated.outcome, "allowed");
  assert.equal(reevaluated.reason, "active_grant_and_confirmation_allow_action");
  assert.equal(reevaluated.confirmationReceiptId, issued.receipt.id);
});

test("receipt issuer fails closed for denial revocation pause unknown and malformed intents", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const confirmationDecision = await engine.evaluate(
    request({
      kind: "delete_file",
      scope: "filesystem:delete",
      impacts: ["destructive"],
      permissionGrants: [grantFor({ scope: "filesystem:delete" })],
    }),
  );

  assert.ok(confirmationDecision.confirmationRequest);

  const issuer = new DefaultConfirmationReceiptIssuer(() => now);
  const failureCases = [
    {
      name: "deny",
      intent: {
        type: "deny_confirmation_requested",
        confirmationRequestId: confirmationDecision.confirmationRequest.id,
        wouldExecuteAction: false,
      },
      reason: "confirmation_denied",
    },
    {
      name: "revoke",
      intent: {
        type: "revoke_confirmation_requested",
        confirmationRequestId: confirmationDecision.confirmationRequest.id,
        wouldExecuteAction: false,
      },
      reason: "confirmation_revoked",
    },
    {
      name: "pause",
      intent: {
        type: "pause_requested",
        confirmationRequestId: confirmationDecision.confirmationRequest.id,
        wouldExecuteAction: false,
      },
      reason: "runtime_paused",
    },
    {
      name: "unknown",
      intent: {
        type: "approve_and_execute",
        confirmationRequestId: confirmationDecision.confirmationRequest.id,
        wouldExecuteAction: false,
      },
      reason: "unknown_ui_intent",
    },
    {
      name: "malformed",
      intent: {
        type: "approve_confirmation_requested",
        confirmationRequestId: confirmationDecision.confirmationRequest.id,
        wouldExecuteAction: false,
      },
      reason: "malformed_ui_intent",
    },
    {
      name: "explicit execution attempt",
      intent: approvedIntentFor(confirmationDecision.confirmationRequest, {
        wouldExecuteAction: true,
      }),
      reason: "approval_would_execute",
    },
  ];

  for (const { name, intent, reason } of failureCases) {
    const issued = issuer.issue({
      confirmationRequest: confirmationDecision.confirmationRequest,
      uiIntent: intent,
    });

    assert.equal(issued.ok, false, name);
    assert.equal(issued.status, "blocked", name);
    assert.equal(issued.reason, reason, name);
    assert.equal(issued.receipt, null, name);
    assert.equal(issued.confirmationReceiptId, null, name);
    assert.equal(issued.approvalDoesNotExecute, true, name);
    assert.equal(issued.wouldExecuteAction, false, name);
    assert.equal(issued.actionExecuted, false, name);
    assert.equal(issued.adapterCalled, false, name);
    assert.equal(issued.executorCalled, false, name);
    assert.deepEqual(issued.performedEffects, [], name);
  }

  const nullInput = issuer.issue(null);
  assert.equal(nullInput.ok, false);
  assert.equal(nullInput.reason, "malformed_confirmation_request");
});

test("receipt issuer requires exact approved intent match and freshness", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "send_over_network",
    scope: "network:send",
    dataBoundary: "external",
    impacts: ["external_communication"],
    permissionGrants: [
      grantFor({ scope: "network:send", dataBoundary: "external" }),
    ],
  });
  const confirmationDecision = await engine.evaluate(action);

  assert.ok(confirmationDecision.confirmationRequest);

  const issuer = new DefaultConfirmationReceiptIssuer(() => now);

  for (const [name, intent] of [
    [
      "actionId",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        actionId: "different-action",
      }),
    ],
    [
      "kind",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        actionKind: "persist_local_memory",
      }),
    ],
    [
      "scope",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        scope: "memory:write",
      }),
    ],
    [
      "purpose",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        purpose: "different_purpose",
      }),
    ],
    [
      "risk",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        risk: "low",
      }),
    ],
    [
      "sensitivity",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        sensitivity: "sensitive",
      }),
    ],
    [
      "dataBoundary",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        dataBoundary: "local_ephemeral",
      }),
    ],
    [
      "retention",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        retention: "expires_at",
      }),
    ],
    [
      "impacts",
      approvedIntentFor(confirmationDecision.confirmationRequest, {
        impacts: ["privacy_sensitive"],
      }),
    ],
  ]) {
    const issued = issuer.issue({
      confirmationRequest: confirmationDecision.confirmationRequest,
      uiIntent: intent,
    });

    assert.equal(issued.ok, false, name);
    assert.equal(issued.reason, "confirmation_ui_intent_mismatch", name);
  }

  const staleApproval = issuer.issue({
    confirmationRequest: confirmationDecision.confirmationRequest,
    uiIntent: approvedIntentFor(confirmationDecision.confirmationRequest, {
      approvedAt: "2026-06-04T07:59:59.999Z",
    }),
  });

  assert.equal(staleApproval.ok, false);
  assert.equal(staleApproval.reason, "approval_intent_stale");

  const expiredIssuer = new DefaultConfirmationReceiptIssuer(
    () => "2026-06-04T08:05:00.000Z",
  );
  const expiredRequest = expiredIssuer.issue({
    confirmationRequest: confirmationDecision.confirmationRequest,
    uiIntent: approvedIntentFor(confirmationDecision.confirmationRequest),
  });

  assert.equal(expiredRequest.ok, false);
  assert.equal(expiredRequest.reason, "confirmation_request_expired");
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
        retention: "session",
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
  assert.equal(
    (await engine.evaluate(request({ retention: "unknown_retention" })))
      .reason,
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

test("blocks future requests and malformed request objects", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);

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

test("blocks policy rule boundary and sensitivity mismatches before confirmation", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const ruleFailureCases = [
    {
      name: "dataBoundary mismatch",
      request: request({
        dataBoundary: "local_persistent",
        permissionGrants: [
          grantFor({ dataBoundary: "local_persistent" }),
        ],
      }),
    },
    {
      name: "sensitivity too high",
      request: request({
        sensitivity: "sensitive",
        permissionGrants: [
          grantFor({ maxSensitivity: "sensitive" }),
        ],
      }),
    },
    {
      name: "retention mismatch",
      request: request({
        retention: "expires_at",
        permissionGrants: [
          grantFor({ retention: "expires_at" }),
        ],
      }),
    },
  ];

  for (const { name, request: candidate } of ruleFailureCases) {
    const decision = await engine.evaluate(candidate);
    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, "policy_rule_boundary_mismatch", name);
    assert.equal(decision.confirmationRequest, undefined, name);
  }
});

test("rejects malformed grants and confirmation receipts without throwing", async () => {
  const engine = new DefaultPolicyEngine(rules, () => now);
  const action = request({
    kind: "persist_local_memory",
    scope: "memory:write",
    dataBoundary: "local_persistent",
    retention: "expires_at",
    impacts: ["privacy_sensitive"],
    permissionGrants: [
      grantFor({
        scope: "memory:write",
        dataBoundary: "local_persistent",
        retention: "expires_at",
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
