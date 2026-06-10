import assert from "node:assert/strict";
import test from "node:test";

import {
  MockModelProvider,
  NoopModelProvider,
  assertModelProviderAdapterCompliance,
  createModelProviderAdapterComplianceReport,
  createModelProviderAdapterManifest,
  createModelInputSummary,
  createModelRequestFromPipeline,
  createModelRedactionMetadata,
  createModelRequest,
  evaluateModelProviderAdapterForMockOnlyRequest,
  modelProviderAdapterModes,
} from "../src/index.ts";

const baseRequest = {
  id: "model-request-1",
  requestedAt: "2026-06-08T00:00:00.000Z",
  purpose: "Prepare a redacted local suggestion for review.",
  scope: "suggestion:create",
  sensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  permissionReferences: [
    {
      permissionGrantId: "grant-1",
      scope: "suggestion:create",
      purpose: "Prepare a redacted local suggestion for review.",
    },
  ],
  policyEvaluationRequired: true,
  policy: {
    evaluationRequired: true,
    bypassAllowed: false,
    outcome: "allowed",
    decisionId: "policy-decision-1",
    evaluatedAt: "2026-06-08T00:00:00.000Z",
    reason: "Synthetic metadata-only request allowed.",
    constraints: ["redacted-summary-only", "no-real-model-invocation"],
  },
  redaction: createModelRedactionMetadata(),
  inputSummary: createModelInputSummary({
    fieldCount: 3,
    itemCount: 2,
    byteCount: 128,
  }),
};

const pipelinePolicyDecision = {
  outcome: "allowed",
  decisionId: "policy-decision-model-pipeline",
  evaluatedAt: "2026-06-08T00:00:00.000Z",
  reason: "Active grant and local ephemeral redacted summary are allowed.",
  constraints: ["scope_purpose_data_boundary_and_retention_limited"],
};

const pipelineGrant = {
  state: "granted",
  id: "grant-model-pipeline",
  scope: "suggestion:create",
  purpose: "Prepare a redacted local suggestion for review.",
  maxSensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  grantedAt: "2026-06-07T23:00:00.000Z",
  expiresAt: "2026-06-08T01:00:00.000Z",
};

const basePipelineInput = {
  id: "model-request-pipeline-1",
  requestedAt: "2026-06-08T00:00:00.000Z",
  purpose: "Prepare a redacted local suggestion for review.",
  scope: "suggestion:create",
  sensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  minimizedInput: {
    kind: "minimized_context_summary",
    fieldCount: 3,
    itemCount: 2,
    byteCount: 96,
    redacted: true,
    containsRawSensitiveInput: false,
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
  },
  permissionGrants: [pipelineGrant],
  policyDecision: pipelinePolicyDecision,
};

function request(overrides = {}) {
  return createModelRequest({
    ...baseRequest,
    ...overrides,
  });
}

function manifest(overrides = {}) {
  return createModelProviderAdapterManifest({
    providerId: "mock-adapter",
    mode: "mock_only",
    dataBoundary: "local_ephemeral",
    retention: "session",
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
    ...overrides,
  });
}

function complianceResult(overrides = {}) {
  return {
    providerId: "mock-adapter",
    adapterMode: "mock",
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    rawPromptIncluded: false,
    fullContextIncluded: false,
    credentialMaterialIncluded: false,
    bearerMaterialIncluded: false,
    ...overrides,
  };
}

function pipelineInput(overrides = {}) {
  return {
    ...basePipelineInput,
    ...overrides,
  };
}

