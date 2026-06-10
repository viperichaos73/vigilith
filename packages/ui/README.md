# @vigilith/ui

Framework-neutral presentation contracts for Vigilith user experiences.

## Responsibilities

- Define permission panel, context snapshot, intervention, policy decision,
  confirmation review, receipt preview, dry-run action, ambient status, and
  audit timeline view models.
- Define a framework-neutral UI intent log model for approve, deny, revoke,
  pause, resume, and development scenario-selection intents.
- Define a framework-neutral UI-intent-to-runtime boundary helper that returns
  local-only, blocked, or dry-run results without connecting to a runtime.
- Keep safety-critical explanations visible and consistent.
- Represent UI intents without granting authority to execute them, including
  denial, approval, revocation, and pause requests.
- Provide synthetic, local-only mock state for UI development and tests.
- Carry a `SafetyBoundaryModel` so development renderers can visibly state that
  real sensing and real action execution are unavailable.
- Render an existing synthetic `UiStateModel` to static local HTML or a local
  interactive development shell without adding a runtime, adapter, or action
  execution path.
- Define an agent-kernel inspector view model for planner draft, capability
  lookup, task graph nodes, policy/dry-run result, and runtime audit trace
  summary, plus an inert static HTML renderer for local synthetic fixtures.
- Define a provider-neutral runtime readiness dashboard view model and inert
  static HTML renderer over the core runtime readiness gates.
- Provide a framework-neutral development UI state machine for local scenario
  selection, permission lifecycle review, confirmation review, pause/resume
  controls, and audit updates.
- Allow a future Tauri or Electron app to choose its own rendering framework.

## Trust Boundary

This package contains serializable presentation data only. UI intents are
requests that must be routed through the policy engine before any future
execution. A rendered confirmation is not itself authorization.

The bundled `mockUiState` uses synthetic content, keeps real sensors in a
`not_requested` state, performs no persistence or network communication, and
must not be treated as evidence that a capability exists. It also marks context
snapshots as not containing raw sensitive content.

View models preserve the reasoning chain from grants and minimized context to
an intervention suggestion, policy decision, confirmation review, dry-run
result, and explainable audit timeline. Pause, permission, confirmation,
revocation, and audit controls remain presentation intents and never grant
execution authority.

`UiIntentLogModel` records UI choices as audit-friendly, framework-neutral
presentation data. Each `UiIntentLogItem` carries `occurredAt`, an intent type,
stable related ids, a minimized summary, and
`sensitiveDetailsRedacted: true`. Approval log entries additionally carry
`approvalDoesNotExecute: true` and `wouldExecuteAction: false`. The intent log
does not create confirmation receipts, execute actions, persist authority, or
call adapters; it only preserves the user's visible UI intent for review.
Revoke and pause intents remain visible as pending UI intents until the owning
permission system or runtime confirms the actual state change.

`evaluateUiIntentRuntimeBoundary` is the framework-neutral boundary contract
between UI intents and any future runtime owner. It accepts unknown input so
malformed or unrecognized intents fail closed, and it returns only
`local_only`, `blocked`, or `dry_run` dispositions. Approve confirmation and
approve-once permission responses return `requires_runtime_policy_evaluation`
and `local_intent_recorded` without creating a real confirmation receipt.
Revoke, pause, and resume intents return blocked/local-only boundary records
that say the future runtime or permission system must handle the actual state
change. Every result keeps `confirmationReceiptCreated: false`,
`actionExecuted: false`, `adapterCalled: false`, `executorCalled: false`,
`performedEffects: []`, and no sensitive persistence or transmission.

Permission prompts explicitly model denial, one-time approval labels,
post-grant revocation, local-only data destinations, and the fact that approval
does not execute an action. Renderers should keep the deny path at the same
prominence as approval in development and production surfaces.

Confirmation reviews explicitly model `allowed`, `requires_confirmation`, and
`blocked` policy outcomes as UI states. The review model keeps deny, approve,
revoke, and pause controls visible as `emit_intent_only` controls with
`wouldExecuteAction: false`. A blocked review cannot be turned into execution
by the UI, and a required-confirmation review can only preview a receipt.

`ConfirmationReceiptPreviewModel` is a display contract for the receipt that a
future confirmation issuer might record after separate validation. It is
marked `previewOnly`, `approvalDoesNotExecute`, `wouldExecute: false`, and
`executionRequiresSeparatePolicyEvaluation`, so an approval response cannot be
mistaken for action execution.

