# @vigilith/core

Provider-neutral contracts for composing Vigilith's ambient agent loop.

## Responsibilities

- Define context, decision, event, memory, runtime, and lifecycle boundaries.
- Keep decisions inspectable and separate action proposals from authorization
  and execution.
- Define an in-memory runtime audit trace contract that links planner, task,
  action, policy, permission, and UI-intent records through stable identifiers.
- Define runtime readiness gates and milestone maps for real sensing, model
  invocation, adapter I/O, persistent memory, and action execution.
- Define a provider-neutral API key, secret, and credential boundary contract
  that permits opaque references only and never returns secret material.
- Provide deterministic test doubles that never capture, transmit, execute, or
  retain real user data.
- Remain free of concrete providers, sensors, policy engines, storage engines,
  and action executors.

## Agent Loop Boundary

An `AmbientAgent` receives a purpose-limited `ContextSnapshot` assembled under
active permission grants and may use a `DecisionLoop` to produce an
`AgentDecision`. A decision can stay quiet, offer a suggestion, or propose an
action. Proposed actions carry `requiresPolicyEvaluation: true`; they are not
authorized actions and must go through the policy engine immediately before
any executor receives them.

`EventBus` and `MemoryStore` are injected capabilities. Implementations must
enforce the permissions, destinations, scopes, and retention rules applicable
to the data they handle. The included `NoopMemoryStore` intentionally retains
nothing.

## Runtime Audit Trace

`RuntimeAuditTrace` is a provider-neutral, in-memory Vigilith-native
agent-kernel contract for stitching together the runtime reasoning chain:
planner decision, task candidate, action proposal or dry run, policy snapshot,
permission references, retention summary, and visible UI intents such as
approve, deny, revoke, pause, and resume.

Trace events store only stable ids, redacted summaries, canonical
`PolicyOutcome` values from `@vigilith/permissions`, grant references,
retention metadata, dry-run status, and `executed: false`. They cannot include
raw screen, message, audio, video, credential, token, device-state, or
full-prompt content. Approval UI intents must explicitly record
`approvalDoesNotExecute: true`, `wouldExecuteAction: false`,
`createsConfirmationReceipt: false`, and `adapterCalled: false`.

Use `createRuntimeAuditTrace`, `appendRuntimeAuditEvent`, and
`summarizeRuntimeAuditTrace` to create immutable trace snapshots, append
validated events, and derive an audit summary. The summary includes a
UI-audit-timeline-compatible projection, but UI labels such as `asked` and
`denied` are derived display outcomes only. They are rejected if supplied as
policy outcomes.

## Runtime Readiness Gates

`createRuntimeReadinessGates` exposes provider-neutral stage gates for:

- `real_sensing`
- `model_invocation`
- `adapter_io`
- `persistent_memory`
- `action_execution`

Every gate defaults to `readinessStatus: "unavailable"`,
`canAcceptFutureWork: false`, and block reasons that include missing
requirements and incomplete milestones. Each gate reports the missing
requirements, visible controls required, policy requirements, audit
requirements, retention requirements, and milestone summary that must be
satisfied before real work can be accepted.

`runtimeReadinessMilestoneCatalog` defines the provider-neutral route from
`unavailable` to `contract_ready`, `ui_ready`, `policy_ready`, `audit_ready`,
and `integration_ready` for each capability. The milestone map answers
"when could this be considered?" and "what is still missing?" only. It is not
a readiness switch: `canAcceptFutureWork` remains false unless the gate is
explicitly ready, all gate requirements are cleared, and every critical
milestone condition through `integration_ready` is satisfied.

Pause and revoke transitions are explicit: `stopRuntimeReadinessGate` and
`stopRuntimeReadinessGates` set the relevant gate status to `paused` or
`revoked` and keep `canAcceptFutureWork: false`. The readiness gates are pure
contracts. They do not connect Tauri, Electron, operating-system APIs, sensor
APIs, model providers, adapters, stores, or executors.

The `model_invocation` gate describes when a future model API adapter could be
reviewed; it is not a provider integration. Current model-provider work is
API-ready contract work only. A future real adapter still needs an explicit
permission grant, policy evaluation immediately before invocation, redaction
before the provider boundary, opaque credential reference flow, confirmation
receipt when required, minimized audit, enforced retention, failure-path
tests, and third-party license audit before it can leave the disabled/mock
boundary.

## Credential Boundary

`SecretReference`, `CredentialBoundary`, `SecretAccessRequest`, and
`SecretAccessDecision` define the provider-neutral boundary for future API key,
secret, and credential use. This is not a secret manager, environment reader,
OS keychain adapter, credential store, network client, or provider adapter. It
does not read `process.env`, files, operating-system keychains, logs, model
prompts, ambient context, or memory raw content; it also does not persist,
transmit, or return any secret value.

Secret access requests carry only an opaque `SecretReference`, an explicit
`CredentialBoundary`, a permission grant, policy-evaluation metadata, and
redacted audit metadata. `evaluateSecretAccessRequest()` fails closed unless
the permission grant is active for the exact purpose, scope, sensitivity, data
boundary, and retention; the policy evaluation is current and `allowed`; and
audit metadata is present and redacted. Missing, revoked, expired, future,
mismatched, malformed, or bypass-shaped inputs are blocked. Every decision,
including allowed decisions, reports `rawSecretIncluded: false` and
`secretMaterialReturned: false`.

This means current model API contracts cannot obtain an API key through core.
They can reference the existence of a future opaque credential flow only; they
cannot read, store, return, log, transmit, or inject secret material into a
provider SDK, network request, prompt, model output, or action.

## Data And Retention

Context and proposed action inputs may contain sensitive user data. Callers
must minimize them, attach provenance and active permission grants, avoid raw
logging, and discard them by `expiresAt`. Core does not persist or transmit
context, decisions, events, traces, or memories. Runtime audit traces are
`in_memory_only` contract objects; a future persistent audit store would need a
separate policy-controlled design.

## Non-Goals

- Capturing screen, microphone, camera, chat, or device data.
- Authorizing or executing actions.
- Sending messages, issuing network requests, or running system commands.
- Reading environment variables, files, OS keychains, logs, model prompts,
  ambient context, or memory raw content to obtain API keys or credentials.
- Storing, brokering, decrypting, returning, or managing secret material.
- Defining provider-specific integrations or concrete storage.

Domain-specific behavior belongs in its owning package. Composition and
user-visible consent controls belong in an application layer.
