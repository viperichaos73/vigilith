import assert from "node:assert/strict";
import test from "node:test";

import {
  InMemoryMemoryStore,
  MemoryPolicyError,
  evaluatePersistentMemoryWriteBoundary,
} from "./index.ts";

const now = "2026-06-04T08:00:00.000Z";
const rawContentClassifications = [
  "raw_screen",
  "raw_message",
  "raw_audio",
  "raw_video",
  "credential",
  "token",
  "full_prompt",
];

function entry(overrides = {}) {
  return {
    id: "memory-1",
    scope: "user_preferences",
    purpose: "personalization",
    createdAt: "2026-06-04T07:00:00.000Z",
    expiresAt: "2026-06-05T08:00:00.000Z",
    sensitivity: "personal",
    retention: "expires_at",
    contentClassification: "user_preference",
    redaction: {
      status: "not_required",
      removedCategories: [],
    },
    audit: {
      createdBy: "user",
      recordedAt: "2026-06-04T07:00:00.000Z",
      consentReference: "grant-1",
    },
    content: { theme: "dark" },
    ...overrides,
  };
}

function persistentBoundary(overrides = {}) {
  const boundary = {
    runtimeState: "active",
    evaluatedAt: now,
    encryption: {
      required: true,
      keyState: "available",
      keyId: "memory-key-1",
      algorithm: "contract-only",
      createdAt: "2026-06-04T06:00:00.000Z",
    },
    grant: {
      state: "granted",
      id: "grant-1",
      scope: "user_preferences",
      purpose: "personalization",
      maxSensitivity: "personal",
      dataBoundary: "local_persistent",
      retention: "expires_at",
      grantedAt: "2026-06-04T06:00:00.000Z",
      expiresAt: "2026-06-05T08:00:00.000Z",
    },
    policy: {
      outcome: "allowed",
      evaluatedAt: now,
      reason: "active_grant_and_policy_allow_action",
      actionKind: "persist_local_memory",
      dataBoundary: "local_persistent",
      retention: "expires_at",
      confirmationReceiptId: "receipt-1",
    },
    retentionCleanup: {
      state: "not_required",
      targets: [],
    },
    revocationCleanup: {
      state: "completed",
      targets: ["primary_store", "index", "embedding", "cache", "backup"],
      completedAt: "2026-06-04T07:55:00.000Z",
    },
  };

  const result = {
    ...boundary,
    ...overrides,
    encryption: {
      ...boundary.encryption,
      ...overrides.encryption,
    },
    policy: {
      ...boundary.policy,
      ...overrides.policy,
    },
    retentionCleanup: {
      ...boundary.retentionCleanup,
      ...overrides.retentionCleanup,
    },
    revocationCleanup: {
      ...boundary.revocationCleanup,
      ...overrides.revocationCleanup,
    },
  };

  if (Object.hasOwn(overrides, "grant")) {
    if (overrides.grant === undefined) {
      delete result.grant;
    } else {
      result.grant = {
        ...boundary.grant,
        ...overrides.grant,
      };
    }
  }

  return result;
}

async function recallAll(store, scope = "user_preferences") {
  return store.recall({
    scope,
    purpose: "personalization",
    limit: 10,
  });
}

async function assertPolicyError(promise, code) {
  await assert.rejects(
    promise,
    (error) => error instanceof MemoryPolicyError && error.code === code,
  );
}

test("recalls only matching scope and purpose with a bounded limit", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await store.remember(entry());
  await store.remember(entry({ id: "memory-2", content: { theme: "light" } }));

  assert.equal((await store.recall({
    scope: "user_preferences",
    purpose: "personalization",
    limit: 1,
  })).length, 1);
  assert.deepEqual(await recallAll(store, "session"), []);
  assert.deepEqual(
    await store.recall({
      scope: "user_preferences",
      purpose: "unrelated-purpose",
      limit: 10,
    }),
    [],
  );
});

