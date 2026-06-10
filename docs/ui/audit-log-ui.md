# Audit Log UI

The audit log explains what Vigilith proposed, what policy decided, and what
happened without exposing unnecessary sensitive context.

## Explainability Requirements

Every ambient intervention timeline must make it possible to answer:

- Which active, revocable grants were used?
- Which minimized context was included and intentionally omitted?
- Why was an intervention candidate created now?
- Which policy outcome and rule applied?
- Why was an action allowed, blocked, sent for review, or kept as a dry run?
- What effects, if any, actually occurred?

Related consent, context, event, policy, and action records should use stable
identifiers so the UI can show the full reasoning chain without duplicating raw
context.

## Required Information

- Timestamp and stable audit item identifier
- Category: consent, context, event, policy, action, or system
- Concise title and minimized summary
- Outcome: informational, allowed, asked, denied, or dry-run
- Risk level
- Visible indication that sensitive details were redacted
- Omission explanation when context was intentionally excluded

## UI Intent Log

The UI intent log is a framework-neutral audit model for visible UI choices,
including approve, deny, revoke, pause, resume, and development
select-scenario intents. It records intent only; it is not a confirmation
receipt store, action executor, adapter bridge, or permission authority.

Every intent log item must include:

- `occurredAt`
- `intentType`
- non-empty stable `relatedIds`
- minimized `summary`
- `sensitiveDetailsRedacted: true`

Approval intent entries must also state `approvalDoesNotExecute: true` and
`wouldExecuteAction: false`. Recording approval must not create a real
confirmation receipt, execute an action, or call an adapter. Future execution
still requires a fresh policy evaluation and the appropriate confirmation
receipt issued by the owning confirmation system.

Revoke, pause, and resume entries must remain visible in the intent log as UI
intents until the owning permission system or runtime confirms that the actual
permission or runtime state changed.

## Safety Boundary

Audit summaries must not contain raw screen content, messages, audio,
credentials, access tokens, full prompts, or other unnecessary sensitive data.
Context snapshots and audit entries must explain what was included and what was
omitted without showing the raw sensitive content. The log must distinguish
proposals, dry runs, denied actions, and executed actions so the UI never
overstates what happened.

The audit entry point must remain visible in paused, active, review-required,
and blocked states. A dry-run timeline must explicitly report zero performed
effects.

The current mock audit log contains synthetic dry-run records only and is held
in memory.

## Runtime Trace Projection

`RuntimeAuditTrace` in `@vigilith/core` can be summarized into
audit-timeline-compatible items for UI display. The projection should use
stable trace/event/permission/action ids, redacted summaries, canonical policy
snapshots, retention summaries, and dry-run status to explain the chain from
planner to task to action to visible UI intent.

The projection must keep authorization vocabulary and presentation vocabulary
separate. `TracePolicySnapshot.outcome` remains one of `blocked`,
`requires_confirmation`, or `allowed`; UI timeline labels such as `asked`,
`denied`, and `dry_run` are derived display outcomes only and must not be fed
back into policy or execution decisions.

## Model Invocation Preview

The UI may show a framework-neutral model invocation preview for audit and
readiness review, but the preview is not a provider call and is not evidence
that a model ran. It may display `unavailable`, `mock-only`,
`awaiting_policy`, and `blocked` rows so reviewers can see how future model
work would be audited before any live integration exists. Current rows
represent API-ready disabled/noop/mock contracts only, not support for
OpenAI, Anthropic, Hermes, OpenClaw, or any other real provider.

Every model invocation preview row must include:

- `providerId`
- `status`
- `policyOutcome`
- `redactionStatus`
- `rawPromptIncluded: false`
- `fullContextIncluded: false`
- `modelInvocationPerformed: false`
- `externalIo: false`
- `retention`
- `dataBoundary`

Preview rows must stay redacted and minimized. They must not contain raw
prompts, full context, messages, screen content, audio, video, credentials,
tokens, token balances, or unredacted sensitive data. They must not create a
confirmation receipt, action record, adapter call, executor call, external
transmission, persistent store, or performed effects. Any future real model
request must still be evaluated by policy immediately before invocation and
must use the provider-neutral redaction and retention contracts.

The preview must also make the disabled adapter boundary visible when model
API readiness is shown: no API key read, no `process.env` read, no network
call, no model call, no prompt/output persistence, and no action execution.
Any future row representing a real provider must show the active permission
grant, current policy-before-invoke decision, redaction status, opaque
credential reference status, confirmation receipt when required, audit status,
retention status, and failure-test coverage expected by the security
readiness checklist.

Approval, revoke, and pause trace events are still intent records. Approval
events must show `approvalDoesNotExecute: true`, `wouldExecuteAction: false`,
and zero performed effects. Revoke and pause events remain visible even when
the owning permission or runtime system has not yet confirmed the actual state
change.

## Agent Kernel Inspector

The agent kernel inspector in `@vigilith/ui` is a framework-neutral projection
for local development review of planner draft, capability lookup, task graph
nodes, policy/dry-run result, and runtime audit trace summary. It accepts
synthetic fixture data only and renders a checked-in static HTML fixture with
no scripts or real API calls.

Inspector trace summaries must keep the same audit safety rules as the main
timeline:

- Show stable planner, capability, task, action, policy, and trace ids.
- Show canonical policy outcomes separately from UI display outcomes.
- Show `executed: false`, zero performed effects, and dry-run status.
- Keep sensitive details redacted and raw sensitive content excluded.
- Preserve visible "no sensing/no adapter/no model/no execution" copy.
- Keep approval controls disabled and labeled as intent-only; approval does
  not execute or create a confirmation receipt.

The inspector is not a runtime runner, confirmation issuer, permission system,
model bridge, adapter bridge, or executor. Any future live inspector must
receive already-redacted runtime summaries and still route proposed actions
through policy before any execution path could exist.
