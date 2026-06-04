import assert from "node:assert/strict";
import test from "node:test";

import {
  MockPerceptionProvider,
  OBSERVATION_KINDS,
  OBSERVATION_SENSITIVITY_LEVELS,
} from "../src/index.ts";

const source = {
  id: "mock-screen",
  kind: "screen",
  description: "Injected screen fixture",
};

const baseMetadata = {
  observedAt: "2026-06-04T00:00:00.000Z",
  sourceId: source.id,
  permissionGrantId: "grant-allowed",
  purpose: "workflow-help",
  sensitivity: "personal",
  expiresAt: "2026-06-04T00:09:00.000Z",
};

const contract = {
  purpose: "workflow-help",
  evaluatedAt: "2026-06-04T00:02:00.000Z",
  grants: [
    {
      permissionGrantId: "grant-allowed",
      scope: ["screen"],
      purpose: "workflow-help",
      maxSensitivity: "personal",
      expiresAt: "2026-06-04T00:10:00.000Z",
    },
  ],
  allowedKinds: ["screen"],
  maxSensitivity: "personal",
  maxObservations: 2,
  maxSummaryLength: 12,
};

async function collect(iterable) {
  const values = [];

  for await (const value of iterable) {
    values.push(value);
  }

  return values;
}

test("MockPerceptionProvider emits only authorized bounded observations", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "allowed",
      kind: "screen",
      summary: "A deliberately long bounded summary",
      metadata: baseMetadata,
      payloadRef: "mock://raw-image",
    },
    {
      id: "wrong-grant",
      kind: "screen",
      summary: "Must not be emitted",
      metadata: {
        ...baseMetadata,
        permissionGrantId: "grant-denied",
      },
    },
    {
      id: "too-sensitive",
      kind: "screen",
      summary: "Must not be emitted",
      metadata: {
        ...baseMetadata,
        sensitivity: "sensitive",
      },
    },
  ]);

  assert.deepEqual(await collect(provider.observe(contract)), [
    {
      id: "allowed",
      kind: "screen",
      summary: "A deliberate",
      metadata: baseMetadata,
    },
  ]);
});

test("MockPerceptionProvider omits payload references by default", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "allowed",
      kind: "screen",
      summary: "Fixture with payload reference",
      metadata: baseMetadata,
      payloadRef: "mock://raw-image",
    },
  ]);

  const observations = await collect(provider.observe(contract));

  assert.equal("payloadRef" in observations[0], false);
});

test("MockPerceptionProvider can explicitly pass fixture payload references", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "allowed",
      kind: "screen",
      summary: "Fixture with payload reference",
      metadata: baseMetadata,
      payloadRef: "mock://raw-image",
    },
  ]);

  const observations = await collect(
    provider.observe({ ...contract, allowPayloadReferences: true }),
  );

  assert.equal(observations[0]?.payloadRef, "mock://raw-image");
});

test("MockPerceptionProvider applies observation count bounds", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "first",
      kind: "screen",
      summary: "First",
      metadata: baseMetadata,
    },
    {
      id: "second",
      kind: "screen",
      summary: "Second",
      metadata: baseMetadata,
    },
  ]);

  const observations = await collect(
    provider.observe({ ...contract, maxObservations: 1 }),
  );

  assert.deepEqual(observations.map(({ id }) => id), ["first"]);
});

test("MockPerceptionProvider rejects expired and revoked grants", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "fixture",
      kind: "screen",
      summary: "Authorized fixture",
      metadata: baseMetadata,
    },
  ]);

  assert.deepEqual(
    await collect(
      provider.observe({
        ...contract,
        grants: [{ ...contract.grants[0], revokedAt: contract.evaluatedAt }],
      }),
    ),
    [],
  );
  assert.deepEqual(
    await collect(
      provider.observe({
        ...contract,
        grants: [{ ...contract.grants[0], expiresAt: contract.evaluatedAt }],
      }),
    ),
    [],
  );
});

test("MockPerceptionProvider rejects purpose, scope, kind, source, and expiry mismatches", async () => {
  const provider = new MockPerceptionProvider(source, [
    {
      id: "wrong-purpose",
      kind: "screen",
      summary: "Must not be emitted",
      metadata: { ...baseMetadata, purpose: "different-purpose" },
    },
    {
      id: "expired-item",
      kind: "screen",
      summary: "Must not be emitted",
      metadata: { ...baseMetadata, expiresAt: contract.evaluatedAt },
    },
    {
      id: "wrong-source",
      kind: "screen",
      summary: "Must not be emitted",
      metadata: { ...baseMetadata, sourceId: "other-source" },
    },
    {
      id: "wrong-kind",
      kind: "speech",
      summary: "Must not be emitted",
      metadata: { ...baseMetadata },
    },
  ]);

  assert.deepEqual(await collect(provider.observe(contract)), []);
  assert.deepEqual(
    await collect(
      provider.observe({
        ...contract,
        grants: [{ ...contract.grants[0], scope: ["speech"] }],
      }),
    ),
    [],
  );
  assert.deepEqual(
    await collect(provider.observe({ ...contract, allowedKinds: ["speech"] })),
    [],
  );
});

test("MockPerceptionProvider exposes the allowed observation kind vocabulary", () => {
  assert.deepEqual(OBSERVATION_KINDS, [
    "screen",
    "vision",
    "speech",
    "application",
    "message",
    "device",
    "token-balance",
  ]);
});

test("MockPerceptionProvider exposes the policy-memory-aligned sensitivity vocabulary", () => {
  assert.deepEqual(OBSERVATION_SENSITIVITY_LEVELS, [
    "public",
    "personal",
    "sensitive",
    "highly_sensitive",
  ]);
});

test("MockPerceptionProvider never reads from a real source", async () => {
  const provider = new MockPerceptionProvider(source);

  assert.deepEqual(await collect(provider.observe(contract)), []);
});
