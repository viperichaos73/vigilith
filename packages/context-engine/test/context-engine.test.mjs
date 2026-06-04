import assert from "node:assert/strict";
import test from "node:test";

import {
  ContextAssembler,
  CONTEXT_SENSITIVITY_LEVELS,
} from "../src/index.ts";

const grant = {
  permissionGrantId: "grant-allowed",
  scope: ["screen", "speech"],
  purpose: "workflow-help",
  maxSensitivity: "sensitive",
  expiresAt: "2026-06-04T00:20:00.000Z",
};

const window = {
  startsAt: "2026-06-04T00:00:00.000Z",
  endsAt: "2026-06-04T00:10:00.000Z",
  maxItems: 2,
  maxSensitivity: "personal",
  grants: [grant],
  allowedKinds: ["screen", "speech"],
};

const baseItem = {
  id: "authorized",
  summary: "Authorized injected context",
  metadata: {
    kind: "screen",
    observedAt: "2026-06-04T00:05:00.000Z",
    sourceId: "mock-screen",
    permissionGrantId: "grant-allowed",
    purpose: "workflow-help",
    sensitivity: "personal",
    relevance: 0.5,
    expiresAt: "2026-06-04T00:19:00.000Z",
  },
};

const baseRequest = {
  snapshotId: "snapshot-1",
  createdAt: "2026-06-04T00:11:00.000Z",
  purpose: "workflow-help",
  eventCandidateId: "event-1",
  window,
};

function explanationFor(snapshot, itemId) {
  return snapshot.explainability.itemExplanations.find(
    (explanation) => explanation.itemId === itemId,
  );
}

test("ContextAssembler includes only summary and metadata with explanation", async () => {
  const itemWithExtraFields = {
    ...baseItem,
    payloadRef: "mock://raw-payload",
    rawPayload: "raw content must not survive",
    metadata: {
      ...baseItem.metadata,
      rawPayload: "raw metadata must not survive",
    },
  };
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [itemWithExtraFields],
  });

  assert.deepEqual(snapshot.items, [baseItem]);
  assert.equal("payloadRef" in snapshot.items[0], false);
  assert.equal("rawPayload" in snapshot.items[0], false);
  assert.equal("rawPayload" in snapshot.items[0].metadata, false);
  assert.deepEqual(explanationFor(snapshot, baseItem.id), {
    itemId: baseItem.id,
    decision: "included",
    reason: "included",
    detail: "Item matches purpose, grant, sensitivity, kind, and time bounds.",
  });
});

test("ContextAssembler explains purpose mismatch filtering", async () => {
  const item = {
    ...baseItem,
    id: "wrong-purpose",
    metadata: { ...baseItem.metadata, purpose: "unrelated-purpose" },
  };
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [item],
  });

  assert.deepEqual(snapshot.items, []);
  assert.equal(explanationFor(snapshot, item.id)?.reason, "purpose-mismatch");
});

test("ContextAssembler explains grant mismatch filtering", async () => {
  const item = {
    ...baseItem,
    id: "wrong-grant",
    metadata: { ...baseItem.metadata, permissionGrantId: "grant-denied" },
  };
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [item],
  });

  assert.deepEqual(snapshot.items, []);
  assert.equal(explanationFor(snapshot, item.id)?.reason, "grant-not-found");
});

test("ContextAssembler explains grant purpose and scope filtering", async () => {
  const assembler = new ContextAssembler();
  const purposeSnapshot = await assembler.assemble({
    ...baseRequest,
    window: {
      ...window,
      grants: [{ ...grant, purpose: "different-purpose" }],
    },
    items: [baseItem],
  });
  const scopeSnapshot = await assembler.assemble({
    ...baseRequest,
    window: {
      ...window,
      grants: [{ ...grant, scope: ["speech"] }],
    },
    items: [baseItem],
  });

  assert.equal(
    explanationFor(purposeSnapshot, baseItem.id)?.reason,
    "grant-purpose-mismatch",
  );
  assert.equal(
    explanationFor(scopeSnapshot, baseItem.id)?.reason,
    "grant-scope-mismatch",
  );
});

