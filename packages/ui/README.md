# @vigilith/ui

Framework-neutral presentation contracts for Vigilith user experiences.

## Responsibilities

- Define permission panel, context snapshot, intervention, policy decision,
  confirmation review, receipt preview, dry-run action, ambient status, and
  audit timeline view models.
- Keep safety-critical explanations visible and consistent.
- Represent UI intents without granting authority to execute them, including
  denial, approval, revocation, and pause requests.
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
an intervention suggestion, policy decision, confirmation review, dry-run
result, and explainable audit timeline. Pause, permission, confirmation,
revocation, and audit controls remain presentation intents and never grant
execution authority.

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
- `CoreRiskLevel`, `UiRiskLevel`, `CoreSensitivityLevel`, `PolicyOutcome`,
  `PolicyOutcomeUiState`, `policyOutcomeToAuditOutcome`, and
  `policyOutcomeToUiState`
- `UiStateModel`, `UiIntent`, and `UiIntentSink`
- `mockUiState`
- `renderSyntheticDevUiHtml`

This package contains no desktop shell and performs no sensing or actions.
