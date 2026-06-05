# Security Readiness Checklist

This checklist defines the entry conditions that must be satisfied before
Vigilith adds real sensing, a real desktop runtime, real external adapter I/O,
real action execution, or persistent encrypted memory.

Until the relevant checklist is complete, the capability must remain synthetic,
mock-only, interface-only, or dry-run-only. Approval to add a real capability
does not weaken the zero-prompt, consent-first product model: every real data
flow and every proposed action must be explicit, visible, revocable,
policy-controlled, audited, and tested for failure paths.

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
- Protected operations produce a fresh confirmation receipt before proceeding.
  Receipts identify the user-approved operation, scope, policy decision,
  timestamp, expiry, and the data or action summary. A receipt never authorizes
  broader or later work.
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
protocol clients, provider APIs, third-party agent runtimes, webhooks, model
calls, or any adapter that sends data to or receives data from a real external
system.

Entry conditions:

- Provider-specific code stays in `adapters/` or `services/`; provider-neutral
  core packages depend only on documented contracts.
- The adapter README documents capabilities, required permissions,
  authentication, data destinations, retention, rate limits, failure modes,
  trust boundary, license status, and non-goals.
- Credentials and tokens are obtained only through explicit account connection
  or secret provisioning flows, never from ambient context or logs.
- Outbound data is minimized, sensitivity-labeled, and checked against the
  grant's destination and data-boundary rules before transmission.
- Inbound events from adapters cannot execute actions directly. They may only
  produce observations, context, suggestions, or action proposals that pass
  through policy gates.
- External communication, privacy-sensitive transmission, credential use,
  financial operations, destructive operations, and provider-side state changes
  require a confirmation receipt unless a narrower policy blocks them.
- Audit records include adapter id, destination, operation type, grant id,
  policy outcome, confirmation receipt id when applicable, response category,
  failure category, and retention cleanup state without storing raw secrets or
  full external payloads.
- Tests cover authentication failure, revoked account, denied destination,
  external-boundary block, stale confirmation receipt, network timeout, retry
  behavior, malformed response, provider error, raw-payload redaction, and
  adapter teardown after pause or revoke.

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

Entry conditions:

- Persistent memory has a grant model covering scope, purpose, sensitivity
  ceiling, data boundary, retention period, deletion behavior, export behavior,
  and revocation behavior.
- Memory is encrypted at rest before sensitive or personal user data is
  persisted. Key creation, unlock, rotation, backup, migration, and deletion
  behavior are documented.
- Users can see active memory scopes, deny new writes, pause memory use, review
  stored summaries, revoke scopes, and trigger retention cleanup.
- Reads and writes pass through policy gates that check scope, purpose,
  sensitivity, data boundary, expiry, pause, and revocation.
- Sensitive, highly sensitive, cross-boundary, or unusually long-lived memory
  writes require a confirmation receipt unless blocked by policy.
- Memory records store minimized summaries, source references, retention
  metadata, and deletion state rather than raw screen, message, audio, video,
  credential, token, full-prompt, or external payload data.
- Audit records include memory scope, operation type, grant id, policy outcome,
  confirmation receipt id when applicable, retention deadline, cleanup result,
  and redaction status.
- Retention cleanup deletes or renders inaccessible expired and revoked records
  across primary storage, indexes, embeddings, caches, exports, and backups
  according to the documented retention policy.
- Tests cover encryption required before persistence, missing key, key
  rotation, locked store, denied write, denied read, pause, revoke, expiry,
  stale confirmation receipt, cleanup after crash, backup cleanup, redacted
  audit logs, and refusal to persist raw sensitive payloads.