test("ContextAssembler explains sensitivity filtering", async () => {
  const item = {
    ...baseItem,
    id: "too-sensitive",
    metadata: { ...baseItem.metadata, sensitivity: "sensitive" },
  };
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [item],
  });

  assert.deepEqual(snapshot.items, []);
  assert.equal(
    explanationFor(snapshot, item.id)?.reason,
    "window-sensitivity-exceeded",
  );
});

test("ContextAssembler explains grant sensitivity filtering", async () => {
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    window: {
      ...window,
      maxSensitivity: "sensitive",
      grants: [{ ...grant, maxSensitivity: "personal" }],
    },
    items: [
      {
        ...baseItem,
        id: "grant-too-sensitive",
        metadata: { ...baseItem.metadata, sensitivity: "sensitive" },
      },
    ],
  });

  assert.deepEqual(snapshot.items, []);
  assert.equal(
    explanationFor(snapshot, "grant-too-sensitive")?.reason,
    "grant-sensitivity-exceeded",
  );
});

test("ContextAssembler explains allowed kind and time window filtering", async () => {
  const assembler = new ContextAssembler();
  const kindSnapshot = await assembler.assemble({
    ...baseRequest,
    window: { ...window, allowedKinds: ["speech"] },
    items: [baseItem],
  });
  const timeSnapshot = await assembler.assemble({
    ...baseRequest,
    items: [
      {
        ...baseItem,
        id: "outside-window",
        metadata: {
          ...baseItem.metadata,
          observedAt: "2026-06-04T00:11:00.000Z",
        },
      },
    ],
  });

  assert.equal(
    explanationFor(kindSnapshot, baseItem.id)?.reason,
    "kind-not-allowed",
  );
  assert.equal(
    explanationFor(timeSnapshot, "outside-window")?.reason,
    "outside-time-window",
  );
});

test("ContextAssembler explains expired item filtering", async () => {
  const item = {
    ...baseItem,
    id: "expired",
    metadata: {
      ...baseItem.metadata,
      expiresAt: "2026-06-04T00:10:30.000Z",
    },
  };
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [item],
  });

  assert.deepEqual(snapshot.items, []);
  assert.equal(explanationFor(snapshot, item.id)?.reason, "item-expired");
});

test("ContextAssembler truncates maxItems and explains omitted count", async () => {
  const snapshot = await new ContextAssembler().assemble({
    ...baseRequest,
    items: [
      {
        ...baseItem,
        id: "medium",
        metadata: { ...baseItem.metadata, relevance: 0.5 },
      },
      {
        ...baseItem,
        id: "highest",
        metadata: { ...baseItem.metadata, relevance: 0.9 },
      },
      {
        ...baseItem,
        id: "lower",
        metadata: { ...baseItem.metadata, relevance: 0.2 },
      },
    ],
  });

  assert.deepEqual(snapshot.items.map(({ id }) => id), ["highest", "medium"]);
  assert.equal(snapshot.omittedItemCount, 1);
  assert.deepEqual(snapshot.explainability.includedItemIds, [
    "highest",
    "medium",
  ]);
  assert.deepEqual(snapshot.explainability.omittedItemIds, ["lower"]);
  assert.equal(
    explanationFor(snapshot, "lower")?.reason,
    "max-items-exceeded",
  );
});

test("ContextAssembler explains revoked and expired grants", async () => {
  const assembler = new ContextAssembler();
  const revokedSnapshot = await assembler.assemble({
    ...baseRequest,
    window: {
      ...window,
      grants: [{ ...grant, revokedAt: "2026-06-04T00:10:00.000Z" }],
    },
    items: [baseItem],
  });
  const expiredSnapshot = await assembler.assemble({
    ...baseRequest,
    window: {
      ...window,
      grants: [{ ...grant, expiresAt: baseRequest.createdAt }],
    },
    items: [baseItem],
  });

  assert.equal(
    explanationFor(revokedSnapshot, baseItem.id)?.reason,
    "grant-revoked",
  );
  assert.equal(
    explanationFor(expiredSnapshot, baseItem.id)?.reason,
    "grant-expired",
  );
});

test("ContextAssembler exposes the policy-memory-aligned sensitivity vocabulary", () => {
  assert.deepEqual(CONTEXT_SENSITIVITY_LEVELS, [
    "public",
    "personal",
    "sensitive",
    "highly_sensitive",
  ]);
});