test("creates a provider-neutral model request with mandatory safety metadata", () => {
  const normalized = request();

  assert.equal(normalized.purpose, baseRequest.purpose);
  assert.equal(normalized.scope, "suggestion:create");
  assert.equal(normalized.sensitivity, "personal");
  assert.equal(normalized.dataBoundary, "local_ephemeral");
  assert.equal(normalized.retention, "session");
  assert.equal(normalized.policyEvaluationRequired, true);
  assert.deepEqual(normalized.permissionReferences, [
    {
      permissionGrantId: "grant-1",
      scope: "suggestion:create",
      purpose: "Prepare a redacted local suggestion for review.",
    },
  ]);
  assert.deepEqual(normalized.redaction, {
    redacted: true,
    rawPromptIncluded: false,
    fullContextIncluded: false,
    rawSensitiveInputIncluded: false,
    credentialMaterialIncluded: false,
    bearerMaterialIncluded: false,
  });
  assert.deepEqual(normalized.inputSummary, {
    fieldCount: 3,
    itemCount: 2,
    byteCount: 128,
    redacted: true,
    containsRawSensitiveInput: false,
  });
});

test("pipeline creates a ModelRequest from minimized redacted context metadata only", () => {
  const result = createModelRequestFromPipeline(basePipelineInput);

  assert.equal(result.ok, true);
  assert.equal(result.status, "created");
  assert.equal(result.modelInvocationPerformed, false);
  assert.equal(result.providerInvoked, false);
  assert.equal(result.externalIo, false);
  assert.equal(result.networkCalled, false);
  assert.equal(result.persisted, false);
  assert.equal(result.actionExecuted, false);
  assert.deepEqual(result.performedEffects, []);

  assert.ok(result.request);
  assert.equal(result.request.id, "model-request-pipeline-1");
  assert.equal(result.request.purpose, basePipelineInput.purpose);
  assert.equal(result.request.scope, "suggestion:create");
  assert.equal(result.request.sensitivity, "personal");
  assert.equal(result.request.dataBoundary, "local_ephemeral");
  assert.equal(result.request.retention, "session");
  assert.equal(result.request.policyEvaluationRequired, true);
  assert.equal(result.request.policy.evaluationRequired, true);
  assert.equal(result.request.policy.bypassAllowed, false);
  assert.equal(result.request.policy.outcome, "allowed");
  assert.equal(result.request.policy.decisionId, "policy-decision-model-pipeline");
  assert.deepEqual(result.request.permissionReferences, [
    {
      permissionGrantId: "grant-model-pipeline",
      scope: "suggestion:create",
      purpose: "Prepare a redacted local suggestion for review.",
    },
  ]);
  assert.deepEqual(result.request.inputSummary, {
    fieldCount: 3,
    itemCount: 2,
    byteCount: 96,
    redacted: true,
    containsRawSensitiveInput: false,
  });
  assert.deepEqual(result.request.redaction, createModelRedactionMetadata());
  assert.equal(
    result.request.policy.constraints.includes("no-provider-invocation"),
    true,
  );
});

test("pipeline fails closed when policy is missing not allowed or grants are inactive", () => {
  const cases = [
    {
      name: "missing policy",
      overrides: { policyDecision: undefined },
      status: "blocked",
      reason: "missing_policy_decision",
    },
    {
      name: "missing outcome",
      overrides: {
        policyDecision: {
          ...pipelinePolicyDecision,
          outcome: undefined,
        },
      },
      status: "blocked",
      reason: "missing_policy_decision",
    },
    {
      name: "blocked policy",
      overrides: {
        policyDecision: {
          ...pipelinePolicyDecision,
          outcome: "blocked",
        },
      },
      status: "blocked",
      reason: "policy_outcome_not_allowed",
    },
    {
      name: "confirmation policy",
      overrides: {
        policyDecision: {
          ...pipelinePolicyDecision,
          outcome: "requires_confirmation",
        },
      },
      status: "requires_confirmation",
      reason: "policy_outcome_not_allowed",
    },
    {
      name: "missing grant",
      overrides: { permissionGrants: [] },
      status: "blocked",
      reason: "no_active_matching_permission_grant",
    },
    {
      name: "revoked grant",
      overrides: {
        permissionGrants: [
          {
            ...pipelineGrant,
            revokedAt: "2026-06-07T23:30:00.000Z",
          },
        ],
      },
      status: "blocked",
      reason: "no_active_matching_permission_grant",
    },
  ];

  for (const { name, overrides, status, reason } of cases) {
    const result = createModelRequestFromPipeline(pipelineInput(overrides));

    assert.equal(result.ok, false, name);
    assert.equal(result.status, status, name);
    assert.equal(result.reason, reason, name);
    assert.equal(result.request, null, name);
    assert.equal(result.modelInvocationPerformed, false, name);
    assert.equal(result.providerInvoked, false, name);
    assert.equal(result.networkCalled, false, name);
    assert.equal(result.actionExecuted, false, name);
  }
});

