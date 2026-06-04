# @vigilith/shared

Provider-neutral foundational types and small utilities used at Vigilith
package boundaries.

## Responsibilities

- Represent explicit success and failure with `Result`, `Ok`, and `Err`.
- Define JSON-safe values and serializable error metadata.
- Provide branded timestamp and identifier types.
- Define the base agent event contract.

## Trust Boundary

This package describes data shapes only. It does not collect, persist,
transmit, authorize, or execute anything. `Timestamp` values must contain ISO
8601 strings at package boundaries, and `VigilithId` values must be created
only after the owning component validates or generates the underlying string.

`JsonValue` and `SerializableError` indicate serializable structure, but they
do not make content safe to retain or transmit. Callers must minimize and
sanitize sensitive details, especially error messages, stack traces, and event
payloads, before logging, persistence, or remote transmission.

## Public API

- `Result<T, E>`, `Ok(value)`, and `Err(error)`
- `JsonPrimitive`, `JsonArray`, `JsonObject`, and `JsonValue`
- `Brand<K, T>`, `Timestamp`, and `VigilithId`
- `AgentEvent<TType, TPayload>`
- `SerializableError`

All public APIs are exported from `src/index.ts`. Risk, sensitivity, boundary,
impact, and policy-outcome vocabularies belong in `@vigilith/permissions`.
Domain-specific contracts, provider integrations, policy decisions, sensor
capture, and action execution belong in their owning packages.
