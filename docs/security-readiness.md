# Security Readiness Checklist

This checklist defines the entry conditions that must be satisfied before
Vigilith adds real sensing, model invocation, a real desktop runtime, real
external adapter I/O, persistent encrypted memory, or real action execution.

Until the relevant checklist is complete, the capability must remain synthetic,
mock-only, interface-only, or dry-run-only. Approval to add a real capability
does not weaken the zero-prompt, consent-first product model: every real data
flow and every proposed action must be explicit, visible, revocable,
policy-controlled, audited, and tested for failure paths.

`@vigilith/core` encodes these entry conditions as runtime readiness gates for
`real_sensing`, `model_invocation`, `adapter_io`, `persistent_memory`, and
`action_execution`. The default gate state is
`readinessStatus: "unavailable"` with `canAcceptFutureWork: false`. Each gate
reports missing requirements, visible controls required, policy requirements,
audit requirements, retention requirements, and a milestone map from
`unavailable` to `contract_ready`, `ui_ready`, `policy_ready`, `audit_ready`,
and `integration_ready`. The milestone map is a provider-neutral roadmap
contract for what must be true before a future owner can even consider
integration; it does not make a capability ready. Missing milestone conditions
add `milestone_incomplete`, and pause, revoke, and blocked transitions must
keep `canAcceptFutureWork: false`.

The readiness gates and credential boundary contracts are contracts only. They
must not connect Tauri, Electron, operating-system APIs, sensor APIs, model
providers, adapter I/O, persistent stores, secret stores, environment readers,
OS keychains, network clients, or action executors.

## Readiness Milestone Contract

Every real-capability category uses the same stage vocabulary:

- `unavailable`: current state; synthetic, mock-only, interface-only, or
  dry-run-only work may continue, but no real runtime work is accepted.
- `contract_ready`: provider-neutral contracts and boundary documentation are
  complete without connecting concrete APIs.
- `ui_ready`: visible status, denial, review, pause, revoke, and next-step
  surfaces are specified and tested with inert fixtures.
- `policy_ready`: current grants, pause/revoke state, expiry, sensitivity,
  data boundary, retention, and confirmation requirements are evaluated
  immediately before any future collection, transmission, persistence,
  invocation, or execution.
- `audit_ready`: minimized audit records, retention cleanup, redaction, and
  failure-path tests are complete.
- `integration_ready`: all earlier critical conditions are satisfied, provider
  or runtime code still lives outside core, documentation is updated, and a
  future owner can review whether to add a real integration.

The current repository only defines these maps and exposes their summaries in
the local readiness dashboard. It does not implement real sensing, model
invocation, adapter I/O, persistent storage, network, filesystem, shell, or
action execution.

## Common Entry Conditions

These conditions apply to every capability category below.

- The capability has an explicit permission grant model covering purpose,
  resource scope, component scope, expiry, revocation state, sensitivity
  ceiling, data boundary, allowed destinations, and retention.
- The desktop or user-facing surface shows visible status whenever the
  capability is available, active, paused, awaiting confirmation, blocked, or
  revoked.
- Users can deny, pause, review, and revoke the capability from a visible
  control surface. Pause and revoke take effect before any further collection,
  transmission, memory access, or execution.
- Every capability request that can collect, transmit, persist, or act on data
  passes through the policy engine or a documented fail-closed policy gate
  immediately before use.
- Protected operations produce a fresh confirmation receipt before a new policy
  reevaluation can consider prior user confirmation.
  Receipts identify the user-approved operation, scope, policy decision,
  timestamp, expiry, and the data or action summary. A receipt never directly
  authorizes execution or broader or later work.
- Audit records are written for grant, denial, pause, resume, revocation,
  policy decision, confirmation request, confirmation receipt, execution
  attempt, failure, and retention cleanup events.
- Audit records use minimized summaries and stable identifiers. They must not
  store raw screen content, messages, audio, video, credentials, access tokens,
  token balances, full prompts, or other raw sensitive payloads.
- Retention behavior is documented and enforced for raw inputs, derived
  summaries, confirmations, audit entries, adapter I/O, action results, memory
  records, backups, and logs.
- Failure-path tests cover missing grants, denied requests, pause, revocation,
  expiry, insufficient scope, stale confirmation receipts, policy blocks,
  adapter errors, executor errors, retention cleanup, and log redaction.
- New data flows, permissions, trust boundaries, retention rules, and user
  controls are documented in the relevant README and docs pages before merge.