test("pipeline marks protected model request boundaries as requiring confirmation", () => {
  const cases = [
    {
      name: "external",
      overrides: {
        dataBoundary: "external",
        minimizedInput: {
          ...basePipelineInput.minimizedInput,
          dataBoundary: "external",
        },
        permissionGrants: [
          {
            ...pipelineGrant,
            dataBoundary: "external",
          },
        ],
      },
      signal: "external",
    },
    {
      name: "high sensitivity",
      overrides: {
        sensitivity: "highly_sensitive",
        minimizedInput: {
          ...basePipelineInput.minimizedInput,
          sensitivity: "highly_sensitive",
        },
        permissionGrants: [
          {
            ...pipelineGrant,
            maxSensitivity: "highly_sensitive",
          },
        ],
      },
      signal: "high_sensitivity",
    },
    {
      name: "retained",
      overrides: {
        retention: "expires_at",
        dataBoundary: "local_persistent",
        minimizedInput: {
          ...basePipelineInput.minimizedInput,
          retention: "expires_at",
          dataBoundary: "local_persistent",
        },
        permissionGrants: [
          {
            ...pipelineGrant,
            retention: "expires_at",
            dataBoundary: "local_persistent",
          },
        ],
      },
      signal: "retained",
    },
    {
      name: "cross boundary",
      overrides: {
        minimizedInput: {
          ...basePipelineInput.minimizedInput,
          dataBoundary: "local_persistent",
        },
        permissionGrants: [
          {
            ...pipelineGrant,
            dataBoundary: "local_ephemeral",
          },
        ],
      },
      signal: "cross_boundary",
    },
    {
      name: "privacy signal",
      overrides: {
        additionalProtectionSignals: ["privacy_sensitive"],
      },
      signal: "privacy_sensitive",
    },
  ];

  for (const { name, overrides, signal } of cases) {
    const result = createModelRequestFromPipeline(pipelineInput(overrides));

    assert.equal(result.ok, false, name);
    assert.equal(result.status, "requires_confirmation", name);
    assert.equal(
      result.reason,
      "protected_boundary_requires_confirmation_or_blocked",
      name,
    );
    assert.equal(result.protectedSignals.includes(signal), true, name);
    assert.equal(result.request, null, name);
  }
});

test("pipeline rejects raw prompt full context messages screen audio video credentials and tokens", () => {
  for (const [name, rawField] of [
    ["raw prompt", { rawPrompt: "send this to a model" }],
    ["full context", { fullContext: ["private context"] }],
    ["messages", { messages: [{ role: "user", content: "private" }] }],
    ["screen", { screenContent: "visible private content" }],
    ["audio", { audioTranscript: "private transcript" }],
    ["video", { videoFrame: "private frame" }],
    ["credential", { credentials: { apiKey: "key" } }],
    ["token", { accessToken: "token-value" }],
  ]) {
    const result = createModelRequestFromPipeline(
      pipelineInput(rawField),
    );

    assert.equal(result.ok, false, name);
    assert.equal(result.status, "blocked", name);
    assert.equal(result.reason, "forbidden_raw_input_field", name);
    assert.equal(result.request, null, name);
  }
});

