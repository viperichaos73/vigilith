# @vigilith/desktop

Framework-neutral placeholder for the future Vigilith desktop application.

## Current Responsibilities

- Describe a development-only app shell for consent, permission, ambient
  status, and audit views.
- Construct a complete synthetic ambient flow for product demonstrations.
- Expose a runtime placeholder that explicitly blocks real sensing and action
  capabilities.
- Publish a `DesktopRuntimeBoundaryModel` with explicit `synthetic`,
  `preview`, `real_unavailable`, `paused`, and `blocked` states.
- Treat the core runtime readiness gates for real sensing, model invocation,
  adapter I/O, persistent memory, and action execution as required entry
  contracts before any real runtime work can be accepted.
- Publish a shell-level safety disclosure that says synthetic state is the only
  source and real sensing, real adapter I/O, or real action execution is
  unavailable.
- Keep the future pause, permission review, and audit review controls visible
  as inert UI intents.
- Model paused, active, review-required, and blocked shell states while keeping
  safety controls visible.
- Gate future runtime work through `workGate`: pause, revocation, and blocked
  states set `canAcceptFutureWork: false`.
- Publish security notes suitable for display in developer builds.

## Trust Boundary

No desktop framework has been selected or connected. This package does not
capture screens, access cameras or microphones, click, send messages, make
payments, delete files, change system settings, persist sensitive data, or
transmit data. It also does not read messages, audio, video, device state,
credentials, or token balances.

`createDesktopRuntimeBoundary` and `createDesktopRuntimePlaceholder` expose the
current runtime contract. All real capability flags are `false`, including
real sensing, real adapter I/O, real action execution, sensitive persistence,
and network transmission. The only acceptable non-blocked work kinds are
`synthetic_fixture` for `synthetic` state and `preview_only` for `preview`
state.

`real_unavailable`, `paused`, `blocked`, and permission-revoked boundaries
reject future runtime work. Pause uses `runtime_paused`, revocation uses
`permission_revoked`, blocked proposals use `policy_blocked`, and an
unconnected desktop runtime uses `real_runtime_unavailable`. None of these
states grants authority to collect data, call adapters, or execute actions.

`@vigilith/core` publishes `createRuntimeReadinessGates` for the real
capability categories the desktop app will eventually host:
`real_sensing`, `model_invocation`, `adapter_io`, `persistent_memory`, and
`action_execution`. Those gates default to `readinessStatus: "unavailable"`
and `canAcceptFutureWork: false`, and they report missing requirements,
visible controls required, policy requirements, audit requirements, and
retention requirements. Pause and revoke keep future work blocked. The gates
are pure contracts; they do not connect Tauri, Electron, operating-system
APIs, sensor APIs, providers, adapters, stores, or executors.

The shell accepts UI state supplied by a caller and returns a presentation
model. Its controls emit no real actions, and its `safetyDisclosure` must be
rendered wherever the placeholder shell is shown. Any future action proposal
must pass through the policy engine immediately before execution.

`createSyntheticAmbientDesktopDemo` links a mock grant, minimized context
snapshot, event candidate, policy decision, dry-run action, and explainable
audit timeline. It uses fixture data only, marks raw sensitive content as not
included, and always reports zero performed effects.

Permission prompts in the synthetic demo are explicit, deniable, and revocable.
Approving a mock review does not execute an action; it only produces an intent
that a future owner would still need to validate through permissions and policy.

## Development

```sh
pnpm --dir apps/desktop test
```
