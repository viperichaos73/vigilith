import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyActionRisk,
  createPermissionRequest,
  defaultPermissionPolicy,
  denyPermissionRequest,
  evaluatePermissionGrantForRequest,
  expirePermissionGrant,
  grantPermissionRequest,
  isPermissionGrantActiveForRequest,
  isWithinSensitivityCeiling,
  isWithinRetentionBoundary,
  requiresConfirmation,
  requiresMandatoryConfirmation,
  revokePermissionGrant,
} from "./index.ts";

const lowRiskActions = [
  ["read_authorized_mock_context", "mock_context:read"],
  ["generate_suggestion", "suggestion:create"],
  ["create_local_draft", "local_draft:create"],
  ["update_internal_mock_memory", "mock_memory:update"],
  ["run_read_only_analysis", "analysis:read_only"],
];

const dangerousActions = [
  ["persist_local_memory", "memory:write"],
  ["delete_file", "filesystem:delete"],
  ["execute_shell_command", "shell:execute"],
  ["send_over_network", "network:send"],
  ["make_payment", "payment:make"],
  ["read_api_token", "api_token:read"],
  ["use_api_token", "api_token:use"],
  ["access_camera", "camera:access"],
  ["access_microphone", "microphone:access"],
  ["record_screen", "screen:record"],
  ["modify_system_settings", "system_settings:modify"],
  ["auto_submit_browser_form", "browser_form:auto_submit"],
  ["auto_send_chat_message", "chat_message:auto_send"],
  ["install_dependency", "dependency:install"],
  ["modify_permission_configuration", "permissions:modify"],
];

const now = "2026-06-04T08:00:00.000Z";
const permissionRequest = {
  state: "requested",
  id: "request-1",
  scope: "suggestion:create",
  purpose: "assist_user",
  requestedAt: "2026-06-04T07:00:00.000Z",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  expiresAt: "2026-06-04T09:00:00.000Z",
};

const permissionGrant = {
  state: "granted",
  id: "grant-1",
  scope: "suggestion:create",
  purpose: "assist_user",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  grantedAt: "2026-06-04T07:10:00.000Z",
  expiresAt: "2026-06-04T09:00:00.000Z",
};

test("classifies explicitly local and reversible mock actions as low risk", () => {
  for (const [kind] of lowRiskActions) {
    assert.equal(classifyActionRisk({ kind }), "low");
  }
});

test("never allows a dangerous default action to run without confirmation", () => {
  for (const [kind, scope] of dangerousActions) {
    const actionPolicy = defaultPermissionPolicy.actions[kind];

    assert.ok(actionPolicy);
    assert.equal(actionPolicy.risk, classifyActionRisk({ kind }));
    assert.notEqual(actionPolicy.confirmation, "allowed");
    assert.ok(requiresConfirmation({ kind, scope }, defaultPermissionPolicy));
  }
});

test("allows low-risk actions only when their scope matches", () => {
  for (const [kind, scope] of lowRiskActions) {
    assert.equal(
      requiresConfirmation({ kind, scope }, defaultPermissionPolicy),
      false,
    );
  }

  assert.equal(
    requiresConfirmation(
      {
        kind: "run_read_only_analysis",
        scope: "network:send",
      },
      defaultPermissionPolicy,
    ),
    true,
  );
});

test("keeps sensitivity and data-boundary ceilings explicit", () => {
  assert.equal(isWithinSensitivityCeiling("personal", "sensitive"), true);
  assert.equal(isWithinSensitivityCeiling("highly_sensitive", "sensitive"), false);
  assert.equal(isWithinRetentionBoundary("session", "expires_at"), true);
  assert.equal(isWithinRetentionBoundary("expires_at", "session"), false);

  assert.equal(
    requiresConfirmation({
      kind: "generate_suggestion",
      scope: "suggestion:create",
      sensitivity: "sensitive",
      dataBoundary: "local_ephemeral",
    }),
    true,
  );
  assert.equal(
    requiresConfirmation({
      kind: "generate_suggestion",
      scope: "suggestion:create",
      sensitivity: "personal",
      dataBoundary: "external",
    }),
    true,
  );
  assert.equal(
    requiresConfirmation({
      kind: "generate_suggestion",
      scope: "suggestion:create",
      retention: "expires_at",
    }),
    true,
  );
});

