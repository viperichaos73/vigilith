import assert from "node:assert/strict";
import test from "node:test";

import {
  InMemoryMemoryStore,
  MemoryPolicyError,
} from "./index.ts";

const now = "2026-06-04T08:00:00.000Z";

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

async function recallAll(store, scope = "user_preferences") {
  return store.recall({
    scope,
    purpose: "personalization",
    limit: 10,
  });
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

test("rejects raw screen, message, audio, credential, token, and full prompt", async () => {
  const store = new InMemoryMemoryStore(() => now);

  for (const contentClassification of [
    "raw_screen",
    "raw_message",
    "raw_audio",
    "credential",
    "token",
    "full_prompt",
  ]) {
    await assert.rejects(
      store.remember(entry({ id: contentClassification, contentClassification })),
      (error) =>
        error instanceof MemoryPolicyError &&
        error.code === "raw_sensitive_content_not_allowed",
    );
  }
});

test("rejects unknown or incomplete retention metadata", async () => {
  const store = new InMemoryMemoryStore(() => now);

  await assert.rejects(
    store.remember(null),
    (error) =>
      error instanceof MemoryPolicyError && error.code === "invalid_entry",
  );
  await assert.rejects(
    store.remember(entry({ audit: undefined })),
    (error) =>
      error instanceof MemoryPolicyError && error.code === "invalid_entry",
  );
  await assert.rejects(
    store.remember(entry({ retention: "unknown_retention" })),
    (error) =>
      error instanceof MemoryPolicyError && error.code === "invalid_entry",
  );
  await assert.rejects(
    store.remember(entry({ createdAt: "2026-06-04T08:00:00.001Z" })),
    (error) =>
      error instanceof MemoryPolicyError && error.code === "invalid_entry",
  );
  await assert.rejects(
    store.remember(
      entry({
        audit: {
          createdBy: "user",
          recordedAt: "2026-06-04T08:00:00.001Z",
        },
      }),
    ),
    (error) =>
      error instanceof MemoryPolicyError && error.code === "invalid_entry",
  );
});

test("requires redaction and audit metadata for sensitive derived facts", async () => {
  const store = new InMemoryMemoryStore(() => now);
  await assert.rejects(
    store.remember(
      entry({
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
      }),
    ),
    (error) =>
      error instanceof MemoryPolicyError &&
      error.code === "sensitive_data_not_redacted",
  );
  await assert.rejects(
    store.remember(
      entry({
        sensitivity: "sensitive",
        contentClassification: "redacted_fact",
        audit: {
          createdBy: "system_derived",
          recordedAt: "2026-06-04T07:30:00.000Z",
          consentReference: "grant-1",
        },
        redaction: {
          status: "redacted",
          removedCategories: ["personal_identifier"],
          redactedAt: "2026-06-04T07:00:00.000Z",
        },
      }),
    ),
    (error) =>
      error instanceof MemoryPolicyError &&
      error.code === "sensitive_data_not_redacted",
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
  const content = { theme: "dark" };
  const sourceReferences = ["bounded-source-id"];
  await store.remember(
    entry({
      content,
      audit: {
        createdBy: "user",
        recordedAt: "2026-06-04T07:00:00.000Z",
        sourceReferences,
      },
    }),
  );

  content.theme = "light";
  sourceReferences[0] = "mutated-source";
  const recalled = await recallAll(store);
  recalled[0].content.theme = "mutated-after-recall";

  assert.deepEqual((await recallAll(store))[0].content, { theme: "dark" });
  assert.deepEqual((await recallAll(store))[0].audit.sourceReferences, [
    "bounded-source-id",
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