- Third-party dependencies or incorporated material are reviewed, licensed, and
  recorded in `THIRD_PARTY_NOTICES.md` and
  `docs/third-party-license-audit.md` before use.

## Real Sensing

Real sensing includes screen capture, microphone recording, camera access,
message reading, application observation, token-balance reading, device-state
reading, account observation, or any equivalent source that observes real user
or system activity.

Entry conditions:

- Each sensor has a source-specific grant with purpose, scope, sensitivity
  ceiling, data boundary, retention, expiry, and revocation semantics.
- Operating-system permissions and Vigilith permissions are both represented
  in the user-visible status surface.
- Active sensing displays which source is live, what purpose it serves, where
  data may go, whether raw payloads are retained, and how to pause or revoke.
- Capture loops check grant state, pause state, expiry, and policy status
  before every collection interval or subscription callback.
- Raw inputs stay local and ephemeral by default. Any raw retention, external
  transmission, or cross-source correlation requires a separate grant and a
  confirmation receipt when the operation is privacy-sensitive.
- Perception produces minimized summaries and sensitivity labels before data
  reaches context, decision, adapter, model, or memory components.
- Audit records capture source, purpose, grant id, policy outcome, start/stop
  time, pause/revoke events, and retention cleanup without raw payload content.
- Tests prove that denied, paused, revoked, expired, over-scoped,
  over-sensitive, and failed sensors collect nothing and expose the correct
  status and audit events.

## Real Desktop Runtime

Real desktop runtime includes a tray app, background process, renderer,
operating-system permission integration, notifications, local IPC, auto-start,
or any production host that can keep Vigilith running outside a synthetic test.

Entry conditions:

- The runtime clearly distinguishes synthetic, dry-run, inactive, active,
  paused, blocked, and real capability states.
- A persistent status surface lists active sensors, adapters, pending
  confirmations, memory scopes, recent policy decisions, and recent action
  attempts.
- A global pause control stops sensing, external I/O, memory writes, and action
  execution queues before further work is accepted.
- Deny and revoke controls are reachable from the same user-facing surfaces
  that show grants, confirmations, and active capabilities.
- Local IPC and background tasks cannot bypass policy gates, confirmation
  receipts, permission expiry, pause, or revocation.
- Confirmation receipts are recorded and inspectable before any protected
  runtime operation proceeds.
- Audit and retention cleanup continue to run when the renderer closes,
  restarts, or crashes, and failures are visible after restart.
- Tests cover startup with revoked grants, pause during active work, renderer
  crash, background restart, stale confirmation receipt, blocked policy, audit
  persistence, and retention cleanup.

## Real External Adapter I/O

Real external adapter I/O includes network calls, account connections,
protocol clients, provider APIs, third-party agent runtimes, webhooks, or any
adapter that sends data to or receives data from a real external system. Model
calls remain subject to the separate model invocation gate even when a model is
reached through an adapter or service.

Entry conditions:

- Provider-specific code stays in `adapters/` or `services/`; provider-neutral
  core packages depend only on documented contracts.
- The adapter README documents capabilities, required permissions,
  authentication, data destinations, retention, rate limits, failure modes,
  trust boundary, license status, and non-goals.
- Credentials and tokens are obtained only through explicit account connection
  or secret provisioning flows, never from ambient context, environment
  variables, files, OS keychains, logs, model prompts, or memory raw content.
- Any future credential use must pass through a provider-neutral secret
  boundary that accepts only opaque references, requires an active permission
  grant, current policy evaluation, and redacted audit metadata, and always
  reports `rawSecretIncluded: false` and `secretMaterialReturned: false`.
- Outbound data is minimized, sensitivity-labeled, and checked against the
  grant's destination and data-boundary rules before transmission.
- Inbound events from adapters cannot execute actions directly. They may only
  produce observations, context, suggestions, or action proposals that pass
  through policy gates.
- External communication, privacy-sensitive transmission, credential use,
  financial operations, destructive operations, and provider-side state changes
  require current policy reevaluation with an exact confirmation receipt unless
  a narrower policy blocks them.
- Audit records include adapter id, destination, operation type, grant id,
  policy outcome, confirmation receipt id when applicable, response category,
  failure category, and retention cleanup state without storing raw secrets or
  full external payloads.
- Tests cover authentication failure, revoked account, denied destination,
  external-boundary block, stale confirmation receipt, network timeout, retry
  behavior, malformed response, provider error, raw-payload redaction, and
  adapter teardown after pause or revoke.

