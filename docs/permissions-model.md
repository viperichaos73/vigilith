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
- the maximum action risk that can run without confirmation.

## Action Outcomes

The policy engine returns one of three outcomes:

- `deny`: the action is prohibited.
- `ask`: explicit user confirmation is required.
- `allow`: the action may proceed within the stated constraints.

## Default Risk Guidance

Low-risk actions are local, reversible, narrow, and do not communicate
externally. High-risk actions include destructive changes, purchases, messages
sent as the user, credential access, permission changes, sensitive data
transmission, and physical-device control.

Unknown risk is treated as high risk. Policy evaluation must happen immediately
before execution so stale authorization cannot be reused.

## Visibility and Revocation

The future desktop app must show active sensors, integrations, pending
confirmations, recent actions, and an immediate pause control. Revocation must
stop future collection or execution and trigger applicable retention cleanup.
