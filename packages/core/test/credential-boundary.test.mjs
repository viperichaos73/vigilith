import assert from "node:assert/strict";
import test from "node:test";

import {
  createCredentialBoundary,
  createSecretReference,
  evaluateSecretAccessRequest,
  secretAccessBoundaryConstraints,
} from "../src/credential-boundary.ts";

const requestedAt = "2026-06-10T08:00:00.000Z";
const evaluatedAt = "2026-06-10T08:00:01.000Z";
const expiresAt = "2026-06-10T09:00:00.000Z";

const secretReference = createSecretReference({
  kind: "secret_reference",
  id: "secret-ref:openai-primary",
  secretKind: "api_key",
  opaque: true,
  rawSecretIncluded: false,
  secretMaterialReturned: false,
});

const permissionGrant = {
  state: "granted",
  id: "grant-api-token-use",
  scope: "api_token:use",
  purpose: "Use an opaque provider credential reference for a future adapter call.",
  maxSensitivity: "highly_sensitive",
  dataBoundary: "external",
  retention: "session",
  grantedAt: "2026-06-10T07:59:00.000Z",
  expiresAt,
};

const policy = {
  evaluationRequired: true,
  bypassAllowed: false,
  outcome: "allowed",
  decisionId: "policy-secret-access-1",
  evaluatedAt,
  reason: "Policy allowed metadata-only secret reference use.",
  constraints: ["credential_use_confirmation_receipt_required"],
};

const audit = {
  auditEventId: "audit-secret-access-1",
  recordedAt: evaluatedAt,
  summary: "Secret access boundary evaluated an opaque reference only.",
  sensitiveDetailsRedacted: true,
  rawSecretIncluded: false,
  secretMaterialReturned: false,
};

function request(overrides = {}) {
  return {
    kind: "secret_access_request",
    id: "secret-access-1",
    requestedAt,
    purpose: permissionGrant.purpose,
    scope: "api_token:use",
    sensitivity: "highly_sensitive",
    dataBoundary: "external",
    retention: "session",
    secretReference,
    credentialBoundary: createCredentialBoundary(),
    permissionGrant,
    policy,
    audit,
    ...overrides,
  };
}

function assertNoSecretMaterial(decision) {
  assert.equal(decision.rawSecretIncluded, false);
  assert.equal(decision.secretMaterialReturned, false);
  assert.equal(decision.ambientContextRead, false);
  assert.equal(decision.environmentRead, false);
  assert.equal(decision.fileRead, false);
  assert.equal(decision.osKeychainRead, false);
  assert.equal(decision.logsRead, false);
  assert.equal(decision.modelPromptRead, false);
  assert.equal(decision.memoryRawContentRead, false);
  assert.equal(decision.secretStoreConnected, false);
  assert.equal(decision.secretStored, false);
  assert.equal(decision.networkAccess, false);
}

test("allows only an opaque secret reference with grant policy and audit metadata", () => {
  const decision = evaluateSecretAccessRequest(request());

  assert.equal(decision.outcome, "allowed");
  assert.equal(decision.reason, "secret_access_allowed");
  assert.equal(decision.requestId, "secret-access-1");
  assert.equal(decision.secretReference.id, "secret-ref:openai-primary");
  assert.equal(decision.permissionGrantId, "grant-api-token-use");
  assert.equal(decision.policyDecisionId, "policy-secret-access-1");
  assert.equal(decision.auditEventId, "audit-secret-access-1");
  assertNoSecretMaterial(decision);
  for (const constraint of secretAccessBoundaryConstraints) {
    assert.ok(decision.constraints.includes(constraint), constraint);
  }
});

test("rejects raw secret value shaped fields anywhere in the request", () => {
  for (const [name, rawField] of [
    ["raw secret", { rawSecret: "sk-test" }],
    ["api key", { apiKey: "sk-test" }],
    ["token", { tokenValue: "token" }],
    ["credential", { nested: { credential: "password" } }],
    ["process env", { source: { processEnv: "API_KEY" } }],
  ]) {
    const decision = evaluateSecretAccessRequest({
      ...request(),
      ...rawField,
    });

    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, "forbidden_raw_secret_material", name);
    assertNoSecretMaterial(decision);
  }
});