test("does not retain entries marked do_not_store", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await store.remember(
    entry({
      retention: "do_not_store",
      expiresAt: undefined,
      contentClassification: "raw_screen",
      sensitivity: "highly_sensitive",
    }),
  );

  assert.deepEqual(await recallAll(store), []);
});

test("rejects raw screen, message, audio, video, credential, token, and full prompt", async () => {
  const store = new InMemoryMemoryStore(() => now);

  for (const contentClassification of rawContentClassifications) {
    await assertPolicyError(
      store.remember(
        entry({
          id: contentClassification,
          contentClassification,
          content: { rawValue: `${contentClassification}-payload` },
        }),
      ),
      "raw_sensitive_content_not_allowed",
    );
  }

  assert.deepEqual(await recallAll(store), []);
});

test("rejects unknown or incomplete retention metadata", async () => {
  const store = new InMemoryMemoryStore(() => now);

  await assertPolicyError(store.remember(null), "invalid_entry");
  await assertPolicyError(
    store.remember(entry({ audit: undefined })),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(entry({ retention: "unknown_retention" })),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(entry({ createdAt: "2026-06-04T08:00:00.001Z" })),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        audit: {
          createdBy: "user",
          recordedAt: "2026-06-04T08:00:00.001Z",
          consentReference: "grant-1",
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        audit: {
          createdBy: "user",
          recordedAt: "2026-06-04T07:00:00.000Z",
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        audit: {
          createdBy: "user",
          recordedAt: "2026-06-04T07:00:00.000Z",
          consentReference: " ".repeat(2),
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        audit: {
          createdBy: "user",
          recordedAt: "2026-06-04T07:00:00.000Z",
          consentReference: "grant-1",
          sourceReferences: ["source-1", "x".repeat(257)],
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        audit: {
          createdBy: "system_derived",
          recordedAt: "2026-06-04T07:00:00.000Z",
          consentReference: "grant-1",
        },
      }),
    ),
    "invalid_entry",
  );
});

test("enforces retention policy shape before storing", async () => {
  const store = new InMemoryMemoryStore(() => now);

  await assertPolicyError(
    store.remember(entry({ expiresAt: undefined })),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        retention: "session",
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        expiresAt: "2026-06-04T07:00:00.000Z",
      }),
    ),
    "invalid_entry",
  );

  assert.deepEqual(await recallAll(store), []);
});

test("requires redaction and audit metadata for sensitive derived facts", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await assertPolicyError(
    store.remember(
      entry({
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
      }),
    ),
    "sensitive_data_not_redacted",
  );
  await assertPolicyError(
    store.remember(
      entry({
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
        audit: {
          createdBy: "system_derived",
          recordedAt: "2026-06-04T07:30:00.000Z",
          consentReference: "grant-1",
          sourceReferences: ["bounded-source-id"],
        },
        redaction: {
          status: "redacted",
          removedCategories: ["personal_identifier"],
          redactedAt: "2026-06-04T07:00:00.000Z",
        },
      }),
    ),
    "sensitive_data_not_redacted",
  );
  await assertPolicyError(
    store.remember(
      entry({
        id: "missing-source",
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
        redaction: {
          status: "redacted",
          removedCategories: ["personal_identifier"],
          redactedAt: "2026-06-04T07:00:00.000Z",
        },
        audit: {
          createdBy: "system_derived",
          recordedAt: "2026-06-04T07:00:00.000Z",
          consentReference: "grant-1",
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        id: "missing-category",
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
        redaction: {
          status: "redacted",
          removedCategories: [],
          redactedAt: "2026-06-04T07:00:00.000Z",
        },
        audit: {
          createdBy: "system_derived",
          recordedAt: "2026-06-04T07:00:00.000Z",
          consentReference: "grant-1",
          sourceReferences: ["bounded-source-id"],
        },
      }),
    ),
    "sensitive_data_not_redacted",
  );

  await store.remember(
    entry({
      sensitivity: "sensitive",
      contentClassification: "redacted_fact",
      redaction: {
        status: "redacted",
        removedCategories: ["personal_identifier"],
        redactedAt: "2026-06-04T07:00:00.000Z",
      },
      audit: {
        createdBy: "system_derived",
        recordedAt: "2026-06-04T07:00:00.000Z",
        consentReference: "grant-1",
        sourceReferences: ["bounded-source-id"],
      },
      content: { preference: "quiet_notifications" },
    }),
  );

  assert.equal((await recallAll(store)).length, 1);
});

