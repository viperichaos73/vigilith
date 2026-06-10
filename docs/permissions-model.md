# Permissions Model

Permissions are capabilities granted by the user, not assumptions made by an
agent. Every observation and action must be attributable to an active grant.

## Lifecycle Contract

`@vigilith/permissions` defines the provider-neutral lifecycle records for
permission decisions:

- `PermissionRequest` with `state: "requested"`.
- `PermissionGrant` with `state: "granted"`.
- `PermissionDenied` with `state: "denied"`.
- `PermissionRevoked` with `state: "revoked"`.
- `PermissionExpired` with `state: "expired"`.

Requests and grant records bind the resource or action `scope`, `purpose`,
`maxSensitivity`, `dataBoundary`, `retention`, and lifecycle timestamps such
as `requestedAt`, `grantedAt`, `expiresAt`, and `revokedAt`. These records are
contracts for consent and policy evaluation only. They do not capture data,
persist grants, issue prompts, or execute actions.

The lifecycle helpers create request, grant, denial, revocation, and expiry
records without side effects. Grant evaluation accepts unknown input and fails
closed unless the grant is active for the exact request being evaluated.

An active grant matches only when:

- the grant is already active and not future-dated;
- the grant is not expired;
- the grant is not revoked;
- the grant purpose matches the request purpose;
- the grant scope matches the request scope;
- the requested sensitivity is within the grant sensitivity ceiling;
- the grant data boundary matches the request data boundary;
- the requested retention is within the grant retention boundary.

Expired, revoked, future-dated, malformed, purpose-mismatched,
scope-mismatched, sensitivity-mismatched, data-boundary-mismatched, or
retention-mismatched grants are rejected.

`@vigilith/permissions` owns the provider-neutral vocabulary for action risk,
action impact, data sensitivity, data boundary, retention, and policy outcome.
`@vigilith/policy-engine` uses the same vocabulary when evaluating grants,
policy rules, confirmation requests, and confirmation receipts:

- `RiskLevel`: `low`, `medium`, `high`, `critical`.
- `DataSensitivity`: `public`, `personal`, `sensitive`,
  `highly_sensitive`.
- `DataBoundary`: `local_ephemeral`, `local_persistent`, `external`.
- `PermissionRetention`: `do_not_store`, `session`, `expires_at`.
- `PolicyOutcome`: `blocked`, `requires_confirmation`, `allowed`.
- `ActionImpact`: `financial`, `external_communication`, `destructive`,
  `privacy_sensitive`.

`unknown` and `unclassified` are not risk levels. They represent missing or
untrusted classification and must fail closed through validation, the policy
engine, or the action router safety floor.

The same package exports the public vocabulary arrays and helper contracts used
by planner, capability, task-graph, and audit code:

- `permissionScopes`
- `actionKinds`
- `riskLevels`, `dataSensitivities`, `dataBoundaries`,
  `permissionRetentions`, `policyOutcomes`, and `actionImpacts`
- `dataSensitivityRank` and `permissionRetentionRank`
- `defaultPermissionPolicy`
- `classifyActionRisk()`
- `isWithinSensitivityCeiling()`
- `isWithinRetentionBoundary()`
- `requiresMandatoryConfirmation()`

These helpers are metadata only. They do not authorize execution, invoke a
model, call an adapter, or perform an action.

## Action Outcomes

The policy engine returns one of three outcomes:

- `blocked`: the action is prohibited.
- `requires_confirmation`: explicit user confirmation is required.
- `allowed`: the action may proceed within the stated constraints.

These names are the stable authorization outcomes. UI audit logs may present
them as friendlier labels such as `denied`, `asked`, or `allowed`, and legacy
policy-source adapters may map `deny`, `ask`, and `allow` into the canonical
names, but those labels are presentation or adapter mapping only.

The policy engine reuses the permission lifecycle grant evaluator for active
grant matching. Action requests, policy rules, confirmation requests, and
confirmation receipts must all carry explicit retention metadata. A policy
rule may allow only requests at or below its retention boundary, and a
confirmation receipt is valid only for the exact retention value that was
confirmed.

Confirmation receipts are reevaluation evidence, not authorization tokens.
They must exact-match the action id, kind, scope, purpose, risk, sensitivity,
data boundary, retention, and impacts being reevaluated. Stale, expired,
revoked, mismatched, or malformed receipts fail closed. A valid receipt can be
reported on the next policy decision for auditability, but it must not execute
an action, call an adapter, bypass confirmation, or convert a protected action
to `allowed`.

## Default Risk Guidance

Low-risk actions are local, reversible, narrow, and do not communicate
externally. High-risk actions include destructive changes, purchases, messages
sent as the user, credential access, permission changes, sensitive data
transmission, and physical-device control.