test("rejects boundaries that claim ambient env file keychain log model or memory reads", () => {
  for (const [name, boundaryOverride] of [
    ["ambient context", { ambientContextRead: true }],
    ["environment", { environmentRead: true }],
    ["file", { fileRead: true }],
    ["keychain", { osKeychainRead: true }],
    ["logs", { logsRead: true }],
    ["model prompt", { modelPromptRead: true }],
    ["memory raw content", { memoryRawContentRead: true }],
    ["secret store", { secretStoreConnected: true }],
    ["secret persistence", { secretStored: true }],
    ["network", { networkAccess: true }],
  ]) {
    const decision = evaluateSecretAccessRequest(
      request({
        credentialBoundary: {
          ...createCredentialBoundary(),
          ...boundaryOverride,
        },
      }),
    );

    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, "invalid_credential_boundary", name);
    assertNoSecretMaterial(decision);
  }
});

test("fails closed when permission grant is missing revoked expired pending or mismatched", () => {
  for (const [name, grant, reason] of [
    ["missing", undefined, "missing_permission_grant"],
    [
      "revoked",
      { ...permissionGrant, revokedAt: "2026-06-10T08:00:00.000Z" },
      "permission_grant_revoked",
    ],
    [
      "expired",
      { ...permissionGrant, expiresAt: evaluatedAt },
      "permission_grant_expired",
    ],
    [
      "pending",
      { ...permissionGrant, grantedAt: "2026-06-10T08:05:00.000Z" },
      "permission_grant_not_yet_active",
    ],
    [
      "scope mismatch",
      { ...permissionGrant, scope: "api_token:read" },
      "permission_scope_mismatch",
    ],
    [
      "purpose mismatch",
      { ...permissionGrant, purpose: "different purpose" },
      "permission_purpose_mismatch",
    ],
    [
      "sensitivity mismatch",
      { ...permissionGrant, maxSensitivity: "sensitive" },
      "permission_sensitivity_mismatch",
    ],
    [
      "data boundary mismatch",
      { ...permissionGrant, dataBoundary: "local_ephemeral" },
      "permission_data_boundary_mismatch",
    ],
    [
      "retention mismatch",
      { ...permissionGrant, retention: "do_not_store" },
      "permission_retention_mismatch",
    ],
  ]) {
    const decision = evaluateSecretAccessRequest(
      request({ permissionGrant: grant }),
    );

    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, reason, name);
    assertNoSecretMaterial(decision);
  }
});

test("requires a current allowed policy evaluation and redacted audit metadata", () => {
  for (const [name, overrides, reason] of [
    ["missing policy", { policy: undefined }, "missing_policy_evaluation"],
    [
      "requires confirmation",
      { policy: { ...policy, outcome: "requires_confirmation" } },
      "policy_evaluation_not_allowed",
    ],
    [
      "blocked policy",
      { policy: { ...policy, outcome: "blocked" } },
      "policy_evaluation_not_allowed",
    ],
    [
      "policy bypass",
      { policy: { ...policy, bypassAllowed: true } },
      "policy_bypass_attempt",
    ],
    [
      "stale policy",
      { policy: { ...policy, evaluatedAt: "2026-06-10T07:00:00.000Z" } },
      "policy_evaluation_stale",
    ],
    [
      "missing audit",
      { audit: undefined },
      "missing_audit_metadata",
    ],
    [
      "raw audit",
      { audit: { ...audit, rawSecretIncluded: true } },
      "invalid_audit_metadata",
    ],
  ]) {
    const decision = evaluateSecretAccessRequest(request(overrides));

    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, reason, name);
    assertNoSecretMaterial(decision);
  }
});

test("rejects non-opaque or material-returning secret references", () => {
  for (const [name, referenceOverride] of [
    ["non opaque", { opaque: false }],
    ["raw included", { rawSecretIncluded: true }],
    ["material returned", { secretMaterialReturned: true }],
  ]) {
    const decision = evaluateSecretAccessRequest(
      request({
        secretReference: {
          ...secretReference,
          ...referenceOverride,
        },
      }),
    );

    assert.equal(decision.outcome, "blocked", name);
    assert.equal(decision.reason, "invalid_secret_reference", name);
    assertNoSecretMaterial(decision);
  }
});
