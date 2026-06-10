# @vigilith/adapter-model-api

Provider-neutral disabled shell for a future model API adapter. This package
contains Vigilith-owned boundary contracts only. It is intentionally not a
model provider integration.

## Compliance

- **Corresponding third-party project:** None
- **License:** No third-party SDK, API client, model implementation, prompt,
  asset, or provider code is included
- **Current integration method:** Disabled interface shell only
- **Third-party code copied:** No
- **Future compliant integration:** Audit the exact provider SDK/API client and
  transitive dependencies before use; record them in
  `THIRD_PARTY_NOTICES.md` and `docs/third-party-license-audit.md`; preserve
  required notices; document endpoints, credentials, data flows, retention, and
  required permissions; and keep provider-specific code in `adapters/` or
  `services/`

## Current Behavior

`DisabledModelApiAdapter` exposes a model-provider adapter manifest with
`mode: "unavailable"`. It can normalize redacted `ModelRequest` metadata and
return blocked results from `prepareRequest()` or `generate()`, but it does not
prepare a provider payload, assemble a prompt, invoke a model, call a network,
read credentials, or retain input.

All returned operation metadata is inert:

- `modelInvocationPerformed: false`
- `externalIo: false`
- `networkCalled: false`
- `requiresPolicy: true`
- `requiresRedaction: true`
- `rawPromptIncluded: false`
- `fullContextIncluded: false`
- `credentialMaterialIncluded: false`
- `bearerMaterialIncluded: false`
- `secretMaterialReturned: false`

The manifest requires policy and redaction, rejects raw prompts, full context,
credential material, and bearer material, and declares no real invocation, no
external I/O, and no network call.

## Compliance Harness

The package tests run the provider-neutral model adapter compliance harness
from `@vigilith/model-provider` against the manifest, disabled adapter results,
and adapter source surface. This harness is the entry gate for any future real
provider adapter work. It currently permits only disabled/mock/noop/synthetic
behavior and rejects raw prompts, full context, credential material, bearer
material, network capability, external I/O, `process.env`, key reads, and
provider SDK usage.

Passing the harness is not a provider support declaration. It only proves this
adapter shell remains disabled and does not prepare or invoke a real provider.

## Explicit Non-Goals

This package must not read `process.env`, read files, write files, connect an
OS keychain, initialize a secret store, call `fetch`, import `node:http` or
`node:https`, initialize an OpenAI/Anthropic or other provider SDK, or make any
equivalent real model API connection.

## Future Requirements

Before any real model API integration is added, the model invocation and real
external adapter I/O sections of `docs/security-readiness.md` must be
satisfied. A future implementation must route each request through the policy
engine immediately before invocation, accept minimized redacted summaries only
unless a narrower documented permission model allows otherwise, use opaque
secret references through the credential boundary, expose visible status and
revocation controls, write minimized audit records, and add failure-path tests
for policy denial, pause, revocation, timeout, provider error, redaction, and
retention cleanup.
