# Architecture

Vigilith separates sensing, understanding, deciding, authorizing, and acting so
that no model or integration receives unchecked authority.

## Intended Flow

```text
services + adapters
        |
        v
   perception -> event-detector -> context-engine -> decision-engine
                                                     |
                                                     v
                                           capability-registry
                                                     |
                                                     v
                                           task-graph-runtime
                                                     |
                                                     v
                                                policy-engine
                                                     |
                        blocked / requires_confirmation / allowed
                                                     |
                                                     v
                                          dry-run action-router
                                                     |
                                                     v
                                    core runtime-audit-trace summary
```

The desktop app will host user-visible consent, status, confirmation, and
audit interfaces. Memory is available to context and decision components only
through explicit scopes and retention rules.

`apps/desktop` currently exposes only framework-neutral boundary contracts.
Its runtime boundary states are `synthetic`, `preview`, `real_unavailable`,
`paused`, and `blocked`. `synthetic` can accept fixture work only, `preview`
can accept preview-only work only, and neither can execute actions. The
`real_unavailable`, `paused`, `blocked`, and permission-revoked boundaries
fail closed and set `canAcceptFutureWork: false`.

The desktop kernel preview shell contract composes `DesktopAppShellModel`, the
agent-kernel inspector model, and a runtime readiness summary. It exposes the
current preview surface as `interactive`, `agent_kernel`, or `synthetic`, the
desktop runtime boundary, `canExecuteActions: false`, and a combined
`canAcceptFutureWork` that must align with both the desktop runtime boundary
and the core readiness gates. Active and preview surfaces may accept only
synthetic fixture or preview-only work at the desktop boundary, while paused,
revoked, and blocked surfaces fail closed. Since the real capability readiness
gates default to unavailable, the composed kernel preview shell remains
blocked from future real runtime work until the documented readiness
requirements are satisfied.

`packages/core` also publishes runtime readiness gates for
`real_sensing`, `model_invocation`, `adapter_io`, `persistent_memory`, and
`action_execution`. These gates are code-level contracts for the entry
conditions in [security-readiness.md](security-readiness.md): every gate
defaults to `readinessStatus: "unavailable"` and
`canAcceptFutureWork: false`, and reports missing requirements, visible
controls required, policy requirements, audit requirements, and retention
requirements. They also include provider-neutral milestone maps for
`unavailable`, `contract_ready`, `ui_ready`, `policy_ready`, `audit_ready`,
and `integration_ready`, exposing the next missing critical conditions without
making any real capability ready. Pause and revoke transitions always keep
`canAcceptFutureWork: false`.

The checklist for crossing from synthetic, mock-only, or dry-run contracts into
real sensing, model invocation, desktop runtime, external adapter I/O, action
execution, or persistent encrypted memory is defined in
[security-readiness.md](security-readiness.md).

Audit UI may display policy outcomes with friendlier timeline labels such as
`asked` or `denied`, but the policy boundary uses only
`blocked`, `requires_confirmation`, and `allowed`. Presentation labels are not
authorization outcomes.

The current planner, capability, task-graph, and audit packages form a
Vigilith-native agent-kernel contract. They are not a Hermes/OpenClaw
integration, do not invoke a real model, and do not execute actions.

The current model-provider boundary is API-ready but disabled. It can validate
redacted metadata and exercise noop/mock responses, but it does not read API
keys, read `process.env`, call provider SDKs, assemble prompts, send network
traffic, invoke models, persist prompts or outputs, or turn model output into
actions. OpenAI, Anthropic, Hermes, OpenClaw, and similar systems are future
adapter targets only; no current package claims support for them.

A future real model adapter must be composed outside core, in `adapters/` or
`services/`, and must satisfy the model invocation gate before it can run:
explicit permission grant, policy evaluation immediately before invoke,
redaction before the provider boundary, opaque credential reference only,
confirmation receipt when required, minimized audit, enforced retention,
failure-path tests, and third-party license audit.

## Boundaries

- `packages/core` contains shared provider-neutral contracts.
- `packages/perception` normalizes caller-supplied synthetic observations into
  bounded summaries and metadata. Payload references are omitted by default.
- `packages/event-detector` detects meaningful changes or situations.
- `packages/context-engine` assembles relevant, minimized context snapshots
  from summaries and metadata only.
- `packages/decision-engine` proposes whether and how to intervene and records
  plan-only drafts with explicit policy requirements.
- `packages/capability-registry` stores provider-neutral capability manifests
  that declare permission scope, purpose, risk floor, sensitivity, data
  boundary, retention, impacts, and policy requirements. It does not execute
  capabilities or store provider-specific runtime details.
- `packages/task-graph-runtime` turns planner output into auditable dry-run
  task graphs, validates declared capabilities and planner policy metadata, and
  keeps every node unexecuted with zero performed effects.
- `packages/model-provider` defines API-ready, provider-neutral model
  request/response contracts, future adapter manifests, mock-only adapter
  evaluation, redaction and policy metadata, and disabled/noop/mock providers.
  It rejects raw prompts, full context, secrets, tokens, credentials, and
  unredacted input, and every current response reports
  `modelInvocationPerformed: false`, `externalIo: false`, and
  `networkCalled: false`.
- `packages/policy-engine` is the mandatory authorization boundary.
- `packages/memory` stores and retrieves scoped, retention-aware memories and
  defines a contract-only persistent write boundary evaluator. It does not
  implement durable storage, file I/O, database access, encryption, embeddings,
  or key management.
