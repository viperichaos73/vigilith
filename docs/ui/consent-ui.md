# Consent UI

Consent UI makes each capability grant visible, understandable, and revocable.
It must never imply that installation or opening the desktop app grants sensor
or action permissions.

## Consent-First Principles

- Show capability state before showing any ambient result that depends on it.
- Identify the exact grant used by each context snapshot and suggestion.
- Keep scope, destination, retention, expiration, and revocability visible.
- Treat denial, expiration, and revocation as normal product states.
- Never convert a permission prompt response directly into action execution.
- Clearly label synthetic and development-only grants.

## Required Information

- Human-readable capability label and exact scope
- Current state: not requested, pending, granted, denied, revoked, or expired
- Data destinations and retention summary
- Grant and expiration timestamps when applicable
- A visible revocation path

Permission prompts must explain why a capability is requested, its
consequences, risk, destinations, retention, and whether approval is one-time.
Denial must remain a clear, first-class option. Prompts must also expose that a
grant can be revoked and that approval does not execute the proposed action.

## Confirmation Review

Confirmation UI reviews proposed actions after policy evaluation. It must show
the canonical policy outcome as one of three UI states:

- `allowed` -> `allowed_without_confirmation`
- `requires_confirmation` -> `requires_confirmation`
- `blocked` -> `blocked_by_policy`

The review surface must keep deny, approve, revoke, and pause paths visible.
Those controls are UI intents only. They must not call an adapter, router, or
executor directly, and they must expose that they would not execute an action.

Approval may preview the confirmation receipt that a future confirmation issuer
could record, but the preview is not execution. Receipt previews must show the
action id, request id, scope, purpose, risk, sensitivity, data boundary,
impacts, expiration, revocability, and the fact that approval does not execute.
Any future execution still requires a fresh policy evaluation and an execution
path outside `packages/ui`.

When a runtime owns a real confirmation step, it may pass a policy-engine
`ConfirmationRequest` and an explicit approved UI intent to
`DefaultConfirmationReceiptIssuer`. The approved intent must exactly match the
request's action id, kind, scope, purpose, risk, sensitivity, data boundary,
retention, impacts, request timestamp, and expiration. It must also state
`approvalDoesNotExecute: true` and `wouldExecuteAction: false`.

The issuer returns only a receipt that may be attached to later policy
reevaluation context. The receipt must be fresh, expiring, revocable, exact to
the confirmed request, and marked
`approvalDoesNotExecute: true`, `authorizesOnlyPolicyReevaluation: true`,
`executionRequiresSeparatePolicyEvaluation: true`, and
`wouldExecuteAction: false` with `performedEffects: []`. It must not execute
the action, call an adapter or executor, or record performed effects. A valid
receipt is reevaluation evidence only: it must never directly authorize
execution, and it must never convert a protected action into `allowed` unless
the current policy independently allows that action without confirmation.
Stale, expired, revoked, mismatched, or malformed receipts fail closed during
reevaluation. Deny, revoke, pause, unknown, expired, stale, malformed,
mismatched, or executable-looking intents fail closed and produce no receipt.

Blocked confirmations must not offer an executable approval path. They may
still show denial, revocation, and pause controls so the user can understand
and unwind state without implying that policy can be bypassed.

## Safety Boundary

Rendering a prompt or receiving a UI response does not authorize execution. UI
responses are intents that must be validated against current grants and routed
through the policy engine. Unknown or stale permission state must not be shown
as granted.

`packages/ui` exposes a framework-neutral UI-intent-to-runtime boundary helper
for this contract. It accepts `UiIntent`-shaped input and returns only
`local_only`, `blocked`, or `dry_run` results. Approve confirmation intents and
approve-once permission responses are local intent records that require future
runtime policy evaluation; they must not create real confirmation receipts.
Malformed or unknown intents fail closed before any runtime, adapter, or
executor is called.

The permission review and revocation entry points must remain visible in
paused, active, review-required, and blocked states. Revocation must be
represented as an intent until the owning permission system confirms it.
Pause must likewise remain an intent until the owning runtime confirms that
collection and action processing have stopped.

The current `packages/ui` mock state keeps screen, camera, and microphone access
in `not_requested` state, uses synthetic local-only data, and carries a safety
boundary saying no real sensing or real action execution is available. Its
confirmation reviews cover allowed, requires-confirmation, and blocked policy
outcomes, including a high-risk action that requires confirmation but still
does not execute.
