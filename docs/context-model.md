# Context Model

Vigilith context is a purpose-limited snapshot assembled for one event
candidate. It is not an unrestricted transcript, activity history, or global
prompt.

## Context Window

A `ContextWindow` defines the allowed time range, permission grants, item
kinds, maximum sensitivity, and maximum item count. The assembler excludes
items for another purpose, items outside the time window, items with expired or
absent grants, disallowed kinds, and items above the sensitivity boundary.
Every grant and every context item must carry an explicit future `expiresAt`.
Unbounded grants or items are not part of this mock-only context contract.

Eligible items are ordered by relevance and recency, then truncated to the
window's item limit. The resulting `ContextSnapshot` records its purpose, event
candidate, window, selected items, number of omitted items, and an explanation
for every included or omitted item.

Each `ContextItem` contains only a bounded summary and metadata. Raw screen
content, images, audio, video, messages, payload references, credentials,
token values, and full prompts are not part of the snapshot contract.

The assembler records omission explanations for purpose mismatches, missing or
mismatched grants, out-of-scope grants, revoked grants, expired grants, grant
or window sensitivity limits, disallowed kinds, time-window misses, expired
items, and eligible items omitted by `maxItems`.

Input objects may contain runtime-only fields when tests are written in plain
JavaScript, but the snapshot copies only the explicit summary and metadata
allowlist. Extra payload fields are not preserved.

## Grant Compatibility View

Context assembly currently consumes a local provider-neutral `ContextGrant`
view containing `permissionGrantId`, scope, purpose, maximum sensitivity,
expiration, and revocation state. This view can only narrow access and cannot
issue or mutate a grant.

The future authoritative grant model and lifecycle will be supplied by
`packages/permissions`. A revoked, expired, absent, out-of-scope, or
purpose-mismatched grant causes the item to be omitted with an explanation.

## Authorization And Retention

Context assembly can only narrow authorization; it cannot create or expand a
permission grant. All input must already come from authorized perception or
another explicitly authorized source. Snapshot creation does not imply
permission to persist, transmit, notify, or act.

The current `ContextAssembler` is pure, in-memory, and caller-fed. It does not
capture, fetch, store, or remotely transmit context. A future integration with
real collection or persistence must first pass through the permission layer
and document purpose, destinations, retention, revocation behavior, and
failure-path tests.

`runSyntheticFixtureFlow` exists only to compose injected fixtures through the
observation, event candidate, interruption suggestion, and snapshot stages. It
does not authorize an interruption or action. Future desktop and action-router
composition must still pass proposals through the policy engine immediately
before execution.

## Sensitivity Vocabulary

Context uses the same sensitivity names as perception: `public`, `personal`,
`sensitive`, and `highly_sensitive`. This branch keeps package-local aliases,
but they should eventually import the same vocabulary from shared/permissions
without changing the current ordering or filtering behavior.

## Integration Notes

Context snapshots output only bounded summaries and metadata. They do not
carry raw screen content, images, audio, video, messages, credentials, token
balances, full prompts, or payload references. If upstream perception
temporarily permits a synthetic fixture `payloadRef`, context still drops it
before snapshot assembly.

## Memory Handoff

Context snapshots do not grant memory retention by themselves. Any memory
handoff must use a minimized `derived_summary`, `user_preference`, or
`redacted_fact` classification, carry bounded audit references, and pass the
memory package's retention and redaction validation. Raw screen, message,
audio, video, credential, token, and full-prompt classifications must not be
saved.
