import assert from "node:assert/strict";
import test from "node:test";

import { MockEventDetector } from "../../event-detector/src/index.ts";
import { MockPerceptionProvider } from "../../perception/src/index.ts";
import {
  ContextAssembler,
  runSyntheticFixtureFlow,
} from "../src/index.ts";

test("synthetic fixture flow produces an explainable minimized snapshot", async () => {
  const source = {
    id: "fixture-screen",
    kind: "screen",
    description: "Synthetic screen fixture only",
  };
  const grant = {
    permissionGrantId: "grant-workflow",
    scope: ["screen"],
    purpose: "workflow-help",
    maxSensitivity: "sensitive",
    expiresAt: "2026-06-04T01:00:00.000Z",
  };
  const observations = [
    {
      id: "observation-personal",
      kind: "screen",
      summary: "A normalized synthetic workflow summary",
      metadata: {
        observedAt: "2026-06-04T00:05:00.000Z",
        sourceId: source.id,
        permissionGrantId: grant.permissionGrantId,
        purpose: grant.purpose,
        sensitivity: "personal",
        expiresAt: "2026-06-04T00:30:00.000Z",
      },
      payloadRef: "fixture://raw-content-not-for-context",
    },
    {
      id: "observation-sensitive",
      kind: "screen",
      summary: "A sensitive synthetic summary",
      metadata: {
        observedAt: "2026-06-04T00:06:00.000Z",
        sourceId: source.id,
        permissionGrantId: grant.permissionGrantId,
        purpose: grant.purpose,
        sensitivity: "sensitive",
        expiresAt: "2026-06-04T00:30:00.000Z",
      },
    },
    {
      id: "observation-wrong-purpose",
      kind: "screen",
      summary: "This must be rejected by perception",
      metadata: {
        observedAt: "2026-06-04T00:07:00.000Z",
        sourceId: source.id,
        permissionGrantId: grant.permissionGrantId,
        purpose: "unrelated-purpose",
        sensitivity: "personal",
        expiresAt: "2026-06-04T00:30:00.000Z",
      },
    },
  ];
  const candidate = {
    id: "event-stalled",
    type: "workflow-stalled",
    detectedAt: "2026-06-04T00:08:00.000Z",
    purpose: grant.purpose,
    confidence: 0.9,
    importance: "high",
    summary: "Synthetic observations suggest a stalled workflow.",
    relatedObservationIds: observations.map(({ id }) => id),
    permissionGrantIds: [grant.permissionGrantId],
  };
  const result = await runSyntheticFixtureFlow({
    perception: new MockPerceptionProvider(source, observations),
    perceptionContract: {
      purpose: grant.purpose,
      evaluatedAt: "2026-06-04T00:09:00.000Z",
      grants: [grant],
      allowedKinds: ["screen"],
      maxSensitivity: "sensitive",
      maxObservations: 10,
      maxSummaryLength: 200,
      allowPayloadReferences: false,
    },
    eventDetector: new MockEventDetector(
      "fixture-detector",
      [[candidate], []],
      "high",
    ),
    contextEngine: new ContextAssembler(),
    eventCandidateId: candidate.id,
    snapshotId: "snapshot-fixture",
    createdAt: "2026-06-04T00:10:00.000Z",
    purpose: grant.purpose,
    window: {
      startsAt: "2026-06-04T00:00:00.000Z",
      endsAt: "2026-06-04T00:10:00.000Z",
      maxItems: 5,
      maxSensitivity: "personal",
      grants: [grant],
      allowedKinds: ["screen"],
    },
  });

  assert.deepEqual(result.observations.map(({ id }) => id), [
    "observation-personal",
    "observation-sensitive",
  ]);
  assert.equal("payloadRef" in result.observations[0], false);
  assert.deepEqual(result.eventCandidates, [candidate]);
  assert.equal(result.interruptionSuggestions[0].shouldInterrupt, true);
  assert.equal(result.snapshot.id, "snapshot-fixture");
  assert.equal(result.snapshot.eventCandidateId, candidate.id);
  assert.deepEqual(result.snapshot.items.map(({ id }) => id), [
    "observation-personal",
  ]);
  assert.equal("payloadRef" in result.snapshot.items[0], false);
  assert.equal(result.snapshot.omittedItemCount, 1);
  assert.equal(
    result.snapshot.explainability.itemExplanations.find(
      ({ itemId }) => itemId === "observation-sensitive",
    )?.reason,
    "window-sensitivity-exceeded",
  );
});
