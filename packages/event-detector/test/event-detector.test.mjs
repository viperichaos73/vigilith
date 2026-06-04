import assert from "node:assert/strict";
import test from "node:test";

import { MockEventDetector } from "../src/index.ts";

const candidate = {
  id: "event-1",
  type: "workflow-stalled",
  detectedAt: "2026-06-04T00:01:00.000Z",
  purpose: "workflow-help",
  confidence: 0.8,
  importance: "medium",
  summary: "The injected workflow fixture appears stalled.",
  relatedObservationIds: ["observation-1"],
  permissionGrantIds: ["grant-allowed"],
};

test("MockEventDetector returns queued candidate batches in order", async () => {
  const detector = new MockEventDetector("mock-detector", [[candidate]]);

  assert.deepEqual(await detector.detect({ id: "observation-1" }), {
    detectorId: "mock-detector",
    observationId: "observation-1",
    candidates: [candidate],
    explanations: [
      {
        candidateId: candidate.id,
        decision: "emitted",
        reason: "mock-candidate-emitted",
        detail:
          "Mock candidate was emitted from a caller-supplied fixture batch.",
      },
    ],
  });
  assert.deepEqual(await detector.detect({ id: "observation-2" }), {
    detectorId: "mock-detector",
    observationId: "observation-2",
    candidates: [],
    explanations: [
      {
        decision: "skipped",
        reason: "mock-batch-empty",
        detail: "No mock candidate batch was queued for this observation.",
      },
    ],
  });
});

test("MockEventDetector produces a preliminary interrupt decision", async () => {
  const detector = new MockEventDetector("mock-detector");

  assert.deepEqual(await detector.shouldInterrupt(candidate), {
    candidateId: candidate.id,
    shouldInterrupt: false,
    importance: "medium",
    reason: "Candidate is below the mock high interrupt threshold.",
    explanation:
      "The candidate importance 'medium' ranks below the mock 'high' threshold, so the detector suggests staying quiet.",
  });

  assert.deepEqual(
    await detector.shouldInterrupt({
      ...candidate,
      id: "event-critical",
      importance: "critical",
    }),
    {
      candidateId: "event-critical",
      shouldInterrupt: true,
      importance: "critical",
      reason: "Candidate meets the mock high interrupt threshold.",
      explanation:
        "The candidate importance 'critical' ranks at or above the mock 'high' threshold; this is only an interrupt suggestion and does not authorize action.",
    },
  );
});

test("MockEventDetector can enqueue deterministic candidate batches", async () => {
  const detector = new MockEventDetector("mock-detector");

  detector.enqueue([candidate]);

  assert.deepEqual((await detector.detect({})).candidates, [candidate]);
});