test("requires every request to carry purpose scope sensitivity boundary retention permission refs and policy flag", () => {
  for (const [name, overrides] of [
    ["purpose", { purpose: "" }],
    ["scope", { scope: "" }],
    ["sensitivity", { sensitivity: "unknown" }],
    ["data boundary", { dataBoundary: "remote" }],
    ["retention", { retention: "forever" }],
    ["permission refs", { permissionReferences: [] }],
    ["policy flag", { policyEvaluationRequired: false }],
  ]) {
    assert.throws(() => request(overrides), /Model request/, name);
  }
});

test("rejects raw prompt full context messages secrets tokens and credentials", () => {
  for (const [name, rawField] of [
    ["raw prompt", { rawPrompt: "send this to a model" }],
    ["prompt", { prompt: "send this to a model" }],
    ["full context", { fullContext: ["private context"] }],
    ["context", { context: { summary: "too much" } }],
    ["messages", { messages: [{ role: "user", content: "private" }] }],
    ["secret", { secret: "value" }],
    ["token", { accessToken: "token-value" }],
    ["credential", { credentials: { apiKey: "key" } }],
  ]) {
    assert.throws(
      () =>
        createModelRequest({
          ...baseRequest,
          ...rawField,
        }),
      /forbidden raw field/,
      name,
    );
  }
});

test("rejects unredacted summaries and policy bypass metadata", () => {
  assert.throws(
    () =>
      request({
        inputSummary: {
          fieldCount: 1,
          redacted: false,
          containsRawSensitiveInput: false,
        },
      }),
    /redacted must be true/,
  );
  assert.throws(
    () =>
      request({
        inputSummary: {
          fieldCount: 1,
          redacted: true,
          containsRawSensitiveInput: true,
        },
      }),
    /must not contain raw sensitive input/,
  );
  assert.throws(
    () =>
      request({
        redaction: {
          ...createModelRedactionMetadata(),
          rawPromptIncluded: true,
        },
      }),
    /redacted metadata only/,
  );
  assert.throws(
    () =>
      request({
        policy: {
          ...baseRequest.policy,
          bypassAllowed: true,
        },
      }),
    /bypassAllowed must be false/,
  );
});

test("noop provider records that no model invocation occurred", async () => {
  const provider = new NoopModelProvider();
  const response = await provider.generate(request());

  assert.equal(response.providerId, "noop-model-provider");
  assert.equal(response.status, "noop");
  assert.equal(response.modelInvocationPerformed, false);
  assert.equal(response.externalIo, false);
  assert.equal(response.networkCalled, false);
  assert.equal(response.acceptsRawPrompt, false);
  assert.equal(response.acceptsFullContext, false);
  assert.equal(response.acceptsCredentialMaterial, false);
  assert.equal(response.acceptsBearerMaterial, false);
  assert.equal(response.invocation.mode, "noop");
  assert.equal(response.invocation.externalIo, false);
  assert.equal(response.invocation.networkCalled, false);
  assert.equal(response.invocation.retainsInput, false);
  assert.equal(response.invocation.acceptsRawPrompt, false);
  assert.equal(response.invocation.acceptsFullContext, false);
  assert.equal(response.invocation.acceptsCredentialMaterial, false);
  assert.equal(response.invocation.acceptsBearerMaterial, false);
  assert.equal(response.output.synthetic, true);
  assert.equal(response.output.redacted, true);
  assert.equal(response.output.containsRawSensitiveOutput, false);
});

