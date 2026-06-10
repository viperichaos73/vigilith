# @vigilith/model-provider

Provider-neutral model provider contracts for synthetic and mock-only Vigilith
flows.

This package defines:

- `ModelRequest`
- `ModelResponse`
- `ModelProvider`
- `ModelProviderAdapterManifest`
- `ModelProviderAdapterEvaluation`
- `createModelRequestFromPipeline()`
- `NoopModelProvider`
- `MockModelProvider`
- redaction, sensitivity, data-boundary, retention, permission-reference, and
  policy metadata helpers

It does not call a real model, connect to a provider, read credentials, inspect
ambient context, transmit data, persist input, or execute actions.

## Request Contract

Every model request must include:

- `purpose`
- `scope`
- `sensitivity`
- `dataBoundary`
- `retention`
- non-empty `permissionReferences`
- `policyEvaluationRequired: true`
- `policy.evaluationRequired: true`
- `policy.bypassAllowed: false`
- redaction metadata proving the request is redacted-summary-only

`createModelRequest()` and provider implementations reject requests containing
raw prompt, full context, message history, screen, audio, video, secret, token,
credential, password, or API-key fields. Unknown request fields also fail
closed so raw payloads cannot be smuggled through a new property.

## Pipeline Helper

`createModelRequestFromPipeline()` is a provider-neutral contract helper for:

```text
minimized redacted context summary
 -> permission grant check
 -> policy decision check
 -> ModelRequest
```

It accepts only minimized summary counts and redaction metadata. It does not
invoke a provider, assemble a prompt, call a network endpoint, persist input,
or execute actions.

The helper fails closed unless:

- the policy decision exists and has `outcome: "allowed"`;
- at least one active grant exact-matches the request purpose, scope,
  sensitivity, data boundary, and retention at the policy evaluation time;
- the minimized input remains redacted and within the request sensitivity; and
- the request is local ephemeral, non-retained, non-highly-sensitive, and has
  no privacy, credential-adjacent, provider-state-change, or cross-boundary
  protection signal.

External, highly sensitive, retained, cross-boundary, privacy-sensitive,
credential-adjacent, or provider-state-changing model requests return a
fail-closed `requires_confirmation` result instead of a `ModelRequest`.
Blocked policy decisions, missing grants, malformed metadata, and raw fields
return a blocked result.

## Mock Providers

`NoopModelProvider` and `MockModelProvider` validate the request and return a
`ModelResponse` with:

- `modelInvocationPerformed: false`
- `externalIo: false`
- `networkCalled: false`
- `acceptsRawPrompt: false`
- `acceptsFullContext: false`
- `acceptsCredentialMaterial: false`
- `acceptsBearerMaterial: false`
- `retainsInput: false`
- synthetic redacted output only

`MockModelProvider` returns deterministic text derived from safe summary
counts. It never echoes the raw purpose, context, prompt, credentials, token
material, or user content.

## Future Adapter Boundary

`ModelProviderAdapterManifest` is provider-neutral metadata for future model
adapters. It is not an API client contract and does not describe a connected
provider. A manifest must declare:

- `providerId`
- `mode`: `unavailable`, `mock_only`, `policy_required`, `blocked`, `paused`,
  or `revoked`
- `dataBoundary`
- `retention`
- `requiresPolicy: true`
- `requiresRedaction: true`
- `modelInvocationPerformed: false`
- `externalIo: false`
- `networkCalled: false`
- `acceptsRawPrompt: false`
- `acceptsFullContext: false`
- `acceptsCredentialMaterial: false`
- `acceptsBearerMaterial: false`

`createModelProviderAdapterManifest()` rejects malformed manifests, unknown
fields, provider-specific connection details, and secret-like fields. It does
not read environment variables, open network connections, store credentials,
or initialize a provider SDK.

`evaluateModelProviderAdapterForMockOnlyRequest()` checks whether a manifest
can accept a redacted mock-only request. It accepts only `mode: "mock_only"`
with a policy outcome of `allowed`, matching data boundary, retention within
the manifest limit, and redacted-summary-only input. All blocked and accepted
results still report:

- `canPerformRealInvocation: false`
- `realInvocationAvailable: false`
- `modelInvocationPerformed: false`
- `externalIo: false`
- `networkCalled: false`
- no raw prompt, full context, credential material, or bearer material

## Trust Boundary

The package is a contract layer for future provider adapters, not an
integration with any hosted or local model provider. It intentionally contains
no provider SDKs, endpoint URLs, fetch/http calls, environment-variable reads,
credential storage, prompt assembly, embedding calls, or real invocation path.

Real provider code must live in `adapters/` or `services/`, must route through
the policy engine immediately before any invocation, and must satisfy the real
model provider entry conditions in `docs/security-readiness.md` before use.
