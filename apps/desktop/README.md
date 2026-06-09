# @vigilith/desktop

Framework-neutral placeholder for the future Vigilith desktop application.

## Current Responsibilities

- Describe a development-only app shell for consent, permission, ambient
  status, and audit views.
- Compose a kernel preview shell contract from `DesktopAppShellModel`, the
  synthetic agent-kernel inspector model, and the core runtime readiness gates.
- Construct a complete synthetic ambient flow for product demonstrations.
- Expose a runtime placeholder that explicitly blocks real sensing and action
  capabilities.
- Publish a `DesktopRuntimeBoundaryModel` with explicit `synthetic`,
  `preview`, `real_unavailable`, `paused`, and `blocked` states.
- Publish the current preview surface as `interactive`, `agent_kernel`, or
  `synthetic`.
- Treat the core runtime readiness gates for real sensing, model invocation,
  adapter I/O, persistent memory, and action execution as required entry
  contracts before any real runtime work can be accepted.
- Publish a shell-level safety disclosure that says synthetic state is the only
  source and real sensing, real adapter I/O, or real action execution is
  unavailable.
- Keep the future pause, permission review, and audit review controls visible
  as inert UI intents.
- Model paused, active, preview, revoked, and blocked shell states while
  keeping safety controls visible.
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

`createDesktopKernelPreviewShell` is the current framework-neutral kernel
preview shell contract. It combines the app shell with
`mockAgentKernelInspectorModel` and a readiness summary derived from
`createRuntimeReadinessGates`. The contract exposes `currentPreviewSurface`,
`runtimeBoundary`, `canExecuteActions: false`, and a combined
`canAcceptFutureWork` that is true only if both the desktop runtime boundary
and the core readiness gates accept future work. Because the real capability
gates remain unavailable by default, the composed kernel preview shell fails
closed even when the desktop boundary can accept synthetic fixture or
preview-only work.

The kernel preview controls are all `emit_intent_only`. Approval controls
remain disabled, `approvalDoesNotExecute: true`, and
`wouldExecuteAction: false`; pause, revoke, and blocked states stop future
work without granting authority to collect data, call a model, call adapters,
persist sensitive data, transmit data, use filesystem/shell/network APIs, or
execute actions.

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
