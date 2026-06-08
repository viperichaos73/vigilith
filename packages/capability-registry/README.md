# @vigilith/capability-registry

Provider-neutral Vigilith-native capability manifest contracts and a
deterministic in-memory registry helper.

## Responsibilities

- Define `VigilithCapabilityManifest` records for capabilities that may later
  be routed through policy and task planning.
- Declare the required permission scope, purpose, risk floor, data
  sensitivity, data boundary, retention, impacts, mandatory policy evaluation,
  and policy bypass prohibition for each capability.
- Normalize unknown input into either a trusted manifest lookup result or an
  explicit fail-closed result.
- Provide `createInMemoryCapabilityRegistry()` for deterministic fixture and
  application composition.

## Trust Boundary

This package stores metadata only. It does not execute capabilities, capture
screen/audio/video/message/device data, call adapters, read credentials,
transmit data, access the filesystem, invoke a model, or persist sensitive
context.

Provider-specific implementation details, endpoints, credentials, tool schemas,
and runtime handles belong in `adapters/`, `services/`, or an application
composition layer. The registry rejects unexpected provider-specific fields so
core code does not silently learn an execution path.

## Manifest Requirements

Every valid `VigilithCapabilityManifest` must explicitly declare:

- `permission.scope` and `permission.purpose`
- `riskFloor`
- `dataBoundary.sensitivity`, `dataBoundary.mode`, and
  `dataBoundary.retention`
- `impacts`
- `policy.policyRequired: true`
- `policy.bypassAllowed: false`
- `policy.requiresConfirmation`

High-risk, critical, financial, external-communication, destructive, and
privacy-sensitive manifests must set `policy.requiresConfirmation: true`.

Manifest classification must stay within the provider-neutral action policy in
`@vigilith/permissions`: `riskFloor` cannot be lower than the action kind's
default risk, `permission.scope` must match the action kind's default scope,
and sensitivity, data boundary, and retention must stay within the default
policy boundary for that action kind.

Unknown, missing, malformed, duplicate, or unregistered manifests fail closed
with `status: "blocked"`, `riskFloor: "critical"`,
`policyRequired: true`, `bypassAllowed: false`, and
`requiresConfirmation: true`.

## Non-Goals

- Authorizing an action.
- Replacing `@vigilith/policy-engine`.
- Performing real adapter I/O, filesystem access, network calls, sensing, or
  execution.
- Storing provider-specific schemas, endpoints, credentials, or runtime
  handles.