test("mock provider returns deterministic synthetic metadata-only output", async () => {
  const provider = new MockModelProvider();
  const first = await provider.generate(request());
  const second = await provider.generate(request());

  assert.deepEqual(first, second);
  assert.equal(first.status, "synthetic_response");
  assert.equal(first.modelInvocationPerformed, false);
  assert.equal(first.externalIo, false);
  assert.equal(first.networkCalled, false);
  assert.equal(first.acceptsRawPrompt, false);
  assert.equal(first.acceptsFullContext, false);
  assert.equal(first.acceptsCredentialMaterial, false);
  assert.equal(first.acceptsBearerMaterial, false);
  assert.equal(first.invocation.mode, "mock");
  assert.equal(first.invocation.externalIo, false);
  assert.equal(first.invocation.networkCalled, false);
  assert.equal(first.invocation.retainsInput, false);
  assert.equal(first.invocation.acceptsRawPrompt, false);
  assert.equal(first.invocation.acceptsFullContext, false);
  assert.equal(first.invocation.acceptsCredentialMaterial, false);
  assert.equal(first.invocation.acceptsBearerMaterial, false);
  assert.equal(
    first.output.text,
    "Synthetic mock response from redacted metadata only. fields=3 items=2 bytes=128",
  );
  assert.equal(first.output.text.includes(baseRequest.purpose), false);
  assert.equal(first.output.text.includes("private"), false);
});

test("providers validate requests again before returning a synthetic response", async () => {
  const provider = new MockModelProvider();

  await assert.rejects(
    () =>
      provider.generate({
        ...baseRequest,
        rawPrompt: "must never reach a provider",
      }),
    /forbidden raw field/,
  );
});

test("provider adapter manifests declare provider-neutral future boundary metadata", () => {
  const normalized = manifest();

  assert.deepEqual(normalized, {
    providerId: "mock-adapter",
    mode: "mock_only",
    dataBoundary: "local_ephemeral",
    retention: "session",
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
  });
  assert.deepEqual([...modelProviderAdapterModes], [
    "unavailable",
    "mock_only",
    "policy_required",
    "blocked",
    "paused",
    "revoked",
  ]);
});

test("adapter compliance harness accepts only provider-neutral disabled mock noop or synthetic boundaries", () => {
  for (const adapterMode of ["disabled", "mock", "noop", "synthetic"]) {
    const report = assertModelProviderAdapterCompliance({
      manifest: manifest({
        mode: adapterMode === "mock" ? "mock_only" : "unavailable",
      }),
      adapterResults: [complianceResult({ adapterMode })],
      sourceFiles: [
        {
          label: `${adapterMode}-adapter.ts`,
          text: "export const adapterMode = 'synthetic';",
        },
      ],
    });

    assert.equal(report.kind, "model_provider_adapter_compliance_report");
    assert.equal(report.compliant, true, adapterMode);
    assert.equal(report.providerId, "mock-adapter", adapterMode);
    assert.equal(report.adapterResultCount, 1, adapterMode);
    assert.equal(report.sourceFileCount, 1, adapterMode);
    assert.equal(
      report.checks.some(
        (check) =>
          check.requirement === "model_invocation_not_performed" &&
          check.passed,
      ),
      true,
      adapterMode,
    );
  }
});

test("adapter compliance harness fails closed on live provider shapes source I/O and secret material", () => {
  const report = createModelProviderAdapterComplianceReport({
    manifest: manifest({ mode: "policy_required" }),
    adapterResults: [
      complianceResult({
        adapterMode: "live",
        requiresPolicy: false,
        requiresRedaction: false,
        modelInvocationPerformed: true,
        externalIo: true,
        networkCalled: true,
        rawPromptIncluded: true,
        fullContextIncluded: true,
        credentialMaterialIncluded: true,
        bearerMaterialIncluded: true,
      }),
    ],
    sourceFiles: [
      {
        label: "future-live-adapter.ts",
        text: [
          'import OpenAI from "openai";',
          "const apiKey = process.env.OPENAI_API_KEY;",
          "await fetch('https://example.invalid');",
        ].join("\n"),
      },
    ],
  });

  const failedRequirements = report.checks
    .filter((check) => !check.passed)
    .map((check) => check.requirement);

  assert.equal(report.compliant, false);
  assert.equal(
    failedRequirements.includes("mock_disabled_noop_or_synthetic_only"),
    true,
  );
  assert.equal(failedRequirements.includes("policy_required"), true);
  assert.equal(failedRequirements.includes("redaction_required"), true);
  assert.equal(
    failedRequirements.includes("model_invocation_not_performed"),
    true,
  );
  assert.equal(failedRequirements.includes("no_external_io"), true);
  assert.equal(failedRequirements.includes("no_network"), true);
  assert.equal(failedRequirements.includes("no_raw_prompt"), true);
  assert.equal(failedRequirements.includes("no_full_context"), true);
  assert.equal(failedRequirements.includes("no_credential_material"), true);
  assert.equal(failedRequirements.includes("no_bearer_material"), true);
  assert.equal(failedRequirements.includes("no_env"), true);
  assert.equal(failedRequirements.includes("no_key_read"), true);
  assert.equal(failedRequirements.includes("no_provider_sdk"), true);

  assert.throws(
    () =>
      assertModelProviderAdapterCompliance({
        manifest: manifest({ mode: "policy_required" }),
        adapterResults: [complianceResult({ adapterMode: "live" })],
      }),
    /Model provider adapter compliance failed/,
  );
});

