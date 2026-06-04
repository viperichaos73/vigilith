# @vigilith/permissions

Provider-neutral permission scopes, action risk classification, and conservative
default confirmation rules.

## Responsibilities

- Describe action kinds and the permission scope each action needs.
- Classify known action kinds as `low`, `medium`, `high`, or `critical`.
- Export the shared risk, policy-outcome, data-sensitivity, data-boundary, and
  action-impact vocabulary used by policy rules, grants, requests, and
  confirmations.
- Identify financial, external-communication, destructive, and
  privacy-sensitive impacts that always require confirmation.
- Decide whether an action may run automatically under a supplied policy.
- Default unknown or unclassified actions, missing policy entries, scope mismatches,
  sensitivity-ceiling mismatches, and data-boundary mismatches to a
  non-automatic path.

## Trust Boundary

Inputs are proposed action metadata only: an action kind, permission scope,
and optional sensitivity and data-boundary claims. Outputs are risk and
confirmation judgments. Callers must evaluate the current policy immediately
before execution and must separately enforce `blocked` outcomes. A `true`
result from `requiresConfirmation` means the action must not run
automatically; confirmation does not override a `blocked` policy.

The default policy permits automatic handling only for narrow, local,
reversible mock or advisory actions. Persisting local memory is medium risk
and requires confirmation because retention changes the privacy boundary.
Destructive, financial, credential, external-communication, sensor, system,
supply-chain, and permission-changing actions require confirmation or are
blocked. Critical actions are blocked by default. Each default rule declares
its required scope, maximum sensitivity, data boundary, protected impacts, and
dangerous-action reasons.

`RiskLevel` is a closed union: `low`, `medium`, `high`, and `critical`.
`unknown` and `unclassified` are not risk levels. Integrations that receive an
unknown `ActionProposal` must fail closed before policy evaluation or submit a
policy request that evaluates to `blocked` under the critical safety floor.
`DataSensitivity` uses `highly_sensitive` with an underscore.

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
