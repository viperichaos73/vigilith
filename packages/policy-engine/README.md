# @vigilith/policy-engine

The mandatory authorization boundary for every proposed Vigilith action.

## Responsibilities

- Evaluate active permission grants, action risk, scope, and constraints.
- Return `blocked`, `requires_confirmation`, or `allowed` with a clear reason.
- Create narrowly scoped confirmation requests and validate fresh, exact,
  revocable confirmation receipts as reevaluation evidence only.
- Issue a confirmation receipt from a matching confirmation request and an
  explicit approved UI intent without executing the proposed action.
- Treat unknown or unclassified action inputs and stale authorization
  conservatively.

No executor may bypass this package. Perception, context, decision, UI, and
router components may submit requests or display decisions, but only an
`allowed` decision from the policy engine can authorize downstream dispatch.
The policy engine evaluates authorization; it does not perform the action.

## Trust Boundary

`DefaultPolicyEngine` accepts provider-neutral action rules and permission
grant metadata. It uses the risk, impact, data-sensitivity, data-boundary,
retention, and policy-outcome vocabulary exported by
`@vigilith/permissions`. A policy rule declares the action scope, maximum
sensitivity, data boundary, and retention it permits; a grant binds scope,
purpose, maximum sensitivity, data boundary, and retention. The engine blocks
unknown actions and rules, mismatches, malformed requests, and missing,
expired, future, or revoked grants.

`RiskLevel` is closed over `low`, `medium`, `high`, and `critical`.
`unknown` and `unclassified` are not risk values. Unknown action kinds and
malformed requests fail closed with `blocked`; where audit metadata needs a
risk, the engine uses the `critical` safety floor rather than widening the
risk union.

High-risk, financial, external-communication, destructive, and
privacy-sensitive actions require confirmation. Confirmation requests and
receipts bind the action ID, kind, scope, purpose, risk, sensitivity, data
boundary, retention, impacts, request time, and short validity window.
Receipts must remain revocable and are rejected when expired, revoked,
mismatched, non-revocable, malformed, executable, effect-bearing, or
future-dated. Critical actions are blocked by default even when a receipt is
supplied.

`DefaultConfirmationReceiptIssuer` is the provider-neutral issuer contract for
the confirmation step. It accepts only a fresh `ConfirmationRequest` and an
`approve_confirmation_requested` UI intent whose action ID, kind, scope,
purpose, risk, sensitivity, data boundary, retention, impacts, request time,
and expiration exactly match the request. The approval intent must explicitly
carry `approvalDoesNotExecute: true` and `wouldExecuteAction: false`.

Issued receipts carry `approvalDoesNotExecute: true`,
`authorizesOnlyPolicyReevaluation: true`,
`executionRequiresSeparatePolicyEvaluation: true`, `wouldExecuteAction: false`,
and an empty `performedEffects` list. A receipt is only evidence that may be
attached to a later policy-engine reevaluation. It never directly authorizes
execution, never converts a protected action to `allowed`, and does not call an
adapter, executor, router, or action handler. Deny, revoke, pause, unknown,
stale, expired, malformed, and execution-shaped intents fail closed and return
no receipt.

`validateReceiptForPolicyReevaluation()` is a small provider-neutral helper for
checking receipt freshness, exact action metadata, revocation, and inert safety
flags before a caller attaches a receipt to evaluation context.
`isAllowedPolicyDecision()` is a provider-neutral helper for downstream
consumers. Core policy does not depend on an action router.

## Data And Retention

The engine evaluates metadata only. It does not inspect action payloads, retain
decisions or receipts, execute actions, access credentials, or contact external
systems. The default receipt issuer is pure and in-memory. A production
confirmation issuer must add authenticated user presence, revocation storage,
and tamper-resistant receipt issuance while preserving the exact-match and
non-execution contract.