## Real Model Invocation

Real model invocation includes any local or remote model call, prompt
assembly, inference API request, provider-hosted tool call, embedding request,
or model output processing path that uses real user data or can transmit data
outside the current local synthetic fixture.

Current implementation status: `@vigilith/model-provider` defines API-ready
provider-neutral metadata contracts and disabled/noop/mock implementations
only. It can represent redacted request metadata and deterministic synthetic
responses for tests, but it is not a real API integration. Its providers
validate redacted metadata, reject raw prompts/full context/secret or
token-like fields, return deterministic synthetic output, and always set
`modelInvocationPerformed: false`, `externalIo: false`, and
`networkCalled: false`. The package also defines a future adapter manifest and
mock-only evaluator with provider states `unavailable`, `mock_only`,
`policy_required`, `blocked`, `paused`, and `revoked`; these are metadata
states only and do not connect a provider.

The current model API disabled adapter boundary has these hard limits:

- It does not read, request, store, resolve, or pass through API keys.
- It does not read `process.env`.
- It does not read local files, OS keychains, secret stores, logs, memory raw
  content, model prompts, or ambient context for credentials.
- It does not perform network requests, provider SDK calls, HTTP calls,
  embedding calls, prompt assembly, inference calls, streaming calls, or model
  invocations.
- It does not persist prompts, full context, model outputs, provider response
  payloads, credentials, tokens, or token balances.
- It does not authorize, route, or execute actions from model output.
- It does not support OpenAI, Anthropic, Hermes, OpenClaw, or any other real
  provider today. Those names may be future adapter targets only after the
  security and license gates below are satisfied.

Entry conditions:

- Provider-specific model code, endpoints, SDKs, credentials, rate limits, and
  prompt-format details stay in `adapters/` or `services`. Provider-neutral
  packages may define only metadata contracts.
- The user has granted an explicit, active model permission covering
  destination, purpose, scope, sensitivity ceiling, data boundary, allowed
  destinations, retention, expiry, and revocation.
- Provider adapter manifests remain provider-neutral and must explicitly
  declare policy required, redaction required, no real invocation, no external
  I/O, no network call, no raw prompt, no full context, no credential material,
  and no bearer material.
- The model destination, data categories, prompt/output retention, provider
  retention behavior, and trust boundary are documented before invocation is
  enabled.
- Every model request carries purpose, scope, sensitivity, data boundary,
  retention, permission references, `policyEvaluationRequired: true`, and
  policy metadata showing that bypass is forbidden.
- Policy evaluation happens immediately before invocation and uses the current
  grant, pause state, revocation state, expiry, sensitivity, data boundary,
  retention, and confirmation receipt when required.
- Raw prompts, full context, messages, screen content, audio, video,
  credentials, access tokens, token balances, and secrets are rejected before
  reaching a provider. Requests contain minimized redacted summaries and
  metadata only unless a future explicit grant and confirmation policy narrows
  a different boundary.
- External, retained, highly sensitive, credential-adjacent,
  privacy-sensitive, cross-boundary, full-prompt retention, or provider-side
  state-changing model use requires current policy reevaluation with a fresh
  confirmation receipt as evidence unless a narrower policy blocks it.
- Credentials are referenced only through opaque credential references that
  passed the credential boundary. Raw secret material must never be read from
  environment variables, files, OS keychains, secret stores, logs, memory raw
  content, prompts, model output, or ambient context, and must never be
  returned to provider-neutral packages.
- Visible status shows model destination, active grants, data categories,
  prompt/output retention, pending confirmations, pause state, revoke controls,
  and whether the provider is unavailable, mock-only, awaiting policy, awaiting
  confirmation, invoking, blocked, paused, or revoked.
- Audit records include request id, provider id, purpose, scope, grant ids,
  policy outcome, confirmation receipt id when applicable, sensitivity, data
  boundary, retention, redaction status, invocation status, failure category,
  retry state, and retention cleanup without storing raw prompts, full context,
  credentials, tokens, or model output containing sensitive payloads.
- Tests cover missing grants, policy bypass attempts, unredacted input, raw
  prompt rejection, full-context rejection, token and credential rejection,
  denied external boundary, stale confirmation receipt, provider errors,
  timeout handling, paused or revoked providers, malformed output, output
  redaction, log redaction, retention cleanup, refusal to store full prompts,
  and proof that noop/mock providers never perform a real invocation.
