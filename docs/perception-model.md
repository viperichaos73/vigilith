# Perception Model

Vigilith perception converts explicitly authorized inputs into small,
inspectable observations. Perception is not a blanket right to monitor a user
or device.

## Boundary

Every observation identifies its source, declared purpose, active permission
grant, observation time, sensitivity, and item expiration. A
`BoundedObservationContract` further limits evaluation time, allowed kinds,
grants, sensitivity, count, summary length, and whether a payload reference may
cross the boundary.

Observations that do not match the declared purpose or an allowed grant are
excluded. Expired and revoked grants are rejected. Observation items must also
have an explicit future `expiresAt`; unbounded fixture observations are not
eligible. Summaries are bounded before downstream use, and payload references
are omitted by default unless `allowPayloadReferences: true` is set in the
bounded contract for a separately reviewed mock-only path.

The allowed observation kind vocabulary is deliberately small:

- `screen`
- `vision`
- `speech`
- `application`
- `message`
- `device`
- `token-balance`

This vocabulary names only possible normalized observation categories. The
current package does not implement real collection for any category.

## Grant Compatibility View

Perception currently consumes a local provider-neutral `ObservationGrant` view
containing `permissionGrantId`, scope, purpose, maximum sensitivity,
expiration, and revocation state. This view can only narrow access. It cannot
create, extend, or revoke authority.

The future authoritative grant model and lifecycle will be supplied by
`packages/permissions`. Composition code must map only active authoritative
grants into the perception contract.

## Authorized Context Only

Perception providers may process only context already covered by an explicit,
active user grant. They must not infer permission from availability, prior
access, or a broad application session. Screen content, camera frames,
microphone audio, messages, device state, credentials, and token balances are
sensitive even when technically accessible.

The current implementation contains only interfaces and deterministic mocks.
Mocks consume fixtures supplied by tests or composition code. They do not read
real sensors, applications, accounts, files, credentials, or balances.

The synthetic end-to-end fixture flow exercises normalized observations,
event candidates, interruption suggestions, and minimized context snapshots
without contacting a real service or system API.

## Sensitivity Vocabulary

Perception uses the sensitivity names `public`, `personal`, `sensitive`, and
`highly_sensitive`. This branch keeps the same names in perception and context
contracts. The package-local type aliases should eventually import the same
vocabulary from shared/permissions without changing the current ordering or
meaning.

## Integration Notes

Perception outputs only a bounded `summary` plus metadata. It does not output
raw screen content, audio, images, messages, credentials, token balances, or
other raw payloads. `payloadRef` is denied by default; when a synthetic test
explicitly sets `allowPayloadReferences: true`, the reference must remain a
synthetic fixture reference rather than a real capture handle.

## Future Real Collection

Any future real collection must pass through the permission layer before
capture begins. It must also provide visible active status, immediate pause and
revocation controls, purpose and destination restrictions, minimal retention,
and tests for denial and revocation. Raw inputs should remain local unless a
user explicitly approves another destination.