test("rejects inconsistent redaction metadata for non-sensitive entries", async () => {
  const store = new InMemoryMemoryStore(() => now);

  await assertPolicyError(
    store.remember(
      entry({
        redaction: {
          status: "not_required",
          removedCategories: ["token"],
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        redaction: {
          status: "redacted",
          removedCategories: ["token"],
        },
      }),
    ),
    "invalid_entry",
  );
  await assertPolicyError(
    store.remember(
      entry({
        redaction: {
          status: "redacted",
          removedCategories: ["unknown-category"],
          redactedAt: "2026-06-04T07:00:00.000Z",
        },
      }),
    ),
    "invalid_entry",
  );
});

test("purges expired entries and supports revocation cleanup", async () => {
  let currentTime = now;
  const store = new InMemoryMemoryStore(() => currentTime);
  await store.remember(entry());
  await store.remember(entry({ id: "memory-2", purpose: "other-purpose" }));
  await store.remember(
    entry({
      id: "revoked-grant-memory",
      audit: {
        createdBy: "user",
        recordedAt: "2026-06-04T07:00:00.000Z",
        consentReference: "grant-to-revoke",
      },
    }),
  );

  await store.forgetScope("user_preferences", "other-purpose");
  assert.equal((await recallAll(store)).length, 2);

  await store.forgetConsentReference("grant-to-revoke");
  assert.equal((await recallAll(store)).length, 1);

  currentTime = "2026-06-05T08:00:00.000Z";
  await store.clearExpired();
  assert.deepEqual(await recallAll(store), []);
});

test("does not retain already expired entries", async () => {
  const store = new InMemoryMemoryStore(() => now);

  await store.remember(
    entry({
      id: "already-expired",
      expiresAt: "2026-06-04T07:30:00.000Z",
    }),
  );

  assert.deepEqual(await recallAll(store), []);
});

test("invalid recall queries return no data", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await store.remember(entry());

  assert.deepEqual(await store.recall(null), []);
  assert.deepEqual(
    await store.recall({
      scope: "user_preferences",
      purpose: "personalization",
      limit: 0,
    }),
    [],
  );
  assert.deepEqual(
    await store.recall({
      scope: "project:",
      purpose: "personalization",
      limit: 10,
    }),
    [],
  );
});

test("isolates retained content and metadata from caller mutations", async () => {
  const store = new InMemoryMemoryStore(() => now);
  const content = { preference: { notificationMode: "quiet" } };
  const removedCategories = ["personal_identifier"];
  const sourceReferences = ["bounded-source-id"];
  const savedEntry = entry({
    sensitivity: "sensitive",
    contentClassification: "redacted_fact",
    redaction: {
      status: "redacted",
      removedCategories,
      redactedAt: "2026-06-04T07:00:00.000Z",
    },
    content,
    audit: {
      createdBy: "system_derived",
      recordedAt: "2026-06-04T07:00:00.000Z",
      consentReference: "grant-1",
      sourceReferences,
    },
  });

  await store.remember(savedEntry);

  savedEntry.purpose = "mutated-purpose";
  content.preference.notificationMode = "loud";
  removedCategories[0] = "token";
  sourceReferences[0] = "mutated-source";

  const recalled = await recallAll(store);
  recalled[0].content.preference.notificationMode = "mutated-after-recall";
  recalled[0].redaction.removedCategories[0] = "audio_content";
  recalled[0].audit.sourceReferences[0] = "mutated-after-recall";

  const recalledAgain = await recallAll(store);
  assert.equal(recalledAgain[0].purpose, "personalization");
  assert.deepEqual(recalledAgain[0].content, {
    preference: { notificationMode: "quiet" },
  });
  assert.deepEqual(recalledAgain[0].redaction.removedCategories, [
    "personal_identifier",
  ]);
  assert.deepEqual(recalledAgain[0].audit.sourceReferences, [
    "bounded-source-id",
  ]);
});