- `packages/actions` defines provider-neutral action proposals, mock-only
  adapter manifests, and dry-run result contracts.
- `packages/action-router` maps proposals through a policy gate and records
  dry-run results. It never performs real actions and preserves
  `executed: false`.
- `packages/core` contains shared provider-neutral contracts, including the
  runtime audit trace summary model that stitches planner, task, action,
  policy, permission, and UI-intent records together, plus runtime readiness
  gates that keep real sensing, model invocation, adapter I/O, persistent
  memory, and action execution unavailable until their visible-control,
  policy, audit, retention, documentation, and test requirements are met.
- `packages/ui` defines framework-neutral interaction models.
- `apps/desktop` composes UI state, the agent-kernel inspector, runtime
  readiness gates, and a desktop runtime boundary model. It has no
  Electron/Tauri integration, no OS API integration, no real sensing, no model
  invocation, no real adapter I/O, no filesystem/shell/network execution, no
  real action execution, and controls that emit intents only.
- `services` expose local sensing or capability contracts.
- `adapters` isolate external systems and protocols.

## Synthetic E2E Contract

The current repository includes a reusable synthetic flow:

```text
mock permission grant
 -> synthetic observation
 -> event candidate
 -> minimized context snapshot
 -> planner draft
 -> capability lookup
 -> task graph dry run
 -> action proposal
 -> policy evaluation
 -> dry-run action result
 -> runtime audit trace summary
 -> UI/audit model
```

The flow is fixture-only. It does not read a real screen, microphone, camera,
message, token balance, device state, external service, or desktop framework.
It does not write raw screen/message/audio/credential/token/full-prompt data.
It reports real sensing and real action execution as unavailable, keeps data
local and ephemeral, and records zero performed effects. `shouldInterrupt` is
only a suggestion; it cannot authorize an action. Every action proposal must
pass through the policy engine or a fail-closed policy-gate adapter before the
dry-run router records a result.

The desktop runtime boundary adds an application-level guard around this
fixture flow. Pause, revocation, and blocked states prevent future runtime work
from being accepted; visible controls still emit intent records only and do not
change permissions, collect data, call adapters, or execute actions by
themselves.

The desktop kernel preview shell adds a presentation-level guard for inspecting
the agent-kernel chain inside the future shell. It reuses the synthetic
agent-kernel inspector and core readiness gates, keeps approval controls
intent-only, reports zero performed effects, and does not connect sensing,
adapter I/O, model invocation, persistence, filesystem, shell, network, or
action execution paths.

`@vigilith/integration-contract` exposes the planner-to-capability-to-task
graph portion of that chain as `runSyntheticAgentKernel()` and
`runSyntheticAgentKernelSummary()`. Those helpers stay within the same safety
boundary: synthetic metadata only, planner `planOnly`, capability
manifest-only lookup, task graph `dry_run`, in-memory runtime audit trace,
`policyEvaluationRequired: true`, `executed: false`, `performedEffects: 0`,
`rawSensitiveContentIncluded: false`, and zero invocation counts for model,
adapter, runtime, and executor paths.

The core runtime readiness gates add a capability-level guard around future
runtime work. Their milestone summaries make the route from `unavailable` to
`integration_ready` inspectable and show what must be satisfied next, but they
are not integrations and do not connect Tauri, Electron, operating-system
APIs, sensor APIs, model providers, adapter clients, persistent stores, or
executors. They make the required readiness state inspectable before any
application layer can replace a synthetic, mock-only, interface-only, or
dry-run boundary with a real one.

The development UI boundary for inspecting this flow, including the static
synthetic HTML fixture, local interactive dev UI shell, scenario browser, and
agent-kernel inspector fixture, and intent log expectations, is documented in
[dev/interactive-dev-ui.md](dev/interactive-dev-ui.md).

## Adapter Policy

Adapters contain Vigilith-owned compatibility contracts, not vendored
third-party implementations. High-risk or copyleft projects must remain behind
an independent-process, CLI, or external-service boundary. Every adapter README
records its audited license status and future integration requirements.

## Dependency Direction

Core domain packages must not depend on concrete adapters or services.
Composition belongs in an application layer such as `apps/desktop`. External
integrations implement contracts exposed by provider-neutral packages.

## Current State

Implemented today: provider-neutral contracts, deterministic mocks, policy
evaluation, confirmation request/receipt checks, planner drafts, fail-closed
capability manifest lookup, dry-run task-graph planning and dependency gating,
API-ready metadata-only disabled/noop/mock model provider contracts, dry-run
action routing, runtime audit traces, synthetic UI/audit models, reusable
synthetic e2e and agent-kernel runners, a generated local synthetic dev UI
fixture, a local interactive dev UI shell, a static agent-kernel inspector
fixture, a scenario browser model, a desktop placeholder shell, a desktop
kernel preview shell contract, explicit desktop runtime boundary contracts,
runtime readiness gates and milestone maps for real sensing, model invocation,
adapter I/O, persistent memory, and action execution, mock-only adapter
manifests, and synthetic examples.

Not implemented today: real observation, account connection, storage of
sensitive context, real model invocation, external I/O, production desktop
integration, confirmation UI, durable confirmation receipt storage, persistent
memory storage/encryption, or action execution.

The next intended sequence is confirmation UI, then real capability adapters
that satisfy [security-readiness.md](security-readiness.md) and plug into the
already documented permission, policy, retention, revocation, and audit
boundaries.