test("models request, grant, denial, revocation, and expiry lifecycle records", () => {
  const request = createPermissionRequest({
    id: "request-2",
    scope: "suggestion:create",
    purpose: "assist_user",
    requestedAt: "2026-06-04T07:00:00.000Z",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    expiresAt: "2026-06-04T09:00:00.000Z",
  });
  const grant = grantPermissionRequest(request, {
    id: "grant-2",
    grantedAt: "2026-06-04T07:05:00.000Z",
  });

  assert.deepEqual(grant, {
    state: "granted",
    id: "grant-2",
    scope: "suggestion:create",
    purpose: "assist_user",
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    grantedAt: "2026-06-04T07:05:00.000Z",
    expiresAt: "2026-06-04T09:00:00.000Z",
  });
  assert.equal(
    denyPermissionRequest(permissionRequest, "2026-06-04T07:02:00.000Z").deniedAt,
    "2026-06-04T07:02:00.000Z",
  );
  assert.equal(
    revokePermissionGrant(grant, "2026-06-04T08:30:00.000Z").revokedAt,
    "2026-06-04T08:30:00.000Z",
  );
  assert.equal(
    expirePermissionGrant(grant, "2026-06-04T08:45:00.000Z").expiresAt,
    "2026-06-04T08:45:00.000Z",
  );
});

test("recognizes an active grant matching purpose scope sensitivity and boundary", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    permissionGrant,
    permissionRequest,
    now,
  );

  assert.deepEqual(evaluation, {
    active: true,
    status: "active",
    reason: "grant_active",
  });
  assert.equal(
    isPermissionGrantActiveForRequest(permissionGrant, permissionRequest, now),
    true,
  );
});

test("rejects expired grants", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    { ...permissionGrant, expiresAt: now },
    permissionRequest,
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "expired",
    reason: "grant_expired",
  });
});

test("rejects revoked grants", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    { ...permissionGrant, revokedAt: "2026-06-04T07:30:00.000Z" },
    permissionRequest,
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "revoked",
    reason: "grant_revoked",
  });
});

test("rejects purpose mismatches", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    permissionGrant,
    { ...permissionRequest, purpose: "different_purpose" },
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "active",
    reason: "purpose_mismatch",
  });
});

test("rejects scope mismatches", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    permissionGrant,
    { ...permissionRequest, scope: "network:send" },
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "active",
    reason: "scope_mismatch",
  });
});

test("rejects sensitivity mismatches", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    permissionGrant,
    { ...permissionRequest, maxSensitivity: "sensitive" },
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "active",
    reason: "sensitivity_mismatch",
  });
});

test("rejects boundary mismatches", () => {
  const evaluation = evaluatePermissionGrantForRequest(
    permissionGrant,
    { ...permissionRequest, dataBoundary: "external" },
    now,
  );

  assert.deepEqual(evaluation, {
    active: false,
    status: "active",
    reason: "data_boundary_mismatch",
  });
});

test("default policy declares risk, impact, sensitivity, and boundary for each action", () => {
  for (const [kind, actionPolicy] of Object.entries(defaultPermissionPolicy.actions)) {
    assert.equal(actionPolicy.risk, classifyActionRisk({ kind }));
    assert.ok(actionPolicy.scope.length > 0);
    assert.ok(actionPolicy.maxSensitivity.length > 0);
    assert.ok(actionPolicy.dataBoundary.length > 0);
    assert.ok(actionPolicy.retention.length > 0);
    assert.ok(Array.isArray(actionPolicy.impacts));
    assert.ok(Array.isArray(actionPolicy.dangerousReasons));
  }
});

test("requires confirmation before retaining local memory by default", () => {
  assert.equal(classifyActionRisk({ kind: "persist_local_memory" }), "medium");
  assert.equal(
    requiresConfirmation({
      kind: "persist_local_memory",
      scope: "memory:write",
    }),
    true,
  );
});

test("treats unknown runtime actions as critical and non-automatic", () => {
  const unknownAction = {
    kind: "future_unclassified_action",
    scope: "analysis:read_only",
  };
  const permissiveButIncompletePolicy = {
    actions: {
      run_read_only_analysis: {
        risk: "low",
        scope: "analysis:read_only",
        confirmation: "allowed",
        impacts: [],
        dangerousReasons: [],
      },
    },
  };

  assert.equal(classifyActionRisk(unknownAction), "critical");
  assert.equal(
    requiresConfirmation(unknownAction, permissiveButIncompletePolicy),
    true,
  );
});

test("keeps the riskiest default actions blocked", () => {
  for (const kind of [
    "execute_shell_command",
    "make_payment",
    "read_api_token",
    "use_api_token",
    "modify_system_settings",
    "modify_permission_configuration",
  ]) {
    assert.equal(
      defaultPermissionPolicy.actions[kind]?.confirmation,
      "blocked",
    );
  }
});

test("requires confirmation for high risk and protected impacts", () => {
  assert.equal(
    requiresMandatoryConfirmation({ risk: "high", impacts: [] }),
    true,
  );

  for (const impact of [
    "financial",
    "external_communication",
    "destructive",
    "privacy_sensitive",
  ]) {
    assert.equal(
      requiresMandatoryConfirmation({ risk: "low", impacts: [impact] }),
      true,
    );
  }

  assert.equal(
    requiresMandatoryConfirmation({ risk: "low", impacts: [] }),
    false,
  );
});