Medium-risk retained-state changes require confirmation unless a narrower
policy blocks them. High-risk actions and actions marked financial,
external-communication, destructive, or privacy-sensitive always require
confirmation. Critical actions are blocked by default, including payments,
credential/token access or use, shell execution, system-setting changes, and
permission changes.

Unknown actions or scopes are invalid policy inputs. They are assigned the
`critical` safety floor for audit metadata and return `blocked`; the
`RiskLevel` union is not widened with `unknown`. Policy evaluation must happen
immediately before execution so stale authorization cannot be reused.

## Observation And Context

Perception and context currently accept only synthetic/mock inputs. Observation
and context sensitivity uses the same `highly_sensitive` spelling as
policy-memory. Observations require a `permissionGrantId`, purpose, source,
expiry, and sensitivity. Their package-local read-only grant views remain
synthetic narrowing contracts; the permissions package owns the authoritative
action permission lifecycle. Payload references are omitted by default and
must not be used in the synthetic end-to-end flow.

Context snapshots contain minimized summaries and metadata only. They do not
retain raw screen, message, audio, video, credential, token, full-prompt, or
payload content. Each snapshot records included and omitted context so a
user-visible audit model can explain why data was used or left out.

## Memory Retention

Writing memory changes the privacy boundary and must be evaluated by policy
before a store is called. Retained memory must be minimized and classified as a
derived summary, user preference, or redacted fact; raw screen, message, audio,
video, credential, token, and full-prompt content cannot be saved. Every
retained memory requires purpose, scope, retention, redaction metadata, a
non-empty consent reference, and bounded source references for system-derived
facts so revocation can trigger cleanup.

## Actions And Dry Runs

Every action proposal must be evaluated by the policy engine or a policy-gate
adapter before the action router records a result. The router never executes
real actions; it only produces dry-run plans/results with `executed: false`.
Mock-only adapter manifests declare `mock_only`, `dry_run_only`,
`policyRequired`, and no bypass. Unknown, unclassified, stale, insufficiently
scoped, retention-mismatched, high-risk, external, destructive, financial,
credential, and privacy-sensitive proposals cannot auto-execute.

## Planner And Task Graph Contracts

`@vigilith/decision-engine` records `PlanPolicyRequirement` values with the
same shared scope, purpose, risk, sensitivity, data boundary, retention,
impact, and required-outcome vocabulary. `@vigilith/task-graph-runtime` carries
that metadata on each node so task-graph dry runs keep the planner policy floor
visible without authorizing execution.

Task nodes remain dry-run only. Even when planner output is `allowed`, the task
graph still routes through `@vigilith/policy-engine` immediately before any
future execution path could exist.

## Capability Manifests

`@vigilith/capability-registry` records provider-neutral capability
declarations before an action is proposed or routed. A manifest is metadata,
not authority to sense or act. It must explicitly declare permission scope,
purpose, risk floor, sensitivity, data boundary, retention, impacts,
`policyRequired: true`, and `bypassAllowed: false`.

Capability lookup fails closed for unknown, missing, malformed, duplicate, or
unregistered manifests. Fail-closed lookup results are blocked, use the
critical safety floor, require policy evaluation, forbid bypass, require
confirmation, and do not authorize execution. High-risk, critical, financial,
external-communication, destructive, and privacy-sensitive capability
manifests are malformed unless they explicitly require confirmation.
Manifests are also malformed if they understate the provider-neutral action
policy: the risk floor cannot be lower than the action kind's default risk,
the permission scope must match the action kind's default scope, and
sensitivity, data boundary, and retention must stay within the default policy
boundary for that action kind.

Provider-specific code, endpoints, credentials, tool schemas, adapter I/O,
sensor access, filesystem access, network calls, and execution handles do not
belong in the registry. They remain in adapters, services, or application
composition and still require a current policy-engine decision immediately
before any downstream execution path.

## Model Provider Contracts

`@vigilith/model-provider` defines API-ready provider-neutral model request
and response metadata only. A request must carry purpose, scope, sensitivity,
data boundary, retention, permission references,
`policyEvaluationRequired: true`, policy metadata with bypass forbidden,
redaction metadata, and a minimized input summary. Raw prompts, full context,
messages, screen content, audio, video, credentials, secrets, tokens, token
balances, and unredacted sensitive input are rejected by the request
normalizer and by the disabled/noop/mock providers.

The package also exposes a metadata-only pipeline helper for converting a
minimized redacted context summary plus current permission grants and a policy
decision into a `ModelRequest`. It creates a request only when policy is
`allowed`, an active grant exact-matches the request, and the boundary is local
ephemeral, non-retained, non-highly-sensitive, and not cross-boundary or
privacy/credential/provider-state changing. Protected or non-allowed cases
return fail-closed metadata and do not invoke a provider.