- Any SDK, protocol, provider documentation, copied schema, fixture, prompt,
  asset, or implementation portion has a completed third-party license audit
  and required notices before use.

## Real Action Execution

Real action execution includes filesystem writes, shell commands, messages,
emails, calendar changes, purchases, payments, system-setting changes,
credential use, permission changes, external service mutations,
physical-device control, or third-party agent execution with real effects.

Entry conditions:

- The action type, impact, risk level, data sensitivity, data boundary,
  executor identity, inputs, outputs, and expected effects are classified
  before policy evaluation.
- The action has a dry-run preview that can be displayed to the user before
  execution. The preview describes concrete effects without exposing raw
  sensitive context.
- Policy evaluation happens immediately before execution and uses the current
  grant, pause state, revocation state, expiry, risk classification, data
  boundary, and confirmation receipt.
- High-impact, destructive, financial, external-communication,
  privacy-sensitive, credential, shell, system-setting, permission-changing,
  and physical-device actions require a fresh confirmation receipt or are
  blocked.
- Critical actions remain blocked by default until the project owner
  explicitly approves a narrower execution policy and accepts the related
  security, privacy, and legal obligations.
- Visible status shows pending, confirming, executing, completed, failed,
  blocked, paused, and revoked states for action queues and active executors.
- Pause and revoke stop queued work and prevent retries from reusing stale
  grants or stale confirmation receipts.
- Audit records include proposal id, executor id, grant id, policy outcome,
  confirmation receipt id, dry-run preview id, start/end timestamps, result
  category, rollback or compensation state when available, and retention
  cleanup state.
- Tests cover blocked execution, required confirmation, stale confirmation,
  revoked grant, pause during queue, executor failure, partial failure,
  rollback or no-rollback disclosure, retry limits, audit completeness, and
  absence of real effects in dry-run paths.

## Persistent And Encrypted Memory

Persistent and encrypted memory includes any durable store for user context,
preferences, summaries, embeddings, audit-linked records, adapter state,
confirmation receipts, or derived data that survives process exit.

Current implementation status: `@vigilith/memory` now defines a
contract-only persistent write boundary with explicit key, grant, policy,
pause/lock, retention cleanup, and revocation cleanup states. It does not
implement a database, encrypted storage, key management, embeddings, file I/O,
backup handling, or persistent audit storage. The existing in-memory store
remains mock-only and local to the process.

Entry conditions:

- Persistent memory has a grant model covering scope, purpose, sensitivity
  ceiling, data boundary, retention period, deletion behavior, export behavior,
  and revocation behavior.
- Durable writes have an explicit status model for `ready`, `locked`,
  `paused`, and `denied`. Unknown, stale, malformed, or missing state fails
  closed before storage is attempted.
- Memory is encrypted at rest before sensitive or personal user data is
  persisted. Key creation, unlock, rotation, backup, migration, and deletion
  behavior are documented. Writes are blocked when encryption is not required,
  no key is available, the key is locked, or key rotation is required.
- Users can see active memory scopes, deny new writes, pause memory use, review
  stored summaries, revoke scopes, and trigger retention cleanup.
- Reads and writes pass through policy gates that check scope, purpose,
  sensitivity, data boundary, expiry, pause, and revocation.
- Persistent writes fail closed for no grant, denied grant, paused runtime,
  locked runtime, revoked grant, expired grant, expired entry, pending or
  failed retention cleanup, pending or failed revocation cleanup, raw sensitive
  content, and any policy outcome other than `allowed`.
- Sensitive, highly sensitive, cross-boundary, or unusually long-lived memory
  writes require current policy reevaluation with a confirmation receipt as
  evidence unless blocked by policy.
- Memory records store minimized summaries, source references, retention
  metadata, and deletion state rather than raw screen, message, audio, video,
  credential, token, full-prompt, or external payload data.
- Audit records include memory scope, operation type, grant id, policy outcome,
  confirmation receipt id when applicable, retention deadline, cleanup result,
  and redaction status.
- Retention cleanup deletes or renders inaccessible expired and revoked records
  across primary storage, indexes, embeddings, caches, exports, and backups
  according to the documented retention policy.
- Revocation cleanup must complete across the same storage, index, embedding,
  cache, export, and backup targets before writes under the affected grant or
  scope can resume.
- Tests cover encryption required before persistence, missing key, key
  rotation, locked store, denied write, denied read, pause, revoke, expiry,
  stale confirmation receipt, cleanup after crash, backup cleanup, redacted
  audit logs, and refusal to persist raw sensitive payloads.
