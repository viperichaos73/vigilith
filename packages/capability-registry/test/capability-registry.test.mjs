import assert from "node:assert/strict";
import test from "node:test";

import {
  createInMemoryCapabilityRegistry,
  normalizeCapabilityManifest,
} from "../src/index.ts";

function localDraftManifest(overrides = {}) {
  return {
    capabilityId: "local-draft.create",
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
    ...overrides,
  };
}

function networkManifest(overrides = {}) {
  return {
    capabilityId: "network.send",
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
    ...overrides,
  };
}

test("normalizes a provider-neutral capability manifest", () => {
  const result = normalizeCapabilityManifest(localDraftManifest());

  assert.equal(result.status, "found");
  assert.equal(result.reason, "manifest_found");
  assert.equal(result.capabilityId, "local-draft.create");
  assert.equal(result.manifest.actionKind, "create_local_draft");
  assert.deepEqual(result.permission, {
    scope: "local_draft:create",
    purpose: "Prepare a local draft for user review.",
  });
  assert.equal(result.riskFloor, "low");
  assert.deepEqual(result.dataBoundary, {
    sensitivity: "personal",
    mode: "local_ephemeral",
    retention: "session",
  });
  assert.deepEqual(result.impacts, []);
  assert.deepEqual(result.policy, {
    policyRequired: true,
    bypassAllowed: false,
    requiresConfirmation: false,
  });
  assert.deepEqual(result.constraints, ["policy-engine-required", "no-bypass"]);
});

test("preserves explicit confirmation requirements for high-impact capabilities", () => {
  const result = normalizeCapabilityManifest(networkManifest());

  assert.equal(result.status, "found");
  assert.equal(result.riskFloor, "high");
  assert.deepEqual(result.impacts, [
    "external_communication",
    "privacy_sensitive",
  ]);
  assert.equal(result.policy.requiresConfirmation, true);
  assert.deepEqual(result.constraints, [
    "policy-engine-required",
    "no-bypass",
    "confirmation-required",
  ]);
});

test("fails closed for missing malformed and unregistered manifests", () => {
  const missing = normalizeCapabilityManifest(undefined);
  const malformed = normalizeCapabilityManifest({
    capabilityId: "bad.capability",
    actionKind: "future_action",
    permission: {
      scope: "future:scope",
      purpose: "",
    },
    riskFloor: "unknown",
    dataBoundary: {
      sensitivity: "highly-sensitive",
      mode: "remote",
      retention: "forever",
    },
    impacts: ["unclassified"],
    policy: {
      policyRequired: false,
      bypassAllowed: true,
      requiresConfirmation: "sometimes",
    },
  });
  const registry = createInMemoryCapabilityRegistry([localDraftManifest()]);
  const unregistered = registry.lookup("does.not.exist");

  for (const result of [missing, malformed, unregistered]) {
    assert.equal(result.status, "blocked");
    assert.equal(result.riskFloor, "critical");
    assert.equal(result.policy.policyRequired, true);
    assert.equal(result.policy.bypassAllowed, false);
    assert.equal(result.policy.requiresConfirmation, true);
    assert.equal(result.dataBoundary.sensitivity, "highly_sensitive");
    assert.equal(result.dataBoundary.retention, "do_not_store");
    assert.deepEqual(result.impacts, ["privacy_sensitive"]);
    assert.ok(result.constraints.includes("fail-closed"));
    assert.ok(result.constraints.includes("no-execution"));
    assert.ok(result.diagnostics.length > 0);
  }

  assert.equal(missing.reason, "manifest_missing");
  assert.equal(malformed.reason, "manifest_malformed");
  assert.equal(unregistered.reason, "capability_not_found");
});

