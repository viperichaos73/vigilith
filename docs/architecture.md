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

The checklist for crossing from synthetic, mock-only, or dry-run contracts into
real sensing, desktop runtime, external adapter I/O, action execution, or
persistent encrypted memory is defined in
[security-readiness.md](security-readiness.md).

Audit UI may display policy outcomes with friendlier timeline labels such as
`asked` or `denied`, but the policy boundary uses only
`blocked`, `requires_confirmation`, and `allowed`. Presentation labels are not
authorization outcomes.

The current planner, capability, task-graph, and audit packages form a
Vigilith-native agent-kernel contract. They are not a Hermes/OpenClaw
integration, do not invoke a real model, and do not execute actions.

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
- `packages/policy-engine` is the mandatory authorization boundary.
- `packages/memory` stores and retrieves scoped, retention-aware memories.
- `packages/actions` defines provider-neutral action proposals, mock-only
  adapter manifests, and dry-run result contracts.
- `packages/action-router` maps proposals through a policy gate and records
  dry-run results. It never performs real actions and preserves
  `executed: false`.
- `packages/core` contains shared provider-neutral contracts, including the
  runtime audit trace summary model that stitches planner, task, action,
  policy, permission, and UI-intent records together.
- `packages/ui` defines framework-neutral interaction models.
- `apps/desktop` composes UI state with a desktop runtime boundary model. It
  has no Electron/Tauri integration, no OS API integration, no real sensing,
  no real adapter I/O, no real action execution, and controls that emit intents
  only.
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

The development UI boundary for inspecting this flow, including the static
synthetic HTML fixture, local interactive dev UI shell, scenario browser, and
intent log expectations, is documented in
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
dry-run action routing, runtime audit traces, synthetic UI/audit models, a
reusable synthetic e2e runner, a generated local synthetic dev UI fixture, a
local interactive dev UI shell, a scenario browser model, a desktop placeholder
shell, explicit desktop runtime boundary contracts, mock-only adapter
manifests, and synthetic examples.

Not implemented today: real observation, account connection, storage of
sensitive context, model invocation, external I/O, production desktop
integration, confirmation UI, or action execution.

The next intended sequence is confirmation UI, then real capability adapters
that satisfy [security-readiness.md](security-readiness.md) and plug into the
already documented permission, policy, retention, revocation, and audit
boundaries.
