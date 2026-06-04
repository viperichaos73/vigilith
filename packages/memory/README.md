# @vigilith/memory

Defines scoped, purpose-limited, and retention-aware memory operations.

## Responsibilities

- Store, retrieve, and delete memories through explicit scopes.
- Preserve sensitivity and expiration metadata.
- Support user inspection, correction, and deletion.

Concrete databases and embedding providers belong behind implementations.
Memory must not become an unrestricted archive of ambient observations.
