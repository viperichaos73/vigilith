import assert from "node:assert/strict";
import test from "node:test";

import {
  MockModelProvider,
  NoopModelProvider,
  createModelInputSummary,
  createModelRedactionMetadata,
  createModelRequest,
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

function request(overrides = {}) {
  return createModelRequest({
    ...baseRequest,
    ...overrides,
  });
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
  assert.equal(response.invocation.mode, "noop");
  assert.equal(response.invocation.externalIo, false);
  assert.equal(response.invocation.retainsInput, false);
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
  assert.equal(first.invocation.mode, "mock");
  assert.equal(first.invocation.externalIo, false);
  assert.equal(first.invocation.retainsInput, false);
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