The current providers are `NoopModelProvider` and `MockModelProvider`.
`MockModelProvider` returns deterministic synthetic output derived from safe
summary counts only. Both providers set `modelInvocationPerformed: false`,
`externalIo: false`, `networkCalled: false`, retain no input, reject raw
prompt/full-context/credential/bearer material, and do not authorize action
execution.

The current model adapter boundary is disabled. It does not read API keys,
read `process.env`, read files, connect OS keychains, call secret stores, call
provider SDKs, send network traffic, assemble prompts, invoke models, persist
prompts or outputs, or execute actions. It does not support OpenAI, Anthropic,
Hermes, OpenClaw, or any other real provider today; those names can only be
future adapter targets after security readiness and license review.

The package also defines future adapter-boundary manifests with provider
states `unavailable`, `mock_only`, `policy_required`, `blocked`, `paused`, and
`revoked`. These manifests are metadata only. They must require policy and
redaction, reject provider-specific secret fields, and declare no real
invocation, no external I/O, no network, no raw prompt, no full context, no
credential material, and no bearer material. The mock-only evaluator accepts
only redacted requests with an allowed policy outcome, matching data boundary,
and retention within the manifest boundary; every other state or malformed
input fails closed. Real model provider adapters must live outside
provider-neutral core packages and remain blocked until they have an explicit
permission grant, policy evaluation immediately before invoke, redaction before
the provider boundary, opaque credential references, confirmation receipts
when required, minimized audit, enforced retention, failure-path tests, and
third-party license audit. They must satisfy
[security-readiness.md](security-readiness.md) before any invocation path is
added.

## Credential Boundary Contracts

`@vigilith/core` defines provider-neutral API key, secret, and credential
boundary contracts only. `SecretReference` is an opaque identifier for future
composition; it cannot carry a raw secret value and must report
`rawSecretIncluded: false` and `secretMaterialReturned: false`.
`CredentialBoundary` explicitly marks ambient context, environment variables,
files, OS keychains, logs, model prompts, memory raw content, secret stores,
persistence, and network access as unavailable.

`SecretAccessRequest` must include an opaque reference, the credential
boundary, an active permission grant, a current policy evaluation, and redacted
audit metadata. `evaluateSecretAccessRequest()` projects the request into the
permission lifecycle evaluator and fails closed for missing, malformed,
future-dated, revoked, expired, purpose-mismatched, scope-mismatched,
sensitivity-mismatched, data-boundary-mismatched, or retention-mismatched
grants. Policy metadata must require evaluation, forbid bypass, be current for
the request, and have outcome `allowed`; `requires_confirmation` remains
blocked until a later policy reevaluation produces an allowed decision.

This boundary does not authorize raw credential disclosure, read
`process.env`, read files, connect an OS keychain, store secrets, call a secret
manager, send network traffic, or invoke a provider. Every
`SecretAccessDecision`, including an allowed decision, keeps
`rawSecretIncluded: false` and `secretMaterialReturned: false`.

## Runtime Audit Trace

`@vigilith/core` defines `RuntimeAuditTrace` as an in-memory contract layer for
linking planner, task, action, policy, permission, retention, dry-run, and UI
intent records. It does not persist audit data, call adapters, create
confirmation receipts, or execute actions.

Each runtime trace event may store only stable identifiers, redacted summaries,
canonical `PolicyOutcome` values, permission grant references, retention
metadata, dry-run status, and `executed: false`. It must not store raw screen,
message, audio, video, credential, token, device-state, token-balance, or
full-prompt content. Malformed events, unredacted summaries, raw sensitive
markers, UI audit labels submitted as policy outcomes, and any event claiming
execution fail closed.

Trace summaries can derive entries compatible with the UI audit timeline, but
presentation labels such as `asked`, `denied`, and `dry_run` remain display
outcomes. They do not replace the authorization vocabulary
`blocked`, `requires_confirmation`, and `allowed`.

`@vigilith/ui` may project planner, capability, task graph, policy/dry-run, and
runtime audit trace summaries into an agent-kernel inspector view model. That
inspector is presentation-only and synthetic/dry-run-only unless a future owner
explicitly supplies a live, policy-controlled source. The checked-in inspector
HTML must remain static and must not call models, adapters, runners, browser
permission APIs, storage APIs, network APIs, or executors. Approval controls in
the inspector are disabled intent-only affordances; they do not create
confirmation receipts and cannot authorize execution.

## Confirmation UI

Permission and confirmation UI must keep denial and revocation visible.
Approval of a prompt is not execution: desktop/UI models expose
`canDeny`, `canRevokeAfterGrant`, and `approvalDoesNotExecute` so review state
cannot be confused with action authority.

## Visibility and Revocation

The future desktop app must show active sensors, integrations, pending
confirmations, recent actions, and an immediate pause control. Revocation must
stop future collection or execution and trigger applicable retention cleanup.
