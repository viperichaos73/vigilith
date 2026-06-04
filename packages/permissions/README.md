# @vigilith/permissions

Provider-neutral permission scopes, action risk classification, and conservative
default confirmation rules.

## Responsibilities

- Describe action kinds and the permission scope each action needs.
- Classify known action kinds as `low`, `medium`, `high`, or `critical`.
- Decide whether an action may run automatically under a supplied policy.
- Default unknown actions, missing policy entries, and scope mismatches to a
  non-automatic path.

## Trust Boundary

Inputs are proposed action metadata only: an action kind and a permission
scope. Outputs are risk and confirmation judgments. Callers must evaluate the
current policy immediately before execution and must separately enforce
`blocked` outcomes. A `true` result from `requiresConfirmation` means the
action must not run automatically; confirmation does not override a `blocked`
policy.

The default policy permits automatic handling only for narrow, local,
reversible mock or advisory actions. Destructive, financial, credential,
external-communication, sensor, system, supply-chain, and permission-changing
actions require confirmation or are blocked.

## Data And Retention

This package does not inspect action payloads, access sensors or credentials,
send data, persist decisions, or retain sensitive context. It has no provider
or third-party dependencies.

## Non-Goals

- Executing actions or granting permissions.
- Capturing real screen, camera, microphone, message, or device data.
- Replacing the mandatory policy-engine evaluation and user-visible consent
  flow.
