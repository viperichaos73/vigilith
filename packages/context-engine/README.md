# @vigilith/context-engine

Builds purpose-limited context snapshots for a specific event candidate.

## Responsibilities

- Select only items matching the snapshot purpose and covered by the context
  window's permission grants.
- Apply time, sensitivity, kind, expiration, relevance, and item-count bounds.
- Produce an inspectable snapshot that records its purpose and omitted item
  count.
- Explain why each candidate item was included or omitted.
- Copy only the explicit `summary` and metadata allowlist into snapshots.
- Offer a synthetic fixture-only flow that composes injected perception,
  event-detector, and context-engine stages for integration tests.
- Keep assembly provider-neutral and deterministic.

## Trust Boundary

`ContextAssembler` operates only on items supplied by its caller. It does not
capture, fetch, persist, or remotely transmit context. It excludes unauthorized
or expired items and never expands the permissions represented by its input
window.

Snapshot items contain only a bounded summary and metadata. Raw content and
payload references are outside the `ContextItem` contract. Runtime-only fields
from JavaScript callers are not preserved in the snapshot.

## Grant Model

`ContextGrant` is a local, read-only compatibility view containing
`permissionGrantId`, scope, purpose, sensitivity limit, expiration, and
revocation state. It cannot issue or mutate grants. The future authoritative
grant type and lifecycle will come from `packages/permissions`.

Every context item and grant must have a future `expiresAt` at assembly time.
Items are omitted when their purpose, grant, scope, sensitivity, kind, time
window, expiry, or the `maxItems` limit does not permit inclusion.

## Synthetic Fixture Flow

`runSyntheticFixtureFlow` composes caller-injected stages and is intended only
for synthetic fixtures and integration tests. It does not create observations,
read sensors, persist context, authorize interruptions, or execute actions.
Application composition must still route any proposed action through policy.

## Sensitivity Names

The package uses `public`, `personal`, `sensitive`, and `highly_sensitive`.
These names intentionally match `@vigilith/perception`; the package-local
alias should eventually import the same vocabulary from shared/permissions.

## Integration Notes

Context snapshots contain only bounded summaries and metadata. They do not
carry raw screen content, images, audio, messages, credentials, token balances,
or payload references. If upstream perception explicitly allows a synthetic
fixture `payloadRef`, context still drops it before snapshot output.