test("revocation cleanup removes only entries tied to the consent reference", async () => {
  const store = new InMemoryMemoryStore(() => now);
  const sourceReferences = ["bounded-source-id"];

  await store.remember(
    entry({
      id: "revoked-user-memory",
      audit: {
        createdBy: "user",
        recordedAt: "2026-06-04T07:00:00.000Z",
        consentReference: "grant-to-revoke",
      },
    }),
  );
  await store.remember(
    entry({
      id: "revoked-system-derived-memory",
      sensitivity: "sensitive",
      contentClassification: "redacted_fact",
      redaction: {
        status: "redacted",
        removedCategories: ["message_content"],
        redactedAt: "2026-06-04T07:00:00.000Z",
      },
      audit: {
        createdBy: "system_derived",
        recordedAt: "2026-06-04T07:00:00.000Z",
        consentReference: "grant-to-revoke",
        sourceReferences,
      },
    }),
  );
  await store.remember(
    entry({
      id: "retained-memory",
      audit: {
        createdBy: "user",
        recordedAt: "2026-06-04T07:00:00.000Z",
        consentReference: "grant-to-keep",
      },
    }),
  );

  await store.forgetConsentReference("grant-to-revoke");
  assert.deepEqual((await recallAll(store)).map((memory) => memory.id), [
    "retained-memory",
  ]);

  await store.forgetConsentReference(" ".repeat(2));
  assert.deepEqual((await recallAll(store)).map((memory) => memory.id), [
    "retained-memory",
  ]);
});

test("clears session-retained entries", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await store.remember(
    entry({
      id: "session-only",
      scope: "session",
      retention: "session",
      expiresAt: undefined,
    }),
  );

  await store.clearSession();
  assert.deepEqual(await recallAll(store, "session"), []);
});

test("allows a persistent write only when the encrypted boundary is ready", () => {
  assert.deepEqual(
    evaluatePersistentMemoryWriteBoundary(entry(), persistentBoundary()),
    {
      outcome: "allowed",
      status: "ready",
      reason: "persistent_write_allowed",
      evaluatedAt: now,
      constraints: [
        "encrypt_at_rest_before_persistence",
        "require_active_scope_purpose_grant",
        "evaluate_policy_immediately_before_write",
        "block_writes_until_required_cleanup_completes",
        "store_minimized_non_raw_memory_only",
      ],
    },
  );
});

test("persistent write fails closed without encryption requirement or usable key", () => {
  const cases = [
    [
      persistentBoundary({ encryption: { required: false } }),
      "encryption_required",
      "locked",
    ],
    [
      persistentBoundary({ encryption: { keyState: "missing" } }),
      "no_persistent_key",
      "locked",
    ],
    [
      persistentBoundary({ encryption: { keyState: "locked" } }),
      "persistent_key_locked",
      "locked",
    ],
    [
      persistentBoundary({ encryption: { keyState: "rotation_required" } }),
      "persistent_key_rotation_required",
      "locked",
    ],
  ];

  for (const [boundary, reason, status] of cases) {
    const decision = evaluatePersistentMemoryWriteBoundary(entry(), boundary);
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.status, status);
    assert.equal(decision.reason, reason);
  }
});