`renderSyntheticDevUiHtml` is a development renderer for local inspection of an
existing `UiStateModel`. It emits inert static HTML, includes no scripts, and
must continue to show "synthetic fixtures only", "no real sensing", "no real
action execution", and "approval does not execute" in the generated page.

`AgentKernelInspectorModel` is a framework-neutral presentation contract for
debugging the dry-run agent-kernel chain. It displays planner draft metadata,
provider-neutral capability lookup results, task graph nodes, policy/dry-run
result, model invocation preview rows, and runtime audit trace summary. The
model and renderer are
synthetic/dry-run only: `realRunnerConnected`, `realSensingAvailable`,
`modelInvocationAllowed`, `adapterInvocationAllowed`,
`actionExecutionAllowed`, `remoteTransmissionAllowed`, and
`sensitivePersistenceAllowed` are all `false`. Review controls are disabled
`emit_intent_only` controls with `approvalDoesNotExecute: true` and
`wouldExecuteAction: false`.

`ModelInvocationPreviewAuditModel` is a provider-neutral UI/audit preview for
future model invocation states. It can display `disabled`, `unavailable`,
`mock-only`, `awaiting_policy`, and `blocked` rows with provider-neutral ids,
policy outcome, redaction status, retention, data boundary, and future adapter
target readiness evidence. It is not a model response: `apiKeyRead`,
`processEnvRead`, `networkCalled`, `sdkAvailable`, `sdkLoaded`, `sdkInvoked`,
`modelInvocationAvailable`, `rawPromptIncluded`, `fullContextIncluded`,
`modelInvocationPerformed`, and `externalIo` are always `false`.
`approvalBoundary` states that approval does not invoke a model or execute an
action, and preview rows never create receipts, call adapters, call executors,
or record performed effects.

`renderAgentKernelInspectorHtml` emits inert static HTML for local inspection
of `AgentKernelInspectorModel`. It includes no scripts and must continue to
show "synthetic/dry-run data only", "synthetic fixtures only", "no sensing",
"no adapter", "no model", "no execution", and "approval does not execute".
The checked-in `examples/local-agent-kernel-inspector/index.html` fixture is a
snapshot rendered from the integration-contract synthetic runner-derived
inspector model and is not a live runner, model bridge, adapter bridge,
permission authority, confirmation issuer, or executor.

`RuntimeReadinessDashboardViewModel` is a framework-neutral presentation
contract for `@vigilith/core` runtime readiness gates. It displays the five
required capability gates: `real_sensing`, `model_invocation`, `adapter_io`,
`persistent_memory`, and `action_execution`. Each gate shows
`readinessStatus`, `canAcceptFutureWork`, missing requirements, visible
controls, policy requirements, audit requirements, and retention requirements.
It also renders each gate's milestone map from `unavailable` through
`contract_ready`, `ui_ready`, `policy_ready`, `audit_ready`, and
`integration_ready`, including the next missing critical milestone conditions
so product surfaces can show what is still missing. The default model from
`createRuntimeReadinessGates()` renders every gate as unavailable, milestone
incomplete, and unable to accept future work. The dashboard also models pause,
revoke, and blocked states as fail-closed summaries with
`canAcceptFutureWork: false` for every gate.

`renderRuntimeReadinessDashboardHtml` emits inert static HTML for local review
of the dashboard view model. It includes no scripts, connects no provider,
adapter, sensor, memory store, model, desktop framework, or executor, and does
not persist sensitive content or transmit data. The checked-in
`examples/local-readiness-dashboard/index.html` fixture is a snapshot of this
renderer over `createRuntimeReadinessGates()`.

## Development UI State Machine

`createDevUiStateMachineState` and `applyDevUiIntent` define a pure,
framework-neutral reducer for local development UI state. It is intended for
app shells, storybook-like fixtures, and tests that need to exercise consent
and confirmation screens without connecting to a runtime.

The state machine models permission lifecycle states as
`requested`, `granted`, `denied`, `revoked`, and `expired`, matching the
provider-neutral permissions lifecycle vocabulary. It also models confirmation
review outcomes as `allowed`, `requires_confirmation`, or `blocked`, with
`policyOutcomeToUiState` used for presentation state.