test("provider adapter manifests fail closed on real invocation network raw context and credentials", () => {
  for (const [name, overrides] of [
    ["real invocation", { modelInvocationPerformed: true }],
    ["external io", { externalIo: true }],
    ["network", { networkCalled: true }],
    ["raw prompt", { acceptsRawPrompt: true }],
    ["full context", { acceptsFullContext: true }],
    ["credential material", { acceptsCredentialMaterial: true }],
    ["bearer material", { acceptsBearerMaterial: true }],
    ["missing policy", { requiresPolicy: false }],
    ["missing redaction", { requiresRedaction: false }],
    ["unknown mode", { mode: "invoking" }],
    ["unknown field", { endpoint: "https://example.invalid" }],
    ["provider secret", { providerApiKey: "secret" }],
    ["bearer token", { bearerToken: "token" }],
  ]) {
    assert.throws(() => manifest(overrides), /Model provider adapter manifest/, name);
  }
});

test("mock-only adapter evaluator accepts only redacted allowed mock requests", () => {
  const evaluation = evaluateModelProviderAdapterForMockOnlyRequest(
    manifest(),
    request(),
  );

  assert.equal(evaluation.kind, "model_provider_adapter_evaluation");
  assert.equal(evaluation.status, "accepted");
  assert.equal(evaluation.reason, "mock_only_request_accepted");
  assert.equal(evaluation.providerId, "mock-adapter");
  assert.equal(evaluation.mode, "mock_only");
  assert.equal(evaluation.canAcceptMockOnlyRequest, true);
  assert.equal(evaluation.canPerformRealInvocation, false);
  assert.equal(evaluation.realInvocationAvailable, false);
  assert.equal(evaluation.modelInvocationPerformed, false);
  assert.equal(evaluation.externalIo, false);
  assert.equal(evaluation.networkCalled, false);
  assert.equal(evaluation.acceptsRawPrompt, false);
  assert.equal(evaluation.acceptsFullContext, false);
  assert.equal(evaluation.acceptsCredentialMaterial, false);
  assert.equal(evaluation.acceptsBearerMaterial, false);
  assert.equal(evaluation.requiresPolicy, true);
  assert.equal(evaluation.requiresRedaction, true);
  assert.ok(evaluation.constraints.includes("no-real-model-invocation"));
  assert.ok(evaluation.constraints.includes("no-network"));
});

