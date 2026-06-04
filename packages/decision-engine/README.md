# @vigilith/decision-engine

Decides whether Vigilith should remain quiet, suggest help, or propose an
action.

## Responsibilities

- Estimate usefulness, confidence, urgency, and interruption cost.
- Produce an inspectable rationale.
- Propose actions without authorizing or executing them.

Every proposed action must still pass through `@vigilith/policy-engine`.
