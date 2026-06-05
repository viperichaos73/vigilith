# @vigilith/memory

Defines scoped, purpose-limited, and retention-aware memory operations.

## Responsibilities

- Store, retrieve, and delete memories through explicit scopes.
- Preserve purpose, sensitivity, retention, expiration, redaction, and audit
  metadata.
- Support user inspection, correction, and deletion.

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
