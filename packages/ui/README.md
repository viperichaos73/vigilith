# @vigilith/ui

Framework-neutral presentation contracts for Vigilith user experiences.

## Responsibilities

- Define permission panel, context snapshot, intervention, policy decision,
  dry-run action, ambient status, and audit timeline view models.
- Keep safety-critical explanations visible and consistent.
- Represent UI intents without granting authority to execute them.
- Provide synthetic, local-only mock state for UI development and tests.
- Carry a `SafetyBoundaryModel` so development renderers can visibly state that
  real sensing and real action execution are unavailable.
- Render an existing synthetic `UiStateModel` to static local HTML for
  development review without adding a runtime, adapter, or action execution
  path.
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
an intervention suggestion, policy decision, dry-run result, and explainable
audit timeline. Pause, permission, revocation, and audit controls remain
presentation intents and never grant execution authority.

Permission prompts explicitly model denial, one-time approval labels,
post-grant revocation, local-only data destinations, and the fact that approval
does not execute an action. Renderers should keep the deny path at the same
prominence as approval in development and production surfaces.

`renderSyntheticDevUiHtml` is a development renderer for local inspection of an
existing `UiStateModel`. It emits inert static HTML, includes no scripts, and
must continue to show "synthetic fixtures only", "no real sensing", "no real
action execution", and "approval does not execute" in the generated page.

## Outcome And Risk Vocabulary

`PolicyDecisionModel.outcome` is a core UI contract and uses the shared
authorization vocabulary: `allowed`, `requires_confirmation`, or `blocked`.
The audit timeline keeps presentation outcomes such as `asked` and `denied`
for user-facing readability only. Use `policyOutcomeToAuditOutcome` when a
policy decision needs to be shown in an audit item.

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
- `DryRunActionModel`
- `AuditLogItem` and `AuditTimelineModel`
- `CoreRiskLevel`, `UiRiskLevel`, `CoreSensitivityLevel`, `PolicyOutcome`, and
  `policyOutcomeToAuditOutcome`
- `UiStateModel`, `UiIntent`, and `UiIntentSink`
- `mockUiState`
- `renderSyntheticDevUiHtml`

This package contains no desktop shell and performs no sensing or actions.