test("mock-only adapter evaluator blocks every non-mock provider state", () => {
  for (const mode of [
    "unavailable",
    "policy_required",
    "blocked",
    "paused",
    "revoked",
  ]) {
    const evaluation = evaluateModelProviderAdapterForMockOnlyRequest(
      manifest({ mode }),
      request(),
    );

    assert.equal(evaluation.status, "blocked", mode);
    assert.equal(evaluation.mode, mode);
    assert.equal(evaluation.canAcceptMockOnlyRequest, false);
    assert.equal(evaluation.canPerformRealInvocation, false);
    assert.equal(evaluation.realInvocationAvailable, false);
    assert.equal(evaluation.modelInvocationPerformed, false);
    assert.equal(evaluation.externalIo, false);
    assert.equal(evaluation.networkCalled, false);
    assert.equal(evaluation.acceptsRawPrompt, false);
    assert.equal(evaluation.acceptsFullContext, false);
    assert.equal(evaluation.acceptsCredentialMaterial, false);
    assert.equal(evaluation.acceptsBearerMaterial, false);
    assert.ok(evaluation.constraints.includes("fail-closed"));
  }
});

test("mock-only adapter evaluator fails closed for malformed request policy boundary and retention", () => {
  for (const [name, manifestInput, requestInput, reason] of [
    [
      "manifest secret",
      {
        providerId: "mock-adapter",
        mode: "mock_only",
        dataBoundary: "local_ephemeral",
        retention: "session",
        requiresPolicy: true,
        requiresRedaction: true,
        modelInvocationPerformed: false,
        externalIo: false,
        networkCalled: false,
        acceptsRawPrompt: false,
        acceptsFullContext: false,
        acceptsCredentialMaterial: false,
        acceptsBearerMaterial: false,
        providerSecret: "secret",
      },
      request(),
      "manifest_malformed",
    ],
    [
      "request raw prompt",
      manifest(),
      { ...baseRequest, rawPrompt: "must fail closed" },
      "request_malformed",
    ],
    [
      "policy blocked",
      manifest(),
      request({
        policy: {
          ...baseRequest.policy,
          outcome: "blocked",
        },
      }),
      "policy_decision_not_allowed",
    ],
    [
      "boundary mismatch",
      manifest({ dataBoundary: "local_persistent" }),
      request(),
      "data_boundary_mismatch",
    ],
    [
      "retention exceeds manifest",
      manifest({ retention: "do_not_store" }),
      request(),
      "retention_exceeds_manifest",
    ],
  ]) {
    const evaluation = evaluateModelProviderAdapterForMockOnlyRequest(
      manifestInput,
      requestInput,
    );

    assert.equal(evaluation.status, "blocked", name);
    assert.equal(evaluation.reason, reason, name);
    assert.equal(evaluation.canAcceptMockOnlyRequest, false, name);
    assert.equal(evaluation.canPerformRealInvocation, false, name);
    assert.equal(evaluation.modelInvocationPerformed, false, name);
    assert.equal(evaluation.externalIo, false, name);
    assert.equal(evaluation.networkCalled, false, name);
    assert.equal(evaluation.acceptsRawPrompt, false, name);
    assert.equal(evaluation.acceptsFullContext, false, name);
    assert.equal(evaluation.acceptsCredentialMaterial, false, name);
    assert.equal(evaluation.acceptsBearerMaterial, false, name);
    assert.ok(evaluation.constraints.includes("fail-closed"), name);
  }
});

test("providers expose adapter manifests without enabling real invocation", () => {
  const noopManifest = new NoopModelProvider().getProviderManifest();
  const mockManifest = new MockModelProvider().getProviderManifest();

  assert.equal(noopManifest.mode, "unavailable");
  assert.equal(mockManifest.mode, "mock_only");

  for (const providerManifest of [noopManifest, mockManifest]) {
    assert.equal(providerManifest.requiresPolicy, true);
    assert.equal(providerManifest.requiresRedaction, true);
    assert.equal(providerManifest.modelInvocationPerformed, false);
    assert.equal(providerManifest.externalIo, false);
    assert.equal(providerManifest.networkCalled, false);
    assert.equal(providerManifest.acceptsRawPrompt, false);
    assert.equal(providerManifest.acceptsFullContext, false);
    assert.equal(providerManifest.acceptsCredentialMaterial, false);
    assert.equal(providerManifest.acceptsBearerMaterial, false);
  }
});
