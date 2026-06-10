# @vigilith/model-provider

Provider-neutral, API-ready model provider contracts for synthetic and
mock-only Vigilith flows.

This package is ready to describe the shape of a future model API boundary. It
is not a live API integration and does not support any real hosted model,
local model, SDK, or third-party runtime today.

This package defines:

- `ModelRequest`
- `ModelResponse`
- `ModelProvider`
- `ModelProviderAdapterManifest`
- `ModelProviderAdapterEvaluation`
- `ModelProviderAdapterComplianceResult`
- `createModelRequestFromPipeline()`
- `createModelProviderAdapterComplianceReport()`
- `assertModelProviderAdapterCompliance()`
- `NoopModelProvider`
- `MockModelProvider`
- redaction, sensitivity, data-boundary, retention, permission-reference, and
  policy metadata helpers

It does not call a real model, connect to a provider, read credentials, inspect
ambient context, transmit data, persist input/output, or execute actions.

## Model API Disabled Adapter

The current adapter boundary is deliberately disabled. It exists so tests and
future integration planning can exercise the contract without crossing into
live credentials, provider SDKs, network traffic, prompt assembly, retention,
or execution.

Current guarantees:

- No API key is read, requested, stored, resolved, or passed to a client.
- `process.env` is not read.
- Local files, OS keychains, secret stores, logs, memory raw content, model
  prompts, and ambient context are not read for credentials.
- No network request, provider SDK call, HTTP call, embedding call, prompt
  assembly, inference call, streaming call, or model invocation occurs.
- No prompt, full context, model output, provider response payload, credential,
  token, or token balance is persisted.
- No model output can authorize, route, or execute an action.

`NoopModelProvider` and `MockModelProvider` are the only current provider
implementations. `ModelProviderAdapterManifest` and
`ModelProviderAdapterEvaluation` are metadata-only future-adapter contracts,
not connected provider clients.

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

## Adapter Compliance Harness

`createModelProviderAdapterComplianceReport()` and
`assertModelProviderAdapterCompliance()` are the provider-neutral compliance
harness for model adapter manifests, adapter results, and adapter source
surfaces. They are a future real-provider entry gate, not a provider support
claim.

The harness requires every checked adapter boundary to preserve:

- `requiresPolicy: true`
- `requiresRedaction: true`
- no raw prompt
- no full context
- no credential material
- no bearer material
- no network
- no external I/O
- `modelInvocationPerformed: false`
- current-only `adapterMode`: `disabled`, `mock`, `noop`, or `synthetic`

Source checks reject direct network capability, filesystem/process/OS access,
`process.env`, raw key/token variable patterns, and common provider SDK
imports or symbols. This is intentionally conservative so future adapters must
make credential access, transport, retention, and policy changes explicit in
their own reviewed adapter/service boundary before they can be considered.

Adapters should expose operation results that satisfy
`ModelProviderAdapterComplianceResult` and should run the harness in their
package tests. Passing this harness means only that the adapter remains
disabled/mock/noop/synthetic and respects the current no-invocation contract.
It does not mean Vigilith supports, endorses, or can call a named model
provider.

## Trust Boundary

The package is a contract layer for future provider adapters, not an
integration with any hosted or local model provider. It intentionally contains
no provider SDKs, endpoint URLs, fetch/http calls, environment-variable reads,
credential storage, prompt assembly, embedding calls, or real invocation path.

Real provider code must live in `adapters/` or `services/`, must route through
the policy engine immediately before any invocation, and must satisfy the real
model provider entry conditions in `docs/security-readiness.md` before use.

## Real Provider Unlock Conditions

A real provider adapter remains blocked until all of these are implemented,
tested, and documented:

- Explicit permission grant covering model destination, purpose, scope,
  sensitivity ceiling, data boundary, allowed destinations, retention, expiry,
  and revocation.
- Policy evaluation immediately before every invocation attempt; stale
  decisions, paused grants, revoked grants, expired grants, and bypass-shaped
  metadata must fail closed.
- Redaction pipeline that rejects raw prompts, full context, messages, screen
  content, audio, video, credentials, access tokens, token balances, secrets,
  and unredacted sensitive data before a provider boundary.
- Opaque credential reference flow only. The adapter may receive a reference
  approved by the credential boundary, never raw secret material from this
  package, `process.env`, files, logs, memory, prompts, or ambient context.
- Fresh confirmation receipt when policy requires confirmation for external,
  retained, highly sensitive, credential-adjacent, privacy-sensitive,
  cross-boundary, provider-state-changing, or otherwise protected use.
- Minimized audit records for request id, provider id, purpose, scope, grant
  ids, policy outcome, confirmation receipt id when applicable, sensitivity,
  data boundary, retention, redaction status, invocation status, failure
  category, retry state, and retention cleanup without raw payloads.
- Enforced retention for prompts, derived summaries, outputs, provider
  responses, logs, retries, audit records, and cleanup.
- Failure-path tests for missing grants, policy bypass attempts, unredacted
  input, raw prompt rejection, full-context rejection, token and credential
  rejection, denied external boundary, stale confirmation receipt, provider
  errors, timeouts, paused/revoked providers, malformed output, output
  redaction, log redaction, retention cleanup, refusal to store full prompts,
  and proof that disabled/noop/mock providers never perform real invocation.
- Third-party license audit for any SDK, protocol, provider documentation,
  copied schema, fixture, prompt, asset, or implementation portion before use.

OpenAI, Anthropic, Hermes, OpenClaw, and similar systems are future adapter
targets only. This package does not claim support for them and does not
include their SDKs, endpoint definitions, prompts, schemas, assets, or runtime
code.
