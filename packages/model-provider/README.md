# @vigilith/model-provider

Provider-neutral model provider contracts for synthetic and mock-only Vigilith
flows.

This package defines:

- `ModelRequest`
- `ModelResponse`
- `ModelProvider`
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
raw prompt, full context, message history, secret, token, credential, password,
or API-key fields. Unknown request fields also fail closed so raw payloads
cannot be smuggled through a new property.

## Mock Providers

`NoopModelProvider` and `MockModelProvider` validate the request and return a
`ModelResponse` with:

- `modelInvocationPerformed: false`
- `externalIo: false`
- `retainsInput: false`
- synthetic redacted output only

`MockModelProvider` returns deterministic text derived from safe summary
counts. It never echoes the raw purpose, context, prompt, credentials, token
material, or user content.

## Trust Boundary

The package is a contract layer for future provider adapters. Real provider
code must live in `adapters/` or `services/`, must route through the policy
engine immediately before any invocation, and must satisfy the real model
provider entry conditions in `docs/security-readiness.md` before use.
