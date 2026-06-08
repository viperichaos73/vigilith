# @vigilith/memory

Defines scoped, purpose-limited, and retention-aware memory operations.

## Responsibilities

- Store, retrieve, and delete memories through explicit scopes.
- Preserve purpose, sensitivity, retention, expiration, redaction, and audit
  metadata.
- Support user inspection, correction, and deletion.
- Define the contract a future persistent memory implementation must satisfy
  before any durable write is attempted.

Concrete databases and embedding providers belong behind implementations.
Memory must not become an unrestricted archive of ambient observations.

## Trust Boundary

`MemoryStore` accepts already minimized and classified entries. Callers must
provide an explicit scope, purpose, sensitivity, retention policy, redaction
record, and audit record. Recall requires the same scope and purpose and is
always limit-bounded.

`InMemoryMemoryStore` is a local-first mock only. It rejects raw screen,
message, audio, video, credential, token, full-prompt, and highly sensitive
content. Sensitive derived facts require completed redaction metadata.
System-derived memories require bounded source references, and every retained
entry requires a non-empty consent reference so revocation cleanup can remove
the records tied to a grant. The store does not retain `do_not_store` entries,
purges expired entries, and supports explicit deletion, scope/purpose cleanup,
consent-reference revocation cleanup, and session cleanup. It performs no disk
persistence, remote transmission, embedding, sensor capture, or action
execution.

## Retention

- `do_not_store` entries are discarded immediately.
- `session` entries remain only until `clearSession()` or process exit.
- `expires_at` entries require an explicit `expiresAt` and are removed at or
  after that time.

Every retained entry carries a safe content classification, redaction record,
and audit metadata containing bounded references rather than raw source
content. Redaction metadata must be internally consistent: `not_required`
records cannot claim removed categories or a redaction timestamp, and
`redacted` records must include removed categories and a valid `redactedAt`.
The mock deep-copies entries on write and recall so caller mutation cannot
change retained records. It still relies on callers to minimize content and
classify sensitivity correctly; it does not inspect arbitrary content payloads.

A production implementation must remain local-first and add encryption, user
inspection and correction, policy-controlled persistence, and auditable
retention enforcement before use. Other modules may request memory operations,
but they may not bypass policy when retention changes privacy boundaries.

## Persistent Memory Boundary

`evaluatePersistentMemoryWriteBoundary(entry, boundary)` is a contract-only
gate for future durable memory. It does not write files, open a database,
encrypt data, create keys, rotate keys, build indexes, store embeddings, or
wrap `InMemoryMemoryStore`.

A persistent write is allowed only when all of the following are true:

- The runtime state is `active`.
- Encryption at rest is required and the key state is `available`.
- An active grant exists for the entry scope and purpose.
- The grant allows the entry sensitivity, `local_persistent` data boundary,
  and `expires_at` retention.
- The policy snapshot for `persist_local_memory` is freshly aligned with the
  boundary and has outcome `allowed`.
- Retention and revocation cleanup are not pending or failed.
- The entry is unexpired, minimized, and not raw screen, message, audio,
  video, credential, token, full-prompt, or highly sensitive content.

The evaluator fails closed with a blocked decision for missing keys, locked
keys, key rotation required, missing grants, denied grants, paused runtime,
locked runtime, revoked grants, expired grants, expired entries, pending
retention cleanup, pending revocation cleanup, raw sensitive content, and
policy outcomes other than `allowed`.

This boundary intentionally permits only `expires_at` durable writes. Session
memory remains in-memory, and `do_not_store` keeps its existing discard
behavior. A future persistent implementation must call this evaluator or a
stricter policy-engine-backed equivalent immediately before every durable
write, then perform real encryption and storage behind a separately reviewed
local-first implementation.