test("persistent write fails closed without an active matching grant", () => {
  const cases = [
    [
      persistentBoundary({ grant: undefined }),
      "no_active_persistence_grant",
    ],
    [
      persistentBoundary({ grant: { state: "denied" } }),
      "persistence_denied",
    ],
    [
      persistentBoundary({
        grant: {
          state: "revoked",
          revokedAt: "2026-06-04T07:30:00.000Z",
        },
        revocationCleanup: {
          state: "completed",
          targets: ["primary_store"],
          completedAt: "2026-06-04T07:45:00.000Z",
        },
      }),
      "persistence_grant_revoked",
    ],
    [
      persistentBoundary({
        grant: {
          state: "expired",
          expiresAt: "2026-06-04T07:59:00.000Z",
        },
      }),
      "persistence_grant_expired",
    ],
  ];

  for (const [boundary, reason] of cases) {
    const decision = evaluatePersistentMemoryWriteBoundary(entry(), boundary);
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.status, "denied");
    assert.equal(decision.reason, reason);
  }
});

test("persistent write fails closed while locked, paused, or waiting cleanup", () => {
  const cases = [
    [
      persistentBoundary({ runtimeState: "locked" }),
      "persistent_memory_locked",
      "locked",
    ],
    [
      persistentBoundary({ runtimeState: "paused" }),
      "persistent_memory_paused",
      "paused",
    ],
    [
      persistentBoundary({
        retentionCleanup: {
          state: "required",
          targets: ["primary_store", "index"],
          requiredAt: now,
        },
      }),
      "retention_cleanup_required",
      "locked",
    ],
    [
      persistentBoundary({
        revocationCleanup: {
          state: "required",
          targets: ["primary_store", "embedding", "backup"],
          requiredAt: now,
        },
      }),
      "revocation_cleanup_required",
      "locked",
    ],
  ];

  for (const [boundary, reason, status] of cases) {
    const decision = evaluatePersistentMemoryWriteBoundary(entry(), boundary);
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.status, status);
    assert.equal(decision.reason, reason);
  }
});

test("persistent write fails closed for expired entries and raw sensitive content", () => {
  assert.equal(
    evaluatePersistentMemoryWriteBoundary(
      entry({ expiresAt: "2026-06-04T07:59:00.000Z" }),
      persistentBoundary(),
    ).reason,
    "persistent_entry_expired",
  );

  for (const contentClassification of rawContentClassifications) {
    const decision = evaluatePersistentMemoryWriteBoundary(
      entry({ contentClassification }),
      persistentBoundary(),
    );
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.reason, "raw_sensitive_content_not_allowed");
  }

  assert.equal(
    evaluatePersistentMemoryWriteBoundary(
      entry({ sensitivity: "highly_sensitive" }),
      persistentBoundary({ grant: { maxSensitivity: "highly_sensitive" } }),
    ).reason,
    "raw_sensitive_content_not_allowed",
  );
});

test("persistent write fails closed when policy or grant boundaries mismatch", () => {
  const cases = [
    [
      persistentBoundary({ grant: { scope: "project:other" } }),
      "persistence_scope_mismatch",
    ],
    [
      persistentBoundary({ grant: { purpose: "other-purpose" } }),
      "persistence_purpose_mismatch",
    ],
    [
      persistentBoundary({ grant: { maxSensitivity: "public" } }),
      "persistence_sensitivity_mismatch",
    ],
    [
      persistentBoundary({ grant: { dataBoundary: "local_ephemeral" } }),
      "persistence_data_boundary_mismatch",
    ],
    [
      persistentBoundary({
        grant: { retention: "session" },
        policy: { retention: "session" },
      }),
      "persistence_retention_mismatch",
    ],
    [
      persistentBoundary({ policy: { outcome: "requires_confirmation" } }),
      "policy_not_allowed",
    ],
    [
      persistentBoundary({ policy: { outcome: "blocked" } }),
      "policy_not_allowed",
    ],
  ];

  for (const [boundary, reason] of cases) {
    const decision = evaluatePersistentMemoryWriteBoundary(entry(), boundary);
    assert.equal(decision.outcome, "blocked");
    assert.equal(decision.reason, reason);
  }
});
