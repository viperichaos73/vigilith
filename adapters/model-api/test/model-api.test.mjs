import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  DisabledModelApiAdapter,
  manifest,
} from "../src/index.ts";
import {
  createModelInputSummary,
  createModelRedactionMetadata,
  createModelRequest,
  assertModelProviderAdapterCompliance,
} from "../../../packages/model-provider/src/index.ts";

const sourceUrl = new URL("../src/index.ts", import.meta.url);

const baseRequest = createModelRequest({
  id: "model-api-request-1",
  requestedAt: "2026-06-10T00:00:00.000Z",
  purpose: "Prepare a redacted local suggestion for review.",
  scope: "suggestion:create",
  sensitivity: "personal",
  dataBoundary: "local_ephemeral",
  retention: "session",
  permissionReferences: [
    {
      permissionGrantId: "grant-model-api-1",
      scope: "suggestion:create",
      purpose: "Prepare a redacted local suggestion for review.",
    },
  ],
  policyEvaluationRequired: true,
  policy: {
    evaluationRequired: true,
    bypassAllowed: false,
    outcome: "allowed",
    decisionId: "policy-model-api-1",
    evaluatedAt: "2026-06-10T00:00:00.000Z",
    reason: "Synthetic metadata-only request allowed.",
    constraints: ["redacted-summary-only", "no-real-model-invocation"],
  },
  redaction: createModelRedactionMetadata(),
  inputSummary: createModelInputSummary({
    fieldCount: 2,
    itemCount: 1,
    byteCount: 64,
  }),
});

test("manifest declares an unavailable provider-neutral model API boundary", () => {
  assert.deepEqual(manifest, {
    providerId: "model-api",
    mode: "unavailable",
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
});

test("disabled adapter returns blocked no-I/O results", async () => {
  const adapter = new DisabledModelApiAdapter();
  const prepared = await adapter.prepareRequest(baseRequest);
  const generated = await adapter.generate(baseRequest);
  const source = await readFile(sourceUrl, "utf8");
  const report = assertModelProviderAdapterCompliance({
    manifest: adapter.getProviderManifest(),
    adapterResults: [prepared, generated],
    sourceFiles: [
      {
        label: "adapters/model-api/src/index.ts",
        text: source,
      },
    ],
  });

  assert.equal(adapter.providerId, "model-api");
  assert.equal(adapter.status, "disabled");
  assert.equal(adapter.getProviderManifest(), manifest);
  assert.equal(report.compliant, true);
  assert.equal(report.providerId, "model-api");
  assert.equal(report.mode, "unavailable");

  for (const result of [prepared, generated]) {
    assert.equal(result.status, "blocked");
    assert.equal(result.requestId, baseRequest.id);
    assert.equal(result.providerId, "model-api");
    assert.equal(result.adapterMode, "disabled");
    assert.equal(result.requiresPolicy, true);
    assert.equal(result.requiresRedaction, true);
    assert.equal(result.modelInvocationPerformed, false);
    assert.equal(result.externalIo, false);
    assert.equal(result.networkCalled, false);
    assert.equal(result.rawPromptIncluded, false);
    assert.equal(result.fullContextIncluded, false);
    assert.equal(result.credentialMaterialIncluded, false);
    assert.equal(result.bearerMaterialIncluded, false);
    assert.equal(result.secretMaterialReturned, false);
  }

  assert.equal(prepared.kind, "model_api_prepared_request");
  assert.equal(prepared.reason, "model_api_adapter_disabled");
  assert.equal(generated.kind, "model_api_generation_result");
  assert.equal(generated.reason, "real_model_api_not_configured");
});

test("custom provider ids keep the same disabled manifest constraints", () => {
  const adapter = new DisabledModelApiAdapter("future-provider-shell");
  const providerManifest = adapter.getProviderManifest();
  const report = assertModelProviderAdapterCompliance({
    manifest: providerManifest,
  });

  assert.equal(providerManifest.providerId, "future-provider-shell");
  assert.equal(providerManifest.mode, "unavailable");
  assert.equal(providerManifest.requiresPolicy, true);
  assert.equal(providerManifest.requiresRedaction, true);
  assert.equal(providerManifest.modelInvocationPerformed, false);
  assert.equal(providerManifest.externalIo, false);
  assert.equal(providerManifest.networkCalled, false);
  assert.equal(providerManifest.acceptsRawPrompt, false);
  assert.equal(providerManifest.acceptsFullContext, false);
  assert.equal(providerManifest.acceptsCredentialMaterial, false);
  assert.equal(providerManifest.acceptsBearerMaterial, false);
  assert.equal(report.compliant, true);
  assert.equal(report.providerId, "future-provider-shell");
});

test("disabled adapter validates request metadata and rejects raw fields", async () => {
  const adapter = new DisabledModelApiAdapter();

  await assert.rejects(
    () =>
      adapter.generate({
        ...baseRequest,
        rawPrompt: "must not reach a provider",
      }),
    /forbidden raw field/,
  );
});

test("compliance harness rejects source with transport credentials or SDK capability", () => {
  assert.throws(
    () =>
      assertModelProviderAdapterCompliance({
        manifest,
        sourceFiles: [
          {
            label: "future-provider.ts",
            text: [
              'import OpenAI from "openai";',
              "const key = process.env.OPENAI_API_KEY;",
              "await fetch('https://example.invalid', {",
              "  headers: { authorization: `Bearer ${key}` },",
              "});",
            ].join("\n"),
          },
        ],
      }),
    /Model provider adapter compliance failed/,
  );
});