Supported development intents are `approve`, `deny`, `revoke`, `pause`,
`resume`, and `select_scenario`. These intents only update local UI state and
the local audit list. They do not call adapters, route actions, persist
sensitive data, transmit data, issue real confirmation receipts, or execute
actions. The top-level state, confirmation review state, and audit records keep
`approvalDoesNotExecute: true`; action-like surfaces keep `wouldExecute: false`,
`performedEffects: []`, `confirmationReceiptIssued: false`, and `receiptId:
null`.

The reducer fails closed. Malformed intents, unknown scenario IDs, target ID
mismatches, attempts to approve blocked reviews, attempts to revoke non-granted
permissions, or attempts to resume a blocked review move the local UI into a
blocked state and append a redacted audit item explaining why.

## Interactive Dev Shell

`renderInteractiveDevUiShellHtml` is a zero-dependency local development shell
for the same `UiStateModel`. Its script only changes in-page demo state and
appends local `UiIntent` log entries. It does not call network, storage,
desktop, sensing, provider-adapter, or action-execution APIs, and approval
still does not execute.

## Outcome And Risk Vocabulary

`PolicyDecisionModel.outcome` is a core UI contract and uses the shared
authorization vocabulary: `allowed`, `requires_confirmation`, or `blocked`.
The audit timeline keeps presentation outcomes such as `asked` and `denied`
for user-facing readability only. Use `policyOutcomeToAuditOutcome` when a
policy decision needs to be shown in an audit item.

`ConfirmationReviewModel.policyOutcomeUiState` maps the same authorization
outcomes into confirmation UI states: `allowed_without_confirmation`,
`requires_confirmation`, or `blocked_by_policy`. Use
`policyOutcomeToUiState` when a policy decision needs to be shown in a
confirmation/review surface.

`CoreRiskLevel` is the closed core risk vocabulary:
`low`, `medium`, `high`, or `critical`. `UiRiskLevel` also permits `unknown`,
but only as a display fallback for incomplete development state. Policy and
permission contracts should emit a `CoreRiskLevel` before execution is even
considered.

`CoreSensitivityLevel` is the context sensitivity vocabulary used by UI
snapshots: `public`, `personal`, `sensitive`, or `highly_sensitive`. The
synthetic UI state reports only a maximum sensitivity summary and keeps
`rawSensitiveContentIncluded` set to `false`.

## Public API

- `ConsentStatus`
- `SafetyBoundaryModel`
- `PermissionPanelModel` and `PermissionPromptModel`
- `AmbientStatusModel` and `ContextSnapshotModel`
- `InterventionSuggestionModel` and `PolicyDecisionModel`
- `ConfirmationReviewModel`, `ConfirmationReviewControlsModel`, and
  `ConfirmationReceiptPreviewModel`
- `DryRunActionModel`
- `AuditLogItem` and `AuditTimelineModel`
- `UiIntentLogModel`, `UiIntentLogItem`, `UiIntentLogEvent`, and
  `createUiIntentLog`
- `RuntimeIntentBoundaryResult` and `evaluateUiIntentRuntimeBoundary`
- `CoreRiskLevel`, `UiRiskLevel`, `CoreSensitivityLevel`, `PolicyOutcome`,
  `PolicyOutcomeUiState`, `policyOutcomeToAuditOutcome`, and
  `policyOutcomeToUiState`
- `UiStateModel`, `UiIntent`, and `UiIntentSink`
- `DevUiStateMachineState`, `DevUiIntent`, `DevUiPermissionLifecycleState`,
  `DevUiConfirmationReviewStateModel`, `createDevUiStateMachineState`,
  `applyDevUiIntent`, and `defaultDevUiScenarios`
- `AgentKernelInspectorModel` and related agent-kernel inspector view models
- `ModelInvocationPreviewAuditModel` and related model invocation preview
  view models
- `mockAgentKernelInspectorModel`
- `RuntimeReadinessDashboardViewModel` and related readiness dashboard view
  models
- `runtimeReadinessDashboardCapabilities`
- `runtimeReadinessDashboardMilestoneStages`
- `createRuntimeReadinessDashboardViewModel`
- `mockUiState`
- `renderSyntheticDevUiHtml`
- `renderInteractiveDevUiShellHtml`
- `renderAgentKernelInspectorHtml`
- `renderRuntimeReadinessDashboardHtml`

This package contains no desktop shell and performs no sensing or actions.
