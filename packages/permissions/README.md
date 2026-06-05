# @vigilith/permissions

Provider-neutral permission scopes, permission lifecycle records, action risk
classification, and conservative default confirmation rules.

## Responsibilities

- Describe action kinds and the permission scope each action needs.
- Classify known action kinds as `low`, `medium`, `high`, or `critical`.
- Export the shared risk, policy-outcome, data-sensitivity, data-boundary, and
  retention vocabulary used by policy rules, grants, requests, and
  confirmations.
- Define the provider-neutral permission lifecycle states: `requested`,
  `granted`, `denied`, `revoked`, and `expired`.
- Provide helpers for creating requests, granting or denying requests, revoking
  and expiring grants, and evaluating whether a grant is active for a request.
- Identify financial, external-communication, destructive, and
  privacy-sensitive impacts that always require confirmation.
- Decide whether an action may run automatically under a supplied policy.
- Default unknown or unclassified actions, missing policy entries, scope mismatches,
  sensitivity-ceiling mismatches, data-boundary mismatches, and retention
  mismatches to a non-automatic path.

## Trust Boundary

Inputs are proposed action and permission metadata only: an action kind,
permission scope, purpose, sensitivity ceiling, data boundary, retention, and
ISO 8601 lifecycle timestamps. Outputs are lifecycle records, grant evaluation
results, risk judgments, and confirmation judgments. Callers must evaluate the
current policy immediately before execution and must separately enforce
`blocked` outcomes. A `true` result from `requiresConfirmation` means the
action must not run automatically; confirmation does not override a `blocked`
policy.

The default policy permits automatic handling only for narrow, local,
reversible mock or advisory actions. Persisting local memory is medium risk
and requires confirmation because retention changes the privacy boundary.
Destructive, financial, credential, external-communication, sensor, system,
supply-chain, and permission-changing actions require confirmation or are
blocked. Critical actions are blocked by default. Each default rule declares
its required scope, maximum sensitivity, data boundary, maximum retention,
protected impacts, and dangerous-action reasons.

`RiskLevel` is a closed union: `low`, `medium`, `high`, and `critical`.
`unknown` and `unclassified` are not risk levels. Integrations that receive an
unknown `ActionProposal` must fail closed before policy evaluation or submit a
policy request that evaluates to `blocked` under the critical safety floor.
`DataSensitivity` uses `highly_sensitive` with an underscore.
`PermissionRetention` is a closed union: `do_not_store`, `session`, and
`expires_at`.

A permission request or grant binds purpose, scope, maximum sensitivity, data
boundary, retention, and lifecycle timestamps. An active grant matches a
request only when the grant is already active, not expired, not revoked, and
covers the request's exact purpose, exact scope, sensitivity ceiling, exact data
boundary, and retention boundary. Future, malformed, expired, revoked, or
mismatched grants are rejected by
`evaluatePermissionGrantForRequest()` and
`isPermissionGrantActiveForRequest()`.

This package classifies proposed actions; it does not authorize execution.
Callers must submit every proposed action to `@vigilith/policy-engine`, and
only its `allowed` outcome can authorize a downstream router.

## Data And Retention

This package does not inspect action payloads, access sensors or credentials,
send data, persist decisions, or retain sensitive context. It has no provider
or third-party dependencies.

## Non-Goals

- Executing actions or granting permissions.
- Capturing real screen, camera, microphone, message, or device data.
- Replacing the mandatory policy-engine evaluation and user-visible consent
  flow.