test("rejects policy bypass and missing policy-required declarations", () => {
  const result = normalizeCapabilityManifest(
    localDraftManifest({
      policy: {
        policyRequired: false,
        bypassAllowed: true,
        requiresConfirmation: false,
      },
    }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(result.diagnostics.join("\n"), /policyRequired must be true/);
  assert.match(result.diagnostics.join("\n"), /bypassAllowed must be false/);
});

test("rejects high-risk manifests that omit confirmation", () => {
  const result = normalizeCapabilityManifest(
    networkManifest({
      policy: {
        policyRequired: true,
        bypassAllowed: false,
        requiresConfirmation: false,
      },
    }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(
    result.diagnostics.join("\n"),
    /requiresConfirmation must be true/,
  );
});

test("rejects risk floors below the provider-neutral action classification", () => {
  const result = normalizeCapabilityManifest(
    networkManifest({
      riskFloor: "medium",
    }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(result.diagnostics.join("\n"), /riskFloor must not be lower/);
});

test("rejects manifests that change the provider-neutral action scope", () => {
  const result = normalizeCapabilityManifest(
    networkManifest({
      permission: {
        scope: "local_draft:create",
        purpose: "Pretend external communication is a local draft.",
      },
    }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(result.diagnostics.join("\n"), /permission.scope must match/);
});

test("rejects data boundaries outside the provider-neutral action policy", () => {
  const result = normalizeCapabilityManifest(
    localDraftManifest({
      dataBoundary: {
        sensitivity: "highly_sensitive",
        mode: "external",
        retention: "expires_at",
      },
    }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(result.diagnostics.join("\n"), /sensitivity must stay within/);
  assert.match(result.diagnostics.join("\n"), /mode must match/);
  assert.match(result.diagnostics.join("\n"), /retention must stay within/);
});

test("rejects provider-specific fields instead of storing them in core registry", () => {
  const result = normalizeCapabilityManifest({
    ...localDraftManifest(),
    provider: "example-adapter",
    endpoint: "https://example.invalid",
    credentialEnv: "EXAMPLE_TOKEN",
  });

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "manifest_malformed");
  assert.match(result.diagnostics.join("\n"), /manifest.provider/);
  assert.match(result.diagnostics.join("\n"), /manifest.endpoint/);
  assert.match(result.diagnostics.join("\n"), /manifest.credentialEnv/);
});

test("in-memory registry is deterministic and fails closed for duplicate ids", () => {
  const registry = createInMemoryCapabilityRegistry([
    networkManifest(),
    localDraftManifest(),
    localDraftManifest({
      actionKind: "generate_suggestion",
      permission: {
        scope: "suggestion:create",
        purpose: "Suggest a response for user review.",
      },
    }),
  ]);

  assert.deepEqual(
    registry.list().map((manifest) => manifest.capabilityId),
    ["network.send"],
  );

  const duplicate = registry.lookup("local-draft.create");
  assert.equal(duplicate.status, "blocked");
  assert.equal(duplicate.reason, "duplicate_capability_id");
  assert.equal(duplicate.riskFloor, "critical");
});

test("registry returns clones so callers cannot mutate stored manifests", () => {
  const registry = createInMemoryCapabilityRegistry([networkManifest()]);
  const first = registry.lookup("network.send");

  assert.equal(first.status, "found");
  first.manifest.impacts.push("financial");
  first.manifest.permission.scope = "payment:make";

  const second = registry.lookup("network.send");
  assert.equal(second.status, "found");
  assert.deepEqual(second.manifest.impacts, [
    "external_communication",
    "privacy_sensitive",
  ]);
  assert.equal(second.manifest.permission.scope, "network:send");
});

test("invalid manifests are available for audit without authorizing lookup", () => {
  const registry = createInMemoryCapabilityRegistry([
    localDraftManifest({ capabilityId: "" }),
    localDraftManifest({
      capabilityId: "bad.policy",
      policy: {
        policyRequired: true,
        bypassAllowed: true,
        requiresConfirmation: false,
      },
    }),
  ]);
  const invalid = registry.invalidManifests();

  assert.equal(invalid.length, 2);
  assert.deepEqual(
    invalid.map((result) => result.reason),
    ["manifest_malformed", "manifest_malformed"],
  );
  assert.equal(registry.lookup("bad.policy").status, "blocked");
});

test("blank lookup ids fail closed", () => {
  const registry = createInMemoryCapabilityRegistry([localDraftManifest()]);
  const result = registry.lookup("");

  assert.equal(result.status, "blocked");
  assert.equal(result.reason, "invalid_capability_id");
  assert.equal(result.capabilityId, "unknown");
  assert.equal(result.riskFloor, "critical");
});
