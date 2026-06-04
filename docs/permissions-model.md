# Permissions Model

Permissions are capabilities granted by the user, not assumptions made by an
agent. Every observation and action must be attributable to an active grant.

## Grant Shape

A permission grant should eventually identify:

- the capability being granted;
- the resource or scope it covers;
- which component may use it;
- whether it is one-time, session-bound, or persistent;
- its expiration and revocation state;
- allowed data destinations and retention;
- the purpose, maximum sensitivity, and data boundary;
- the maximum action risk that can run without confirmation.

An active grant matches only when its scope, purpose, sensitivity ceiling, and
data boundary all cover the request. Expired, revoked, future-dated, or
mismatched grants are rejected.

`@vigilith/permissions` owns the provider-neutral vocabulary for action risk,
action impact, data sensitivity, data boundary, and policy outcome.
`@vigilith/policy-engine` uses the same vocabulary when evaluating grants,
policy rules, confirmation requests, and confirmation receipts:

- `RiskLevel`: `low`, `medium`, `high`, `critical`.
- `DataSensitivity`: `public`, `personal`, `sensitive`,
  `highly_sensitive`.
- `DataBoundary`: `local_ephemeral`, `local_persistent`, `external`.
- `PolicyOutcome`: `blocked`, `requires_confirmation`, `allowed`.
- `ActionImpact`: `financial`, `external_communication`, `destructive`,
  `privacy_sensitive`.

`unknown` and `unclassified` are not risk levels. They represent missing or
untrusted classification and must fail closed through validation, the policy
engine, or the action router safety floor.

## Action Outcomes

The policy engine returns one of three outcomes:

- `blocked`: the action is prohibited.
- `requires_confirmation`: explicit user confirmation is required.
- `allowed`: the action may proceed within the stated constraints.

These names are the stable authorization outcomes. UI audit logs may present
them as friendlier labels such as `denied`, `asked`, or `allowed`, and legacy
policy-source adapters may map `deny`, `ask`, and `allow` into the canonical
names, but those labels are presentation or adapter mapping only.

## Default Risk Guidance

Low-risk actions are local, reversible, narrow, and do not communicate
externally. High-risk actions include destructive changes, purchases, messages
sent as the user, credential access, permission changes, sensitive data
transmission, and physical-device control.

Medium-risk retained-state changes require confirmation unless a narrower
policy blocks them. High-risk actions and actions marked financial,
external-communication, destructive, or privacy-sensitive always require
confirmation. Critical actions are blocked by default, including payments,
credential/token access or use, shell execution, system-setting changes, and
permission changes.

Unknown actions or scopes are invalid policy inputs. They are assigned the
`critical` safety floor for audit metadata and return `blocked`; the
`RiskLevel` union is not widened with `unknown`. Policy evaluation must happen
immediately before execution so stale authorization cannot be reused.

## Observation And Context

Perception and context currently accept only synthetic/mock inputs. Observation
and context sensitivity uses the same `highly_sensitive` spelling as
policy-memory. Observations require a `permissionGrantId`, purpose, source,
expiry, and sensitivity. Payload references are omitted by default and must not
be used in the synthetic end-to-end flow.

Context snapshots contain minimized summaries and metadata only. They do not
retain raw screen, message, audio, credential, token, full-prompt, or payload
content. Each snapshot records included and omitted context so a user-visible
audit model can explain why data was used or left out.

## Actions And Dry Runs

Every action proposal must be evaluated by the policy engine or a policy-gate
adapter before the action router records a result. The router never executes
real actions; it only produces dry-run plans/results with `executed: false`.
Mock-only adapter manifests declare `mock_only`, `dry_run_only`,
`policyRequired`, and no bypass. Unknown, unclassified, stale, insufficiently
scoped, high-risk, external, destructive, financial, credential, and
privacy-sensitive proposals cannot auto-execute.

## Confirmation UI

Permission and confirmation UI must keep denial and revocation visible.
Approval of a prompt is not execution: desktop/UI models expose
`canDeny`, `canRevokeAfterGrant`, and `approvalDoesNotExecute` so review state
cannot be confused with action authority.

## Visibility and Revocation

The future desktop app must show active sensors, integrations, pending
confirmations, recent actions, and an immediate pause control. Revocation must
stop future collection or execution and trigger applicable retention cleanup.
