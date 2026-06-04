# @vigilith/perception

Normalizes user-authorized observations into bounded, provider-neutral
contracts.

## Responsibilities

- Describe an observation's source, purpose, active permission grant,
  sensitivity, and explicit lifetime.
- Consume a minimal provider-neutral `ObservationGrant` view containing grant
  `permissionGrantId`, scope, purpose, sensitivity limit, expiration, and
  revocation state.
- Apply an explicit `BoundedObservationContract` before observations enter
  downstream reasoning.
- Minimize summaries and omit payload references unless the contract allows
  them.
- Enforce the contract's allowed kinds, maximum sensitivity, maximum count,
  and maximum summary length.
- Provide a deterministic mock provider for tests and local composition.

## Trust Boundary

This package never captures screens, camera frames, microphone audio, messages,
device state, credentials, or token balances. `MockPerceptionProvider` only
returns fixtures supplied by its caller. Real capture belongs in a separately
reviewed service and must pass through the permission layer before producing an
observation.

The package does not persist observations, decide whether an event matters, or
take action.

`payloadRef` is omitted by default. Passing a payload reference requires
`allowPayloadReferences: true` in the bounded contract and must remain a
synthetic fixture reference, not a real capture handle.

## Grant Model

`ObservationGrant` is a local, read-only compatibility view for narrowing
observations. It is not an authority that can issue, revoke, or extend a grant.
The future authoritative grant type and lifecycle will come from
`packages/permissions`; composition code must map only active grants into this
package.

Every emitted observation must match the requested purpose, source kind,
allowed kind list, grant scope, grant sensitivity limit, contract sensitivity
limit, and future observation/grant expiration.

## Sensitivity Names

The package uses `public`, `personal`, `sensitive`, and `highly_sensitive`.
These names intentionally match `@vigilith/context-engine`; the package-local
alias should eventually import the same vocabulary from shared/permissions.

## Integration Notes

Perception emits bounded observations containing only `summary` and metadata.
It does not produce raw screen content, images, audio, messages, credentials,
token balances, or other raw payloads. `payloadRef` is denied by default, and
any explicit exception is limited to synthetic fixture references.
