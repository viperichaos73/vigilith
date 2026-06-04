import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyActionRisk,
  defaultPermissionPolicy,
  isWithinSensitivityCeiling,
  requiresConfirmation,
  requiresMandatoryConfirmation,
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
});

test("default policy declares risk, impact, sensitivity, and boundary for each action", () => {
  for (const [kind, actionPolicy] of Object.entries(defaultPermissionPolicy.actions)) {
    assert.equal(actionPolicy.risk, classifyActionRisk({ kind }));
    assert.ok(actionPolicy.scope.length > 0);
    assert.ok(actionPolicy.maxSensitivity.length > 0);
    assert.ok(actionPolicy.dataBoundary.length > 0);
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
